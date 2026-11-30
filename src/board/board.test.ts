import { geoContains } from 'd3-geo';
import type { Feature, FeatureCollection } from 'geojson';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import { describe, expect, it } from 'vitest';
import landAtlasJson from 'world-atlas/land-50m.json?raw';
import { loadBundledBoard } from './bundled';
import { countryOf } from './countries';
import { BUNDLED_NATURAL_FEATURES } from './natural-features';
import {
  MONTHS,
  neighborsOf,
  QUIZ_TOPICS,
  sectionSquares,
  squaresWithin,
  type Board,
  type CardDefinition,
  type Fame,
  type Month,
  type MischiefDefinition,
  type Property,
  type PropertyTag,
  type Quiz,
  type RandomEventDefinition,
  type Square,
  type StationInfo,
  type StationSquare,
} from './types';
import { monthly, noMischief } from './testing';
import { validateBoard } from './validate';

const station = (id: string): Square => ({
  id,
  kind: 'station',
  lat: 48,
  lon: 2,
  nameKana: id,
  nameEn: id,
  properties: [],
});

/** A - B - C の、問題のない小さな盤面。 */
const sound: Board = {
  startStationId: 'A',
  squares: [station('A'), { id: 'B', kind: 'plus', lat: 48, lon: 3 }, station('C')],
  links: [
    { a: 'A', b: 'B' },
    { a: 'B', b: 'C' },
  ],
  squareAmounts: {
    plus: monthly(() => [1_000_000, 2_000_000]),
    minus: monthly(() => [1_000_000]),
    yearlyGrowth: 0.25,
  },
  cards: [],
  kobold: noMischief,
};

describe('盤面の整合性検証', () => {
  it('問題のない盤面では、何も報告しない', () => {
    expect(validateBoard(sound)).toEqual([]);
  });

  it('開始駅から到達できないマスを報告する', () => {
    const board: Board = { ...sound, squares: [...sound.squares, station('Z')] };
    expect(validateBoard(board)).toEqual([{ code: 'unreachableSquare', subject: 'Z' }]);
  });

  it('路線が存在しないマスを参照していると報告する', () => {
    const board: Board = { ...sound, links: [...sound.links, { a: 'C', b: 'X' }] };
    expect(validateBoard(board)).toEqual([{ code: 'unknownSquareInLink', subject: 'C-X' }]);
  });

  it('開始駅が盤面にないと報告する', () => {
    const board: Board = { ...sound, startStationId: 'X' };
    expect(validateBoard(board)).toContainEqual({ code: 'unknownStartStation', subject: 'X' });
  });

  it('開始駅が駅でないと報告する', () => {
    const board: Board = { ...sound, startStationId: 'B' };
    expect(validateBoard(board)).toEqual([{ code: 'startIsNotStation', subject: 'B' }]);
  });

  it('駅が2つに満たないと報告する(目的地にできる駅がない)', () => {
    const board: Board = {
      ...sound,
      squares: sound.squares.map((s) => (s.id === 'C' ? { id: 'C', kind: 'minus', lat: 48, lon: 4 } : s)),
    };
    expect(validateBoard(board)).toEqual([{ code: 'tooFewStations', subject: 'stations' }]);
  });

  it('同じ ID のマスが2つあると報告する', () => {
    const board: Board = { ...sound, squares: [...sound.squares, station('C')] };
    expect(validateBoard(board)).toEqual([{ code: 'duplicateSquareId', subject: 'C' }]);
  });

  it('同じマスどうしをつなぐ路線や、重複した路線を報告する', () => {
    const board: Board = {
      ...sound,
      links: [...sound.links, { a: 'A', b: 'A' }, { a: 'B', b: 'A' }],
    };
    expect(validateBoard(board)).toEqual([
      { code: 'selfLink', subject: 'A-A' },
      { code: 'duplicateLink', subject: 'B-A' },
    ]);
  });

  it('カタカナ名か英語名が欠けた駅を報告する', () => {
    const board: Board = {
      ...sound,
      squares: sound.squares.map((s) => (s.id === 'C' ? { ...station('C'), nameEn: '' } : s)),
    };
    expect(validateBoard(board)).toEqual([{ code: 'missingStationName', subject: 'C' }]);
  });

  it('国の一覧にない国の駅を報告する', () => {
    const known = { ...station('A'), country: 'FR' } as Square;
    // 国コードの型を外れた値は、データを手で書き換えたときなどに入りうる。
    const unknown = { ...station('C'), country: 'XX' } as unknown as Square;
    expect(validateBoard({ ...sound, squares: [known, sound.squares[1]!, unknown] })).toEqual([
      { code: 'unknownCountry', subject: 'C' },
    ]);
  });

  it('航路が港のない駅につながっていると報告する', () => {
    const port = { ...station('A'), port: true } as Square;
    const seaLinks = [
      { a: 'A', b: 'B', sea: true as const },
      { a: 'B', b: 'C', sea: true as const },
    ];
    expect(
      validateBoard({ ...sound, squares: [port, sound.squares[1]!, station('C')], links: seaLinks }),
    ).toEqual([{ code: 'seaRouteWithoutPort', subject: 'C' }]);
  });

  it('航路のない港を報告する', () => {
    const port = { ...station('A'), port: true } as Square;
    expect(validateBoard({ ...sound, squares: [port, sound.squares[1]!, sound.squares[2]!] })).toEqual([
      { code: 'portWithoutSeaRoute', subject: 'A' },
    ]);
  });

  it('緯度経度が範囲外のマスを報告する', () => {
    const board: Board = {
      ...sound,
      squares: sound.squares.map((s) => (s.id === 'B' ? { ...s, lat: 123 } : s)),
    };
    expect(validateBoard(board)).toEqual([{ code: 'coordinateOutOfRange', subject: 'B' }]);
  });

  it('金額の候補がない月や、10万円単位の正の金額でない候補を報告する', () => {
    const { squareAmounts } = sound;
    const board: Board = {
      ...sound,
      squareAmounts: {
        ...squareAmounts,
        plus: { ...squareAmounts.plus, 7: [] },
        minus: { ...squareAmounts.minus, 1: [1_000_000, -500_000], 2: [90_000], 3: [1_050_000] },
      },
    };
    expect(validateBoard(board)).toEqual([
      { code: 'invalidSquareAmount', subject: 'plus-7' },
      { code: 'invalidSquareAmount', subject: 'minus-1' },
      { code: 'invalidSquareAmount', subject: 'minus-2' },
      { code: 'invalidSquareAmount', subject: 'minus-3' },
    ]);
  });

  it('年数の補正値が上がる幅が負だと報告する', () => {
    const board: Board = {
      ...sound,
      squareAmounts: { ...sound.squareAmounts, yearlyGrowth: -0.1 },
    };
    expect(validateBoard(board)).toEqual([
      { code: 'invalidYearlyGrowth', subject: 'yearlyGrowth' },
    ]);
  });

  it('金額の当たりの確率・倍率・年数がおかしいと報告する', () => {
    const fine = { months: [4, 5] as Month[], untilYear: 63, chance: 0.05, factors: [2, 5] };
    const withBoosts = (plus: typeof fine, minus: typeof fine): Board => ({
      ...sound,
      squareAmounts: { ...sound.squareAmounts, boosts: { plus, minus } },
    });
    expect(validateBoard(withBoosts(fine, fine))).toEqual([]);
    for (const broken of [
      { ...fine, chance: 1.5 },
      { ...fine, chance: -0.1 },
      { ...fine, factors: [] },
      { ...fine, factors: [1] },
      { ...fine, factors: [2.5] },
      { ...fine, untilYear: 0 },
      { ...fine, months: [13] as unknown as Month[] },
    ]) {
      expect(validateBoard(withBoosts(broken, fine))).toEqual([{ code: 'invalidAmountBoost', subject: 'plus' }]);
      expect(validateBoard(withBoosts(fine, broken))).toEqual([{ code: 'invalidAmountBoost', subject: 'minus' }]);
    }
  });
});

