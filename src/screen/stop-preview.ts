import type { Board } from '../board/types';
import { HAND_LIMIT } from '../engine/cards';
import {
  calendar,
  currentPresident,
  currentSquare,
  koboldOnTheWay,
  ownerOf,
  squareAmountCandidates,
} from '../engine/engine';
import type { GameState } from '../engine/engine';
import { formatMoney } from './money';

/**
 * 移動を確定する前に見せる、止まるマス(いまの経路の先)の効果。1行ずつの文章で返す。
 * 抽選で決まるもの(金額、当たり、クイズ)は、起こりうる範囲を示す。
 */
export function stopPreview(board: Board, state: GameState): string[] {
  const at = currentSquare(state);
  const square = board.squares.find((s) => s.id === at);
  const president = currentPresident(state);
  const lines: string[] = [];
  const isDestination = at === state.destination;
  if (isDestination) lines.push('目的地です！ 到着すると援助金をもらえます。');

  if (square?.kind === 'plus' || square?.kind === 'minus') {
    const kind = square.kind;
    const amounts = squareAmountCandidates(board, state, kind);
    const low = Math.min(...amounts);
    const high = Math.max(...amounts);
    const range = low === high ? formatMoney(low) : `${formatMoney(low)}〜${formatMoney(high)}`;
    lines.push(
      kind === 'plus'
        ? `プラスマス: 所持金が${range}増えます。`
        : `マイナスマス: 所持金が${range}減ります。`,
    );
    const boost = board.squareAmounts.boosts?.[kind];
    const { year, month } = calendar(state);
    if (boost && year <= boost.untilYear && boost.months.includes(month)) {
      lines.push(
        kind === 'plus'
          ? 'まれに「大当たり」で、金額が何倍かになります。'
          : 'まれに「大はずれ」で、金額が何倍かになります。',
      );
    }
  } else if (square?.kind === 'card') {
    lines.push('カードマス: カードが1枚手に入ります。');
    if (president.hand.length >= HAND_LIMIT) {
      lines.push(`手札が${HAND_LIMIT}枚を超えるので、1枚を捨てます。`);
    }
  } else if (square?.kind === 'station') {
    const unowned = square.properties.filter((p) => ownerOf(state, p.id) === null).length;
    lines.push(
      square.properties.length === 0
        ? '駅: 物件はありません。'
        : unowned === 0
          ? '駅: 物件はすべて持ち主がいます。'
          : `駅: 持ち主のいない物件が${unowned}件あり、買えます。`,
    );
    if (square.cardShop) lines.push('カード売り場があります。');
    if (square.info && !president.visited.includes(at)) {
      lines.push('初めて止まる駅なので、駅の解説が出ます。');
    }
    if (state.quiz && (square.quizzes?.length ?? 0) > 0) {
      lines.push(isDestination ? 'クイズが出ます。' : 'クイズが出ることがあります。');
    }
  }

  // コボルトが移るのは、確定したとき。いまの経路で確定したときの見込みを示す。
  // 目的地に着くと、出会いで移ったあとに、目的地から最も遠い社長(着いた社長以外)へ付け直される。
  if (isDestination) {
    lines.push('到着すると、コボルトは目的地から最も遠い社長に付きます。');
    return lines;
  }
  const mover = state.currentIndex;
  const after = koboldOnTheWay(state);
  if (state.kobold === mover && after !== null && after !== mover) {
    lines.push(`コボルトを${state.presidents[after]!.name}社長に移せます。`);
  } else if (state.kobold !== mover && after === mover) {
    lines.push('コボルトが付いてしまいます。');
  }
  return lines;
}
