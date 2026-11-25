import { describe, expect, it } from 'vitest';
import { metricGraphOf, measureDesign } from '../../src/board/design-metrics';
import { latLonOfGridPoint, validateGridBoard, type GridPoint } from '../../src/board/grid';
import { loadWorkingBoard } from '../../src/board/working';
import { generateBoard, type GenerateInput, type StationInput } from './generate';

const everywhereLand = () => true;

function station(id: string, col: number, row: number): StationInput {
  return { id, nameKana: id, nameEn: id, ...latLonOfGridPoint({ col: col + 0.1, row: row + 0.1 }) };
}

/** 格子の上に散らばった8駅と、それをつなぐ10本の線。 */
const input: GenerateInput = {
  startStationId: 'a',
  seed: 7,
  stations: [
    station('a', 0, 0),
    station('b', 4, 0),
    station('c', 8, 1),
    station('d', 0, 4),
    station('e', 5, 4),
    station('f', 9, 5),
    station('g', 1, 8),
    station('h', 6, 9),
  ],
  links: [
    { a: 'a', b: 'b' },
    { a: 'b', b: 'c' },
    { a: 'a', b: 'd' },
    { a: 'b', b: 'e' },
    { a: 'c', b: 'f' },
    { a: 'd', b: 'e' },
    { a: 'e', b: 'f' },
    { a: 'd', b: 'g' },
    { a: 'g', b: 'h' },
    { a: 'e', b: 'h' },
  ],
};

const stationPoint = (data: ReturnType<typeof generateBoard>['data'], id: string): GridPoint => {
  const s = data.stations.find((x) => x.id === id)!;
  return { col: s.col, row: s.row };
};

