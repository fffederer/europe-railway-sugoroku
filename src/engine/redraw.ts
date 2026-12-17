import type { Board } from '../board/types';
import { applyCommand, type Command, type GameEvent, type GameState, type Result } from './engine';
import type { RandomSource } from './random';

/**
 * 操作した時刻で抽選の結果を変えるための道具。
 *
 * エンジンは、1つのコマンドの中でいくつも抽選する(止まったマスの金額、次の目的地など)。画面は、それを1つずつ
 * ルーレットやサイコロで見せ、押した瞬間に結果を決める。そこで、コマンドを渡したときに引いた乱数を覚えておき、
 * 押した瞬間に、もう見せたところまでは同じ乱数を使い、その先だけを新しい乱数で引き直す。
 */

/** 乱数源の状態に、操作した時刻など、予測できない値 entropy を混ぜる。 */
export function stirred(rngState: number, entropy: number): number {
  let mixed = (rngState ^ Math.imul(entropy >>> 0, 0x9e3779b1)) >>> 0;
  mixed = Math.imul(mixed ^ (mixed >>> 16), 0x85ebca6b);
  return (mixed ^ (mixed >>> 13)) >>> 0;
}

/** コマンドの結果と、その中で順に引いた乱数の値。 */
export type Outcome = { result: Result; draws: number[] };

/** コマンドを渡し、引いた乱数の値も覚えておく。 */
export function applyRecorded(board: Board, state: GameState, command: Command, random: RandomSource): Outcome {
  return replay(board, state, command, random, [], null);
}

/**
 * 出来事 target(index 番目)の抽選だけを、乱数源の状態 seed で引き直す。state と command は、outcome を得たときのもの。
 * target より前の出来事と、社長の移動(先に見せるため)は変わらない。target のあとの出来事は変わることがある。
 */
export function redrawn(
  board: Board,
  state: GameState,
  command: Command,
  outcome: Outcome,
  isTarget: (event: GameEvent) => boolean,
  random: RandomSource,
  seed: number,
): Outcome {
  const { events } = outcome.result;
  const shown = shownBefore(events, isTarget);
  if (shown === null) return outcome;
  // 先に見せた出来事が変わらない範囲で、いちばん手前の乱数から引き直す。
  for (let kept = 0; kept < outcome.draws.length; kept++) {
    const next = replay(board, state, command, random, outcome.draws.slice(0, kept), seed);
    if (shownBefore(next.result.events, isTarget) === shown) return next;
  }
  return outcome;
}

/**
 * 最後の target(続けて並んでいれば、その先頭)より前の出来事と、すべての社長の移動を、比べられる文字列にする。
 * target がなければ null。
 */
function shownBefore(events: GameEvent[], isTarget: (event: GameEvent) => boolean): string | null {
  let last = -1;
  events.forEach((event, index) => {
    if (isTarget(event)) last = index;
  });
  if (last < 0) return null;
  while (last > 0 && isTarget(events[last - 1]!)) last -= 1;
  return JSON.stringify([events.slice(0, last), events.filter((event) => event.type === 'presidentMoved')]);
}

/** kept の値を順に使い切ったら、seed(null なら、そのときの状態)から先を引く。 */
function replay(
  board: Board,
  state: GameState,
  command: Command,
  random: RandomSource,
  kept: number[],
  seed: number | null,
): Outcome {
  const draws: number[] = [];
  const result = applyCommand(board, state, command, {
    next(rngState) {
      const index = draws.length;
      const drawn =
        index < kept.length
          ? { value: kept[index]!, state: rngState }
          : random.next(index === kept.length && seed !== null ? seed : rngState);
      draws.push(drawn.value);
      return drawn;
    },
  });
  return { result, draws };
}
