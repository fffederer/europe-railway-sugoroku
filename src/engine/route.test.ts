import { describe, expect, it } from 'vitest';
import type { Board, Link, Square } from '../board/types';
import { koboldOnTheWay, type GameSetup, type GameState } from './engine';
import { planRoutes, routeCommands } from './route';
import { board, confirm, diceSequence, newGame, play, roll, step } from './testing';

/*
 * 同梱のテスト用の盤面(testing.ts):
 *
 *   A - B - C - D        D は行き止まり
 *       B - E - F - B    B・E・F は環状
 */

const squaresOf = (state: GameState, onBoard: Board = board, from?: number): string[] =>
  planRoutes(onBoard, state, from).stops.map((stop) => stop.square);

const stepsTo = (state: GameState, square: string, onBoard: Board = board): string[][] =>
  planRoutes(onBoard, state)
    .stops.find((stop) => stop.square === square)!
    .routes.map((route) => route.steps);

describe('止まれるマス', () => {
  it('サイコロを振る前は、ない', () => {
    expect(planRoutes(board, newGame()).stops).toEqual([]);
  });

  it('出目が1なら、隣のマス', () => {
    const { state } = play(diceSequence(1), [roll]);
    expect(squaresOf(state)).toEqual(['B']);
    expect(stepsTo(state, 'B')).toEqual([['B']]);
  });

  it('分かれ道の先を、出目ちょうどのマスだけ挙げる', () => {
    const { state } = play(diceSequence(2), [roll]);
    expect(squaresOf(state)).toEqual(['C', 'E', 'F']);
  });

  it('環状の路線は、どちら回りでも進める', () => {
    const { state } = play(diceSequence(3), [roll]);
    expect(squaresOf(state)).toEqual(['D', 'E', 'F']);
    expect(stepsTo(state, 'E')).toEqual([['B', 'F', 'E']]);
    expect(stepsTo(state, 'F')).toEqual([['B', 'E', 'F']]);
  });

  it('歩数が残ったまま行き止まりには止まれず、環状を回って同じマスを2回通るのは構わない', () => {
    // 4歩: A → B → C → D は行き止まりで歩数が余る。A → B → E → F → B は止まれる。
    const { state } = play(diceSequence(4), [roll]);
    expect(squaresOf(state)).toEqual(['B']);
    expect(stepsTo(state, 'B')).toEqual([['B', 'E', 'F', 'B']]);
  });

  it('直前のマスへは戻れない', () => {
    // A から B へ1歩進んだあとの残り1歩で、A には戻れない。
    const { state } = play(diceSequence(2), [roll, step('B')]);
    expect(squaresOf(state)).toEqual(['C', 'E', 'F']);
  });

  it('途中まで手で進めたあとは、そこから残りの歩数で止まれるマス', () => {
    const { state } = play(diceSequence(3), [roll, step('B'), step('C')]);
    expect(squaresOf(state)).toEqual(['D']);
    expect(stepsTo(state, 'D')).toEqual([['D']]);
  });

  it('歩数を使い切ったら、ない', () => {
    const { state } = play(diceSequence(1), [roll, step('B')]);
    expect(planRoutes(board, state).stops).toEqual([]);
  });

  it('手で進めたところまで戻って計画し直せる', () => {
    const { state } = play(diceSequence(3), [roll, step('B'), step('C'), step('D')]);
    // B まで(経路の先頭から2マス)を手で進めたものとして、その先を選び直す。
    expect(squaresOf(state, board, 2)).toEqual(['D', 'E', 'F']);
    expect(squaresOf(state, board, 1)).toEqual(['D', 'E', 'F']);
  });
});

