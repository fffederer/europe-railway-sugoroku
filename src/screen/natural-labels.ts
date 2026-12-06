import type { LatLon, NaturalFeature } from '../board/natural-features';
import type { Point } from './board-layout';

/** 地図上の長方形の範囲。 */
export type Rect = { left: number; top: number; width: number; height: number };

/** 自然地理の名称を置く位置と、名称の2行が占める範囲。 */
export type NaturalLabelPlacement = { at: Point; rect: Rect };

/**
 * 重なりの悪さ。マスに重なると駅やマスが読めなくなるので、ほかのどの重なりよりも避ける。
 * 先に置いた名称(駅名など)に重なるのは、線路をまたぐより避ける。
 */
const SQUARE_OVERLAP_COST = 1000;
const LABEL_OVERLAP_COST = 10;
const RAIL_OVERLAP_COST = 3;

/** 名称を置く位置をずらす候補(名称の中心から、地図の上の長さ)。近い順に試す。 */
const LABEL_SHIFTS: Point[] = [
  { x: 0, y: 0 },
  ...[34, 68, 110].flatMap((r) =>
    Array.from({ length: 8 }, (_, i) => ({
      x: Math.round(r * 1.4 * Math.cos((i * Math.PI) / 4)),
      y: Math.round(r * Math.sin((i * Math.PI) / 4)),
    })),
  ),
];

/**
 * 自然地理の名称(カタカナと英語名の2行)を置く位置。
 * 決めた位置の近くで、線路・マス・先に置いた名称(placed)に重ならない位置を選び、置いた範囲を placed に加える。
 * どこも重なるなら、いちばん重なりの悪さが小さい位置にする(マスに重ならないことを最も優先する)。
 * 投影できない位置の名称は置かず、null を返す。
 */
export function placeNaturalLabel(
  feature: NaturalFeature,
  project: (at: LatLon) => Point | null,
  rails: readonly (readonly [Point, Point])[],
  squares: readonly Point[],
  placed: Rect[],
): NaturalLabelPlacement | null {
  const base = project(feature.label);
  if (!base) return null;
  const big = feature.kind === 'sea';
  const width = Math.max(feature.nameKana.length * (big ? 18 : 15), feature.nameEn.length * 6.5) + 8;
  const height = big ? 38 : 34;
  const rectAt = (at: Point): Rect => ({ left: at.x - width / 2, top: at.y - (big ? 18 : 15), width, height });
  const inside = (r: Rect, p: Point, margin: number): boolean =>
    p.x > r.left - margin &&
    p.x < r.left + r.width + margin &&
    p.y > r.top - margin &&
    p.y < r.top + r.height + margin;
  const cost = (r: Rect): number => {
    let total = 0;
    for (const [a, b] of rails) {
      const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        if (inside(r, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, 3)) {
          total += RAIL_OVERLAP_COST;
          break;
        }
      }
    }
    total += squares.filter((p) => inside(r, p, 8)).length * SQUARE_OVERLAP_COST;
    total +=
      placed.filter(
        (o) =>
          o.left < r.left + r.width &&
          r.left < o.left + o.width &&
          o.top < r.top + r.height &&
          r.top < o.top + o.height,
      ).length * LABEL_OVERLAP_COST;
    return total;
  };
  let best = base;
  let bestCost = Infinity;
  for (const shift of LABEL_SHIFTS) {
    const at = { x: base.x + shift.x, y: base.y + shift.y };
    // 重なりが同じなら、もとの位置に近いほうを選ぶ。
    const c = cost(rectAt(at)) + Math.hypot(shift.x, shift.y) / 200;
    if (c < bestCost) {
      bestCost = c;
      best = at;
    }
  }
  const rect = rectAt(best);
  placed.push(rect);
  return { at: best, rect };
}
