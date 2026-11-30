import { countryOf } from './countries';
import {
  FAMES,
  INDUSTRIES,
  MIN_RATE_PERCENT,
  MONEY_UNIT,
  MONTHS,
  PROPERTY_TAGS,
  neighborsOf,
  QUIZ_CHOICES,
  sectionSquares,
  QUIZ_TOPICS,
  type Board,
  type CardDefinition,
  type CardEffect,
  type MischiefDefinition,
  type Property,
  type RandomEventDefinition,
  type Quiz,
  type StationInfo,
} from './types';

export type BoardProblem = {
  code:
    | 'duplicateSquareId'
    | 'unknownStartStation'
    | 'startIsNotStation'
    | 'unknownSquareInLink'
    | 'selfLink'
    | 'duplicateLink'
    | 'unreachableSquare'
    | 'missingStationName'
    | 'unknownCountry'
    | 'seaRouteWithoutPort'
    | 'portWithoutSeaRoute'
    | 'coordinateOutOfRange'
    | 'tooFewStations'
    | 'duplicatePropertyId'
    | 'invalidProperty'
    | 'invalidSquareAmount'
    | 'invalidYearlyGrowth'
    | 'invalidAmountBoost'
    | 'duplicateCardId'
    | 'invalidCard'
    | 'noDrawableCard'
    | 'invalidCardShop'
    | 'invalidMischief'
    | 'invalidEvent'
    | 'invalidStationInfo'
    | 'invalidQuiz';
  /**
   * 問題のあるマスの ID(カード売り場・解説の問題は、その駅の ID)、物件の ID、カードの ID、路線の両端("a-b")、
   * クイズの場所("paris-quiz-0" はパリの最初のクイズ)、
   * 金額の表の場所("plus-7" は7月のプラスマス)、コボルトの悪さの番号("mischief-0" は最初の悪さ)、
   * ランダムイベントの番号("event-0" は最初のイベント)、
   * または盤面全体の問題を表す名前("stations" など)。
   */
  subject: string;
};