describe('経路を進むコマンド', () => {
  it('順に渡すと、その経路で歩数を使い切る', () => {
    const rolled = play(diceSequence(3), [roll]).state;
    const route = planRoutes(board, rolled).stops.find((stop) => stop.square === 'E')!.routes[0]!;
    const { state } = play(diceSequence(1), routeCommands(rolled, route), rolled);
    expect(state.turn).toMatchObject({ phase: 'moving', path: ['A', 'B', 'F', 'E'] });
  });

  it('先へ進んでいれば、取り消して戻ってから進む', () => {
    const moved = play(diceSequence(3), [roll, step('B'), step('C'), step('D')]).state;
    const route = planRoutes(board, moved, 2).stops.find((stop) => stop.square === 'F')!.routes[0]!;
    expect(route.steps).toEqual(['E', 'F']);
    const commands = routeCommands(moved, route, 2);
    expect(commands).toEqual([step('C'), step('B'), step('E'), step('F')]);
    const { state, events } = play(diceSequence(1), commands, moved);
    expect(events.some((event) => event.type === 'commandRejected')).toBe(false);
    expect(state.turn).toMatchObject({ phase: 'moving', path: ['A', 'B', 'E', 'F'] });
  });
});

/*
 * コボルトの移り方を確かめる盤面。S から T へ、L 回りと R 回りの2つの道がある。
 *
 *   S - L - T - U
 *   S - R - T
 */
const station = (id: string): Square => ({
  id,
  kind: 'station',
  lat: 0,
  lon: 0,
  nameKana: id,
  nameEn: id,
  properties: [],
});

const diamond: Board = {
  ...board,
  startStationId: 'S',
  squares: ['S', 'L', 'R', 'T', 'U', 'Z'].map(station),
  links: [
    { a: 'S', b: 'L' },
    { a: 'L', b: 'T' },
    { a: 'S', b: 'R' },
    { a: 'R', b: 'T' },
    { a: 'T', b: 'U' },
  ],
};

const threePresidents: GameSetup = {
  presidents: [
    { name: 'あか', color: 'red' },
    { name: 'あお', color: 'blue' },
    { name: 'みどり', color: 'green' },
  ],
  years: 5,
};

/** 社長3人が positions のマスにいて、コボルトが kobold に付いているゲーム。番は社長0。 */
const game = (positions: [string, string, string], kobold: number | null): GameState => {
  const state = newGame(threePresidents, 0, diamond);
  return {
    ...state,
    kobold,
    presidents: state.presidents.map((p, i) => ({ ...p, position: positions[i]! })),
  };
};

const routesTo = (state: GameState, square: string) =>
  planRoutes(diamond, state).stops.find((stop) => stop.square === square)!.routes;