describe('盤面の生成', () => {
  const { data, report } = generateBoard(input, everywhereLand);
  const board = loadWorkingBoard(data);

  it('作業用の盤面として読み込め、格子の検証で問題がない', () => {
    expect(validateGridBoard(board, everywhereLand)).toEqual([]);
    expect(report.unroutedLinks).toEqual([]);
    expect(report.stationIssues).toEqual([]);
    expect(report.crowdedStations).toEqual([]);
  });

  it('駅のつながりの数だけ、駅どうしが駅以外のマスだけを通ってつながる', () => {
    const m = measureDesign(metricGraphOf(board));
    // 駅以外のマスは一本道なので、ループの数は駅のつながりの数 − 駅の数 + 1。
    expect(m.loops).toBe(input.links.length - input.stations.length + 1);
  });

  it('駅以外のマスの数は、駅マスが全体の約4割になるように決める', () => {
    // 駅が密な盤面では、目標の数(駅の数 × 1.5)にそろう。
    const dense: GenerateInput = {
      ...input,
      stations: input.stations.map((s) => {
        const p = stationPoint(data, s.id);
        return station(s.id, Math.round(p.col * 0.7), Math.round(p.row * 0.7));
      }),
    };
    const result = generateBoard(dense, everywhereLand);
    expect(result.report.unroutedLinks).toEqual([]);
    expect(result.report.colorSquares).toEqual({ target: 12, placed: 12 });
    // 駅が離れた盤面では、曲がる所と接続の長さの上限から決まる最少の数になる(目標より多い)。
    expect(report.colorSquares.target).toBe(12);
    expect(report.colorSquares.placed).toBeGreaterThan(12);
  });

  it('区間の長さは5マス以下(長い区間は特別な道だけ)', () => {
    const m = measureDesign(metricGraphOf(board));
    expect(m.longSegments).toBe(0);
  });

  it('同じ入力と乱数の種からは同じ盤面ができ、種を変えると変わる', () => {
    expect(generateBoard(input, everywhereLand).data).toEqual(data);
    expect(generateBoard({ ...input, seed: 8 }, everywhereLand).data).not.toEqual(data);
  });

  it('ほかの駅を経由して最小の格子数(縦横の距離)で着ける線は、引かずに報告する', () => {
    const line: GenerateInput = {
      startStationId: 'x',
      seed: 1,
      stations: [station('x', 0, 0), station('y', 3, 0), station('z', 6, 0)],
      links: [
        { a: 'x', b: 'y' },
        { a: 'y', b: 'z' },
        { a: 'x', b: 'z' },
      ],
    };
    const { data, report } = generateBoard(line, everywhereLand);
    expect(report.satisfiedLinks).toEqual([{ a: 'x', b: 'z' }]);
    expect(report.unroutedLinks).toEqual([]);
    const m = measureDesign(metricGraphOf(loadWorkingBoard(data)));
    expect(m.loops).toBe(0);
  });

  it('ほかの駅を経由すると最小の格子数より長くなる線は、引く', () => {
    const bent: GenerateInput = {
      startStationId: 'x',
      seed: 1,
      stations: [station('x', 0, 0), station('y', 3, 2), station('z', 6, 0)],
      links: [
        { a: 'x', b: 'y' },
        { a: 'y', b: 'z' },
        { a: 'x', b: 'z' },
      ],
    };
    const { data, report } = generateBoard(bent, everywhereLand);
    expect(report.satisfiedLinks).toEqual([]);
    expect(report.unroutedLinks).toEqual([]);
    expect(measureDesign(metricGraphOf(loadWorkingBoard(data))).loops).toBe(1);
  });

  it('駅から4方向とも線が出ていて引けない線は、ほかの線の上の駅以外のマスから分岐させる', () => {
    const crowded: GenerateInput = {
      ...input,
      links: [...input.links, { a: 'e', b: 'c' }, { a: 'e', b: 'g' }],
    };
    for (const seed of [1, 2]) {
      const { data, report } = generateBoard({ ...crowded, seed }, everywhereLand);
      expect(report.crowdedStations).toEqual([{ id: 'e', links: 6 }]);
      expect(report.unroutedLinks).toEqual([]);
      expect(report.branchedLinks.length).toBeGreaterThanOrEqual(1);
      const board = loadWorkingBoard(data);
      expect(validateGridBoard(board, everywhereLand)).toEqual([]);
      // 分岐のマスは、駅以外で3本の線が出るマス。
      const degree = (id: string) => board.links.filter((l) => l.a === id || l.b === id).length;
      const branchSquares = data.squares.filter((sq) => degree(sq.id) >= 3);
      expect(branchSquares.length).toBe(report.branchedLinks.length);
      expect(degree('e')).toBe(4);
    }
  });

  it('分岐の点から相手の駅へ、すでにある線と同じつながりを二重に引かない', () => {
    // c は4方向とも線が出ていて、q から c へは駅からも引けない。c のすぐ隣の点から c へ分岐させると、二重になる。
    const full: GenerateInput = {
      startStationId: 'c',
      seed: 1,
      stations: [
        station('c', 5, 5),
        station('n', 5, 2),
        station('s', 5, 8),
        station('e', 8, 5),
        station('w', 2, 5),
        station('q', 3, 9),
      ],
      links: [
        { a: 'c', b: 'n' },
        { a: 'c', b: 's' },
        { a: 'c', b: 'e' },
        { a: 'c', b: 'w' },
        { a: 'q', b: 'w' },
        { a: 'c', b: 'q' },
      ],
    };
    // 陸は、c の十字と、q から w への道だけ。c の側の線からは q へ分岐できない。
    const isLand = ({ col, row }: GridPoint) =>
      (col === 5 && row >= 2 && row <= 8) || (row === 5 && col >= 2 && col <= 8) || (col === 2 && row >= 5 && row <= 9) || (row === 9 && col <= 3);
    for (const seed of [1, 2, 3]) {
      const { data } = generateBoard({ ...full, seed }, isLand);
      const keys = data.links.map((l) => [l.a, l.b].sort().join('|'));
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it('分岐させるとき、同じ長さで済むなら、駅以外のマスより、網の途中の駅から引く', () => {
    // c は4方向とも線が出ている。q から c へは、c の線の途中のマスからも、e・s の駅からも同じ長さで着ける。
    const viaStation: GenerateInput = {
      startStationId: 'c',
      seed: 1,
      stations: [
        station('c', 5, 5),
        station('n', 5, 2),
        station('s', 5, 8),
        station('e', 8, 5),
        station('w', 2, 5),
        station('q', 9, 8),
      ],
      links: [
        { a: 'c', b: 'n' },
        { a: 'c', b: 's' },
        { a: 'c', b: 'e' },
        { a: 'c', b: 'w' },
        { a: 'c', b: 'q' },
      ],
    };
    const { report } = generateBoard(viaStation, everywhereLand);
    expect(report.unroutedLinks).toEqual([]);
    // e からも s からも7格子で着く。どちらにしても駅から引き、c の腕の上のマスからは分岐させない。
    expect(report.branchedLinks).toHaveLength(1);
    expect(report.branchedLinks[0]).toMatchObject({ a: 'c', b: 'q', steps: 7, distance: 7 });
    expect(['e', 's']).toContain(report.branchedLinks[0]!.atStation);
  });

  it('駅から引ける線は、駅以外のマスから分岐させない', () => {
    expect(report.branchedLinks).toEqual([]);
  });

  it('つなげない線は、報告する', () => {
    // b のまわり3格子を海にすると、海を渡れる幅を超えるので、b へは行けない。
    const isLand = ({ col, row }: GridPoint) => !(Math.abs(col - 4) <= 3 && Math.abs(row) <= 3) || (col === 4 && row === 0);
    const result = generateBoard(input, isLand);
    expect(result.report.unroutedLinks.map((l) => `${l.a}-${l.b}`).sort()).toEqual(['a-b', 'b-c', 'b-e']);
  });
});

describe('手で書いた指定', () => {
  const manual = {
    positions: { e: [6, 4] as [number, number] },
    removeLinks: [['e', 'h'] as [string, string]],
    addLinks: [['c', 'e'] as [string, string]],
    squares: { 'b|a': [[2, 0]] as [number, number][] },
    colors: { 'a|b': ['minus' as const] },
  };

  it('駅の位置・足す線・減らす線・マスの位置・色が、作り直しても(種を変えても)残る', () => {
    for (const seed of [1, 2, 3]) {
      const { data, report } = generateBoard({ ...input, seed, manual }, everywhereLand);
      expect(report.manualIssues).toEqual([]);
      expect(stationPoint(data, 'e')).toEqual({ col: 6, row: 4 });
      const linked = (x: string, y: string) => {
        const board = loadWorkingBoard(data);
        // x から駅以外のマスだけを通って y に着けるか。
        const seen = new Set([x]);
        const stack = [x];
        while (stack.length > 0) {
          const id = stack.pop()!;
          for (const l of board.links) {
            const next = l.a === id ? l.b : l.b === id ? l.a : undefined;
            if (!next || seen.has(next)) continue;
            if (next === y) return true;
            if (data.stations.some((s) => s.id === next)) continue;
            seen.add(next);
            stack.push(next);
          }
        }
        return false;
      };
      expect(linked('e', 'h')).toBe(false);
      expect(linked('c', 'e')).toBe(true);
      // b|a の順に書いたマスの位置は、a と b の間の1マスとして置かれ、色は a|b の指定のとおり。
      const between = data.squares.filter((s) => linked('a', s.id) && linked('b', s.id));
      expect(between).toEqual([expect.objectContaining({ col: 2, row: 0, kind: 'minus' })]);
    }
  });

  it('手で書いた駅の位置が、重なる・海にある・実際の位置から1格子より遠いときは、指定どおりに置いて報告する', () => {
    const isLand = ({ col }: GridPoint) => col < 19 || col > 21;
    const { data, report } = generateBoard(
      { ...input, manual: { positions: { a: [3, 3], b: [3, 3], c: [20, 1] } } },
      isLand,
    );
    expect(stationPoint(data, 'c')).toEqual({ col: 20, row: 1 });
    const text = report.manualIssues.join('\n');
    expect(text).toMatch(/駅の位置: a .*1格子より遠い/);
    expect(text).toMatch(/駅の位置: b .*重なる/);
    expect(text).toMatch(/駅の位置: c .*海/);
    // 陸と海の境界付近の海なら、駅を置いてよいので報告しない。
    const coast = generateBoard({ ...input, manual: { positions: { c: [20, 1] } } }, ({ col }) => col !== 20);
    expect(coast.report.manualIssues.join('\n')).not.toMatch(/駅の位置: c .*海/);
  });

  it('手で書いたマスの位置が海にあるか、接続が長すぎるときは、指定どおりに置いて報告する', () => {
    const isLand = ({ col, row }: GridPoint) => !(col === 2 && row === 0);
    const { data, report } = generateBoard({ ...input, manual: { squares: { 'a|b': [[2, 0]] } } }, isLand);
    expect(data.squares.some((s) => s.col === 2 && s.row === 0)).toBe(true);
    expect(report.manualIssues.join('\n')).toMatch(/マスの位置: a\|b .*海/);
    const long = generateBoard({ ...input, manual: { squares: { 'a|d': [] } } }, everywhereLand);
    expect(long.report.manualIssues.join('\n')).toMatch(/マスの位置: a\|d .*接続/);
  });

  it('海峡を渡るマスとして指定したマスは、海にあってもよく、crossing を付けて報告しない', () => {
    const isLand = ({ col, row }: GridPoint) => !(col === 2 && row === 0);
    const manual = { squares: { 'a|b': [[2, 0]] as [number, number][] }, crossings: [[2, 0]] as [number, number][] };
    const { data, report } = generateBoard({ ...input, manual }, isLand);
    const square = data.squares.find((s) => s.col === 2 && s.row === 0);
    expect(square?.crossing).toBe(true);
    expect(data.squares.filter((s) => s.crossing)).toHaveLength(1);
    expect(report.manualIssues.join('\n')).not.toMatch(/海/);
    expect(validateGridBoard(loadWorkingBoard(data), isLand)).toEqual([]);
  });

  it('海峡を渡るマスの指定が、マスの位置で指定したマスでなければ、報告する', () => {
    const { report } = generateBoard({ ...input, manual: { crossings: [[30, 30]] } }, everywhereLand);
    expect(report.manualIssues.join('\n')).toMatch(/海峡を渡るマス: \(30, 30\)/);
  });

  it('経路の上で最少でも6マス以上になる駅間は、報告する', () => {
    const far: GenerateInput = { ...input, stations: [station('a', 0, 0), station('b', 20, 0)], links: [{ a: 'a', b: 'b' }] };
    const { report } = generateBoard(far, everywhereLand);
    expect(report.longLinks).toEqual([{ a: 'a', b: 'b', squares: 6 }]);
  });

  it('駅以外のマスで分岐する線(駅とマス、マスとマス)を足せ、作り直しても残る', () => {
    const branched = {
      squares: { 'a|b': [[2, 0]], 'd|e': [[2, 4]] } as Record<string, [number, number][]>,
      branchLinks: [
        [[2, 0], [2, 4]],
        ['g', [2, 4]],
      ] as [[number, number] | string, [number, number] | string][],
    };
    for (const seed of [1, 2, 3]) {
      const { data, report } = generateBoard({ ...input, seed, manual: branched }, everywhereLand);
      expect(report.manualIssues).toEqual([]);
      expect(report.unroutedLinks).toEqual([]);
      const board = loadWorkingBoard(data);
      expect(validateGridBoard(board, everywhereLand)).toEqual([]);
      const idAt = (col: number, row: number) => data.squares.find((s) => s.col === col && s.row === row)!.id;
      const degree = (id: string) => board.links.filter((l) => l.a === id || l.b === id).length;
      // (2, 0) のマスは、a・b と、(2, 4) のマスへの線の3本。(2, 4) のマスは、d・e と (2, 0) のマスへの線と、g への線の4本。
      expect(degree(idAt(2, 0))).toBe(3);
      expect(degree(idAt(2, 4))).toBe(4);
    }
  });

  it('分岐の端の格子点に、マスの位置で指定したマスがなければ、報告して線を足さない', () => {
    const { data, report } = generateBoard(
      { ...input, manual: { branchLinks: [[[2, 0], 'e']] } },
      everywhereLand,
    );
    expect(report.manualIssues.join('\n')).toMatch(/分岐: \(2, 0\)/);
    expect(data.links).toEqual(generateBoard(input, everywhereLand).data.links);
  });

  it('知らない駅や、ない線を指定したときは、報告する', () => {
    const { report } = generateBoard(
      { ...input, manual: { removeLinks: [['a', 'h']], positions: { zzz: [0, 0] } } },
      everywhereLand,
    );
    expect(report.manualIssues).toHaveLength(2);
  });
});