/** 盤面の整合性を検証し、見つかった問題をすべて返す。問題がなければ空。 */
export function validateBoard(board: Board): BoardProblem[] {
  const problems: BoardProblem[] = [];
  const ids = new Set<string>();
  const propertyIds = new Set<string>();

  for (const square of board.squares) {
    if (ids.has(square.id)) problems.push({ code: 'duplicateSquareId', subject: square.id });
    ids.add(square.id);
    if (square.kind === 'station' && (square.nameKana === '' || square.nameEn === '')) {
      problems.push({ code: 'missingStationName', subject: square.id });
    }
    if (square.kind === 'station' && square.country !== undefined && !countryOf(square.country)) {
      problems.push({ code: 'unknownCountry', subject: square.id });
    }
    for (const property of square.kind === 'station' ? square.properties : []) {
      if (propertyIds.has(property.id)) {
        problems.push({ code: 'duplicatePropertyId', subject: property.id });
      }
      propertyIds.add(property.id);
      if (!isSoundProperty(property)) problems.push({ code: 'invalidProperty', subject: property.id });
    }
    if (square.kind === 'station') {
      if (square.info && !isSoundStationInfo(square.info)) {
        problems.push({ code: 'invalidStationInfo', subject: square.id });
      }
      (square.quizzes ?? []).forEach((quiz, index) => {
        if (!isSoundQuiz(quiz)) problems.push({ code: 'invalidQuiz', subject: `${square.id}-quiz-${index}` });
      });
    }
    const inRange =
      Number.isFinite(square.lat) &&
      Number.isFinite(square.lon) &&
      Math.abs(square.lat) <= 90 &&
      Math.abs(square.lon) <= 180;
    if (!inRange) problems.push({ code: 'coordinateOutOfRange', subject: square.id });
  }

  // 目的地は、いまの目的地(最初は開始駅)を除く駅から抽選するので、駅は2つ以上いる。
  if (board.squares.filter((s) => s.kind === 'station').length < 2) {
    problems.push({ code: 'tooFewStations', subject: 'stations' });
  }

  const seenLinks = new Set<string>();
  for (const { a, b } of board.links) {
    const subject = `${a}-${b}`;
    if (!ids.has(a) || !ids.has(b)) {
      problems.push({ code: 'unknownSquareInLink', subject });
      continue;
    }
    if (a === b) {
      problems.push({ code: 'selfLink', subject });
      continue;
    }
    const key = a < b ? `${a}\n${b}` : `${b}\n${a}`;
    if (seenLinks.has(key)) problems.push({ code: 'duplicateLink', subject });
    seenLinks.add(key);
  }

  // 航路は港のある駅どうしをつなぎ、港のある駅には航路がある。
  const stationById = new Map(
    board.squares.flatMap((s) => (s.kind === 'station' ? [[s.id, s] as const] : [])),
  );
  const seaRouteEnds = new Set(
    board.links.filter((link) => link.sea).flatMap(({ a, b }) => [a, b]),
  );
  for (const [id, station] of stationById) {
    if (seaRouteEnds.has(id) && !station.port) {
      problems.push({ code: 'seaRouteWithoutPort', subject: id });
    }
    if (station.port && !seaRouteEnds.has(id)) {
      problems.push({ code: 'portWithoutSeaRoute', subject: id });
    }
  }

  const { squareAmounts } = board;
  for (const kind of ['plus', 'minus'] as const) {
    for (const month of MONTHS) {
      const candidates = squareAmounts[kind][month];
      // 候補のない月は抽選できない。金額は増減の大きさで、10万円単位の正の金額にする。
      if (
        candidates.length === 0 ||
        candidates.some((a) => !Number.isInteger(a / MONEY_UNIT) || a < MONEY_UNIT)
      ) {
        problems.push({ code: 'invalidSquareAmount', subject: `${kind}-${month}` });
      }
    }
  }
  if (!Number.isFinite(squareAmounts.yearlyGrowth) || squareAmounts.yearlyGrowth < 0) {
    problems.push({ code: 'invalidYearlyGrowth', subject: 'yearlyGrowth' });
  }
  for (const kind of ['plus', 'minus'] as const) {
    const boost = squareAmounts.boosts?.[kind];
    if (!boost) continue;
    // 確率は 0〜1、倍率は2以上の整数(金額を10万円単位のままにする)、年数は1以上の整数。
    const valid =
      Number.isFinite(boost.chance) &&
      boost.chance >= 0 &&
      boost.chance <= 1 &&
      boost.factors.length > 0 &&
      boost.factors.every((f) => Number.isInteger(f) && f >= 2) &&
      Number.isInteger(boost.untilYear) &&
      boost.untilYear >= 1 &&
      boost.months.every((m) => MONTHS.includes(m));
    if (!valid) problems.push({ code: 'invalidAmountBoost', subject: kind });
  }

  const cardIds = new Set<string>();
  for (const card of board.cards) {
    if (cardIds.has(card.id)) problems.push({ code: 'duplicateCardId', subject: card.id });
    cardIds.add(card.id);
    if (!isSoundCard(card)) problems.push({ code: 'invalidCard', subject: card.id });
  }
  // カードマスでは、出やすさが 0 より大きいカードから抽選する。
  if (
    board.squares.some((s) => s.kind === 'card') &&
    !board.cards.some((card) => card.weight > 0)
  ) {
    problems.push({ code: 'noDrawableCard', subject: 'cards' });
  }

  // カード売り場の品ぞろえは、売り場での価格があるカードから抽選する。そういうカードが1つもなければ、売り場は置けない。
  const sellable = board.cards.some((card) => card.price !== undefined);
  for (const square of board.squares) {
    if (square.kind !== 'station' || square.cardShop === undefined) continue;
    if (square.cardShop !== true || !sellable) {
      problems.push({ code: 'invalidCardShop', subject: square.id });
    }
  }

  board.kobold.mischiefs.forEach((mischief, index) => {
    if (!isSoundMischief(mischief)) {
      problems.push({ code: 'invalidMischief', subject: `mischief-${index}` });
    }
  });

  const eventIds = new Set<string>();
  (board.events ?? []).forEach((event, index) => {
    if (eventIds.has(event.id) || !isSoundEvent(board, propertyIds, event)) {
      problems.push({ code: 'invalidEvent', subject: `event-${index}` });
    }
    eventIds.add(event.id);
  });

  const start = board.squares.find((s) => s.id === board.startStationId);
  if (!start) {
    problems.push({ code: 'unknownStartStation', subject: board.startStationId });
    return problems;
  }
  if (start.kind !== 'station') {
    problems.push({ code: 'startIsNotStation', subject: start.id });
  }

  const reached = new Set<string>([start.id]);
  const queue = [start.id];
  for (let id = queue.pop(); id !== undefined; id = queue.pop()) {
    for (const next of neighborsOf(board, id)) {
      if (ids.has(next) && !reached.has(next)) {
        reached.add(next);
        queue.push(next);
      }
    }
  }
  for (const id of ids) {
    if (!reached.has(id)) problems.push({ code: 'unreachableSquare', subject: id });
  }

  return problems;
}