describe('物件の検証', () => {
  const property: Property = {
    id: 'a1',
    name: 'パン屋',
    industry: 'food',
    price: 10_000_000,
    ratePercent: 50,
    description: 'パンを売る。',
  };
  /** 駅 A が properties を持つ盤面。 */
  const withProperties = (...properties: Property[]): Board => ({
    ...sound,
    squares: sound.squares.map((s) => (s.id === 'A' ? { ...station('A'), properties } : s)),
  });

  it('問題のない物件では、何も報告しない', () => {
    expect(validateBoard(withProperties(property, { ...property, id: 'a2', ratePercent: 0 }))).toEqual(
      [],
    );
  });

  it('同じ ID の物件が2つあると報告する(別の駅の物件どうしでも)', () => {
    const board: Board = {
      ...sound,
      squares: sound.squares.map((s) =>
        s.kind === 'station' ? { ...s, properties: [property] } : s,
      ),
    };
    expect(validateBoard(board)).toEqual([{ code: 'duplicatePropertyId', subject: 'a1' }]);
  });

  it('名称・解説のどれかが空の物件を報告する', () => {
    for (const field of ['name', 'description'] as const) {
      expect(validateBoard(withProperties({ ...property, [field]: ' ' }))).toEqual([
        { code: 'invalidProperty', subject: 'a1' },
      ]);
    }
  });

  it('ID が空の物件を報告する', () => {
    expect(validateBoard(withProperties({ ...property, id: '' }))).toEqual([
      { code: 'invalidProperty', subject: '' },
    ]);
  });

  it('価格が10万円単位の正の金額でない物件を報告する', () => {
    for (const price of [0, -10_000_000, 15_000, 1_050_000, Number.NaN]) {
      expect(validateBoard(withProperties({ ...property, price }))).toEqual([
        { code: 'invalidProperty', subject: 'a1' },
      ]);
    }
  });

  it('収益率は 0 とマイナス(下限 −50%)も認める', () => {
    for (const ratePercent of [0, -10, -50]) {
      expect(validateBoard(withProperties({ ...property, ratePercent }))).toEqual([]);
    }
  });

  it('収益率が −50 以上の整数でない物件を報告する', () => {
    for (const ratePercent of [-60, 2.5, Number.NaN, Infinity]) {
      expect(validateBoard(withProperties({ ...property, ratePercent }))).toEqual([
        { code: 'invalidProperty', subject: 'a1' },
      ]);
    }
  });

  it('種別が7区分のどれでもない物件を報告する', () => {
    const board = withProperties({ ...property, industry: 'mining' as Property['industry'] });
    expect(validateBoard(board)).toEqual([{ code: 'invalidProperty', subject: 'a1' }]);
  });

  it('分類タグと知名度のある物件を認める', () => {
    const board = withProperties({ ...property, industry: 'agriculture', tags: ['wine', 'festival'], fame: 5 });
    expect(validateBoard(board)).toEqual([]);
  });

  it('一覧にない分類タグ・重なったタグ・1〜5でない知名度の物件を報告する', () => {
    const broken: Partial<Property>[] = [
      { tags: ['railway' as PropertyTag] },
      { tags: ['wine', 'wine'] },
      { fame: 0 as Fame },
      { fame: 2.5 as Fame },
    ];
    for (const change of broken) {
      expect(validateBoard(withProperties({ ...property, ...change })), JSON.stringify(change)).toEqual([
        { code: 'invalidProperty', subject: 'a1' },
      ]);
    }
  });
});

describe('解説とクイズの検証', () => {
  const quiz: Quiz = {
    question: 'この駅のある国の首都は?',
    choices: ['パリ', 'ローマ', 'ベルリン', 'マドリード'],
    answer: 0,
    topic: 'capital',
  };
  const info: StationInfo = {
    population: 2_000_000,
    description: '川の町。',
    history: '昔、橋がかかった。',
  };
  /** 駅 A が、解説 info とクイズ quizzes を持つ盤面。 */
  const withStation = (change: Partial<StationSquare>): Board => ({
    ...sound,
    squares: sound.squares.map((s) => (s.id === 'A' ? { ...station('A'), ...change } as Square : s)),
  });

  it('問題のない解説とクイズでは、何も報告しない', () => {
    expect(validateBoard(withStation({ info, quizzes: [quiz, { ...quiz, answer: 3 }] }))).toEqual([]);
  });

  it.each<[string, Partial<Quiz>]>([
    ['選択肢が3つの', { choices: ['パリ', 'ローマ', 'ベルリン'] }],
    ['選択肢が5つの', { choices: ['パリ', 'ローマ', 'ベルリン', 'マドリード', 'リスボン'] }],
    ['同じ選択肢が2つある(正解が1つに決まらない)', { choices: ['パリ', 'ローマ', 'パリ', 'マドリード'] }],
    ['空の選択肢がある', { choices: ['パリ', 'ローマ', ' ', 'マドリード'] }],
    ['正解の番号が選択肢にない', { answer: 4 }],
    ['正解の番号が負の', { answer: -1 }],
    ['正解の番号が整数でない', { answer: 0.5 }],
    ['問題文がない', { question: '' }],
    ['題材の区分がない', { topic: 'sports' as Quiz['topic'] }],
  ])('%s クイズを報告する', (_, change) => {
    expect(validateBoard(withStation({ quizzes: [quiz, { ...quiz, ...change }] }))).toEqual([
      { code: 'invalidQuiz', subject: 'A-quiz-1' },
    ]);
  });

  it.each<[string, Partial<StationInfo>]>([
    ['一言の解説がない', { description: '' }],
    ['歴史上の出来事がない', { history: ' ' }],
    ['人口が正の整数でない', { population: 0 }],
  ])('%s 解説を報告する', (_, change) => {
    expect(validateBoard(withStation({ info: { ...info, ...change } }))).toEqual([
      { code: 'invalidStationInfo', subject: 'A' },
    ]);
  });
});

describe('カードの定義の検証', () => {
  const card: CardDefinition = {
    id: 'k1',
    name: '快速きっぷ',
    description: 'サイコロを2個振る',
    effect: { kind: 'dice', dice: 2 },
    weight: 1,
  };
  /** A - K(カードマス) - C の盤面。 */
  const withCards = (...cards: CardDefinition[]): Board => ({
    ...sound,
    squares: sound.squares.map((s) => (s.id === 'B' ? { id: 'B', kind: 'card', lat: 48, lon: 3 } : s)),
    cards,
  });

  it('問題のないカードでは、何も報告しない', () => {
    const pass: CardDefinition = { ...card, id: 'k2', uses: { min: 5, max: 7 } };
    const steps: CardDefinition = { ...card, id: 'k3', effect: { kind: 'steps', steps: 6 }, weight: 0 };
    expect(validateBoard(withCards(card, pass, steps))).toEqual([]);
  });

  it('遠距離移動と妨害のカードも、数値に問題がなければ、何も報告しない', () => {
    const effects: CardDefinition['effect'][] = [
      { kind: 'warp', target: 'all' },
      { kind: 'charter', range: 3 },
      { kind: 'rest', target: 'others', months: { min: 3, max: 5 } },
      { kind: 'slow', months: 3, maxFace: 3 },
      { kind: 'clearDebt' },
      { kind: 'passKobold' },
      { kind: 'passKobold', failChance: 0.125 },
    ];
    const cards = effects.map((effect, i) => ({ ...card, id: `e${i}`, effect }));
    expect(validateBoard(withCards(...cards))).toEqual([]);
  });

  it('妖精おまかせの失敗の確率が 0 以上 1 未満でなければ、報告する', () => {
    for (const failChance of [-0.1, 1, Number.NaN]) {
      const broken = { ...card, id: 'f', effect: { kind: 'passKobold' as const, failChance } };
      expect(validateBoard(withCards(broken))).toEqual([{ code: 'invalidCard', subject: 'f' }]);
    }
  });

  it('物件を割引で買うカードや、売り場での価格のあるカードも、数値に問題がなければ、何も報告しない', () => {
    const half: CardDefinition = { ...card, id: 'd1', effect: { kind: 'discount', percentOff: 50, limit: 1 } };
    const fair: CardDefinition = { ...card, id: 'd2', effect: { kind: 'discount', percentOff: 20 } };
    const priced: CardDefinition = { ...card, id: 'p1', price: 2_000_000 };
    expect(validateBoard(withCards(half, fair, priced))).toEqual([]);
  });

  it('同じ ID のカードが2つあると報告する', () => {
    expect(validateBoard(withCards(card, card))).toEqual([{ code: 'duplicateCardId', subject: 'k1' }]);
  });

  it.each<[string, Partial<CardDefinition>]>([
    ['名前がない', { name: ' ' }],
    ['効果の説明がない', { description: '' }],
    ['出やすさが負', { weight: -1 }],
    ['出やすさが数でない', { weight: Number.NaN }],
    ['サイコロの数が 0', { effect: { kind: 'dice', dice: 0 } }],
    ['サイコロの数が整数でない', { effect: { kind: 'dice', dice: 2.5 } }],
    ['進む歩数が 0', { effect: { kind: 'steps', steps: 0 } }],
    ['目的地からのマス数が 0', { effect: { kind: 'charter', range: 0 } }],
    ['休みの月数が 0', { effect: { kind: 'rest', target: 'one', months: { min: 0, max: 5 } } }],
    ['休みの月数の範囲が逆', { effect: { kind: 'rest', target: 'one', months: { min: 5, max: 3 } } }],
    ['徐行の月数が 0', { effect: { kind: 'slow', months: 0, maxFace: 3 } }],
    ['徐行のサイコロの目の上限が 0', { effect: { kind: 'slow', months: 3, maxFace: 0 } }],
    ['使える回数が 0', { uses: { min: 0, max: 3 } }],
    ['使える回数の範囲が逆', { uses: { min: 7, max: 5 } }],
    ['使える回数が整数でない', { uses: { min: 5, max: 6.5 } }],
    ['割引の割合が 0 の', { effect: { kind: 'discount', percentOff: 0 } }],
    ['割引の割合が 100 の', { effect: { kind: 'discount', percentOff: 100 } }],
    ['割引の割合が整数でない', { effect: { kind: 'discount', percentOff: 12.5 } }],
    ['割引で買える件数が 0 の', { effect: { kind: 'discount', percentOff: 50, limit: 0 } }],
    ['売り場での価格が 0 の', { price: 0 }],
    ['売り場での価格が10万円単位でない', { price: 150_000 }],
  ])('%s カードを報告する', (_, change) => {
    const broken: CardDefinition = { ...card, id: 'bad', ...change };
    expect(validateBoard(withCards(card, broken))).toEqual([{ code: 'invalidCard', subject: 'bad' }]);
  });

  it('カードマスがあるのに、出るカードが1つもないと報告する', () => {
    expect(validateBoard(withCards({ ...card, weight: 0 }))).toEqual([
      { code: 'noDrawableCard', subject: 'cards' },
    ]);
    expect(validateBoard(withCards())).toEqual([{ code: 'noDrawableCard', subject: 'cards' }]);
  });

  it('カードマスのない盤面では、カードがなくてもよい', () => {
    expect(validateBoard({ ...sound, cards: [] })).toEqual([]);
  });
});

