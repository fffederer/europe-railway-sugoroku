import type { CountryCode } from './countries';
import type { GridPoint } from './grid';

export type SquareId = string;
export type PropertyId = string;

/**
 * 物件の種別(7区分): 食品・農林・水産・製造・商業・観光・文化。収益率の目安と、種別イベントの対象を決める。
 * 観光は名所(広場・塔・城など)、文化は博物館・美術館・大聖堂・劇場などの文化の施設。
 */
export const INDUSTRIES = [
  'food',
  'agriculture',
  'fishery',
  'manufacturing',
  'commerce',
  'tourism',
  'culture',
] as const;
export type Industry = (typeof INDUSTRIES)[number];

/** 種別の名前。画面と物件データの表(TSV)で使う。 */
export const INDUSTRY_NAMES: Record<Industry, string> = {
  food: '食品',
  agriculture: '農林',
  fishery: '水産',
  manufacturing: '製造',
  commerce: '商業',
  tourism: '観光',
  culture: '文化',
};

/**
 * 分類タグの一覧: 種別の下の細かい分類。物件イベントの対象を決める。
 * 物件はこの一覧から0個以上を選ぶ(誤記でイベントの対象から外れるのを防ぐため)。増やすときはここに足す。
 */
export const PROPERTY_TAGS = [
  'wine',
  'beer',
  'port',
  'mine',
  'footballClub',
  'festival',
  'christmasMarket',
  'volcano',
  'internationalOrganization',
  'cheese',
  'spirits',
  'spa',
  'automobile',
] as const;
export type PropertyTag = (typeof PROPERTY_TAGS)[number];

/** 分類タグの名前。物件データの表(TSV)と編集画面で使う。 */
export const PROPERTY_TAG_NAMES: Record<PropertyTag, string> = {
  wine: 'ワイン',
  beer: 'ビール',
  port: '港',
  mine: '鉱山',
  footballClub: 'サッカークラブ',
  festival: '祭り',
  christmasMarket: 'クリスマスマーケット',
  volcano: '火山',
  internationalOrganization: '国際機関',
  cheese: 'チーズ',
  spirits: '蒸留酒',
  spa: '温泉',
  automobile: '自動車',
};

/** 知名度: 物件の題材がどの範囲で知られているか。5 世界的・4 ヨーロッパ中で有名・3 国内で有名・2 地元の名物・1 一般名。 */
export type Fame = 1 | 2 | 3 | 4 | 5;

export const FAMES: readonly Fame[] = [1, 2, 3, 4, 5];

/**
 * 価格の根拠の指標: 企業と歴史のある名所の価格を、価格の換算表(price-scale.ts)で出すための値の種類。
 * - visitors: 歴史のある名所の年間来訪者数(万人)。名所の格(言語版の数から10段階)で補正する。
 * - freeVisitors: 無料の名所(美術館・博物館を除く)の年間来訪者数(万人)。換算表では係数(0.5)を掛けてから visitors と同じに扱う。
 * - revenue: 企業の直近3年の平均売上高(億ユーロ)。
 */
export type PriceBasisKind = 'visitors' | 'freeVisitors' | 'revenue';

export const PRICE_BASIS_KINDS: readonly PriceBasisKind[] = ['visitors', 'freeVisitors', 'revenue'];

/** 根拠の指標の名前(物件データの表に書くもの)。 */
export const PRICE_BASIS_NAMES: Record<PriceBasisKind, string> = { visitors: '来訪者数', freeVisitors: '無料の来訪者数', revenue: '売上高' };

/** 根拠の値の単位。 */
export const PRICE_BASIS_UNITS: Record<PriceBasisKind, string> = { visitors: '万人/年', freeVisitors: '万人/年', revenue: '億ユーロ' };

/**
 * 価格の根拠: 指標と値(単位は PRICE_BASIS_UNITS)。概数でよく、照合の対象外。画面には出さない。
 * 名所は、題材の記事がある Wikipedia の言語版の数(editions)も持つ。名所の格を決める。
 */
