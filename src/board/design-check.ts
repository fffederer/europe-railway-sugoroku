import {
  BRANCH_GAP_BINS,
  COLOR_COUNT_BINS,
  COLOR_KEYS,
  DICE_COUNTS,
  LOOP_SIZE_BINS,
  type ColorCountBin,
  type ColorCountShare,
  type ColorKey,
  type DesignMetrics,
} from './design-metrics';

/**
 * 設計ルール(docs/EUmap_design_rule.md)の数値の、目標値との比較の1行。
 * ok は目標値の範囲に入っているか。数えられる並びがない(区間がないなど)項目は undefined で、判定しない。
 */
export type DesignCheckRow = {
  /** 設計ルールの章・節("5-1" など)。 */
  section: string;
  item: string;
  value: number;
  /** 値の表示(パーセント、小数、個数)。 */
  shown: string;
  /** 目標値の表示。 */
  target: string;
  ok: boolean | undefined;
};

type Unit = 'percent' | 'decimal' | 'count';
/** 目標値の範囲。max は以下、below は未満。 */
type Range = { min?: number; max?: number; below?: number };

function show(value: number, unit: Unit): string {
  if (unit === 'percent') return `${(value * 100).toFixed(1)}%`;
  if (unit === 'decimal') return value.toFixed(3);
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function showRange({ min, max, below }: Range, unit: Unit): string {
  const v = (x: number) => (unit === 'percent' ? String(Math.round(x * 1000) / 10) : String(x));
  const suffix = unit === 'percent' ? '%' : '';
  if (below !== undefined) return `${v(below)}${suffix}未満`;
  if (min !== undefined && max !== undefined) return min === max ? `${v(min)}${suffix}` : `${v(min)}〜${v(max)}${suffix}`;
  if (max !== undefined) return `${v(max)}${suffix}以下`;
  return `${v(min!)}${suffix}以上`;
}

/** 数値の誤差で境目の値が外れないよう、比べるときに少しだけ緩める。 */
const EPSILON = 1e-9;

function checkRow(section: string, item: string, value: number, unit: Unit, range: Range, judged = true): DesignCheckRow {
  const { min, max, below } = range;
  const ok =
    (min === undefined || value >= min - EPSILON) &&
    (max === undefined || value <= max + EPSILON) &&
    (below === undefined || value < below);
  return { section, item, value, shown: show(value, unit), target: showRange(range, unit), ok: judged ? ok : undefined };
}

const COLOR_NAMES: Record<ColorKey, string> = { plus: '青', minus: '赤', card: '黄' };

const pct = (min: number, max: number): Range => ({ min: min / 100, max: max / 100 });

/** 4-3・4-4 の表: 色マスの数ごとの、1色・2色・3色の並びの割合の目標値(%)。null は目標なし。 */
type ColorTable = Record<ColorCountBin, [one: Range, two: Range, three: Range | null]>;

const SEGMENT_COLOR_TARGETS: ColorTable = {
  '2': [pct(55, 70), pct(30, 45), null],
  '3': [pct(40, 50), pct(50, 60), pct(0, 0)],
  '4': [pct(35, 50), pct(30, 45), pct(15, 20)],
  '5-6': [pct(30, 40), pct(30, 55), pct(15, 35)],
  '7+': [pct(0, 0), pct(25, 70), pct(30, 70)],
};

const ROUTE_COLOR_TARGETS: ColorTable = {
  '2': [pct(55, 65), pct(35, 45), null],
  '3': [pct(25, 50), pct(45, 65), pct(0, 10)],
  '4': [pct(10, 20), pct(60, 80), pct(10, 25)],
  '5-6': [pct(10, 30), pct(40, 50), pct(30, 40)],
  '7+': [pct(0, 10), pct(30, 50), pct(40, 70)],
};

const BIN_NAMES: Record<ColorCountBin, string> = { '2': '2個', '3': '3個', '4': '4個', '5-6': '5〜6個', '7+': '7個以上' };

function colorCountRows(
  section: string,
  unit: string,
  shares: Record<ColorCountBin, ColorCountShare>,
  targets: ColorTable,
): DesignCheckRow[] {
  return COLOR_COUNT_BINS.flatMap((bin) => {
    const share = shares[bin];
    const values = [share.one, share.two, share.three];
    return targets[bin].flatMap((range, k) =>
      range
        ? [checkRow(section, `${unit}の色マス${BIN_NAMES[bin]}: ${k + 1}色`, values[k]!, 'percent', range, share.n > 0)]
        : [],
    );
  });
}

const BRANCH_GAP_TARGETS: Record<(typeof BRANCH_GAP_BINS)[number], [string, Range]> = {
  '1': ['1歩(隣どうし)', pct(30, 40)],
  '2': ['2歩', pct(10, 20)],
  '3': ['3歩', pct(10, 20)],
  '4-5': ['4〜5歩', pct(15, 25)],
  '6-9': ['6〜9歩', pct(10, 15)],
  '10+': ['10歩以上', pct(0, 5)],
};

const LOOP_SIZE_TARGETS: Record<(typeof LOOP_SIZE_BINS)[number], [string, Range]> = {
  '04': ['4マス', pct(5, 15)],
  '05-08': ['5〜8マス', pct(15, 25)],
  '09-12': ['9〜12マス', pct(15, 25)],
  '13-20': ['13〜20マス', pct(20, 30)],
  '21-40': ['21〜40マス', pct(15, 25)],
  '41+': ['41マス以上', pct(0, 10)],
};

/**
 * 設計ルールの1・3・4・5・6・7章の数値を、目標値と比べる。
 * 「約」の付く目標値は、書かれた値の前後(割合なら±3〜5ポイント)を範囲とする。
 */
export function checkDesign(m: DesignMetrics): DesignCheckRow[] {
  const rows: DesignCheckRow[] = [];
  const add = (...r: DesignCheckRow[]) => rows.push(...r);

  // 1章 盤面全体の目安(地域ごとの作業用の盤面では外れて当然なので、判定しない)と、マス種別の割合。4-1 色マスの割合
  add(
    { section: '1', item: '駅の数', value: m.stations, shown: String(m.stations), target: '約400', ok: undefined },
    { section: '1', item: '総マス数', value: m.squares, shown: String(m.squares), target: '約1,000', ok: undefined },
  );
  const fewestBlue = m.colorShare.plus < Math.min(m.colorShare.minus, m.colorShare.card);
  const mostYellow = m.colorShare.card > Math.max(m.colorShare.plus, m.colorShare.minus);
  add(checkRow('1', '駅マスの割合', m.stationShare, 'percent', pct(35, 45)), {
    section: '1',
    item: '色マスで最も少ないのが青、最も多いのが黄',
    value: fewestBlue && mostYellow ? 1 : 0,
    shown: fewestBlue && mostYellow ? 'はい' : 'いいえ',
    target: 'はい',
    ok: fewestBlue && mostYellow,
  });
  add(
    checkRow('4-1', 'プラスマス(青)の割合', m.colorShare.plus, 'percent', pct(22, 28)),
    checkRow('4-1', 'マイナスマス(赤)の割合', m.colorShare.minus, 'percent', pct(32, 38)),
    checkRow('4-1', 'カードマス(黄)の割合', m.colorShare.card, 'percent', pct(37, 43)),
  );

  // 3章 区間の長さ
  add(checkRow('3', '6マス以上の区間(特別な道を除く)', m.longSegments, 'count', { min: 0, max: 0 }));

  // 4章 色の並び方
  add(checkRow('4-2', '同色隣接率', m.sameAdjacent, 'percent', pct(50, 65)));
  for (const color of COLOR_KEYS) {
    const name = COLOR_NAMES[color];
    add(checkRow('4-2', `${name}の次も${name}である確率`, m.transition[color][color], 'percent', pct(50, 65)));
  }
  // 違う色に移るときは、残りの2色にほぼその割合どおりに分ける(±10ポイントを「ほぼ」とみなす)。
  for (const [a, b, c] of [
    ['plus', 'minus', 'card'],
    ['minus', 'card', 'plus'],
    ['card', 'plus', 'minus'],
  ] as const) {
    const moved = m.transition[a][b] + m.transition[a][c];
    const expected = m.colorShare[b] / Math.max(Number.MIN_VALUE, m.colorShare[b] + m.colorShare[c]);
    add(
      checkRow(
        '4-2',
        `${COLOR_NAMES[a]}の次が${COLOR_NAMES[a]}でないとき、${COLOR_NAMES[b]}である割合`,
        moved > 0 ? m.transition[a][b] / moved : 0,
        'percent',
        { min: Math.max(0, expected - 0.1), max: Math.min(1, expected + 0.1) },
        moved > 0,
      ),
    );
  }
  add(...colorCountRows('4-3', '区間', m.segmentColors, SEGMENT_COLOR_TARGETS));
  add(...colorCountRows('4-4', '駅間ルート', m.routeColors, ROUTE_COLOR_TARGETS));

  // 5章 路線網の形
  add(
    checkRow('5-1', '1マスあたりの接続の本数', m.edgesPerSquare, 'decimal', { min: 1.08, max: 1.09 }),
    checkRow('5-1', 'ループの数(100マスあたり)', m.loopsPer100, 'count', { min: 8, max: 10 }),
    checkRow('5-1', '接続1本のマス(行き止まり)', m.degreeShare[1], 'percent', pct(5, 10)),
    checkRow('5-1', '接続2本のマス(一本道)', m.degreeShare[2], 'percent', pct(65, 75)),
    checkRow('5-1', '接続3本のマス', m.degreeShare[3], 'percent', pct(15, 20)),
    checkRow('5-1', '接続4本以上のマス(十字)', m.degreeShare[4], 'percent', pct(2, 4)),
    checkRow('5-1', '分岐点の数(100マスあたり)', m.branchPer100, 'count', { min: 15, max: 25 }),
  );
  const hasGaps = Object.values(m.branchGap).some((v) => v > 0);
  for (const bin of BRANCH_GAP_BINS) {
    const [name, range] = BRANCH_GAP_TARGETS[bin];
    add(checkRow('5-2', `分岐点の間隔: ${name}`, m.branchGap[bin], 'percent', range, hasGaps));
  }
  const hasLoops = Object.values(m.loopSize).some((v) => v > 0);
  for (const bin of LOOP_SIZE_BINS) {
    const [name, range] = LOOP_SIZE_TARGETS[bin];
    add(checkRow('5-3', `ループの大きさ: ${name}`, m.loopSize[bin], 'percent', range, hasLoops));
  }
  add(
    checkRow('5-3', 'ループに含まれるマスの割合', m.onLoopShare, 'percent', pct(75, 85)),
    checkRow('5-4', '関節点(そのマスを通らないと先へ行けないマス)', m.articulationShare, 'percent', pct(10, 20)),
    checkRow('5-4', '1本切ると盤面が分かれる接続', m.bridgeShare, 'percent', pct(10, 20)),
    checkRow('5-5', '1回の移動で一度も選べない(サイコロ1個)', m.choices[1].noChoice, 'percent', { max: 0.05 }),
    checkRow('5-5', '駅から1個のサイコロで止まれる場所(中央値)', m.landingOptions.median, 'count', { min: 25, max: 35 }),
    checkRow('5-6', '分岐点のうち駅マスの割合', m.branchStationShare, 'percent', pct(55, 65)),
    checkRow('5-6', '駅マスが分岐点になる割合', m.stationBranchShare, 'percent', pct(25, 35)),
    checkRow('5-6', '色マスが分岐点になる割合', m.colorBranchShare, 'percent', pct(10, 20)),
    checkRow('5-6', '分岐点から2マス以内に駅がある割合', m.branchNearStation, 'percent', { min: 0.95 }),
    checkRow('5-6', '行き止まりの先端が駅である割合', m.deadEndStationShare, 'percent', { min: 0.95 }),
    checkRow('5-6', '行き止まりの枝の長さ(中央値)', m.deadEndBranchMedian, 'count', { min: 1, max: 2 }),
  );

  // 6章 分岐点の性質
  add(
    checkRow('6', '分岐の先がすぐ駅である割合', m.branchNeighborStationShare, 'percent', pct(45, 55)),
    checkRow('6', '青と赤のどちらへ行くかを選ばせる分岐', m.blueRedChoiceShare, 'percent', pct(5, 15)),
    checkRow('6', '分岐の直後の赤の出やすさ(全マスの赤の割合との比)', m.redAfterBranchLift, 'decimal', { below: 1 }),
  );

  // 7章 止まる確率。危ない駅・安全な駅は「はっきり作る」とだけあり数値がないので、どちらも駅の5%以上をこの検査の目安とする。
  for (const dice of DICE_COUNTS) {
    add(checkRow('7', `駅に止まる確率(サイコロ${dice}個)`, m.landing[dice].station, 'percent', pct(40, 50)));
  }
  for (const dice of DICE_COUNTS) {
    add(checkRow('7', `マイナスマスに止まる確率(サイコロ${dice}個)`, m.landing[dice].minus, 'percent', { max: 0.2 }));
  }
  add(
    checkRow('7', '危ない駅(サイコロ1個でマイナスに止まる確率3割超)', m.minusLanding1Die.dangerShare, 'percent', { min: 0.05 }),
    checkRow('7', '安全な駅(サイコロ1個でマイナスに止まる確率1割未満)', m.minusLanding1Die.safeShare, 'percent', { min: 0.05 }),
  );
  return rows;
}

/** 比較の結果を、目標値から外れた項目の数と、Markdown の表にする。 */
export function formatDesignReport(rows: DesignCheckRow[]): string {
  const failed = rows.filter((r) => r.ok === false);
  const mark = (ok: boolean | undefined) => (ok === undefined ? '−' : ok ? '✓' : '✗');
  return [
    `目標値から外れた項目: ${failed.length} / ${rows.filter((r) => r.ok !== undefined).length}`,
    '',
    '| 章 | 項目 | 値 | 目標値 | 判定 |',
    '|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.section} | ${r.item} | ${r.shown} | ${r.target} | ${mark(r.ok)} |`),
  ].join('\n');
}
