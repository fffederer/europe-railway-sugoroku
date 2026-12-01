import { describe, expect, it } from 'vitest';
import { PRICE_STEPS, RATE_STEPS, isPriceStep, isRateStep, propertyRuleProblems, propertyWarnings } from './property-rules';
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

describe('目安から外れた値への警告', () => {
  const columns = (r: PropertyRow) => propertyWarnings(r).map((w) => w.column);

  it('目安どおりの物件には、警告を出さない', () => {
    expect(propertyWarnings(row())).toEqual([]);
  });

  it('1000万の店で収益率5%なら、収益率に警告を出す', () => {
    const warnings = propertyWarnings(row({ ratePercent: 5 }));
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({ column: '収益率(%)' });
    expect(warnings[0]!.message).toContain('50');
  });

  it('文化の施設で収益率10%なら、収益率に警告を出す', () => {
    expect(columns(row({ industry: 'culture', price: 5 * OKU, ratePercent: 10 }))).toEqual(['収益率(%)']);
    expect(columns(row({ industry: 'culture', price: 5 * OKU, ratePercent: 2 }))).toEqual([]);
  });

  it('1000万で150%以上は、話題性のある珍しい名物だけなので警告を出す', () => {
    expect(columns(row({ ratePercent: 100 }))).toEqual([]);
    expect(columns(row({ ratePercent: 150 }))).toEqual(['収益率(%)']);
  });

  it('3000万〜1億で15%以上は、店(50〜100%)か4件以上の同一物件でなければ警告を出す', () => {
    const farm = { industry: 'agriculture' as const, price: 8000 * MAN };
    expect(columns(row({ ...farm, ratePercent: 10 }))).toEqual([]);
    expect(columns(row({ ...farm, ratePercent: 20 }))).toEqual(['収益率(%)']);
    expect(columns(row({ ...farm, ratePercent: 20, count: 4 }))).toEqual([]);
    expect(columns(row({ price: 3000 * MAN, ratePercent: 80 }))).toEqual([]);
  });

  it('2億〜10億は15%以上(観光は10%以上)、20億以上は10%以上に警告を出す', () => {
    expect(columns(row({ industry: 'manufacturing', price: 5 * OKU, ratePercent: 10 }))).toEqual([]);
    expect(columns(row({ industry: 'manufacturing', price: 5 * OKU, ratePercent: 15 }))).toEqual(['収益率(%)']);
    expect(columns(row({ industry: 'tourism', price: 5 * OKU, ratePercent: 8 }))).toEqual([]);
    expect(columns(row({ industry: 'tourism', price: 5 * OKU, ratePercent: 10 }))).toEqual(['収益率(%)']);
    expect(columns(row({ industry: 'commerce', price: 200 * OKU, ratePercent: 5 }))).toEqual([]);
    expect(columns(row({ industry: 'commerce', price: 200 * OKU, ratePercent: 10 }))).toEqual(['収益率(%)']);
  });

  it('0%とマイナスの収益率は演出なので、目安の警告を出さない', () => {
    expect(columns(row({ ratePercent: 0 }))).toEqual([]);
    expect(columns(row({ industry: 'commerce', price: 200 * OKU, ratePercent: -30 }))).toEqual([]);
  });

  it('食品で1億を超える価格と、100億以上の同一物件には、価格・件数に警告を出す', () => {
    expect(columns(row({ price: OKU, ratePercent: 5 }))).toEqual([]);
    expect(columns(row({ price: 2 * OKU, ratePercent: 5 }))).toEqual(['価格(万円)']);
    expect(columns(row({ industry: 'tourism', price: 80 * OKU, ratePercent: 3, count: 2 }))).toEqual([]);
    expect(columns(row({ industry: 'tourism', price: 100 * OKU, ratePercent: 3, count: 2 }))).toEqual(['件数']);
  });
});

describe('入力の候補にする刻みと段の一覧', () => {
  it('価格は1000万から5000億まで、収益率は −50% から 300% まで、どれも刻み・段の値で、安い(低い)順に並ぶ', () => {
    expect(PRICE_STEPS.slice(0, 10)).toEqual([1000, 3000, 5000, 8000, 10000, 20000, 30000, 50000, 80000, 100000].map((man) => man * MAN));
    expect(PRICE_STEPS.at(-1)).toBe(5000 * OKU);
    expect(PRICE_STEPS.every(isPriceStep)).toBe(true);
    expect(RATE_STEPS.slice(0, 7)).toEqual([-50, -40, -30, -20, -10, 0, 1]);
    expect(RATE_STEPS.at(-1)).toBe(300);
    expect(RATE_STEPS.every(isRateStep)).toBe(true);
    for (const steps of [PRICE_STEPS, RATE_STEPS]) expect([...steps].sort((a, b) => a - b)).toEqual(steps);
  });
});

describe('目安の警告: 同一物件と店の例外', () => {
  const columns = (r: PropertyRow) => propertyWarnings(r).map((w) => w.column);

  it('2億〜10億でも、4件以上の同一物件(漁・市場など)は50%まで警告を出さない', () => {
    const fishery = { industry: 'fishery' as const, price: 3 * OKU };
    expect(columns(row({ ...fishery, ratePercent: 20, count: 4 }))).toEqual([]);
    expect(columns(row({ ...fishery, ratePercent: 50, count: 4 }))).toEqual([]);
    expect(columns(row({ ...fishery, ratePercent: 60, count: 4 }))).toEqual(['収益率(%)']);
    expect(columns(row({ ...fishery, ratePercent: 20, count: 3 }))).toEqual(['収益率(%)']);
  });

  it('3000万〜1億の50〜100%は、店(食品・商業)だけに認める', () => {
    expect(columns(row({ industry: 'commerce', price: 5000 * MAN, ratePercent: 80 }))).toEqual([]);
    expect(columns(row({ industry: 'manufacturing', price: 5000 * MAN, ratePercent: 80 }))).toEqual(['収益率(%)']);
  });
});

describe('目安の警告: 1億は「3000万〜1億」の帯', () => {
  it('1億の店(食品・商業)の80%は警告を出さず、1億の製造の15%は「3000万〜1億」の目安で警告を出す', () => {
    expect(propertyWarnings(row({ industry: 'commerce', price: OKU, ratePercent: 80 }))).toEqual([]);
    const [warning] = propertyWarnings(row({ industry: 'manufacturing', price: OKU, ratePercent: 15 }));
    expect(warning?.message).toContain('3000万〜1億');
  });
});
