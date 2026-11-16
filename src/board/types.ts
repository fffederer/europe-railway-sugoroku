export type SquareId = string;
export type PropertyId = string;

/** 物件の業種(5区分)。 */
export const INDUSTRIES = ['food', 'manufacturing', 'commerce', 'tourism', 'culture'] as const;
export type Industry = (typeof INDUSTRIES)[number];

/** 物件: 駅に属し、社長が購入して所有できるもの。実在の特産品・産業・名所を題材にする。 */
export type Property = {
  /** 盤面の中で重複しない ID。 */
  id: PropertyId;
  name: string;
  industry: Industry;
  /** 定価(円)。10万円単位。 */
  price: number;
  /** 収益率(%、0 以上の整数)。決算の収益は、価格にこれを掛けた額。 */
  ratePercent: number;
  description: string;
  /** 解説の出典。 */
  source: string;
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
  properties: Property[];
};

/** プラスマス / マイナスマス / カードマス。 */
export type PlainSquare = {
  id: SquareId;
  kind: 'plus' | 'minus' | 'card';
  lat: number;
  lon: number;
};

export type Square = StationSquare | PlainSquare;

/** 路線: 隣り合う2つのマスをつなぐ。向きはない。 */
export type Link = { a: SquareId; b: SquareId };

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

/** 月ごとの金額の候補(円、10万円単位で10万円以上)。止まるたびに、その月の候補から1つを抽選する。 */
export type MonthlyAmounts = Record<Month, number[]>;

/** プラスマス・マイナスマスの金額の決め方。遊びながら調整する数値。 */
export type SquareAmounts = {
  plus: MonthlyAmounts;
  minus: MonthlyAmounts;
  /** 年数の補正値が1年ごとに上がる幅。補正値は1年目が 1 で、毎年3月の終わりにこの幅だけ上がる。 */
  yearlyGrowth: number;
};

export type CardId = string;

/**
 * カードの効果。kind ごとの処理は、エンジンの効果の表(engine/cards.ts)に登録する。
 * dice はサイコロを dice 個振って合計の数だけ進み、steps は steps マスちょうど進む。
 */
export type CardEffect = { kind: 'dice'; dice: number } | { kind: 'steps'; steps: number };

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
};

/** 盤面: マスを頂点、路線を辺とするグラフ。 */
export type Board = {
  startStationId: SquareId;
  squares: Square[];
  links: Link[];
  squareAmounts: SquareAmounts;
  /** カードの定義。カードマスがある盤面では、出やすさが 0 より大きいカードが1つ以上いる。 */
  cards: CardDefinition[];
};

/** あるマスと路線でつながっているマスの一覧。 */
export function neighborsOf(board: Board, id: SquareId): SquareId[] {
  const result: SquareId[] = [];
  for (const link of board.links) {
    if (link.a === id) result.push(link.b);
    else if (link.b === id) result.push(link.a);
  }
  return result;
}
