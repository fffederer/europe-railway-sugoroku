import { describe, expect, it } from 'vitest';
import { metricGraphOf, measureDesign } from '../../src/board/design-metrics';
import { latLonOfGridPoint, validateGridBoard, type GridPoint } from '../../src/board/grid';
import { loadWorkingBoard } from '../../src/board/working';
import { generateBoard, type GenerateInput, type ManualSpec, type StationInput } from './generate';
import { gridDistance, MAX_GAP, SEA_MAX_GAP } from './route';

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

describe('航路', () => {
  /** 西の陸(列6まで)と東の陸(列16から)の間が海。 */
  const twoShores = ({ col }: GridPoint) => col <= 6 || col >= 16;
  const port = (s: StationInput): StationInput => ({ ...s, port: true });
  const islands: GenerateInput = {
    startStationId: 'a',
    seed: 3,
    stations: [station('a', 0, 0), station('b', 4, 0), station('d', 0, 4), port(station('e', 5, 4)), port(station('x', 18, 2)), station('y', 18, 6)],
    links: [
      { a: 'a', b: 'b' },
      { a: 'a', b: 'd' },
      { a: 'b', b: 'e' },
      { a: 'd', b: 'e' },
      { a: 'x', b: 'y' },
    ],
    manual: { seaRoutes: [['e', 'x']] },
  };
  const pointOf = (data: ReturnType<typeof generateBoard>['data'], id: string): GridPoint =>
    [...data.stations, ...data.squares].find((s) => s.id === id)!;

  it('港の駅どうしを、海を通る航路でつなぎ、航路の接続には sea を付ける', () => {
    const { data, report } = generateBoard(islands, twoShores);
    expect(report.unroutedLinks).toEqual([]);
    expect(report.manualIssues).toEqual([]);
    const board = loadWorkingBoard(data);
    expect(validateGridBoard(board, twoShores)).toEqual([]);
    const seaLinks = data.links.filter((l) => l.sea);
    expect(seaLinks.length).toBeGreaterThanOrEqual(3);
    // 航路の接続は、海の上のマスを通って e から x まで1本につながり、路線の接続には sea がない。
    const seaSquares = new Set(seaLinks.flatMap((l) => [l.a, l.b]).filter((id) => id !== 'e' && id !== 'x'));
    expect(seaSquares.size).toBe(seaLinks.length - 1);
    for (const l of data.links.filter((l) => !l.sea)) expect(seaSquares.has(l.a) || seaSquares.has(l.b)).toBe(false);
    expect(report.seaRoutes).toEqual([expect.objectContaining({ a: 'e', b: 'x', squares: seaSquares.size })]);
  });

  it('航路は特別な道なので、接続を通常より長くとってよい(SEA_MAX_GAP 格子まで)', () => {
    const { data } = generateBoard(islands, twoShores);
    const gaps = data.links.filter((l) => l.sea).map((l) => gridDistance(pointOf(data, l.a), pointOf(data, l.b)));
    expect(Math.max(...gaps)).toBeGreaterThan(MAX_GAP);
    expect(Math.max(...gaps)).toBeLessThanOrEqual(SEA_MAX_GAP);
  });

  it('航路のマスの数は、6マス以上の駅間の報告に入れない', () => {
    const far: GenerateInput = {
      ...islands,
      stations: islands.stations.map((s) => (s.id === 'x' || s.id === 'y' ? station(s.id, 40, s.id === 'x' ? 2 : 6) : s)).map((s) =>
        s.id === 'x' ? port(s) : s,
      ),
    };
    const { report } = generateBoard(far, ({ col }) => col <= 6 || col >= 38);
    expect(report.unroutedLinks).toEqual([]);
    expect(report.seaRoutes[0]!.squares).toBeGreaterThanOrEqual(6);
    expect(report.longLinks).toEqual([]);
  });

  it('手で書いた航路のマスの位置は、海にあっても報告せず、作り直しても残る', () => {
    const manual = { seaRoutes: [['e', 'x']] as [string, string][], squares: { 'x|e': [[14, 2], [10, 2], [10, 4]] as [number, number][] } };
    for (const seed of [1, 2]) {
      const { data, report } = generateBoard({ ...islands, seed, manual }, twoShores);
      expect(report.manualIssues).toEqual([]);
      for (const [col, row] of [[10, 4], [10, 2], [14, 2]]) {
        expect(data.squares.some((s) => s.col === col && s.row === row)).toBe(true);
      }
      expect(validateGridBoard(loadWorkingBoard(data), twoShores)).toEqual([]);
    }
  });

  it('手で書いた航路のマスの接続が SEA_MAX_GAP 格子より長いときは、報告する', () => {
    const manual = { seaRoutes: [['e', 'x']] as [string, string][], squares: { 'e|x': [[10, 4], [10, 2]] as [number, number][] } };
    const { report } = generateBoard({ ...islands, manual }, twoShores);
    expect(report.manualIssues.join('\n')).toMatch(/マスの位置: e\|x の接続 8 格子は、上限の 5 格子より長い/);
  });

  it('つなげない航路と、駅の一覧にない駅の航路は、報告する', () => {
    // x の4方向を駅でふさぐと、航路を引けない。
    const around: [string, number, number][] = [['n', 18, 1], ['s', 18, 3], ['w', 17, 2], ['o', 19, 2]];
    const closed = generateBoard(
      {
        ...islands,
        stations: [...islands.stations, ...around.map(([id, col, row]) => station(id, col, row))],
        manual: { seaRoutes: [['e', 'x']], positions: Object.fromEntries(around.map(([id, col, row]) => [id, [col, row]])) },
      },
      twoShores,
    );
    expect(closed.report.unroutedLinks).toContainEqual({ a: 'e', b: 'x', reason: 'noRoute' });
    expect(closed.report.seaRoutes).toEqual([]);
    const unknown = generateBoard({ ...islands, manual: { seaRoutes: [['e', 'zzz']] } }, twoShores);
    expect(unknown.report.manualIssues.join('\n')).toMatch(/航路: 駅 zzz/);
  });
});

