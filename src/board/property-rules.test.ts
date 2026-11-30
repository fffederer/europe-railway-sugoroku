import { describe, expect, it } from 'vitest';
import { isPriceStep, isRateStep, propertyRuleProblems } from './property-rules';
import type { PropertyRow } from './property-table';

const MAN = 10_000;
const OKU = 10_000 * MAN;

const row = (overrides: Partial<PropertyRow> = {}): PropertyRow => ({
  station: 'bordeaux',
  name: 'ワインの店',
  industry: 'food',
  tags: [],
  fame: 3,
  price: 1000 * MAN,
  ratePercent: 50,
  count: 1,
  description: '解説。',
  ...overrides,
});

describe('価格の刻み', () => {
  it('10億までは決まった値、10億以上は10億単位で、上限は5000億', () => {
    for (const ok of [1000 * MAN, 3000 * MAN, 5000 * MAN, 8000 * MAN, OKU, 2 * OKU, 3 * OKU, 5 * OKU, 8 * OKU, 10 * OKU, 40 * OKU, 1230 * OKU, 5000 * OKU]) {
      expect(isPriceStep(ok), String(ok)).toBe(true);
    }
    for (const ng of [100 * MAN, 2000 * MAN, 4 * OKU, 9 * OKU, 47 * OKU, 5010 * OKU, 0]) {
      expect(isPriceStep(ng), String(ng)).toBe(false);
    }
  });
});

describe('収益率の段', () => {
  it('決まった段の値か、0、−10%単位で −50% までのマイナス', () => {
    for (const ok of [1, 2, 3, 5, 8, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 150, 200, 300, 0, -10, -30, -50]) {
      expect(isRateStep(ok), String(ok)).toBe(true);
    }
    for (const ng of [4, 12, 45, 250, 400, -5, -60]) {
      expect(isRateStep(ng), String(ng)).toBe(false);
    }
  });
});

describe('表全体のルールの検査', () => {
  it('ルールを守った表には問題がない', () => {
    expect(propertyRuleProblems([row({ count: 3 }), row({ station: 'lyon', count: 4 }), row({ station: 'lyon' })])).toEqual([]);
  });

  it('刻みにない価格・段にない収益率の行を示す', () => {
    const problems = propertyRuleProblems([row({ price: 2000 * MAN, count: 3 }), row({ station: 'lyon', ratePercent: 12, count: 5 })]);
    expect(problems).toEqual([
      { kind: 'price', station: 'bordeaux', name: 'ワインの店' },
      { kind: 'rate', station: 'lyon', name: 'ワインの店' },
    ]);
  });

  it('同一物件を含めた件数が3・5・8のどれでもない駅を示す', () => {
    const problems = propertyRuleProblems([row({ count: 2 }), row({ count: 2 }), row({ station: 'lyon', count: 8 })]);
    expect(problems).toEqual([{ kind: 'count', station: 'bordeaux', actual: 4 }]);
  });

  it('0%とマイナスの物件が、件数を数えて全体で10件を超えると示す', () => {
    const ten = [row({ ratePercent: 0, count: 3 }), row({ ratePercent: -50, count: 5 }), row({ station: 'lyon', ratePercent: -10, count: 2 }), row({ station: 'lyon', count: 3 })];
    expect(propertyRuleProblems(ten)).toEqual([]);
    const eleven = ten.map((r, i) => (i === 3 ? { ...r, ratePercent: 0 } : r));
    expect(propertyRuleProblems(eleven).map((p) => p.kind)).toEqual(['nonPositiveRates']);
  });
});