describe('カード売り場の検証', () => {
  const priced: CardDefinition = {
    id: 'k1',
    name: '快速きっぷ',
    description: 'サイコロを2個振る',
    effect: { kind: 'dice', dice: 2 },
    weight: 1,
    price: 2_000_000,
  };
  const unpriced: CardDefinition = { ...priced, id: 'k2', price: undefined };
  /** 駅 C にカード売り場があり、カードが cards の盤面。 */
  const withShop = (...cards: CardDefinition[]): Board => ({
    ...sound,
    squares: sound.squares.map((s) => (s.id === 'C' ? { ...s, cardShop: true } : s)),
    cards,
  });
  const invalid = [{ code: 'invalidCardShop', subject: 'C' }];

  it('売り場での価格があるカードが盤面にあれば、何も報告しない', () => {
    expect(validateBoard(withShop(priced, unpriced))).toEqual([]);
  });

  it('売り場での価格があるカードが1つもなければ、売り場を報告する', () => {
    expect(validateBoard(withShop(unpriced))).toEqual(invalid);
  });
});

describe('コボルトの悪さの検証', () => {
  const withMischiefs = (...mischiefs: MischiefDefinition[]): Board => ({ ...sound, kobold: { mischiefs } });
  const invalid = (index: number) => [{ code: 'invalidMischief', subject: `mischief-${index}` }];

  it('問題のない悪さでは、何も報告しない', () => {
    const board = withMischiefs(
      { effect: { kind: 'sellProperty' }, weight: 3 },
      { effect: { kind: 'takeMoney', percents: [10, 100] }, weight: 0.5 },
      { effect: { kind: 'discardCard' }, weight: 0 },
      { effect: { kind: 'nothing' }, weight: 1 },
      { effect: { kind: 'findMoney', amounts: [100_000] }, weight: 1 },
    );
    expect(validateBoard(board)).toEqual([]);
  });

  it('出やすさが 0 以上の数でない悪さを報告する', () => {
    const board = withMischiefs(
      { effect: { kind: 'nothing' }, weight: 1 },
      { effect: { kind: 'nothing' }, weight: -1 },
    );
    expect(validateBoard(board)).toEqual(invalid(1));
    expect(validateBoard(withMischiefs({ effect: { kind: 'nothing' }, weight: NaN }))).toEqual(invalid(0));
  });

  it('持ち出す割合の候補がないか、1〜100 の整数でない悪さを報告する', () => {
    for (const percents of [[], [0], [101], [12.5]]) {
      const board = withMischiefs({ effect: { kind: 'takeMoney', percents }, weight: 1 });
      expect(validateBoard(board)).toEqual(invalid(0));
    }
  });

  it('拾ってくる金額の候補がないか、10万円単位の正の金額でない悪さを報告する', () => {
    for (const amounts of [[], [0], [150_000], [-100_000]]) {
      const board = withMischiefs({ effect: { kind: 'findMoney', amounts }, weight: 1 });
      expect(validateBoard(board)).toEqual(invalid(0));
    }
  });
});

describe('ランダムイベントの検証', () => {
  /** A - B - C の盤面で、C に物件 c1 がある。 */
  const base: Board = {
    ...sound,
    squares: sound.squares.map((s) =>
      s.id === 'C' && s.kind === 'station'
        ? {
            ...s,
            properties: [
              { id: 'c1', name: 'c1', industry: 'food', price: 1_000_000, ratePercent: 10, description: 'd' },
            ],
          }
        : s,
    ),
  };
  const event = (change: Partial<RandomEventDefinition> = {}): RandomEventDefinition => ({
    id: 'e',
    name: '名前',
    description: '説明',
    lesson: '学べる内容',
    months: [12],
    chance: 0.3,
    effect: { kind: 'closeSections', sections: [{ from: 'A', to: 'C' }] },
    ...change,
  });
  const withEvents = (...events: RandomEventDefinition[]): Board => ({ ...base, events });
  const invalid = (index: number) => [{ code: 'invalidEvent', subject: `event-${index}` }];
  type MoneyTarget = Extract<RandomEventDefinition['effect'], { kind: 'ownersPay' }>['target'];
  const paying = (target: MoneyTarget) => withEvents(event({ effect: { kind: 'ownersPay', target, percent: 5 } }));
  const closing = (sections: { from: string; to: string }[]) =>
    withEvents(event({ effect: { kind: 'closeSections', sections } }));

  it('問題のないイベントでは、何も報告しない', () => {
    const board = withEvents(
      event(),
      event({ id: 'pay', effect: { kind: 'ownersPay', target: { stations: ['C'], industry: 'food' }, percent: 5 } }),
      event({ id: 'earn', effect: { kind: 'ownersEarn', target: { properties: ['c1'] }, percent: 30 } }),
    );
    expect(validateBoard(board)).toEqual([]);
  });

  it('盤面にない区間を通れなくするイベントを報告する', () => {
    expect(validateBoard(closing([{ from: 'A', to: 'B' }]))).toEqual(invalid(0));
    expect(validateBoard(closing([]))).toEqual(invalid(0));
  });

  it('盤面にない駅や物件を対象にするイベントを報告する', () => {
    expect(validateBoard(paying({ stations: ['X'] }))).toEqual(invalid(0));
    expect(validateBoard(paying({ stations: ['B'] }))).toEqual(invalid(0));
    expect(validateBoard(paying({ properties: ['ghost'] }))).toEqual(invalid(0));
    expect(validateBoard(paying({ stations: [] }))).toEqual(invalid(0));
  });

  it('確率が 0〜1 でないか、月がないか、割合が正でないイベントを報告する', () => {
    expect(validateBoard(withEvents(event({ chance: 1.5 })))).toEqual(invalid(0));
    expect(validateBoard(withEvents(event({ chance: NaN })))).toEqual(invalid(0));
    expect(validateBoard(withEvents(event({ months: [] })))).toEqual(invalid(0));
    const earn = event({ effect: { kind: 'ownersEarn', target: { properties: ['c1'] }, percent: 0 } });
    expect(validateBoard(withEvents(earn))).toEqual(invalid(0));
  });

  it('ID が重なるイベントを報告する', () => {
    expect(validateBoard(withEvents(event(), event()))).toEqual(invalid(1));
  });
});