describe('航路の分岐', () => {
  /** 西の陸(列6まで)と東の陸(列16から)の間が海。 */
  const twoShores = ({ col }: GridPoint) => col <= 6 || col >= 16;
  const port = (s: StationInput): StationInput => ({ ...s, port: true });
  // e–x の航路のマスを手で (10,4)・(10,2)・(14,2) に置き、(10,4) のマスから東の岸の z へ分岐させる。
  const input: GenerateInput = {
    startStationId: 'a',
    seed: 3,
    stations: [station('a', 0, 0), port(station('e', 5, 4)), port(station('x', 18, 2)), port(station('z', 16, 8))],
    links: [{ a: 'a', b: 'e' }],
    manual: {
      seaRoutes: [
        ['e', 'x'],
        [[10, 4], 'z'],
      ],
      squares: { 'e|x': [[10, 4], [10, 2], [14, 2]] },
    },
  };

  it('航路の端に、ほかの航路の手で書いたマスを指定すると、そのマスから航路を分岐させる', () => {
    const { data, report } = generateBoard(input, twoShores);
    expect(report.unroutedLinks).toEqual([]);
    expect(report.manualIssues).toEqual([]);
    expect(validateGridBoard(loadWorkingBoard(data), twoShores)).toEqual([]);
    const host = data.squares.find((s) => s.col === 10 && s.row === 4)!;
    const hostLinks = data.links.filter((l) => l.a === host.id || l.b === host.id);
    expect(hostLinks).toHaveLength(3);
    expect(hostLinks.every((l) => l.sea)).toBe(true);
    expect(report.seaRoutes.map((r) => [r.a, r.b])).toEqual([
      ['e', 'x'],
      ['(10, 4) のマス', 'z'],
    ]);
  });

  it('分岐の端のマスが航路の手で書いたマスにないときは、報告してつながない', () => {
    const manual = { ...input.manual!, seaRoutes: [['e', 'x'], [[11, 4], 'z']] as ManualSpec['seaRoutes'] };
    const { data, report } = generateBoard({ ...input, manual }, twoShores);
    expect(report.manualIssues.join('\n')).toMatch(/航路の分岐: \(11, 4\) に、航路の手で書いたマスがありません/);
    expect(data.links.filter((l) => l.sea)).toHaveLength(4);
  });
});

