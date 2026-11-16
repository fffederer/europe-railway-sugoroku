import { MAN, type Board, type Property, type PropertyId, type Square, type SquareId } from '../board/types';
import {
  currentPresident,
  distanceToDestination,
  ownerOf,
  propertiesOf,
  salePriceOf,
  yearMultiplier,
  type Command,
  type CpuLevel,
  type GameState,
  type MovingTurn,
} from '../engine/engine';
import { planRoutes, type Route, type Stop } from '../engine/route';

/**
 * CPU: エンジンの状態を読み、エンジンに渡すコマンドを決める。
 * 出すのは人間と同じコマンドだけで、状態は書き換えない。乱数は使わず、同じ状態からは同じコマンドを返す。
 * 強さの3段階は同じ仕組みで、数値の表(CPU_SETTINGS)だけが違う。
 */

/** CPU の判断を決める数値。遊びながら調整する。 */
export type CpuSettings = {
  /**
   * 手元に残す金額(円)。年数の補正値を掛けて使う。
   * 所持金からこれを引いた残りで買える物件だけを買う。
   */
  reserve: number;
  /**
   * 寄り道の幅(マス数)。止まれるマスのうち、目的地にいちばん近いものより、
   * このマス数まで遠いマスを、止まる候補にする。
   */
  detour: number;
  /** クイズの正答率(0〜1)。CPU の番では出題せず、この確率で正否を決める。 */
  quizAccuracy: number;
};

/**
 * 強さごとの数値の表。
 * 物件は総資産に定価で数えるので、手元に多く残すほど買う物件が減って弱くなる。
 * 寄り道の幅が広いほど、マイナスマスを避けて、物件を買える駅やプラスマスに止まれる。
 */
export const CPU_SETTINGS: Record<CpuLevel, CpuSettings> = {
  weak: { reserve: 10_000 * MAN, detour: 0, quizAccuracy: 0.3 },
  normal: { reserve: 5000 * MAN, detour: 2, quizAccuracy: 0.6 },
  strong: { reserve: 500 * MAN, detour: 4, quizAccuracy: 0.9 },
};

/**
 * いまの番の社長が次に出すコマンドを決める。settings を省くと、その社長の強さの表を使う。
 * ゲームが終わっているときは、出せるコマンドがないので例外を投げる。
 */
export function chooseCommand(
  board: Board,
  state: GameState,
  settings: CpuSettings = CPU_SETTINGS[currentPresident(state).cpu ?? 'normal'],
): Command {
  const { turn } = state;
  switch (turn.phase) {
    case 'awaitingRoll':
      return { type: 'rollDice' };
    case 'moving':
      return nextMove(board, state, turn, settings);
    case 'buying': {
      const properties = propertiesToBuy(board, state, settings);
      return properties.length > 0 ? { type: 'buyProperties', properties } : { type: 'finishBuying' };
    }
    case 'selling':
      return { type: 'sellProperties', properties: propertiesToSell(board, state) };
    case 'discarding':
      // いちばん新しく手に入れた1枚を捨てる。
      return { type: 'discardCard', index: currentPresident(state).hand.length - 1 };
    case 'gameOver':
      throw new Error('ゲームが終わっているので、CPU の出すコマンドはありません');
  }
}

/** 物件の購入に使える金額: 所持金から、手元に残す金額(年数の補正値を掛けたもの)を引いた残り。 */
function budgetOf(board: Board, state: GameState, settings: CpuSettings): number {
  return currentPresident(state).money - settings.reserve * yearMultiplier(board, state);
}

/** 駅の、持ち主のいない物件。 */
function unownedAt(state: GameState, square: Square | undefined): Property[] {
  if (square?.kind !== 'station') return [];
  return square.properties.filter((p) => ownerOf(state, p.id) === null);
}

/**
 * 移動中の次の1歩。止まるマスと経路を選び、その経路を1歩ずつ進んで、着いたら確定する。
 * 止まるマスは、移動を始めたマスから毎回選び直す(移動中は選ぶ材料が変わらないので、同じマスになる)。
 */
