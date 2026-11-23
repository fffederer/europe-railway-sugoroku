import { describe, expect, it } from 'vitest';
import { enlargedIsland } from './island';

/** 中心 (cx, cy)、一辺 2·half の正方形の島。 */
const squareIsland = (cx: number, cy: number, half: number) => [
  { x: cx - half, y: cy - half },
  { x: cx + half, y: cy - half },
  { x: cx + half, y: cy + half },
  { x: cx - half, y: cy + half },
];

describe('小さな島を大きく描く', () => {
  it('駅の格子点が島の外にあるときは、島の中心から、格子点が余白をとって島に入る最小の倍率まで大きくする', () => {
    // 半幅 10 の島の中心から右へ 20 の格子点に、余白 2 をとるには、半幅が 22 になる 2.2 倍が要る。
    const enlarged = enlargedIsland(squareIsland(100, 50, 10), { x: 120, y: 50 }, 2);
    expect(enlarged).not.toBeNull();
    expect(enlarged!.center.x).toBeCloseTo(100);
    expect(enlarged!.center.y).toBeCloseTo(50);
    expect(enlarged!.scale).toBeCloseTo(2.2, 2);
  });

  it('格子点がすでに島に余白をとって入っているなら、大きくしない', () => {
    expect(enlargedIsland(squareIsland(0, 0, 10), { x: 3, y: -2 }, 2)).toBeNull();
  });

  it('格子点が島の中でも、岸に近すぎるなら、余白がとれるまで大きくする', () => {
    // 中心から右へ 9 の点に余白 2 をとるには、半幅 11 になる 1.1 倍。
    const enlarged = enlargedIsland(squareIsland(0, 0, 10), { x: 9, y: 0 }, 2);
    expect(enlarged!.scale).toBeCloseTo(1.1, 2);
  });
});