describe('土台の盤面', () => {
  // 西の地域(a・b・d・e)を先に作り、それを土台にして、東の駅 x・y と、地域をまたぐ線・航路を足す。
  const westInput: GenerateInput = {
    startStationId: 'a',
    seed: 5,
    stations: [station('a', 0, 0), station('b', 4, 0), station('d', 0, 4), station('e', 5, 4)],
    links: [
      { a: 'a', b: 'b' },
      { a: 'a', b: 'd' },
      { a: 'b', b: 'e' },
      { a: 'd', b: 'e' },
    ],
  };
  const west = generateBoard(westInput, everywhereLand).data;
  const whole: GenerateInput = {
    startStationId: 'a',
    seed: 9,
    stations: [...westInput.stations, station('x', 9, 0), station('y', 9, 4)],
    links: [
      { a: 'b', b: 'x' },
      { a: 'x', b: 'y' },
      { a: 'e', b: 'y' },
      { a: 'a', b: 'e' },
    ],
    base: west,
  };

  it('土台の駅・マス・接続は、位置も色もそのまま残り、足す線はそれと重ならない', () => {
    const { data, report } = generateBoard(whole, everywhereLand);
    expect(report.unroutedLinks).toEqual([]);
    for (const s of west.stations) expect(data.stations).toContainEqual(expect.objectContaining({ id: s.id, col: s.col, row: s.row }));
    for (const s of west.squares) expect(data.squares).toContainEqual(s);
    for (const l of west.links) expect(data.links).toContainEqual(l);
    expect(validateGridBoard(loadWorkingBoard(data), everywhereLand)).toEqual([]);
    // 足すのは b–x・x–y・e–y の3本で、そのマスの数だけ駅以外のマスが増える。
    expect(data.links.length - west.links.length).toBe(data.squares.length - west.squares.length + 3);
  });

  it('土台の経路をたどって最小の格子数で着ける線は、引かない', () => {
    const { report } = generateBoard(whole, everywhereLand);
    // a–e は、土台の a–b–e か a–d–e で縦横の距離ちょうど(9格子)で着ける。
    expect(report.satisfiedLinks).toContainEqual({ a: 'a', b: 'e' });
  });

  it('駅の情報(港の印など)は入力の駅の一覧のものを使い、格子点は土台のものを使う', () => {
    const marked = { ...whole, stations: whole.stations.map((s) => (s.id === 'a' ? { ...s, cardShop: true as const } : s)) };
    const { data } = generateBoard(marked, everywhereLand);
    const a = data.stations.find((s) => s.id === 'a')!;
    expect(a.cardShop).toBe(true);
    expect({ col: a.col, row: a.row }).toEqual(stationPoint(west, 'a'));
  });
});

describe('土台の盤面のマスからの分岐', () => {
  // 駅 s の4方向が、土台のマス(それぞれ行き止まり)でふさがれている。
  const square = (id: string, col: number, row: number) => ({ id, kind: 'card' as const, col, row });
  const base = {
    startStationId: 's',
    stations: [{ ...station('s', 5, 5), col: 5, row: 5 }],
    squares: [square('n', 5, 4), square('e', 6, 5), square('w', 4, 5), square('south', 5, 6)],
    links: ['n', 'e', 'w', 'south'].map((id) => ({ a: 's', b: id })),
  };
  const input: GenerateInput = {
    startStationId: 's',
    seed: 1,
    stations: [station('s', 5, 5), station('t', 5, 11)],
    links: [{ a: 's', b: 't' }],
    base,
  };

  it('駅から引けない線は、土台の線の上の駅以外のマスから分岐させる', () => {
    const { data, report } = generateBoard(input, everywhereLand);
    expect(report.unroutedLinks).toEqual([]);
    expect(report.branchedLinks).toEqual([expect.objectContaining({ a: 's', b: 't', at: { col: 5, row: 6 }, steps: 6 })]);
    // 分岐のマスは土台のマスのままで、そこから t への線が出る。
    expect(data.squares.filter((s) => s.col === 5 && s.row === 6)).toEqual([square('south', 5, 6)]);
    expect(data.links.filter((l) => l.a === 'south' || l.b === 'south')).toHaveLength(2);
    expect(validateGridBoard(loadWorkingBoard(data), everywhereLand)).toEqual([]);
  });
});

describe('航路を引く順', () => {
  // 列5に土台のマスの壁があり、通れるのは (5, 0) だけ。短い x–y を先に引いて (4, 0) を通ると、z–w が壁を抜けられない。
  const wall = Array.from({ length: 25 }, (_, k) => k - 12)
    .filter((row) => row !== 0)
    .map((row) => ({ id: `wall${row}`, kind: 'card' as const, col: 5, row }));
  const ports: [string, number, number][] = [
    ['x', 4, 1],
    ['y', 4, -1],
    ['z', 0, 0],
    ['w', 10, 0],
  ];
  const input: GenerateInput = {
    startStationId: 'z',
    seed: 1,
    stations: ports.map(([id, col, row]) => ({ ...station(id, col, row), port: true as const })),
    links: [],
    manual: {
      seaRoutes: [
        ['x', 'y'],
        ['z', 'w'],
      ],
    },
    base: {
      startStationId: 'z',
      stations: ports.map(([id, col, row]) => ({ ...station(id, col, row), col, row })),
      squares: wall,
      links: [],
    },
  };

  it('短い順に引いてつなげない航路があれば、引く順を変えて、つなげない航路が最も少ない結果を使う', () => {
    const { data, report } = generateBoard(input, () => false);
    expect(report.unroutedLinks).toEqual([]);
    expect(report.seaRoutes.map((r) => `${r.a}|${r.b}`).sort()).toEqual(['w|z', 'x|y']);
    expect(data.squares.filter((s) => s.col === 5 && s.row !== 0)).toHaveLength(wall.length);
  });
});
