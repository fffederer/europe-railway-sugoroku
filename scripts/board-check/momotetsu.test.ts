import { describe, expect, it } from 'vitest';
import { COLOR_COUNT_BINS, COLOR_KEYS, DICE_COUNTS, measureDesign, type ColorKey } from '../../src/board/design-metrics';
import { momotetsuGraph, readMomotetsuData } from './momotetsu';

// 設計ルールの数値の計算が、桃鉄2の分析(../momotetsu-map-analysis の stats_v2.py・extra_metrics.py・analyze.py)と
// 同じ定義になっているかを、東日本編・西日本編の盤面で確かめる。分析のリポジトリがない環境では飛ばす。
const COLOR_NAMES: Record<ColorKey, string> = { plus: '青', minus: '赤', card: '黄' };

describe.each([
  { area: 'east', name: '東日本編' },
  { area: 'west', name: '西日本編' },
])('桃鉄2($name)の盤面で、分析と同じ値になる', ({ area }) => {
  const board = readMomotetsuData(`board_${area}.json`);
  if (!board) {
    it.skip('分析のリポジトリがない', () => {});
    return;
  }
  const stats2 = JSON.parse(readMomotetsuData(`stats2_${area}.json`)!);
  const extra = JSON.parse(readMomotetsuData(`extra_${area}.json`)!);
  const analysis = JSON.parse(readMomotetsuData(`analysis_${area}.json`)!);
  const m = measureDesign(momotetsuGraph(board));
  const obs = (key: string): number => stats2.color_perm[key].obs;

  it('1章: マス種別の割合', () => {
    expect(m.stationShare).toBeCloseTo(analysis.kind_ratio['駅マス'], 4);
    for (const c of COLOR_KEYS) expect(m.colorShare[c]).toBeCloseTo(stats2.color_share[COLOR_NAMES[c]], 4);
  });

  it('3章: 区間の長さ', () => {
    const dist = analysis.segments.length_dist as Record<string, number>;
    expect(m.segmentLengths).toEqual(Object.fromEntries(Object.entries(dist).map(([k, v]) => [Number(k), v])));
    const long = Object.entries(dist)
      .filter(([k]) => Number(k) >= 6)
      .reduce((s, [, v]) => s + v, 0);
    expect(m.longSegments).toBe(long);
  });

  it('4-2: 色の遷移と同色隣接率', () => {
    for (const a of COLOR_KEYS) {
      for (const b of COLOR_KEYS) {
        expect(m.transition[a][b], `${a}→${b}`).toBeCloseTo(obs(`T.${COLOR_NAMES[a]}.${COLOR_NAMES[b]}`), 4);
      }
      expect(m.nextToStation[a]).toBeCloseTo(extra[`next_to_station_${COLOR_NAMES[a]}`].observed, 4);
    }
    expect(m.sameAdjacent).toBeCloseTo(obs('same'), 4);
    expect(m.sameAdjacent).toBeCloseTo(extra.same_color_adjacent.observed, 4);
  });

  it('4-3・4-4: 区間と駅間ルートの中の色の数', () => {
    for (const [unit, value] of [
      ['seg', m.segmentColors],
      ['route', m.routeColors],
    ] as const) {
      for (const bin of COLOR_COUNT_BINS) {
        expect(value[bin].n, `${unit}.${bin}`).toBe(obs(`${unit}.${bin}.n`));
        expect(value[bin].one, `${unit}.${bin}`).toBeCloseTo(obs(`${unit}.${bin}.one`), 4);
        expect(value[bin].three, `${unit}.${bin}`).toBeCloseTo(obs(`${unit}.${bin}.three`), 4);
        expect(value[bin].one + value[bin].two + value[bin].three).toBeCloseTo(1, 9);
      }
    }
    expect(m.segmentColors['2'].one).toBeCloseTo(extra.homog_len2.observed, 4);
  });

  it('5-1: 接続の本数とループの数', () => {
    const t = stats2.topology;
    expect(m.squares).toBe(t.squares);
    expect(m.links).toBe(t.edges);
    expect(m.edgesPerSquare).toBeCloseTo(t.edges_per_square, 4);
    expect(m.loops).toBe(t.loops);
    expect(m.loopsPer100).toBeCloseTo(t.loops_per_100, 2);
    expect(m.branchPer100).toBeCloseTo(t.branch_per_100, 2);
    for (const d of [1, 2, 3, 4] as const) expect(m.degreeShare[d]).toBeCloseTo(t.degree_share[d], 4);
  });

  it('5-2・5-3: 分岐点の間隔とループの大きさ', () => {
    for (const [k, v] of Object.entries(stats2.branch_gap.dist as Record<string, number>)) {
      expect(m.branchGap[k as keyof typeof m.branchGap], k).toBeCloseTo(v, 4);
    }
    for (const [k, v] of Object.entries(stats2.loop_size.dist as Record<string, number>)) {
      expect(m.loopSize[k as keyof typeof m.loopSize], k).toBeCloseTo(v, 4);
    }
    expect(m.loopSizeMedian).toBe(stats2.loop_size.median);
    expect(m.onLoopShare).toBeCloseTo(stats2.on_loop_share, 4);
  });

  it('5-4: 関節点と、1本切ると分かれる接続', () => {
    expect(m.articulationShare).toBeCloseTo(stats2.bridges.articulation_share, 4);
    expect(m.bridgeShare).toBeCloseTo(stats2.bridges.bridge_edge_share, 4);
  });

  it('5-5: サイコロ1回の移動で迫られる選択(分析は2万回の試行なので、その誤差の範囲で合う)', () => {
    for (const dice of DICE_COUNTS) {
      const expected = stats2.choices_per_move[dice];
      expect(Math.abs(m.choices[dice].meanChoices - expected.mean_choices), `${dice}個`).toBeLessThan(0.03);
      expect(Math.abs(m.choices[dice].noChoice - expected.no_choice), `${dice}個`).toBeLessThan(0.006);
    }
    const land = stats2.landing_options_1die;
    expect(m.landingOptions.median).toBe(land.median);
    expect(m.landingOptions.mean).toBeCloseTo(land.mean, 1);
  });

  it('5-6: 分岐点に置くマス', () => {
    const g = analysis.graph;
    const branches = Object.values(g.branch_point_kind as Record<string, number>).reduce((s, v) => s + v, 0);
    expect(m.branchStationShare).toBeCloseTo(g.branch_point_kind['駅マス'] / branches, 4);
    expect(m.stationBranchShare).toBeCloseTo(g.branch_point_ratio_by_kind['駅マス'], 4);
    const colored = ['プラスマス', 'マイナスマス', 'カードマス'];
    const colorBranches = colored.reduce((s, k) => s + g.branch_point_kind[k], 0);
    const colorCount = colored.reduce((s, k) => s + analysis.kind_counts[k], 0);
    expect(m.colorBranchShare).toBeCloseTo(colorBranches / colorCount, 4);
    expect(m.branchNearStation).toBeCloseTo(analysis.branch_points.within_2_of_station, 4);
    expect(m.deadEndStationShare).toBeCloseTo(g.dead_end_kind['駅マス'] / g.dead_ends, 4);
    expect(m.deadEndBranchMedian).toBe(analysis.dead_end_branches.length.median);
  });

  it('6章: 分岐点の性質', () => {
    const bp = analysis.branch_points;
    expect(m.branchNeighborStationShare).toBeCloseTo(bp.neighbor_kind_ratio['駅'], 4);
    expect(m.blueRedChoiceShare).toBeCloseTo(bp.choice_contrast['青と赤の選択'] / bp.count, 4);
    expect(m.redAfterBranchLift).toBeCloseTo(bp.neighbor_lift['赤'], 3);
  });

  it('7章: 止まる確率', () => {
    for (const dice of DICE_COUNTS) {
      const expected = analysis.dice.mean_landing[dice];
      expect(m.landing[dice].station, `${dice}個`).toBeCloseTo(expected['駅マス'], 4);
      expect(m.landing[dice].plus, `${dice}個`).toBeCloseTo(expected['プラスマス'], 4);
      expect(m.landing[dice].minus, `${dice}個`).toBeCloseTo(expected['マイナスマス'], 4);
      expect(m.landing[dice].card, `${dice}個`).toBeCloseTo(expected['カードマス'], 4);
    }
    const spread = analysis.dice.minus_landing_spread['1'];
    expect(m.minusLanding1Die.median).toBeCloseTo(spread.median, 6);
    expect(m.minusLanding1Die.p10).toBeCloseTo(spread.p10, 6);
    expect(m.minusLanding1Die.p90).toBeCloseTo(spread.p90, 6);
  });
});
