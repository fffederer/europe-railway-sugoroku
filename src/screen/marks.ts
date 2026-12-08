import { CAPITAL_STATION_IDS } from '../board/countries';
import type { StationSquare } from '../board/types';
import type { Point } from './board-layout';
import { MAX_ZOOM } from './camera';
import type { Rect } from './natural-labels';

/**
 * 画面の上で同じ大きさに描く駅名。at は駅の地図の上の位置。
 * box は駅から見た駅名の範囲(画面の上の長さで、倍率によらない)。
 * priority は、重なったときにどちらを残すか(大きいほうを残す)。
 */
export type MapLabel = { at: Point; box: Rect; priority: number };

/** 首都の優先度に足す値。どの駅の物件の合計額よりも大きい。 */
const CAPITAL_PRIORITY = 1e15;

/** 駅名どうしが重なるときに残す優先度。首都を最も優先し、ほかは物件の合計額が大きい(大都市の)駅ほど優先する。 */
export function stationPriority(station: StationSquare): number {
  const total = station.properties.reduce((sum, property) => sum + property.price, 0);
  return total + (CAPITAL_STATION_IDS.has(station.id) ? CAPITAL_PRIORITY : 0);
}

/**
 * それぞれの駅名を描く、いちばん小さい倍率。それより縮小したら、優先度の高い駅名に重なるので省く。
 * 縮小するほど省く駅名が増える(いちど省いた駅名が、さらに縮小して現れることはない)。
 * いちばん拡大した倍率では、重なっていてもすべて描く。lowest より縮小したときの重なりは考えない。
 */
export function labelMinZooms(labels: readonly MapLabel[], lowest: number): number[] {
  const minZooms = labels.map(() => 0);
  const order = labels.map((_, i) => i).sort((i, j) => labels[j]!.priority - labels[i]!.priority || i - j);
  order.forEach((i, rank) => {
    for (const j of order.slice(0, rank)) {
      const overlap = overlappingZooms(labels[i]!, labels[j]!);
      const from = Math.max(overlap.from, minZooms[j]!, lowest);
      const to = Math.min(overlap.to, MAX_ZOOM);
      if (from < to) minZooms[i] = Math.max(minZooms[i]!, to);
    }
  });
  return minZooms;
}

/** 2つの駅名が重なる倍率の範囲(from < to でなければ、どの倍率でも重ならない)。 */
function overlappingZooms(a: MapLabel, b: MapLabel): { from: number; to: number } {
  const x = overlappingZoomsOnAxis(b.at.x - a.at.x, a.box.left, a.box.width, b.box.left, b.box.width);
  const y = overlappingZoomsOnAxis(b.at.y - a.at.y, a.box.top, a.box.height, b.box.top, b.box.height);
  return { from: Math.max(x.from, y.from), to: Math.min(x.to, y.to) };
}

/** 1つの軸で重なる倍率の範囲。distance は、駅どうしの地図の上の隔たり(b − a)。画面の上では、倍率を掛けた隔たりになる。 */
function overlappingZoomsOnAxis(
  distance: number,
  startA: number,
  lengthA: number,
  startB: number,
  lengthB: number,
): { from: number; to: number } {
  // 画面の上の隔たりが low と high の間なら重なる。
  const low = startA - startB - lengthB;
  const high = startA + lengthA - startB;
  if (distance === 0) return low < 0 && high > 0 ? { from: 0, to: Infinity } : { from: 0, to: 0 };
  return distance > 0
    ? { from: low / distance, to: high / distance }
    : { from: high / distance, to: low / distance };
}
