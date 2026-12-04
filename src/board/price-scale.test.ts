import { describe, expect, it } from 'vitest';
import { PRICE_SCALES, SITE_RANKS, repriceRows, scaledPrice, siteRankFactor, siteRankOf } from './price-scale';
import type { PropertyRow } from './property-table';
import { floorToPriceStep, isPriceStep } from './property-rules';

const MAN = 10_000;
const OKU = 10_000 * MAN;
const TOP = 5000 * OKU;

const { visitors, revenue } = PRICE_SCALES;

/** 名所の格が10になる言語版の数。 */
const RANK10 = visitors.rankThresholds.at(-1)!;

const site = (value: number, editions = RANK10) => ({ kind: 'visitors', value, editions }) as const;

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

describe('名所の格(言語版の数から10段階)', () => {
  it('言語版の数が区切りの値以上なら、その格になる。いちばん下は1、いちばん上は10', () => {
    expect(SITE_RANKS).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(visitors.rankThresholds).toHaveLength(9);
    expect(siteRankOf(0)).toBe(1);
    visitors.rankThresholds.forEach((threshold, i) => {
      expect(siteRankOf(threshold)).toBe(i + 2);
      expect(siteRankOf(threshold - 1)).toBe(i + 1);
    });
    expect(siteRankOf(10_000)).toBe(10);
  });

  it('格が1段下がるごとに、来訪者数に掛ける係数が一定の割合で下がる(1段の差は小さい)', () => {
    expect(siteRankFactor(10)).toBe(1);
    for (let rank = 2; rank <= 10; rank++) {
      expect(siteRankFactor(rank - 1) / siteRankFactor(rank)).toBeCloseTo(visitors.rankStep);
    }
    expect(visitors.rankStep).toBeGreaterThanOrEqual(0.85);
  });
});

describe('価格の換算表: 歴史のある名所(来訪者数と名所の格)', () => {
  it('頂点の名所(来訪者数が頂点の値で格10)は5000億、頂点より多くても5000億', () => {
    expect(scaledPrice(site(visitors.apex.value))).toBe(TOP);
    expect(scaledPrice(site(visitors.apex.value * 2))).toBe(TOP);
  });

  it('来訪者数が少ないほど安く、価格はいつも刻みの値', () => {
    const prices = [1000, 300, 100, 30, 10, 3, 1, 0.1].map((value) => scaledPrice(site(value)));
    for (const price of prices) expect(isPriceStep(price)).toBe(true);
    for (let i = 1; i < prices.length; i++) expect(prices[i]!).toBeLessThanOrEqual(prices[i - 1]!);
    expect(prices[0]!).toBeGreaterThan(prices.at(-1)!);
  });

  it('同じ来訪者数なら、名所の格が低いほど係数の分だけ安い', () => {
    const editions = visitors.rankThresholds[3]!; // 格5
    const value = visitors.apex.value / 2;
    expect(scaledPrice(site(value, editions))).toBe(floorToPriceStep(TOP * (0.5 * siteRankFactor(5)) ** visitors.exponent));
    expect(scaledPrice(site(value, editions))).toBeLessThan(scaledPrice(site(value)));
  });

  it('無料の名所は、来訪者数を半分にして換算する(頂点の2倍の無料の来訪者数で、頂点と同じ5000億)', () => {
    const free = (value: number, editions = RANK10) => ({ kind: 'freeVisitors', value, editions }) as const;
    expect(scaledPrice(free(visitors.apex.value * 2))).toBe(TOP);
    expect(scaledPrice(free(400, 50))).toBe(scaledPrice(site(200, 50)));
    expect(scaledPrice(free(400))).toBeLessThan(scaledPrice(site(400)));
  });
});

describe('価格の換算表: 企業(直近3年の平均売上高)', () => {
  it('頂点の企業は5000億、頂点より大きくても5000億', () => {
    expect(scaledPrice({ kind: 'revenue', value: revenue.apex.value })).toBe(TOP);
    expect(scaledPrice({ kind: 'revenue', value: revenue.apex.value * 3 })).toBe(TOP);
  });

  it('売上高の比に指数を掛けて縮める(大企業と中小企業の差を詰める)', () => {
    const value = revenue.apex.value / 100;
    expect(scaledPrice({ kind: 'revenue', value })).toBe(floorToPriceStep(TOP * 0.01 ** revenue.exponent));
    expect(scaledPrice({ kind: 'revenue', value: 3 })).toBeLessThan(scaledPrice({ kind: 'revenue', value: 300 }));
  });
});

const row = (overrides: Partial<PropertyRow> = {}): PropertyRow => ({
  station: 'paris',
  name: 'ルーヴル美術館',
  industry: 'culture',
  tags: [],
  fame: 5,
  price: 1000 * MAN,
  ratePercent: 1,
  count: 1,
  description: 'フランスの国立美術館。',
  ...overrides,
});

describe('換算表から価格を一括で計算し直す', () => {
  it('根拠のある行だけ価格を換算表の値にし、変えた行を返す。根拠のない行と行の順はそのまま', () => {
    const rows = [
      row({ basis: site(visitors.apex.value) }),
      row({ name: 'クロワッサンの店', industry: 'food', price: 1000 * MAN, ratePercent: 80 }),
      row({ name: '換算表どおりの会社', industry: 'manufacturing', price: TOP, basis: { kind: 'revenue', value: revenue.apex.value } }),
    ];
    const result = repriceRows(rows);
    expect(result.rows.map((r) => r.price)).toEqual([TOP, 1000 * MAN, TOP]);
    expect(result.changes).toEqual([{ station: 'paris', name: 'ルーヴル美術館', from: 1000 * MAN, to: TOP }]);
    expect(rows[0]!.price).toBe(1000 * MAN);
  });
});
