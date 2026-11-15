export type SquareId = string;

/** 駅: 実在の都市に対応するマス。 */
export type StationSquare = {
  id: SquareId;
  kind: 'station';
  lat: number;
  lon: number;
  /** 地名表記はカタカナと英語名を併記する。 */
  nameKana: string;
  nameEn: string;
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

/** 金額の最小単位(円)。画面は万円未満を表示しないので、増減する金額は万円単位にそろえる。 */
export const MONEY_UNIT = 10_000;

/** 月ごとの金額の候補(円、1万円以上)。止まるたびに、その月の候補から1つを抽選する。 */
export type MonthlyAmounts = Record<Month, number[]>;

/** プラスマス・マイナスマスの金額の決め方。遊びながら調整する数値。 */
export type SquareAmounts = {
  plus: MonthlyAmounts;
  minus: MonthlyAmounts;
  /** 年数の補正値が1年ごとに上がる幅。補正値は1年目が 1 で、毎年3月の終わりにこの幅だけ上がる。 */
  yearlyGrowth: number;
};

/** 盤面: マスを頂点、路線を辺とするグラフ。 */
export type Board = {
  startStationId: SquareId;
  squares: Square[];
  links: Link[];
  squareAmounts: SquareAmounts;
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