export type PriceBasis = { kind: 'visitors' | 'freeVisitors'; value: number; editions: number } | { kind: 'revenue'; value: number };

/** 収益率の下限(%)。マイナスの物件は、決算で持ち主の所持金を減らす。 */
export const MIN_RATE_PERCENT = -50;

/** 物件: 駅に属し、社長が購入して所有できるもの。実在の特産品・産業・名所を題材にする。 */
export type Property = {
  /** 盤面の中で重複しない ID。 */
  id: PropertyId;
  name: string;
  /** 種別。 */
  industry: Industry;
  /** 分類タグ(一覧にあるもの、重複なし)。テスト用の小さな盤面では省ける。 */
  tags?: PropertyTag[];
  /** 知名度。データに持つが、画面には出さない。テスト用の小さな盤面では省ける。 */
  fame?: Fame;
  /** 定価(円)。10万円単位。 */
  price: number;
  /**
   * 収益率(%、MIN_RATE_PERCENT 以上の整数)。決算の収益は、価格にこれを掛けた額。
   * 0 なら収益はなく、マイナスなら決算で持ち主の所持金が減る。
   */
  ratePercent: number;
  description: string;
};

/** クイズの題材の区分: 首都、特産品・産業、名所、近くの山脈・河川・海、歴史。 */
export const QUIZ_TOPICS = ['capital', 'industry', 'landmark', 'nature', 'history'] as const;
export type QuizTopic = (typeof QUIZ_TOPICS)[number];

/** 1つのクイズに並べる選択肢の数。 */
export const QUIZ_CHOICES = 4;

/** クイズ: 駅ごとに手書きで用意する4択の出題。 */
export type Quiz = {
  question: string;
  /** 選択肢。ちょうど4つで、どれも違う文。 */
  choices: string[];
  /** 正解の選択肢の番号(0始まり)。正解はちょうど1つ。 */
  answer: number;
  topic: QuizTopic;
};

/** 駅の都市の解説。駅に初めて止まったときに表示する。 */
export type StationInfo = {
  /** 人口(人)。人口規模の目安として、おおまかな値を書く。 */
  population: number;
  /** 一言の解説。 */
  description: string;
  /** 歴史上の出来事。 */
  history: string;
};

/** 駅: 実在の都市に対応するマス。 */
export type StationSquare = {
  id: SquareId;
  kind: 'station';
  lat: number;
  lon: number;
  /** 地名表記はカタカナと英語名を併記する。 */
  nameKana: string;
  nameEn: string;
  /** 所属国の国コード(countries.ts の一覧にあるもの)。テスト用の小さな盤面では省ける。 */
  country?: CountryCode;
  /** 港のある駅。航路は港のある駅どうしをつなぐ。 */
  port?: true;
  /** 駅を置く格子点。lat・lon は実際の位置のまま。地図に描かないテスト用の小さな盤面では省ける。 */
  gridPoint?: GridPoint;
  /** 小さな島(格子点が陸にない島)の駅。格子点が海にあってよく、島の絵は大きくせず、実際の大きさのまま描く。 */
  island?: true;
  properties: Property[];
  /**
   * カード売り場のある駅。売り場のない駅では省く。
   * 品ぞろえは、止まるたびに、売り場での価格(CardDefinition.price)があるカードから抽選する。
   */
  cardShop?: true;
  /** 都市の解説。テスト用の小さな盤面では省ける。 */
  info?: StationInfo;
  /** その駅のクイズ(あれば3問)。クイズの作り直しまで、新しい駅では省く。省くか空なら、出題しない。 */
  quizzes?: Quiz[];
};

/** プラスマス / マイナスマス / カードマス。 */
export type PlainSquare = {
  id: SquareId;
  kind: 'plus' | 'minus' | 'card';
  lat: number;
  lon: number;
  /** マスを置く格子点。地図に描かないテスト用の小さな盤面では省ける。 */
  gridPoint?: GridPoint;
  /** 海峡を鉄道のトンネルや橋で渡る所のマス。陸の路線のマスでも、格子点が海にあってよい。 */
  crossing?: true;
};

