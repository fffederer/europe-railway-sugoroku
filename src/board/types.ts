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

/** 盤面: マスを頂点、路線を辺とするグラフ。 */
export type Board = {
  startStationId: SquareId;
  squares: Square[];
  links: Link[];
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
