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

  it('格子では1駅から4本までしか線を出せないので、5本以上の駅を報告し、長い線からつなげないようにする', () => {
    const crowded: GenerateInput = {
      ...input,
      links: [...input.links, { a: 'e', b: 'c' }, { a: 'e', b: 'g' }, { a: 'e', b: 'a' }],
    };
    const result = generateBoard(crowded, everywhereLand);
    expect(result.report.crowdedStations).toEqual([{ id: 'e', links: 7 }]);
    expect(result.report.unroutedLinks.length).toBeGreaterThanOrEqual(3);
    // e の線のうち短い3本(b・d・f。5格子)はつながり、いちばん長い2本(a・g。9格子・8格子)はつなげない線になる。
    const failed = result.report.unroutedLinks.map((l) => `${l.a}-${l.b}`);
    for (const short of ['b-e', 'd-e', 'e-f']) expect(failed).not.toContain(short);
    for (const long of ['a-e', 'e-g']) expect(failed).toContain(long);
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
    const isLand = ({ col }: GridPoint) => col !== 20;
    const { data, report } = generateBoard(
      { ...input, manual: { positions: { a: [3, 3], b: [3, 3], c: [20, 1] } } },
      isLand,
    );
    expect(stationPoint(data, 'c')).toEqual({ col: 20, row: 1 });
    const text = report.manualIssues.join('\n');
    expect(text).toMatch(/駅の位置: a .*1格子より遠い/);
    expect(text).toMatch(/駅の位置: b .*重なる/);
    expect(text).toMatch(/駅の位置: c .*海/);
  });

  it('手で書いたマスの位置が海にあるか、接続が長すぎるときは、指定どおりに置いて報告する', () => {
    const isLand = ({ col, row }: GridPoint) => !(col === 2 && row === 0);
    const { data, report } = generateBoard({ ...input, manual: { squares: { 'a|b': [[2, 0]] } } }, isLand);
    expect(data.squares.some((s) => s.col === 2 && s.row === 0)).toBe(true);
    expect(report.manualIssues.join('\n')).toMatch(/マスの位置: a\|b .*海/);
    const long = generateBoard({ ...input, manual: { squares: { 'a|d': [] } } }, everywhereLand);
    expect(long.report.manualIssues.join('\n')).toMatch(/マスの位置: a\|d .*接続/);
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