/**
 * ID・名称・解説があり、種別が7区分のどれかで、価格が10万円単位の正の金額、収益率が下限(−50%)以上の整数か。
 * 分類タグがあれば一覧にあって重ならず、知名度があれば 1〜5 か。
 */
function isSoundProperty(property: Property): boolean {
  const { id, name, industry, tags, fame, price, ratePercent, description } = property;
  return (
    [id, name, description].every((text) => text.trim() !== '') &&
    INDUSTRIES.includes(industry) &&
    (tags === undefined || (tags.every((tag) => PROPERTY_TAGS.includes(tag)) && new Set(tags).size === tags.length)) &&
    (fame === undefined || FAMES.includes(fame)) &&
    Number.isInteger(price / MONEY_UNIT) &&
    price > 0 &&
    Number.isInteger(ratePercent) &&
    ratePercent >= MIN_RATE_PERCENT
  );
}

const isPositiveInteger = (value: number): boolean => Number.isInteger(value) && value >= 1;

const isFilled = (text: string): boolean => text.trim() !== '';

/** 人口が1以上の整数で、一言の解説・歴史上の出来事があるか。 */
function isSoundStationInfo({ population, description, history }: StationInfo): boolean {
  return isPositiveInteger(population) && [description, history].every(isFilled);
}

/**
 * 正解がちょうど1つの4択か: 選択肢がちょうど4つで、どれも空でなく、互いに違い、正解の番号が選択肢のどれかを指す。
 * 問題文があり、題材が5区分のどれかか。
 */
function isSoundQuiz({ question, choices, answer, topic }: Quiz): boolean {
  return (
    choices.length === QUIZ_CHOICES &&
    choices.every(isFilled) &&
    new Set(choices.map((c) => c.trim())).size === choices.length &&
    Number.isInteger(answer) &&
    answer >= 0 &&
    answer < choices.length &&
    isFilled(question) &&
    QUIZ_TOPICS.includes(topic)
  );
}

/** 1以上の整数の範囲で、min ≦ max か。 */
const isSoundRange = ({ min, max }: { min: number; max: number }): boolean =>
  isPositiveInteger(min) && isPositiveInteger(max) && min <= max;

/**
 * 効果の数値(サイコロの数、進む歩数、マス数、月数、サイコロの目の上限、割引で買える件数)が、1以上の整数か。
 * 割引の割合は、1〜99 の整数か。
 */
