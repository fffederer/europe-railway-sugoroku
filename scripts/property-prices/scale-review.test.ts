import { describe, expect, it } from 'vitest';
import { PRICE_SCALES } from '../../src/board/price-scale';
import { bundledInfoOf } from '../../src/board/station-info';
import { SCALE_SAMPLES } from './samples';
import { formatScaleReview } from './scale-review';

describe('価格の換算表の代表の物件', () => {
  it('20〜30件で、名所と企業の両方があり、どの駅も盤面にある', () => {
    expect(SCALE_SAMPLES.length).toBeGreaterThanOrEqual(20);
    expect(SCALE_SAMPLES.length).toBeLessThanOrEqual(30);
    expect(new Set(SCALE_SAMPLES.map((s) => s.basis.kind))).toEqual(new Set(['visitors', 'revenue']));
    for (const sample of SCALE_SAMPLES) expect(bundledInfoOf(sample.station).info, sample.station).toBeDefined();
  });

  it('頂点の物件は代表に入っていて、一覧の先頭(5000億)に並ぶ', () => {
    const review = formatScaleReview(SCALE_SAMPLES);
    const rows = review.split('\n').filter((line) => line.startsWith('| 5000億 |'));
    expect(rows.map((line) => line.split(' | ')[1])).toEqual(
      expect.arrayContaining([PRICE_SCALES.visitors.apex.name, PRICE_SCALES.revenue.apex.name]),
    );
  });
});
