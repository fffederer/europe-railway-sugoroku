import { describe, expect, it } from 'vitest';
import type { ColorKey } from '../../src/board/design-metrics';
import { colorSections } from './colors';
import { createRng } from './rng';

const distinct = (colors: ColorKey[]) => new Set(colors).size;

/** 色マスの数が 1〜7 の区間を、たくさん並べたもの。 */
const lengths = Array.from({ length: 700 }, (_, i) => (i % 7) + 1);

describe('色の置き方(設計ルール4-6)', () => {
  const sections = colorSections(lengths, createRng(1));

  it('区間ごとに、色マスの数だけ色を決める', () => {
    expect(sections.map((s) => s.length)).toEqual(lengths);
  });

  it('色マス1個の区間は1色、2個の区間は1色か2色、3個の区間は3色にしない', () => {
    sections.forEach((colors, i) => {
      if (lengths[i] === 1) expect(distinct(colors)).toBe(1);
      if (lengths[i]! <= 3) expect(distinct(colors)).toBeLessThanOrEqual(2);
    });
  });

  it('区間の中の色の数は、4-3の表のおおよその割合になる', () => {
    const shareOf = (n: number, k: number) => {
      const group = sections.filter((_, i) => lengths[i] === n);
      return group.filter((c) => distinct(c) === k).length / group.length;
    };
    // 2個: 1色 55〜70%、3個: 1色 40〜50%、7個以上: 1色 0%(試行の揺れの分だけ緩める)。
    expect(shareOf(2, 1)).toBeGreaterThan(0.45);
    expect(shareOf(2, 1)).toBeLessThan(0.8);
    expect(shareOf(3, 1)).toBeGreaterThan(0.3);
    expect(shareOf(3, 1)).toBeLessThan(0.6);
    expect(shareOf(7, 1)).toBe(0);
    expect(shareOf(4, 3)).toBeGreaterThan(0.05);
  });

  it('最後に、色の割合を 青25%・赤35%・黄40% に合わせる', () => {
    const all = sections.flat();
    const share = (c: ColorKey) => all.filter((x) => x === c).length / all.length;
    expect(share('plus')).toBeCloseTo(0.25, 2);
    expect(share('minus')).toBeCloseTo(0.35, 2);
    expect(share('card')).toBeCloseTo(0.4, 2);
  });

  it('2色の区間が少ない小さな盤面でも、1色の区間の色を変えて割合を合わせる', () => {
    const short = [1, 1, 2, 1, 3, 1, 1, 2, 1, 1, 2, 1, 1, 1, 2];
    for (const seed of [1, 2, 3, 4, 5]) {
      const all = colorSections(short, createRng(seed)).flat();
      const count = (c: ColorKey) => all.filter((x) => x === c).length;
      // 21マス: 青 5.25・赤 7.35・黄 8.4 なので、それぞれ1マスの差まで。
      expect(Math.abs(count('plus') - 5.25)).toBeLessThan(1.5);
      expect(Math.abs(count('minus') - 7.35)).toBeLessThan(1.5);
      expect(Math.abs(count('card') - 8.4)).toBeLessThan(1.5);
    }
  });

  it('同じ色が続く確率は、どの色も 50〜65% のあたりになる', () => {
    const same: Record<ColorKey, [number, number]> = { plus: [0, 0], minus: [0, 0], card: [0, 0] };
    for (const colors of sections) {
      for (let i = 1; i < colors.length; i++) {
        for (const [a, b] of [
          [colors[i - 1]!, colors[i]!],
          [colors[i]!, colors[i - 1]!],
        ] as const) {
          same[a][1]++;
          if (a === b) same[a][0]++;
        }
      }
    }
    for (const [hit, total] of Object.values(same)) {
      expect(hit / total).toBeGreaterThan(0.45);
      expect(hit / total).toBeLessThan(0.7);
    }
  });

  it('手で書いた色の区間は、そのまま残し、割合を合わせるときにも変えない', () => {
    const fixed: (ColorKey[] | undefined)[] = lengths.map((_, i) => (i === 3 ? ['minus', 'minus', 'minus', 'minus'] : undefined));
    const result = colorSections(lengths, createRng(1), fixed);
    expect(result[3]).toEqual(['minus', 'minus', 'minus', 'minus']);
  });

  it('同じ種からは同じ色、違う種からは違う色になる', () => {
    expect(colorSections(lengths, createRng(1))).toEqual(sections);
    expect(colorSections(lengths, createRng(2))).not.toEqual(sections);
  });
});