function isSoundEffect(effect: CardEffect): boolean {
  switch (effect.kind) {
    case 'dice':
      return isPositiveInteger(effect.dice);
    case 'steps':
      return isPositiveInteger(effect.steps);
    case 'charter':
      return isPositiveInteger(effect.range);
    case 'rest':
      return isSoundRange(effect.months);
    case 'slow':
      return isPositiveInteger(effect.months) && isPositiveInteger(effect.maxFace);
    case 'discount':
      return (
        isPositiveInteger(effect.percentOff) &&
        effect.percentOff < 100 &&
        (effect.limit === undefined || isPositiveInteger(effect.limit))
      );
    case 'passKobold':
      return (
        effect.failChance === undefined ||
        (Number.isFinite(effect.failChance) && effect.failChance >= 0 && effect.failChance < 1)
      );
    case 'warp':
    case 'clearDebt':
      return true;
  }
}

/**
 * ID・名前・効果の説明があり、出やすさが 0 以上の数で、効果の数値が1以上の整数、
 * 使える回数の範囲があるなら1以上の整数で min ≦ max、売り場での価格があるなら10万円単位の正の金額か。
 */
function isSoundCard(card: CardDefinition): boolean {
  const { id, name, description, effect, uses, weight, price } = card;
  return (
    [id, name, description].every((text) => text.trim() !== '') &&
    Number.isFinite(weight) &&
    weight >= 0 &&
    isSoundEffect(effect) &&
    (!uses || isSoundRange(uses)) &&
    (price === undefined || (Number.isInteger(price / MONEY_UNIT) && price > 0))
  );
}

/**
 * 出やすさが 0 以上の数で、持ち出す割合の候補が 1〜100 の整数、
 * 拾ってくる金額の候補が10万円単位の正の金額か。候補は、どちらも1つ以上いる(ないと抽選できない)。
 */
function isSoundMischief({ effect, weight }: MischiefDefinition): boolean {
  if (!Number.isFinite(weight) || weight < 0) return false;
  switch (effect.kind) {
    case 'takeMoney':
      return (
        effect.percents.length > 0 && effect.percents.every((p) => isPositiveInteger(p) && p <= 100)
      );
    case 'findMoney':
      return (
        effect.amounts.length > 0 &&
        effect.amounts.every((a) => Number.isInteger(a / MONEY_UNIT) && a >= MONEY_UNIT)
      );
    case 'sellProperty':
    case 'discardCard':
    case 'nothing':
      return true;
  }
}

/**
 * ランダムイベントの定義が正しいか。名前と説明があり、月が1つ以上あって重ならず、確率が 0〜1。
 * 通れなくする区間は盤面にある区間で、物件の対象は盤面にある駅(か物件)を1つ以上挙げ、割合は 0 より大きい。
 */
function isSoundEvent(board: Board, propertyIds: Set<string>, event: RandomEventDefinition): boolean {
  const { id, name, description, lesson, months, chance, effect } = event;
  const texts = [id, name, description, lesson].every(isFilled);
  const monthsSound =
    months.length > 0 &&
    new Set(months).size === months.length &&
    months.every((month) => MONTHS.includes(month));
  if (!texts || !monthsSound || !(chance >= 0 && chance <= 1)) return false;
  if (effect.kind === 'closeSections') {
    return (
      effect.sections.length > 0 &&
      effect.sections.every((section) => sectionSquares(board, section) !== undefined)
    );
  }
  if (!(effect.percent > 0 && Number.isFinite(effect.percent))) return false;
  const { target } = effect;
  if ('properties' in target) {
    return target.properties.length > 0 && target.properties.every((id) => propertyIds.has(id));
  }
  const stations = new Set(board.squares.filter((s) => s.kind === 'station').map((s) => s.id));
  return (
    target.stations.length > 0 &&
    target.stations.every((id) => stations.has(id)) &&
    (target.industry === undefined || INDUSTRIES.includes(target.industry))
  );
}