describe('経路の選び方', () => {
  it('コボルトがだれにも付いていなければ、経路は1つ', () => {
    const { state } = play(diceSequence(2), [roll], game(['S', 'L', 'Z'], null), diamond);
    expect(routesTo(state, 'T')).toEqual([{ steps: ['L', 'T'], kobold: null }]);
  });

  it('番の社長に付いているときは、ほかの社長に移せる経路が先', () => {
    const { state } = play(diceSequence(2), [roll], game(['S', 'R', 'Z'], 0), diamond);
    expect(planRoutes(diamond, state).kobold).toBe(0);
    expect(routesTo(state, 'T')).toEqual([
      { steps: ['R', 'T'], kobold: 1 },
      { steps: ['L', 'T'], kobold: 0 },
    ]);
  });

  it('ほかの社長に付いているときは、受け取らない経路が先', () => {
    const { state } = play(diceSequence(2), [roll], game(['S', 'L', 'Z'], 1), diamond);
    expect(routesTo(state, 'T')).toEqual([
      { steps: ['R', 'T'], kobold: 1 },
      { steps: ['L', 'T'], kobold: 0 },
    ]);
  });

  it('受け取ったコボルトを、その先で出会った社長に移す経路も数える', () => {
    // L で社長1から受け取り、U にいる社長2に移す。R 回りなら、社長1に付いたまま。
    const { state } = play(diceSequence(3), [roll], game(['S', 'L', 'U'], 1), diamond);
    expect(routesTo(state, 'U')).toEqual([
      { steps: ['R', 'T', 'U'], kobold: 1 },
      { steps: ['L', 'T', 'U'], kobold: 2 },
    ]);
  });

  it('ほかの社長に移せる相手が2人いれば、相手ごとの経路を、次に番が来る順に並べる', () => {
    const { state } = play(diceSequence(2), [roll], game(['S', 'R', 'L'], 0), diamond);
    expect(routesTo(state, 'T')).toEqual([
      { steps: ['R', 'T'], kobold: 1 },
      { steps: ['L', 'T'], kobold: 2 },
    ]);
  });

  it('次に番が来る順は、月をまたいで数える(2番目の社長からは、1番目より3番目が先)', () => {
    const start = { ...game(['L', 'S', 'R'], 1), currentIndex: 1 };
    const { state } = play(diceSequence(2), [roll], start, diamond);
    expect(routesTo(state, 'T')).toEqual([
      { steps: ['R', 'T'], kobold: 2 },
      { steps: ['L', 'T'], kobold: 0 },
    ]);
  });

  it('途中まで手で進めたあとは、そこまでの移り方を引き継ぐ', () => {
    const { state } = play(diceSequence(3), [roll, step('L')], game(['S', 'L', 'Z'], 0), diamond);
    const plan = planRoutes(diamond, state);
    expect(plan.kobold).toBe(1);
    expect(plan.stops).toEqual([
      { square: 'R', routes: [{ steps: ['T', 'R'], kobold: 1 }] },
      { square: 'U', routes: [{ steps: ['T', 'U'], kobold: 1 }] },
    ]);
    // 計画を始めるマスを S に戻すと、コボルトも移る前から数える。
    expect(planRoutes(diamond, state, 1).kobold).toBe(0);
  });

  it('経路のとおりに進んで確定すると、見込みのとおりにコボルトが付く', () => {
    const rolled = play(diceSequence(2), [roll], game(['S', 'R', 'Z'], 0), diamond).state;
    for (const route of routesTo(rolled, 'T')) {
      const moved = play(diceSequence(1), routeCommands(rolled, route), rolled, diamond).state;
      expect(koboldOnTheWay(moved)).toBe(route.kobold);
      const { state } = play(diceSequence(1), [confirm], moved, diamond);
      expect(state.kobold).toBe(route.kobold);
      expect(state.presidents[0]!.position).toBe('T');
    }
  });
});

describe('大きな盤面', () => {
  it('約2000マスの盤面で30歩の探索が、すぐに終わる', () => {
    // 45 × 45 の格子。
    const side = 45;
    const id = (x: number, y: number): string => `g${x}-${y}`;
    const squares: Square[] = [];
    const links: Link[] = [];
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        squares.push(station(id(x, y)));
        if (x + 1 < side) links.push({ a: id(x, y), b: id(x + 1, y) });
        if (y + 1 < side) links.push({ a: id(x, y), b: id(x, y + 1) });
      }
    }
    const center = id(22, 22);
    const grid: Board = { ...board, startStationId: center, squares, links };
    const started = newGame(
      { presidents: [...threePresidents.presidents, { name: 'だいだい', color: 'orange' }], years: 5 },
      0,
      grid,
    );
    const state: GameState = {
      ...started,
      kobold: 0,
      presidents: started.presidents.map((p, i) => ({
        ...p,
        position: [center, id(24, 22), id(22, 25), id(19, 20)][i]!,
      })),
      turn: { phase: 'moving', roll: 30, faces: [], path: [center], card: null },
    };
    const before = performance.now();
    const plan = planRoutes(grid, state);
    const elapsed = performance.now() - before;
    console.info(`約2000マス・30歩の探索: ${elapsed.toFixed(1)} ms、止まれるマス ${plan.stops.length}`);
    expect(plan.stops.length).toBeGreaterThan(400);
    expect(elapsed).toBeLessThan(1000);
  });
});