function nextMove(board: Board, state: GameState, turn: MovingTurn, settings: CpuSettings): Command {
  const taken = turn.path.slice(1);
  if (taken.length === turn.roll) return { type: 'confirmMove' };
  const route = chooseRoute(board, state, settings);
  const onRoute = taken.every((square, i) => route.steps[i] === square);
  // 選んだ経路から外れていたら、来た道を1歩ずつ戻る。
  return { type: 'step', to: onRoute ? route.steps[taken.length]! : turn.path[turn.path.length - 2]! };
}

/**
 * 止まるマスまでの経路を選ぶ。
 * 目的地にぴったり止まれるなら、行く。そうでなければ、寄り道の幅に収まるマスのうち、
 * 物件を買える駅、プラスマス、カードマス、ほかの駅、マイナスマスの順に選ぶ。
 * 同じ種類なら目的地に近いマス、それも同じなら盤面のマスの順で先のマスにする。
 * 同じマスへの経路がいくつかあれば、コボルトが自分に付かない経路(先頭)を選ぶ。
 */
function chooseRoute(board: Board, state: GameState, settings: CpuSettings): Route {
  const { stops } = planRoutes(board, state, 1);
  const arriving = stops.find((stop) => stop.square === state.destination);
  if (arriving) return arriving.routes[0]!;

  const budget = budgetOf(board, state, settings);
  const squares = new Map(board.squares.map((s) => [s.id, s]));
  const rankOf = (id: SquareId): number => {
    const square = squares.get(id);
    if (unownedAt(state, square).some((p) => p.price <= budget)) return 0;
    if (square?.kind === 'plus') return 1;
    if (square?.kind === 'card') return 2;
    return square?.kind === 'minus' ? 4 : 3;
  };

  const distances = new Map(
    stops.map((stop) => [stop.square, distanceToDestination(board, state, stop.square)]),
  );
  const nearest = Math.min(...distances.values());
  let best: { stop: Stop; rank: number; distance: number } | null = null;
  for (const stop of stops) {
    const distance = distances.get(stop.square)!;
    if (distance > nearest + settings.detour) continue;
    const rank = rankOf(stop.square);
    if (!best || rank < best.rank || (rank === best.rank && distance < best.distance)) {
      best = { stop, rank, distance };
    }
  }
  // 検証を通った盤面では、どの出目でも止まれるマスがある。
  if (!best) throw new Error('止まれるマスがありません');
  return best.stop.routes[0]!;
}

/** 止まった駅で買う物件。使える金額の範囲で、収益率の高い順(同じなら価格の高い順)に選ぶ。 */
function propertiesToBuy(board: Board, state: GameState, settings: CpuSettings): PropertyId[] {
  const here = board.squares.find((s) => s.id === currentPresident(state).position);
  const wanted = unownedAt(state, here).sort(
    (a, b) => b.ratePercent - a.ratePercent || b.price - a.price,
  );
  let budget = budgetOf(board, state, settings);
  const chosen: PropertyId[] = [];
  for (const property of wanted) {
    if (property.price > budget) continue;
    budget -= property.price;
    chosen.push(property.id);
  }
  return chosen;
}

/**
 * 借金を返すために売る物件。手放す物件の価格の合計を抑える:
 * 1件で返せるなら、返せる中でいちばん安い物件を売る。返せなければ、いちばん高い物件を売って、残りで繰り返す。
 * 所持金が0円以上に戻るか、物件がなくなるところまでを選ぶ。
 */
function propertiesToSell(board: Board, state: GameState): PropertyId[] {
  const owned = propertiesOf(board, state, state.currentIndex).sort((a, b) => a.price - b.price);
  let debt = -currentPresident(state).money;
  const chosen: PropertyId[] = [];
  while (debt > 0 && owned.length > 0) {
    const covering = owned.findIndex((p) => salePriceOf(p) >= debt);
    const [sold] = owned.splice(covering >= 0 ? covering : owned.length - 1, 1);
    debt -= salePriceOf(sold!);
    chosen.push(sold!.id);
  }
  return chosen;
}