/** 2点の間の大円距離(km)。 */
const kilometers = (a: Square, b: Square): number => {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

/**
 * 区間: 駅か分岐のマスから、次の駅か分岐のマスまで。分岐のマスは、隣が2つでない駅以外のマス。
 * squares は途中の駅以外のマスの数、km は途中のマスをたどった道のり、sea は航路か。
 */
type Section = { from: string; to: string; km: number; squares: number; sea: boolean };

/** 盤面を区間に分ける。 */
function sectionsOf(board: Board): Section[] {
  const byId = new Map(board.squares.map((s) => [s.id, s]));
  const isEnd = (id: string) => byId.get(id)!.kind === 'station' || neighborsOf(board, id).length !== 2;
  const seaLinks = new Set(board.links.filter((l) => l.sea).flatMap((l) => [`${l.a}\n${l.b}`, `${l.b}\n${l.a}`]));
  const found = new Map<string, Section>();
  for (const start of board.squares.filter((s) => isEnd(s.id))) {
    for (const first of neighborsOf(board, start.id)) {
      let previous = start.id;
      let here = first;
      let squares = 0;
      let km = kilometers(start, byId.get(here)!);
      let sea = seaLinks.has(`${previous}\n${here}`);
      while (!isEnd(here)) {
        const next = neighborsOf(board, here).find((n) => n !== previous)!;
        previous = here;
        here = next;
        squares++;
        km += kilometers(byId.get(previous)!, byId.get(here)!);
        sea ||= seaLinks.has(`${previous}\n${here}`);
      }
      const key = [start.id, here].sort().join('\n');
      found.set(key, { from: start.id, to: here, km, squares, sea });
    }
  }
  return [...found.values()];
}

/** 地図に描く陸地(world-atlas の 50m の版。画面の地図と同じデータ)。 */
const LAND: Feature | FeatureCollection = (() => {
  const atlas = JSON.parse(landAtlasJson) as Topology<{ land: GeometryCollection }>;
  return feature(atlas, atlas.objects.land);
})();

describe('同梱の盤面データ', () => {
  const board = loadBundledBoard();
  const stations = board.squares.filter((s) => s.kind === 'station');
  const sections = sectionsOf(board);

  it('整合性の問題がない(全マスが開始駅から到達可能、参照切れなし)', () => {
    expect(validateBoard(board)).toEqual([]);
  });

  it('主要な山脈・河川・海・海峡が、名称付きの自然地理ラベルとしてある', () => {
    const named = (kind: string) =>
      BUNDLED_NATURAL_FEATURES.filter((f) => f.kind === kind).map((f) => f.nameKana);
    expect(named('mountains')).toEqual(expect.arrayContaining(['アルプス山脈', 'ピレネー山脈', 'カルパティア山脈']));
    expect(named('river')).toEqual(expect.arrayContaining(['ライン川', 'ドナウ川', 'セーヌ川', 'ガロンヌ川', 'オーデル川', 'ドウロ川', 'グアダルキビル川', 'アルノ川']));
    expect(named('sea')).toEqual(expect.arrayContaining(['地中海', '北海', 'バルト海', '黒海']));
    expect(named('river')).toEqual(expect.arrayContaining(['ダウガヴァ川', 'ネマン川']));
    expect(named('sea')).toEqual(expect.arrayContaining(['ボスニア湾', 'フィンランド湾', 'リガ湾']));
    expect(named('river')).toEqual(expect.arrayContaining(['ドニエストル川', 'ヴァルダル川']));
    expect(named('sea')).toEqual(expect.arrayContaining(['アゾフ海']));
    expect(named('strait')).toEqual(expect.arrayContaining(['ドーバー海峡', 'ボスポラス海峡', 'ジブラルタル海峡', 'スカゲラク海峡', 'カテガット海峡']));
    for (const feature of BUNDLED_NATURAL_FEATURES) {
      expect(feature.nameEn, feature.nameKana).not.toBe('');
      const points = [feature.label, ...(feature.line ?? [])];
      for (const [lat, lon] of points) {
        expect(Math.abs(lat), feature.nameKana).toBeLessThanOrEqual(90);
        expect(Math.abs(lon), feature.nameKana).toBeLessThanOrEqual(180);
      }
      // 河川と山脈は、線で描く。
      if (feature.kind === 'river' || feature.kind === 'mountains') {
        expect(feature.line?.length, feature.nameKana).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('開始駅はパリ', () => {
    const start = stations.find((s) => s.id === board.startStationId);
    expect(start).toMatchObject({ nameKana: 'パリ', nameEn: 'Paris' });
  });

  it('駅は約104で、総マス数は約430(約40駅で約200、約300駅で約800の間を、駅の数に比例させた目安より多め)', () => {
    expect(stations.length).toBeGreaterThanOrEqual(100);
    expect(stations.length).toBeLessThanOrEqual(110);
    expect(board.squares.length).toBeGreaterThanOrEqual(410);
    expect(board.squares.length).toBeLessThanOrEqual(450);
  });

  it('フランス・ベネルクス・イギリス・アイルランドに、主要都市の駅が約20ある', () => {
    const region = ['FR', 'BE', 'NL', 'LU', 'GB', 'IE'];
    const inRegion = stations.filter((s) => s.kind === 'station' && region.includes(s.country ?? ''));
    expect(inRegion.length).toBeGreaterThanOrEqual(18);
    expect(inRegion.length).toBeLessThanOrEqual(22);
    expect(inRegion.map((s) => (s.kind === 'station' ? s.nameKana : ''))).toEqual(
      expect.arrayContaining([
        'リヨン', 'リール', 'ストラスブール', 'ボルドー', 'トゥールーズ', 'ニース',
        'アントウェルペン', 'ロッテルダム',
        'マンチェスター', 'リバプール', 'エディンバラ', 'カーディフ', 'ベルファスト',
        'コーク',
      ]),
    );
  });

  it('ドイツ・スイス・オーストリア・リヒテンシュタイン・中欧に、主要都市の駅が約20ある', () => {
    const region = ['DE', 'CH', 'AT', 'LI', 'CZ', 'SK', 'HU', 'PL'];
    const inRegion = stations.filter((s) => s.kind === 'station' && region.includes(s.country ?? ''));
    expect(inRegion.length).toBeGreaterThanOrEqual(18);
    expect(inRegion.length).toBeLessThanOrEqual(22);
    expect(inRegion.map((s) => (s.kind === 'station' ? s.nameKana : ''))).toEqual(
      expect.arrayContaining([
        'ハンブルク', 'ケルン', 'シュトゥットガルト', 'ドレスデン',
        'ジュネーヴ', 'ベルン', 'ファドゥーツ', 'ザルツブルク', 'インスブルック',
        'ブルノ', 'クラクフ', 'グダニスク',
      ]),
    );
    // 国の単位で追加するので、この地域のどの国にも駅がある。
    for (const country of region) {
      expect(inRegion.some((s) => s.kind === 'station' && s.country === country), country).toBe(true);
    }
  });

  it('中欧の路線は主要都市を経由する(ベルリン–プラハはドレスデン、プラハ–ウィーンはブルノ、ミュンヘン–ウィーンはザルツブルク経由)', () => {
    const connected = (a: string, b: string) =>
      sections.some((s) => (s.from === a && s.to === b) || (s.from === b && s.to === a));
    expect(connected('berlin', 'prague')).toBe(false);
    expect(connected('berlin', 'dresden') && connected('dresden', 'prague')).toBe(true);
    expect(connected('prague', 'vienna')).toBe(false);
    expect(connected('prague', 'brno') && connected('brno', 'vienna')).toBe(true);
    expect(connected('munich', 'vienna')).toBe(false);
    expect(connected('munich', 'salzburg') && connected('salzburg', 'vienna')).toBe(true);
  });

  it('イベリア半島・イタリア・ギリシャ・マルタ・キプロスと周辺の小国に、主要都市の駅が約20ある', () => {
    const region = ['ES', 'PT', 'AD', 'IT', 'SM', 'MT', 'GR', 'CY'];
    const inRegion = stations.filter((s) => s.kind === 'station' && region.includes(s.country ?? ''));
    expect(inRegion.length).toBeGreaterThanOrEqual(18);
    expect(inRegion.length).toBeLessThanOrEqual(22);
    expect(inRegion.map((s) => (s.kind === 'station' ? s.nameKana : ''))).toEqual(
      expect.arrayContaining([
        'セビリア', 'バレンシア', 'ビルバオ', 'ポルト', 'アンドラ・ラ・ベリャ',
        'トリノ', 'ヴェネツィア', 'ボローニャ', 'フィレンツェ', 'サンマリノ', 'パレルモ',
        'テッサロニキ', 'ニコシア',
      ]),
    );
    // 国の単位で追加するので、この地域のどの国にも駅がある。
    for (const country of region) {
      expect(inRegion.some((s) => s.kind === 'station' && s.country === country), country).toBe(true);
    }
  });

  it('南欧の路線は主要都市を経由する(ミラノ–ローマはボローニャとフィレンツェ、リヨン–ミラノはトリノ、ソフィア–アテネはテッサロニキ経由)', () => {
    const connected = (a: string, b: string) =>
      sections.some((s) => (s.from === a && s.to === b) || (s.from === b && s.to === a));
    expect(connected('milan', 'rome')).toBe(false);
    expect(connected('milan', 'bologna') && connected('bologna', 'florence') && connected('florence', 'rome')).toBe(true);
    expect(connected('lyon', 'milan')).toBe(false);
    expect(connected('lyon', 'turin') && connected('turin', 'milan')).toBe(true);
    expect(connected('sofia', 'athens')).toBe(false);
    expect(connected('sofia', 'thessaloniki') && connected('thessaloniki', 'athens')).toBe(true);
  });

  it('北欧・バルト三国に、主要都市の駅が約20ある', () => {
    const region = ['DK', 'NO', 'SE', 'FI', 'IS', 'EE', 'LV', 'LT'];
    const inRegion = stations.filter((s) => s.kind === 'station' && region.includes(s.country ?? ''));
    expect(inRegion.length).toBeGreaterThanOrEqual(18);
    expect(inRegion.length).toBeLessThanOrEqual(22);
    expect(inRegion.map((s) => (s.kind === 'station' ? s.nameKana : ''))).toEqual(
      expect.arrayContaining([
        'オーフス', 'オーデンセ', 'ベルゲン', 'トロンハイム',
        'ヨーテボリ', 'ウプサラ', 'キルナ',
        'トゥルク', 'タンペレ', 'ロヴァニエミ',
        'タルトゥ', 'カウナス',
      ]),
    );
    // 国の単位で追加するので、この地域のどの国にも駅がある。
    for (const country of region) {
      expect(inRegion.some((s) => s.kind === 'station' && s.country === country), country).toBe(true);
    }
  });

  it('北欧・バルトの路線は主要都市を経由する(ハンブルク–コペンハーゲンはオーデンセ、タリン–リガはタルトゥ、ワルシャワ–ビリニュスはカウナス経由)', () => {
    const connected = (a: string, b: string) =>
      sections.some((s) => (s.from === a && s.to === b) || (s.from === b && s.to === a));
    expect(connected('hamburg', 'copenhagen')).toBe(false);
    expect(connected('fredericia', 'odense') && connected('odense', 'copenhagen')).toBe(true);
    expect(connected('riga', 'tallinn')).toBe(false);
    expect(connected('riga', 'tartu') && connected('tapa', 'tartu')).toBe(true);
    expect(connected('warsaw', 'vilnius')).toBe(false);
    expect(connected('warsaw', 'kaunas')).toBe(true);
    expect(connected('copenhagen', 'stockholm')).toBe(false);
  });

  it('東欧・バルカン・ロシア欧州部・イスタンブールに、主要都市の駅が約20ある', () => {
    const region = ['SI', 'HR', 'BA', 'RS', 'ME', 'AL', 'MK', 'BG', 'RO', 'MD', 'UA', 'BY', 'RU', 'TR'];
    const inRegion = stations.filter((s) => s.kind === 'station' && region.includes(s.country ?? ''));
    expect(inRegion.length).toBeGreaterThanOrEqual(18);
    expect(inRegion.length).toBeLessThanOrEqual(22);
    expect(inRegion.map((s) => (s.kind === 'station' ? s.nameKana : ''))).toEqual(
      expect.arrayContaining([
        'スプリト', 'サラエボ', 'ポドゴリツァ', 'ティラナ', 'スコピエ',
        'プロヴディフ', 'ヴァルナ', 'クルジュ=ナポカ', 'キシナウ',
        'リヴィウ', 'オデーサ',
      ]),
    );
    // 国の単位で追加するので、この地域のどの国にも駅がある。
    for (const country of region) {
      expect(inRegion.some((s) => s.kind === 'station' && s.country === country), country).toBe(true);
    }
  });

  it('東欧・バルカンの路線は主要都市を経由する(ソフィア–イスタンブールはプロヴディフ、ブカレスト–キーウはキシナウとオデーサ、クラクフ–キーウはリヴィウ経由)', () => {
    const connected = (a: string, b: string) =>
      sections.some((s) => (s.from === a && s.to === b) || (s.from === b && s.to === a));
    expect(connected('sofia', 'pehlivankoy')).toBe(false);
    expect(connected('sofia', 'plovdiv') && connected('plovdiv', 'pehlivankoy')).toBe(true);
    expect(connected('bucharest', 'kyiv')).toBe(false);
    expect(connected('ploiesti', 'chisinau') && connected('chisinau', 'rozdilna') && connected('rozdilna', 'odesa')).toBe(true);
    expect(connected('krakow', 'lviv') && connected('lviv', 'zhmerynka') && connected('zhmerynka', 'kyiv')).toBe(true);
    expect(connected('belgrade', 'sofia')).toBe(false);
    expect(connected('sofia', 'bucharest')).toBe(false);
  });

  it('シチリア島(パレルモ)とキプロス島(ニコシア)へは、航路でだけ渡れる', () => {
    const land: Board = { ...board, links: board.links.filter((link) => !link.sea) };
    const reachable = squaresWithin(land, board.startStationId, Infinity);
    for (const id of ['palermo', 'nicosia']) expect(reachable, id).not.toContain(id);
  });

  it('アイルランド島の駅(ベルファストを含む)へは、グレートブリテン島から航路でだけ渡れる', () => {
    const land: Board = { ...board, links: board.links.filter((link) => !link.sea) };
    const reachable = squaresWithin(land, board.startStationId, Infinity);
    for (const id of ['dublin', 'cork', 'belfast']) expect(reachable, id).not.toContain(id);
    const fromIreland = squaresWithin(land, 'dublin', Infinity);
    expect(fromIreland).toEqual(expect.arrayContaining(['cork', 'belfast']));
  });

  it('リバプールとマンチェスターは近いので、マスを挟まずに隣り合う', () => {
    expect(neighborsOf(board, 'liverpool')).toContain('manchester');
  });

  it('駅以外のマスの内訳は、プラス約45%、マイナス約35%、カード約20%', () => {
    const plain = board.squares.filter((s) => s.kind !== 'station');
    const share = (kind: string) => plain.filter((s) => s.kind === kind).length / plain.length;
    expect(share('plus')).toBeCloseTo(0.45, 1);
    expect(share('minus')).toBeCloseTo(0.35, 1);
    expect(share('card')).toBeCloseTo(0.2, 1);
  });

  it('どの駅も、国の一覧にある国に属する', () => {
    for (const s of stations) {
      if (s.kind !== 'station') continue;
      expect(s.country && countryOf(s.country), s.id).toBeTruthy();
    }
  });

  it('各国の首都を中心に、範囲内の国々に駅がある', () => {
    const capitals = [
      'パリ', 'ロンドン', 'ダブリン', 'レイキャビク', 'ブリュッセル', 'アムステルダム', 'ルクセンブルク',
      'マドリード', 'リスボン', 'ベルリン', 'ウィーン', 'プラハ', 'ブラチスラバ', 'ブダペスト', 'ワルシャワ',
      'ローマ', 'バレッタ', 'コペンハーゲン', 'オスロ', 'ストックホルム', 'ヘルシンキ', 'タリン', 'リガ',
      'ビリニュス', 'ミンスク', 'キーウ', 'モスクワ', 'リュブリャナ', 'ザグレブ', 'ベオグラード', 'ソフィア',
      'ブカレスト', 'アテネ', 'サラエボ', 'ポドゴリツァ', 'スコピエ', 'ティラナ', 'キシナウ',
    ];
    const names = stations.map((s) => (s.kind === 'station' ? s.nameKana : ''));
    expect(names).toEqual(expect.arrayContaining(capitals));
    // トルコはイスタンブールだけ、ロシアは欧州部だけ(ウラル山脈より西)。
    const turkey = stations.filter((s) => s.kind === 'station' && s.country === 'TR');
    expect(turkey.map((s) => s.kind === 'station' && s.nameEn)).toEqual(['Istanbul']);
    expect(stations.every((s) => s.lon < 60)).toBe(true);
  });

  it('島国(アイルランド・アイスランド・マルタ・キプロス)へは航路でだけ渡れる', () => {
    const land: Board = { ...board, links: board.links.filter((link) => !link.sea) };
    const reachable = squaresWithin(land, board.startStationId, Infinity);
    for (const country of ['IE', 'IS', 'MT', 'CY']) {
      const islands = stations.filter((s) => s.kind === 'station' && s.country === country);
      expect(islands.length, country).toBeGreaterThan(0);
      for (const island of islands) expect(reachable, island.id).not.toContain(island.id);
    }
  });

  it('航路の両端は港のある駅で、港のある駅は一部だけ', () => {
    const ports = stations.filter((s) => s.kind === 'station' && s.port);
    expect(ports.length).toBeGreaterThanOrEqual(4);
    expect(ports.length).toBeLessThan(stations.length / 2);
    expect(sections.some((s) => s.sea)).toBe(true);
  });

  it('駅の間のマス数は実際の距離に比例する(長い区間ほどマスが少なくなることはない)', () => {
    for (const a of sections) {
      expect(a.squares, `${a.from}-${a.to}`).toBeGreaterThanOrEqual(0);
      expect(a.squares, `${a.from}-${a.to}`).toBeLessThanOrEqual(6);
      for (const b of sections) {
        if (a.km > b.km) expect(a.squares, `${a.from}-${a.to} と ${b.from}-${b.to}`).toBeGreaterThanOrEqual(b.squares);
      }
    }
  });

  it('どの駅にも、名称・解説のある物件が3〜8件ある', () => {
    for (const station of stations) {
      if (station.kind !== 'station') continue;
      expect(station.properties.length, station.id).toBeGreaterThanOrEqual(3);
      expect(station.properties.length, station.id).toBeLessThanOrEqual(8);
      for (const property of station.properties) {
        expect(property.name, property.id).not.toBe('');
        expect(property.description, property.id).not.toBe('');
      }
    }
  });

  it('どの駅にも、人口・一言の解説・歴史上の出来事がある', () => {
    for (const station of stations) {
      if (station.kind !== 'station') continue;
      expect(station.info, station.id).toBeDefined();
      expect(station.info!.population, station.id).toBeGreaterThan(0);
      expect(station.info!.description, station.id).not.toBe('');
      expect(station.info!.history, station.id).not.toBe('');
    }
  });

  it('どの駅にも、4択クイズが3問あり、題材は首都・特産品と産業・名所・自然・歴史の区分', () => {
    const topics = new Set<string>();
    for (const station of stations) {
      if (station.kind !== 'station') continue;
      expect(station.quizzes, station.id).toHaveLength(3);
      for (const quiz of station.quizzes!) {
        expect(quiz.choices, `${station.id}: ${quiz.question}`).toHaveLength(4);
        expect(QUIZ_TOPICS, `${station.id}: ${quiz.question}`).toContain(quiz.topic);
        topics.add(quiz.topic);
      }
      // 1つの駅の3問は、違う題材から出す。
      expect(new Set(station.quizzes!.map((q) => q.topic)).size, station.id).toBe(3);
    }
    expect([...topics].sort()).toEqual([...QUIZ_TOPICS].sort());
  });

  it('クイズの正解の位置は、選択肢の4つの位置に散らばっている', () => {
    const answers = stations.flatMap((s) => (s.kind === 'station' ? s.quizzes!.map((q) => q.answer) : []));
    for (const position of [0, 1, 2, 3]) {
      const share = answers.filter((a) => a === position).length / answers.length;
      expect(share, `${position}番目`).toBeGreaterThan(0.15);
    }
  });

  it('どの駅にも、初期所持金の1000万円で買える物件がある', () => {
    for (const station of stations) {
      if (station.kind !== 'station') continue;
      const cheapest = Math.min(...station.properties.map((p) => p.price));
      expect(cheapest, station.id).toBeLessThanOrEqual(10_000_000);
    }
  });

  it('旧盤面の物件の種別は、作り直す前の5区分(食品・製造・商業・観光・文化)のすべてが使われている', () => {
    const used = new Set(
      stations.flatMap((s) => (s.kind === 'station' ? s.properties.map((p) => p.industry) : [])),
    );
    expect([...used].sort()).toEqual(['commerce', 'culture', 'food', 'manufacturing', 'tourism']);
  });

  it('陸の路線のマスは、海の上にない(海峡を鉄道のトンネルや橋で渡る区間を除く)', () => {
    // 英仏海峡トンネル(リール–ロンドン)と、グレートベルトの橋(オーデンセ–コペンハーゲン)。
    const straits = ['lille-london-', 'odense-copenhagen-'];
    const nextToSea = new Set(board.links.filter((l) => l.sea).flatMap((l) => [l.a, l.b]));
    const atSea = board.squares
      .filter((s) => s.kind !== 'station' && !nextToSea.has(s.id))
      .filter((s) => !straits.some((prefix) => s.id.startsWith(prefix)))
      .filter((s) => !geoContains(LAND, [s.lon, s.lat]))
      .map((s) => `${s.id} (${s.lat.toFixed(2)}, ${s.lon.toFixed(2)})`);
    expect(atSea).toEqual([]);
  });

  it('同じ線路を通る路線は、駅以外の分岐のマスで分かれる(ナルボンヌ、ペフリヴァンキョイなど)', () => {
    for (const id of [
      'narbonne', 'pehlivankoy', 'fredericia', 'lund', 'laxa', 'hallsberg', 'katrineholm', 'tapa', 'kaisiadorys', 'boden', 'kemi',
      'doboj', 'strizivojna-vrpolje', 'nis', 'gorna-oryahovitsa', 'ploiesti', 'rozdilna', 'zhmerynka',
    ]) {
      const square = board.squares.find((s) => s.id === id);
      expect(square?.kind, id).not.toBe('station');
      expect(neighborsOf(board, id), id).toHaveLength(3);
    }
    // トゥールーズ–マルセイユとバルセロナ–マルセイユは、ナルボンヌからマルセイユまで同じマスを通る。
    const connected = (a: string, b: string) =>
      sections.some((s) => (s.from === a && s.to === b) || (s.from === b && s.to === a));
    expect(connected('toulouse', 'narbonne') && connected('barcelona', 'narbonne') && connected('narbonne', 'marseille')).toBe(true);
    expect(connected('plovdiv', 'pehlivankoy') && connected('thessaloniki', 'pehlivankoy') && connected('pehlivankoy', 'istanbul')).toBe(true);
    // ハンブルクからの線路は、フレゼリシアでオーフスへの線路とオーデンセへの線路に分かれる。
    expect(connected('hamburg', 'fredericia') && connected('fredericia', 'aarhus') && connected('fredericia', 'odense')).toBe(true);
    // コペンハーゲンからの線路は、ルンドでストックホルムへの線路とヨーテボリへの線路に分かれる。
    expect(connected('copenhagen', 'lund') && connected('lund', 'gothenburg') && connected('lund', 'katrineholm')).toBe(true);
    // ヨーテボリからの線路とオスロからの線路はラクソーで合わさり、ハルスベリでカトリーネホルム経由とエーレブルー経由に分かれる。
    expect(connected('gothenburg', 'laxa') && connected('oslo', 'laxa') && connected('laxa', 'hallsberg')).toBe(true);
    expect(connected('hallsberg', 'katrineholm') && connected('hallsberg', 'stockholm') && connected('katrineholm', 'stockholm')).toBe(true);
    expect(connected('tallinn', 'tapa') && connected('tapa', 'saint-petersburg')).toBe(true);
    expect(connected('vilnius', 'kaisiadorys') && connected('kaisiadorys', 'kaunas') && connected('kaisiadorys', 'riga')).toBe(true);
    // キルナとロヴァニエミへの線路は、ボーデンとケミで分かれ、ボスニア湾の奥(ハパランダとトルニオ)を回って結ばれる。
    expect(connected('uppsala', 'boden') && connected('boden', 'kiruna') && connected('tampere', 'kemi') && connected('kemi', 'rovaniemi')).toBe(true);
    expect(connected('boden', 'kemi')).toBe(true);
    // ザグレブからの線路は、ドボイでサラエボへの線路と分かれ、ドボイからの線路はストリジヴォイナ=ヴルポリェでザグレブ–ベオグラードの線路と合わさる。
    expect(connected('zagreb', 'doboj') && connected('doboj', 'sarajevo') && connected('doboj', 'strizivojna-vrpolje')).toBe(true);
    expect(connected('zagreb', 'strizivojna-vrpolje') && connected('strizivojna-vrpolje', 'belgrade')).toBe(true);
    // ベオグラードからの線路は、ニシュでソフィアへの線路とスコピエへの線路に分かれる。
    expect(connected('belgrade', 'nis') && connected('nis', 'sofia') && connected('nis', 'skopje') && connected('skopje', 'thessaloniki')).toBe(true);
    // ソフィアからの線路は、ゴルナ・オリャホヴィツァでヴァルナへの線路とルセ経由でブカレストへの線路に分かれる。
    expect(connected('sofia', 'gorna-oryahovitsa') && connected('gorna-oryahovitsa', 'varna') && connected('gorna-oryahovitsa', 'bucharest')).toBe(true);
    // ブカレストからの線路は、プロイェシュティでブラショフ経由(クルジュ=ナポカ)とブザウ経由(キシナウ)に分かれる。
    expect(connected('bucharest', 'ploiesti') && connected('ploiesti', 'cluj-napoca') && connected('ploiesti', 'chisinau')).toBe(true);
    // オデーサからの線路は、ロズディルナでキシナウへの線路とキーウへの線路に分かれ、キーウへの線路はジュメリンカでリヴィウへの線路と分かれる。
    expect(connected('rozdilna', 'odesa') && connected('rozdilna', 'chisinau') && connected('rozdilna', 'zhmerynka')).toBe(true);
    expect(connected('zhmerynka', 'kyiv') && connected('zhmerynka', 'lviv')).toBe(true);
  });

  it('近い都市どうしは、マスを挟まずに隣り合う(ウィーンとブラチスラバ)', () => {
    expect(neighborsOf(board, 'vienna')).toContain('bratislava');
  });

  it('地図の上で、路線どうしが交差しない', () => {
    const at = new Map(
      board.squares.map((s) => [s.id, { x: s.lon * Math.cos((s.lat * Math.PI) / 180), y: s.lat }]),
    );
    type P = { x: number; y: number };
    const side = (a: P, b: P, c: P): number => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    const crossing: string[] = [];
    board.links.forEach((l, i) => {
      for (const m of board.links.slice(i + 1)) {
        if ([l.a, l.b].some((id) => id === m.a || id === m.b)) continue;
        const [p, q, r, t] = [at.get(l.a)!, at.get(l.b)!, at.get(m.a)!, at.get(m.b)!];
        if (side(p, q, r) * side(p, q, t) < 0 && side(r, t, p) * side(r, t, q) < 0) {
          crossing.push(`${l.a}-${l.b} と ${m.a}-${m.b}`);
        }
      }
    });
    expect(crossing).toEqual([]);
  });

  it('行き止まりと分岐と環状の路線を含む', () => {
    const degrees = board.squares.map((s) => neighborsOf(board, s.id).length);
    expect(degrees.some((d) => d === 1)).toBe(true);
    expect(degrees.some((d) => d >= 3)).toBe(true);
    // 連結なグラフで、路線の数がマスの数以上なら、環状の路線が必ずある。
    expect(board.links.length).toBeGreaterThanOrEqual(board.squares.length);
  });

  it('プラスマスの金額は夏に大きく、マイナスマスの金額は冬に大きい', () => {
    const { plus, minus } = board.squareAmounts;
    const average = (amounts: number[]): number =>
      amounts.reduce((sum, a) => sum + a, 0) / amounts.length;
    const summer = [6, 7, 8] as const;
    const winter = [12, 1, 2] as const;
    for (const s of summer) {
      for (const w of winter) {
        expect(average(plus[s])).toBeGreaterThan(average(plus[w]));
        expect(average(minus[w])).toBeGreaterThan(average(minus[s]));
      }
    }
  });

  it('年数の補正値は、1年ごとに 0.2 ずつ上がる', () => {
    expect(board.squareAmounts.yearlyGrowth).toBe(0.2);
  });

  it('プラスマス・マイナスマスの金額の候補は、どの月も8つ', () => {
    for (const month of MONTHS) {
      expect(board.squareAmounts.plus[month]).toHaveLength(8);
      expect(board.squareAmounts.minus[month]).toHaveLength(8);
    }
    // 8月のプラスと2月のマイナスが、いちばん大きい。
    expect(Math.max(...board.squareAmounts.plus[8])).toBe(4480 * 10_000);
    expect(Math.max(...board.squareAmounts.minus[2])).toBe(5580 * 10_000);
  });

  it('63年目までは、プラスマスは4〜9月に2〜5倍、マイナスマスは10〜3月に2・5・8・10倍の当たりがある', () => {
    const { plus, minus } = board.squareAmounts.boosts ?? {};
    expect(plus).toMatchObject({ months: [4, 5, 6, 7, 8, 9], untilYear: 63, factors: [2, 3, 4, 5] });
    expect(minus).toMatchObject({ months: [10, 11, 12, 1, 2, 3], untilYear: 63, factors: [2, 5, 8, 10] });
    // 低い確率でだけ当たる。
    expect(plus!.chance).toBeGreaterThan(0);
    expect(plus!.chance).toBeLessThanOrEqual(0.1);
    expect(minus!.chance).toBeGreaterThan(0);
    expect(minus!.chance).toBeLessThanOrEqual(0.1);
  });

  it('カードマスがある', () => {
    expect(board.squares.some((s) => s.kind === 'card')).toBe(true);
  });

  it('きっぷは4種で、サイコロを2・3・4・5個振り、1回で使い切る', () => {
    const tickets = board.cards.filter((c) => c.effect.kind === 'dice' && !c.uses);
    expect(tickets.map((c) => [c.name, c.effect])).toEqual([
      ['快速きっぷ', { kind: 'dice', dice: 2 }],
      ['特急きっぷ', { kind: 'dice', dice: 3 }],
      ['高速鉄道きっぷ', { kind: 'dice', dice: 4 }],
      ['大陸横断急行きっぷ', { kind: 'dice', dice: 5 }],
    ]);
  });

  it('定期券は同じ4種で、5〜7回使える', () => {
    const passes = board.cards.filter((c) => c.uses);
    expect(passes.map((c) => [c.name, c.effect, c.uses])).toEqual([
      ['快速定期券', { kind: 'dice', dice: 2 }, { min: 5, max: 7 }],
      ['特急定期券', { kind: 'dice', dice: 3 }, { min: 5, max: 7 }],
      ['高速鉄道定期券', { kind: 'dice', dice: 4 }, { min: 5, max: 7 }],
      ['大陸横断急行定期券', { kind: 'dice', dice: 5 }, { min: 5, max: 7 }],
    ]);
  });

  it('1〜6マスきっぷがあり、1回で使い切る', () => {
    const fixed = board.cards.filter((c) => c.effect.kind === 'steps');
    expect(fixed.map((c) => [c.name, c.effect, c.uses])).toEqual(
      [1, 2, 3, 4, 5, 6].map((steps) => [`${steps}マスきっぷ`, { kind: 'steps', steps }, undefined]),
    );
  });

  it('遠距離移動・妨害・お金・物件割引のカードが12種ある', () => {
    const others = board.cards.filter((c) => c.effect.kind !== 'dice' && c.effect.kind !== 'steps');
    expect(others.map((c) => [c.name, c.effect])).toEqual([
      ['夜行列車カード', { kind: 'warp', target: 'self' }],
      ['一斉夜行カード', { kind: 'warp', target: 'all' }],
      ['チャーター機カード', { kind: 'charter', range: 3 }],
      ['信号故障カード', { kind: 'rest', target: 'one', months: { min: 3, max: 5 } }],
      ['全線運休カード', { kind: 'rest', target: 'others', months: { min: 3, max: 5 } }],
      ['徐行カード', { kind: 'slow', months: 3, maxFace: 3 }],
      ['ふっとばしカード', { kind: 'warp', target: 'one' }],
      ['一斉ふっとばしカード', { kind: 'warp', target: 'others' }],
      ['妖精おまかせカード', { kind: 'passKobold', failChance: 1 / 8 }],
      ['債務免除カード', { kind: 'clearDebt' }],
      ['割引カード', { kind: 'discount', percentOff: 50, limit: 1 }],
      ['見本市カード', { kind: 'discount', percentOff: 20 }],
    ]);
  });

  it('信号故障・全線運休・チャーター機・夜行列車・一斉夜行・妖精おまかせ・債務免除は、カードマスで低い確率で出る', () => {
    const total = board.cards.reduce((sum, c) => sum + c.weight, 0);
    const rare = ['信号故障', '全線運休', 'チャーター機', '夜行列車', '一斉夜行', '妖精おまかせ', '債務免除'].map(
      (name) => board.cards.find((c) => c.name === `${name}カード`)!,
    );
    for (const c of rare) {
      expect(c.weight).toBeGreaterThan(0);
      // どれも、出る確率は 2% 以下。
      expect(c.weight / total).toBeLessThanOrEqual(0.02);
    }
  });

  it('カードは26種で、どれもカードマスで出る', () => {
    expect(board.cards).toHaveLength(26);
    expect(board.cards.every((c) => c.weight > 0)).toBe(true);
  });

  describe('カード売り場', () => {
    const shops = stations.filter((s) => s.kind === 'station' && s.cardShop);
    const notSold = ['信号故障', '全線運休', 'チャーター機', '徐行', '債務免除'].map(
      (name) => board.cards.find((c) => c.name === `${name}カード`)!,
    );

    it('売り場のある駅は一部だけ', () => {
      expect(shops.length).toBeGreaterThanOrEqual(2);
      expect(shops.length).toBeLessThan(stations.length / 2);
    });

    it('信号故障・全線運休・チャーター機・徐行・債務免除の5種は、売り場に置かない(価格がない)', () => {
      expect(notSold).toHaveLength(5);
      for (const card of notSold) expect(card.price, card.name).toBeUndefined();
    });

    it('ほかの21種は、表のとおりの価格で売り場に置ける', () => {
      const MAN = 10_000;
      const prices = Object.fromEntries(
        board.cards.filter((c) => !notSold.includes(c)).map((c) => [c.name, c.price! / MAN]),
      );
      expect(prices).toEqual({
        快速きっぷ: 400,
        特急きっぷ: 4000,
        高速鉄道きっぷ: 7000,
        大陸横断急行きっぷ: 20_000,
        快速定期券: 8000,
        特急定期券: 30_000,
        高速鉄道定期券: 50_000,
        大陸横断急行定期券: 100_000,
        '1マスきっぷ': 5000,
        '2マスきっぷ': 5000,
        '3マスきっぷ': 5000,
        '4マスきっぷ': 5000,
        '5マスきっぷ': 5000,
        '6マスきっぷ': 5000,
        夜行列車カード: 4000,
        一斉夜行カード: 30_000,
        ふっとばしカード: 10_000,
        一斉ふっとばしカード: 60_000,
        妖精おまかせカード: 10_000,
        割引カード: 10_000,
        見本市カード: 5000,
      });
    });
  });

  it('コボルトの悪さは、物件を売る・所持金を持ち出す・カードを捨てる・何もしない・少額を拾ってくる', () => {
    const { mischiefs } = board.kobold;
    expect(mischiefs.map((m) => m.effect.kind)).toEqual([
      'sellProperty',
      'takeMoney',
      'discardCard',
      'nothing',
      'findMoney',
    ]);
    expect(mischiefs.every((m) => m.weight > 0)).toBe(true);
  });

  describe('ランダムイベント', () => {
    const events = board.events ?? [];
    const byId = (id: string) => events.find((e) => e.id === id)!;
    const stationName = (id: string) => stations.find((s) => s.id === id)?.nameKana;
    const propertyName = (id: string) =>
      stations.flatMap((s) => (s.kind === 'station' ? s.properties : [])).find((p) => p.id === id)?.name;
    const closedBy = (id: string) => {
      const { effect } = byId(id);
      if (effect.kind !== 'closeSections') throw new Error(id);
      return effect.sections;
    };

    it('チケット16で承認された8種が、表の順に並ぶ', () => {
      expect(events.map((e) => e.name)).toEqual([
        'アルプスの大雪',
        'バルト海の結氷',
        '北大西洋の冬の嵐',
        'ドナウ川の増水',
        'バラの谷の花摘み',
        '黒土地帯の豊作',
        '地中海の夏のバカンス',
        '北欧の白夜',
      ]);
    });

    it('起きる月と確率は、承認された一覧のとおり', () => {
      expect(events.map((e) => [e.months, e.chance])).toEqual([
        [[12, 1, 2], 0.3],
        [[1, 2, 3], 0.3],
        [[11, 12, 1, 2], 0.2],
        [[5, 6, 7, 8], 0.1],
        [[5, 6], 0.4],
        [[7], 0.4],
        [[7, 8], 0.4],
        [[6], 0.5],
      ]);
    });

    it('通れなくなる区間は、承認された一覧の区間', () => {
      const names = (id: string) => closedBy(id).map(({ from, to }) => `${stationName(from)}–${stationName(to)}`);
      expect(names('alpine-snow')).toEqual(['チューリッヒ–ミラノ', 'リヨン–トリノ', 'ファドゥーツ–インスブルック', 'ウィーン–リュブリャナ']);
      expect(names('baltic-ice')).toEqual(['ストックホルム–ヘルシンキ', 'ストックホルム–トゥルク', 'ヘルシンキ–タリン']);
      expect(names('atlantic-storm')).toEqual([
        'リバプール–ダブリン',
        'リバプール–ベルファスト',
        'コペンハーゲン–レイキャビク',
        'コペンハーゲン–オスロ',
      ]);
    });

    it('結氷と嵐で通れなくなるのは、航路だけ', () => {
      const isSeaLink = (x: string, y: string) =>
        board.links.some((l) => l.sea && ((l.a === x && l.b === y) || (l.a === y && l.b === x)));
      for (const section of [...closedBy('baltic-ice'), ...closedBy('atlantic-storm')]) {
        const path = [section.from, ...sectionSquares(board, section)!, section.to];
        const sea = path.slice(1).every((to, i) => isSeaLink(path[i]!, to));
        expect(sea, `${section.from}–${section.to}`).toBe(true);
      }
    });

    it('お金が動くイベントの対象と割合は、承認された一覧のとおり', () => {
      const money = (id: string) => {
        const { effect } = byId(id);
        if (effect.kind === 'closeSections') throw new Error(id);
        const { target } = effect;
        return 'properties' in target
          ? { kind: effect.kind, percent: effect.percent, properties: target.properties.map(propertyName) }
          : {
              kind: effect.kind,
              percent: effect.percent,
              stations: target.stations.map(stationName),
              industry: target.industry,
            };
      };
      expect(money('danube-flood')).toEqual({
        kind: 'ownersPay',
        percent: 5,
        stations: ['ウィーン', 'ブラチスラバ', 'ブダペスト', 'ベオグラード'],
        industry: undefined,
      });
      expect(money('rose-harvest')).toEqual({ kind: 'ownersEarn', percent: 30, properties: ['バラの香油の工房'] });
      expect(money('chernozem-harvest')).toEqual({ kind: 'ownersEarn', percent: 30, properties: ['穀物の倉庫'] });
      expect(money('mediterranean-vacation')).toEqual({
        kind: 'ownersEarn',
        percent: 10,
        stations: ['マルセイユ', 'ニース', 'バルセロナ', 'ナポリ', 'バレッタ', 'アテネ'],
        industry: 'tourism',
      });
      expect(money('white-nights')).toEqual({
        kind: 'ownersEarn',
        percent: 10,
        stations: [
          'コペンハーゲン', 'ストックホルム', 'ヘルシンキ', 'タリン', 'リガ', 'サンクトペテルブルク', 'レイキャビク',
          'オーフス', 'オーデンセ', 'ベルゲン', 'トロンハイム', 'ヨーテボリ', 'ウプサラ', 'キルナ',
          'トゥルク', 'タンペレ', 'ロヴァニエミ', 'タルトゥ',
        ],
        industry: 'tourism',
      });
    });

    it('観光の物件を対象にするイベントの駅には、どれも観光の物件がある', () => {
      for (const id of ['mediterranean-vacation', 'white-nights']) {
        const { effect } = byId(id);
        if (effect.kind === 'closeSections' || !('stations' in effect.target)) throw new Error(id);
        for (const stationId of effect.target.stations) {
          const found = stations.find((s) => s.id === stationId);
          const tourism = found?.kind === 'station' && found.properties.some((p) => p.industry === 'tourism');
          expect(tourism, stationId).toBe(true);
        }
      }
    });
  });

  it('コボルトが少額を拾ってくるのは、何もしないより少ない', () => {
    const weightOf = (kind: string) => board.kobold.mischiefs.find((m) => m.effect.kind === kind)!.weight;
    expect(weightOf('findMoney')).toBeLessThan(weightOf('nothing'));
  });
});
