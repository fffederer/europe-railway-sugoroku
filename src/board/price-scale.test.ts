import { describe, expect, it } from 'vitest';
import { PRICE_SCALES, repriceRows, scaledPrice } from './price-scale';
import type { PropertyRow } from './property-table';
import { floorToPriceStep, isPriceStep } from './property-rules';

const MAN = 10_000;
const OKU = 10_000 * MAN;
const TOP = 5000 * OKU;

const { visitors, revenue } = PRICE_SCALES;

describe('価格の刻みに切り捨てる', () => {
  it('刻みの値はそのまま、間の値は下の刻みに、10億以上は10億単位に切り捨てる', () => {
    expect(floorToPriceStep(8000 * MAN)).toBe(8000 * MAN);
    expect(floorToPriceStep(1.9 * OKU)).toBe(1 * OKU);
    expect(floorToPriceStep(9.9 * OKU)).toBe(8 * OKU);
    expect(floorToPriceStep(47 * OKU)).toBe(40 * OKU);
    expect(floorToPriceStep(1234 * OKU)).toBe(1230 * OKU);
  });

  it('1000万より安ければ1000万、5000億より高ければ5000億にする', () => {
    expect(floorToPriceStep(10 * MAN)).toBe(1000 * MAN);
    expect(floorToPriceStep(9000 * OKU)).toBe(TOP);
  });
});

describe('価格の換算表: 歴史のある名所(来訪者数と知名度)', () => {
  it('頂点の名所(来訪者数が頂点の値で知名度5)は5000億', () => {
    expect(scaledPrice({ kind: 'visitors', value: visitors.apex.value }, 5)).toBe(TOP);
  });

  it('頂点より来訪者が多くても5000億で頭打ち', () => {
    expect(scaledPrice({ kind: 'visitors', value: visitors.apex.value * 2 }, 5)).toBe(TOP);
  });

  it('来訪者数が少ないほど安く、価格はいつも刻みの値', () => {
    const prices = [1000, 300, 100, 30, 10, 3, 1, 0.1].map((value) => scaledPrice({ kind: 'visitors', value }, 5));
    for (const price of prices) expect(isPriceStep(price)).toBe(true);
    for (let i = 1; i < prices.length; i++) expect(prices[i]!).toBeLessThanOrEqual(prices[i - 1]!);
    expect(prices[0]!).toBeGreaterThan(prices.at(-1)!);
  });

  it('同じ来訪者数なら、知名度が低いほど安い(知名度の補正)', () => {
    const prices = ([5, 4, 3, 2, 1] as const).map((fame) => scaledPrice({ kind: 'visitors', value: 300 }, fame));
    for (let i = 1; i < prices.length; i++) expect(prices[i]!).toBeLessThan(prices[i - 1]!);
  });

  it('知名度5で頂点の半分の来訪者数なら、頂点の値を補正なしで比べた価格(切り捨て)になる', () => {
    const value = visitors.apex.value / 2;
    const expected = floorToPriceStep(TOP * 0.5 ** visitors.exponent);
    expect(scaledPrice({ kind: 'visitors', value }, 5)).toBe(expected);
  });
});

describe('価格の換算表: 企業(売上高)', () => {
  it('頂点の企業は5000億、頂点より大きくても5000億', () => {
    expect(scaledPrice({ kind: 'revenue', value: revenue.apex.value }, 5)).toBe(TOP);
    expect(scaledPrice({ kind: 'revenue', value: revenue.apex.value * 3 }, 3)).toBe(TOP);
  });

  it('売上高が小さいほど安く、知名度では変わらない', () => {
    const big = scaledPrice({ kind: 'revenue', value: 300 }, 5);
    const small = scaledPrice({ kind: 'revenue', value: 3 }, 5);
    expect(small).toBeLessThan(big);
    expect(scaledPrice({ kind: 'revenue', value: 300 }, 2)).toBe(big);
  });

  it('売上高の比に指数を掛けて縮める(大企業と中小企業の差を詰める)', () => {
    const value = revenue.apex.value / 100;
    expect(scaledPrice({ kind: 'revenue', value }, 5)).toBe(floorToPriceStep(TOP * 0.01 ** revenue.exponent));
  });
});

const row = (overrides: Partial<PropertyRow> = {}): PropertyRow => ({
  station: 'rome',
  name: 'コロッセオ',
  industry: 'tourism',
  tags: [],
  fame: 5,
  price: 1000 * MAN,
  ratePercent: 3,
  count: 1,
  description: '古代ローマの円形闘技場。',
  ...overrides,
});

describe('換算表から価格を一括で計算し直す', () => {
  it('根拠のある行だけ価格を換算表の値にし、変えた行を返す。根拠のない行と行の順はそのまま', () => {
    const rows = [
      row({ basis: { kind: 'visitors', value: visitors.apex.value } }),
      row({ name: 'ジェラートの店', industry: 'food', price: 1000 * MAN, ratePercent: 80 }),
      row({ name: '換算表どおりの会社', industry: 'manufacturing', price: TOP, basis: { kind: 'revenue', value: revenue.apex.value } }),
    ];
    const result = repriceRows(rows);
    expect(result.rows.map((r) => r.price)).toEqual([TOP, 1000 * MAN, TOP]);
    expect(result.changes).toEqual([{ station: 'rome', name: 'コロッセオ', from: 1000 * MAN, to: TOP }]);
    expect(rows[0]!.price).toBe(1000 * MAN);
  });
});
