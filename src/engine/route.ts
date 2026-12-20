import { type Board, type SquareId } from '../board/types';
import { type Command, type GameState } from './engine';
import { passableNeighborsOf } from './events';
import { koboldAfterEntering } from './kobold';

/**
 * 止まれるマスまでの経路。
 * steps は、計画を始めるマスから順に入っていくマスで、末尾が止まるマス。
 * kobold は、この経路で移動を確定したらコボルトが付く社長(行動順での番号)。
 */
export type Route = { steps: SquareId[]; kobold: number | null };

/**
 * 残りの歩数ちょうどで止まれるマス。
 * routes は、確定後にコボルトが付く社長ごとに1つずつ。先頭が、行先を押したときに進む経路で、
 * 番の社長にコボルトが付かない経路を先にし、その中では、コボルトが付く社長の番が早く来る(番の社長のすぐあとの)順に並ぶ。
 */
export type Stop = { square: SquareId; routes: Route[] };

/** kobold は、計画を始める時点でコボルトが付く見込みの社長。stops は盤面のマスの順に並ぶ。 */
export type RoutePlan = { kobold: number | null; stops: Stop[] };

type Node = {
  head: SquareId;
  previous: SquareId | undefined;
  kobold: number | null;
  parent: Node | null;
};

/**
 * 移動中の社長が、残りの歩数ちょうどで止まれるマスと、そこまでの経路を求める。
 *
 * from は、いまの経路(turn.path)のうち先頭から何マス分を残して計画するか。
 * 省くと、いまいるマスから計画する。行先を選び直すときは、手で進めたところまでの長さを渡す。
 * 移動の規則は1歩ずつ進むときと同じで、直前のマスへは戻れず、同じマスを2回通るのは構わない。
 * 移動中でないときと、歩数が残っていないときは、止まれるマスはない。
 */
export function planRoutes(board: Board, state: GameState, from?: number): RoutePlan {
  const { turn } = state;
  if (turn.phase !== 'moving') return { kobold: state.kobold, stops: [] };
  const kept = Math.min(Math.max(from ?? turn.path.length, 1), turn.path.length);
  const path = turn.path.slice(0, kept);

  let kobold = state.kobold;
  for (const square of path.slice(1)) kobold = koboldAfterEntering(state, kobold, square);

  const remaining = turn.roll - (path.length - 1);
  if (remaining <= 0) return { kobold, stops: [] };

  // 同じ「いまいるマス・直前のマス・コボルトが付く社長」の組は、その先の進み方が同じなので、1つだけ調べる。
  const indexOf = new Map(board.squares.map((square, index) => [square.id, index]));
  const squareCount = board.squares.length + 1;
  const holderCount = state.presidents.length + 1;
  const keyOf = (node: Node): number =>
    ((indexOf.get(node.head) ?? 0) * squareCount +
      (node.previous === undefined ? 0 : (indexOf.get(node.previous) ?? 0) + 1)) *
      holderCount +
    (node.kobold === null ? 0 : node.kobold + 1);

  let layer: Node[] = [
    { head: path[path.length - 1]!, previous: path[path.length - 2], kobold, parent: null },
  ];
  for (let taken = 0; taken < remaining && layer.length > 0; taken++) {
    const seen = new Set<number>();
    const next: Node[] = [];
    for (const node of layer) {
      for (const to of passableNeighborsOf(board, state, node.head)) {
        if (to === node.previous) continue;
        const entered: Node = {
          head: to,
          previous: node.head,
          kobold: koboldAfterEntering(state, node.kobold, to),
          parent: node,
        };
        const key = keyOf(entered);
        if (seen.has(key)) continue;
        seen.add(key);
        next.push(entered);
      }
    }
    layer = next;
  }

  const mover = state.currentIndex;
  const found = new Map<SquareId, Map<number | null, Node>>();
  for (const node of layer) {
    const outcomes = found.get(node.head) ?? new Map<number | null, Node>();
    if (!outcomes.has(node.kobold)) outcomes.set(node.kobold, node);
    found.set(node.head, outcomes);
  }
  const count = state.presidents.length;
  const rank = (route: Route): number =>
    route.kobold === null ? 0 : route.kobold === mover ? count : (route.kobold - mover + count) % count;
  const stops: Stop[] = [];
  for (const square of board.squares) {
    const outcomes = found.get(square.id);
    if (!outcomes) continue;
    const routes = [...outcomes.values()].map((node) => ({
      steps: stepsTo(node),
      kobold: node.kobold,
    }));
    routes.sort((a, b) => rank(a) - rank(b));
    stops.push({ square: square.id, routes });
  }
  return { kobold, stops };
}

function stepsTo(node: Node): SquareId[] {
  const steps: SquareId[] = [];
  for (let at: Node = node; at.parent !== null; at = at.parent) steps.push(at.head);
  return steps.reverse();
}

/**
 * 経路 route を進むためのコマンドの列。from は planRoutes に渡したものと同じ。
 * いまの経路が from より先へ進んでいれば、先に1歩ずつ取り消して戻る。
 */
export function routeCommands(state: GameState, route: Route, from?: number): Command[] {
  const { turn } = state;
  if (turn.phase !== 'moving') return [];
  const kept = Math.min(Math.max(from ?? turn.path.length, 1), turn.path.length);
  const commands: Command[] = [];
  for (let i = turn.path.length - 2; i >= kept - 1; i--) {
    commands.push({ type: 'step', to: turn.path[i]! });
  }
  for (const to of route.steps) commands.push({ type: 'step', to });
  return commands;
}
