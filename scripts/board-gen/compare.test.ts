import { describe, expect, it } from 'vitest';
import type { DesignCheckRow } from '../../src/board/design-check';
import { formatDesignComparison } from './compare';

const row = (section: string, item: string, shown: string, target: string, ok: boolean | undefined): DesignCheckRow => ({
  section,
  item,
  value: 0,
  shown,
  target,
  ok,
});

describe('設計ルールの数値の比較表', () => {
  it('項目ごとに、目標値と盤面ごとの値を横に並べ、外れた値に印を付ける', () => {
    const text = formatDesignComparison([
      { title: '全体', rows: [row('1', '駅の数', '400', '約400', undefined), row('5-1', 'ループの数', '16.2', '8〜10', false)] },
      { title: '西', rows: [row('5-1', 'ループの数', '9.0', '8〜10', true), row('7', '危ない駅', '3%', '5%以上', false)] },
    ]);
    expect(text).toContain('| 章 | 項目 | 目標値 | 全体 | 西 |');
    expect(text).toContain('| 目標値から外れた項目 |  |  | 1 / 1 | 1 / 2 |');
    expect(text).toContain('| 1 | 駅の数 | 約400 | 400 |  |');
    expect(text).toContain('| 5-1 | ループの数 | 8〜10 | **16.2 ✗** | 9.0 |');
    // 先の盤面にない項目は、あとに並べる。
    expect(text.indexOf('ループの数')).toBeLessThan(text.indexOf('危ない駅'));
    expect(text).toContain('| 7 | 危ない駅 | 5%以上 |  | **3% ✗** |');
  });
});
