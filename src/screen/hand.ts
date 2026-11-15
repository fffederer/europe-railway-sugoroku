import type { Board } from '../board/types';
import { cardDefinition, HAND_LIMIT, type HeldCard } from '../engine/cards';
import { currentPresident, type GameState } from '../engine/engine';
import { actionButton, dialog, element, presidentLabel } from './assets';

/**
 * 手札の一覧。カードの名前と効果を出す。定期券の残り回数は出さない。
 * action があれば、カードごとにボタンを付ける。
 */
function cardList(
  board: Board,
  hand: HeldCard[],
  action?: (held: HeldCard, index: number) => HTMLElement | null,
): HTMLElement {
  if (hand.length === 0) return element('p', 'hand-none', 'カードなし');
  const list = element('ul', 'hand-list');
  hand.forEach((held, index) => {
    const definition = cardDefinition(board, held.card);
    const text = element(
      'div',
      'hand-card-text',
      element('strong', 'hand-card-name', definition?.name ?? held.card),
      element('span', 'hand-card-description', definition?.description ?? ''),
    );
    const button = action?.(held, index);
    list.append(element('li', 'hand-card', text, ...(button ? [button] : [])));
  });
  return list;
}

/** 手札の見出し: 社長の名前と、手札の枚数。 */
function handHeading(state: GameState, president: number): HTMLElement {
  const { hand } = state.presidents[president]!;
  return element(
    'h3',
    'hand-owner',
    presidentLabel(state.presidents[president]!),
    element('span', 'hand-count', `${hand.length} / ${HAND_LIMIT}枚`),
  );
}

/**
 * 手札と各カードの効果を確認する窓。番の社長の手札を先に、ほかの社長の手札をそのあとに出す。
 * 番の社長がまだ行動を選んでいなければ、ここからカードを1枚使える。
 */
export function createHandDialog(
  board: Board,
  state: GameState,
  use: (index: number) => void,
  close: () => void,
): HTMLElement {
  const canUse = state.turn.phase === 'awaitingRoll';
  const current = state.currentIndex;
  const sections: HTMLElement[] = [];
  const order = [current, ...state.presidents.map((_, i) => i).filter((i) => i !== current)];
  for (const president of order) {
    const { hand } = state.presidents[president]!;
    const list =
      president === current
        ? cardList(board, hand, (held, index) => {
            const button = actionButton('使う', 'buy', () => {
              const name = cardDefinition(board, held.card)?.name ?? held.card;
              if (window.confirm(`「${name}」を使いますか? カードを使った月は、サイコロを振れません。`)) {
                use(index);
              }
            });
            button.disabled = !canUse;
            if (!canUse) button.title = 'カードは、自分の番にサイコロを振る前だけ使えます';
            return button;
          })
        : cardList(board, hand);
    sections.push(element('section', 'hand-section', handHeading(state, president), list));
  }
  return dialog(
    '手札',
    element('h2', '', '手札'),
    element(
      'p',
      '',
      `自分の番に、サイコロを振る代わりにカードを1枚使えます。カードを使った月は、サイコロを振れません。手札は${HAND_LIMIT}枚までです。`,
    ),
    ...sections,
    actionButton('閉じる', 'primary', close),
  );
}

/** 手札が上限を超えた番の社長が、捨てる1枚を選ぶ窓。選ぶまで閉じられない。 */
export function createDiscardDialog(
  board: Board,
  state: GameState,
  discard: (index: number) => void,
): HTMLElement {
  const president = currentPresident(state);
  const newest = president.hand.length - 1;
  return dialog(
    '捨てるカードを選ぶ',
    element('h2', '', '手札がいっぱいです'),
    element(
      'p',
      '',
      `${president.name}社長の手札が${HAND_LIMIT}枚を超えました。捨てるカードを1枚選んでください。`,
    ),
    cardList(board, president.hand, (_, index) => {
      const button = actionButton('捨てる', 'buy', () => discard(index));
      if (index !== newest) return button;
      return element('span', 'hand-card-new', element('span', 'hand-new-badge', '新しいカード'), button);
    }),
  );
}