export type Square = StationSquare | PlainSquare;

/**
 * 路線または航路: 隣り合う2つのマスをつなぐ。向きはない。
 * sea なら航路(海を越えて港どうしをつなぐ経路)の一部で、そうでなければ路線(鉄道の経路)の一部。進み方はどちらも同じ。
 */
export type Link = { a: SquareId; b: SquareId; sea?: true };

/** 月。1年は4月に始まり、3月に終わる。 */
export type Month = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export const MONTHS: readonly Month[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/**
 * 金額の最小単位(円)。ゲームを通じて、金額は10万円単位にそろえる。
 * 盤面データの金額は10万円単位で書き、計算で出る金額(年数の補正、売却の半額、決算の収益)は10万円未満を四捨五入する。
 */
export const MONEY_UNIT = 100_000;

/** 1万円。盤面データの金額を、万円で書くときに使う。 */
export const MAN = 10_000;

/** 止まると所持金が増減するマスの種類(プラスマス・マイナスマス)。 */
export type AmountSquareKind = 'plus' | 'minus';

/** 月ごとの金額の候補(円、10万円単位で10万円以上)。止まるたびに、その月の候補から1つを抽選する。 */
export type MonthlyAmounts = Record<Month, number[]>;

/**
 * プラスマス・マイナスマスの金額の当たり(boost)。決まった月・年数のうちに止まると、低い確率で金額が何倍かになる。
 */
export type AmountBoost = {
  /** 当たりのある月。 */
  months: Month[];
  /** 当たりのある最後の年(この年を含む)。 */
  untilYear: number;
  /** 止まったときに当たる確率(0〜1)。 */
  chance: number;
  /** 当たったときの倍率の候補(2以上の整数)。同じ確率で1つを抽選する。 */
  factors: number[];
};

/** プラスマス・マイナスマスの金額の決め方。遊びながら調整する数値。 */
export type SquareAmounts = {
  plus: MonthlyAmounts;
  minus: MonthlyAmounts;
  /** 年数の補正値が1年ごとに上がる幅。補正値は1年目が 1 で、毎年3月の終わりにこの幅だけ上がる。 */
  yearlyGrowth: number;
  /** 金額の当たり。ない種類のマスは当たらない。 */
  boosts?: Partial<Record<AmountSquareKind, AmountBoost>>;
};

export type CardId = string;

/**
 * カードの効果が及ぶ社長。self は使った社長、one は使った社長が選んだほかの社長1人、
 * others は使った社長以外の全員、all は全員。
 */
export type CardTarget = 'self' | 'one' | 'others' | 'all';

/**
 * カードの効果。kind ごとの処理は、エンジンの効果の表(engine/cards.ts)に登録する。
 * - dice: サイコロを dice 個振って、合計の数だけ進む。
 * - steps: steps マスちょうど進む。
 * - warp: target の社長が、それぞれランダムな駅へ移動する。
 * - charter: 使った社長が、目的地から range マス以内のランダムなマスへ移動する。
 * - rest: target の社長を、months の範囲から抽選した月数だけ休みにする。月数は対象の全員で同じ。
 * - slow: 選んだ社長1人のサイコロの目を、months か月の間、1〜maxFace にする。
 * - clearDebt: 使った社長の借金を帳消しにする。借金がないときは使えない。
 * - passKobold: 使った社長に付いているコボルトを、選んだ社長1人に移す。付いていないときは使えない。
 *   failChance(0以上1未満)があれば、その確率で失敗して何も起きない(カードはなくなる)。
 * - discount: 今いる駅の物件を買う段階になり、持ち主のいない物件を percentOff(%)引きで買える。
 *   limit は買える件数の上限で、省くと何件でも買える。持ち主のいない物件のある駅にいるときだけ使える。
 */
export type CardEffect =
  | { kind: 'dice'; dice: number }
  | { kind: 'steps'; steps: number }
  | { kind: 'warp'; target: CardTarget }
  | { kind: 'charter'; range: number }
  | { kind: 'rest'; target: 'one' | 'others'; months: { min: number; max: number } }
  | { kind: 'slow'; months: number; maxFace: number }
  | { kind: 'clearDebt' }
  | { kind: 'passKobold'; failChance?: number }
  | { kind: 'discount'; percentOff: number; limit?: number };

/** カードの定義。遊びながら調整する数値(出やすさ、使える回数)を含む。 */
export type CardDefinition = {
  /** 盤面の中で重複しない ID。 */
  id: CardId;
  name: string;
  /** 手札の画面に出す、効果の説明。 */
  description: string;
  effect: CardEffect;
  /**
   * 定期券の使える回数の範囲(1以上の整数)。入手するたびに、この範囲から抽選する。
   * ないカード(きっぷなど)は、1回で使い切る。
   */
  uses?: { min: number; max: number };
  /** カードマスでの出やすさ(0以上)。全カードの合計に対する割合で出る。0 のカードは出ない。 */
  weight: number;
  /**
   * カード売り場での1年目の価格(円、10万円単位)。ダイヤ改正のたびに、売り場ではこの2倍・4倍…になる。
   * ないカードは、売り場に置けない(カードマスでだけ手に入る)。
   */
  price?: number;
};

/**
 * コボルトの悪さの効果。kind ごとの処理は、エンジンの悪さの表(engine/kobold.ts)に登録する。
 * - sellProperty: 所有物件を1件抽選して、定価の半額で売る。物件がなければ起きない。
 * - takeMoney: 所持金のうち、percents から抽選した割合(%)を持ち出す。所持金が 0 以下なら起きない。
 * - discardCard: 手札を1枚抽選して捨てる。手札がなければ起きない。
 * - nothing: 何もしない。
 * - findMoney: amounts から抽選した金額(円)を拾ってくる。
 */
export type MischiefEffect =
  | { kind: 'sellProperty' }
  | { kind: 'takeMoney'; percents: number[] }
  | { kind: 'discardCard' }
  | { kind: 'nothing' }
  | { kind: 'findMoney'; amounts: number[] };

/** コボルトの悪さの定義。weight は出やすさ(0以上)で、そのとき起こせる悪さの合計に対する割合で出る。 */
export type MischiefDefinition = { effect: MischiefEffect; weight: number };

/** コボルトの決め方。遊びながら調整する数値。mischiefs が空の盤面では、悪さは起きない。 */
export type KoboldSettings = { mischiefs: MischiefDefinition[] };

/**
 * 駅間: 2つの駅(from と to)を、ほかの駅を通らずに結ぶ道。途中の分岐点では区切らない(sectionSquares)。
 * ランダムイベントで通れなくなる。
 */
export type Section = { from: SquareId; to: SquareId };

/**
 * ランダムイベントの効果で、金額が動く物件。
 * stations の駅の物件(industry があれば、その種別のものだけ)か、properties に挙げた物件。
 */
export type EventPropertyTarget =
  | { stations: SquareId[]; industry?: Industry }
  | { properties: PropertyId[] };

/**
 * ランダムイベントの効果。kind ごとの処理は、エンジンのイベントの表(engine/events.ts)に登録する。
 * - closeSections: sections の区間が、その月の終わりまで通れない。
 * - ownersPay: target の物件の持ち主が、持っている対象の物件の定価の合計の percent(%)を払う。
 * - ownersEarn: target の物件の持ち主が、持っている対象の物件の定価の合計の percent(%)を受け取る。
 * 金額には年数の補正値を掛けず、社長ごとに10万円未満を四捨五入する。
 */
export type RandomEventEffect =
  | { kind: 'closeSections'; sections: Section[] }
  | { kind: 'ownersPay'; target: EventPropertyTarget; percent: number }
  | { kind: 'ownersEarn'; target: EventPropertyTarget; percent: number };

/**
 * ランダムイベントの定義。months の月の初めに、chance(0〜1)の確率で起きる。
 * 1か月に起きるのは1つまでで、表の上のものから順に抽選し、当たったところで止める。
 */
export type RandomEventDefinition = {
  /** 盤面の中で重複しない ID。 */
  id: string;
  name: string;
  /** 起きたときに出す、何が起きたかの説明。 */
  description: string;
  /** 学べる内容: 地理・気候上の理由。 */
  lesson: string;
  months: Month[];
  chance: number;
  effect: RandomEventEffect;
};

/** 盤面: マスを頂点、路線を辺とするグラフ。 */
export type Board = {
  startStationId: SquareId;
  squares: Square[];
  links: Link[];
  squareAmounts: SquareAmounts;
  /** カードの定義。カードマスがある盤面では、出やすさが 0 より大きいカードが1つ以上いる。 */
  cards: CardDefinition[];
  kobold: KoboldSettings;
  /** ランダムイベントの定義。省くか空なら、イベントは起きず、抽選で乱数も使わない。 */
  events?: RandomEventDefinition[];
};

/** 盤面ごとに1度だけ作る、マスごとの隣のマスの一覧。盤面は作ったあとに書き換えない前提。 */
const neighborTables = new WeakMap<Board, Map<SquareId, SquareId[]>>();

function neighborTableOf(board: Board): Map<SquareId, SquareId[]> {
  const known = neighborTables.get(board);
  if (known) return known;
  const table = new Map<SquareId, SquareId[]>();
  const add = (from: SquareId, to: SquareId): void => {
    const list = table.get(from);
    if (list) list.push(to);
    else table.set(from, [to]);
  };
  for (const link of board.links) {
    add(link.a, link.b);
    if (link.a !== link.b) add(link.b, link.a);
  }
  neighborTables.set(board, table);
  return table;
}

/** あるマスと路線でつながっているマスの一覧(路線の並び順)。返した配列は書き換えないこと。 */
export function neighborsOf(board: Board, id: SquareId): readonly SquareId[] {
  return neighborTableOf(board).get(id) ?? [];
}

/**
 * 駅間の途中のマス(from の側から順に)。駅どうしが直接つながる駅間なら空。
 * 駅間は途中の分岐点で区切らないので、from から駅以外のマスだけをたどって to に着く、いちばん短い道のマスを返す
 * (同じ長さの道が2つあれば、路線の並び順で先にたどれるほう)。そういう道がなければ undefined。
 */
export function sectionSquares(board: Board, section: Section): SquareId[] | undefined {
  const { from, to } = section;
  const kinds = new Map(board.squares.map((s) => [s.id, s.kind]));
  const kindOf = (id: SquareId) => kinds.get(id);
  if (kindOf(from) !== 'station' || kindOf(to) !== 'station' || from === to) return undefined;
  // from から、駅以外のマスだけを通る幅優先の探索。cameFrom は、たどってきた1つ前のマス。
  const cameFrom = new Map<SquareId, SquareId>([[from, from]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const id = queue[head]!;
    for (const next of neighborsOf(board, id)) {
      if (cameFrom.has(next)) continue;
      cameFrom.set(next, id);
      if (next === to) {
        const squares: SquareId[] = [];
        for (let at = id; at !== from; at = cameFrom.get(at)!) squares.unshift(at);
        return squares;
      }
      const kind = kindOf(next);
      if (kind !== undefined && kind !== 'station') queue.push(next);
    }
  }
  return undefined;
}

/** マス `from` から、路線をたどって range マス以内にあるマス(from 自身を含む)。盤面のマスの順に並ぶ。 */
export function squaresWithin(board: Board, from: SquareId, range: number): SquareId[] {
  const distances = new Map<SquareId, number>([[from, 0]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const id = queue[head]!;
    const distance = distances.get(id)!;
    if (distance >= range) continue;
    for (const next of neighborsOf(board, id)) {
      if (distances.has(next)) continue;
      distances.set(next, distance + 1);
      queue.push(next);
    }
  }
  return board.squares.filter((s) => distances.has(s.id)).map((s) => s.id);
}
