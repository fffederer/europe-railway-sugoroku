import type { Board } from '../board/types';
import { cardDefinition, HAND_LIMIT, type HeldCard } from '../engine/cards';
import { currentPresident, type GameState } from '../engine/engine';
import { actionButton, dialog, element, presidentLabel } from './assets';

/** 手札の一覧の1行。button は、カードごとに付けるボタン。 */
type CardRow = { held: HeldCard; index: number; item: HTMLLIElement; button: HTMLButtonElement };

function cardName(board: Board, held: HeldCard): string {
  return cardDefinition(board, held.card)?.name ?? held.card;
}

/**
 * 手札の一覧。カードの名前と効果を出す。定期券の残り回数は出さない。
 * カードごとに label のボタンを付け、押されたら onPress に手札の中の番号を渡す。
 */
function cardList(
  board: Board,
  hand: HeldCard[],
  label: string,
  onPress: (index: number) => void,
): { list: HTMLElement; rows: CardRow[] } {
  if (hand.length === 0) return { list: element('p', 'hand-none', 'カードなし'), rows: [] };
  const list = element('ul', 'hand-list');
  const rows = hand.map((held, index) => {
    const text = element(
      'div',
      'hand-card-text',
      element('strong', 'hand-card-name', cardName(board, held)),
      element('span', 'hand-card-description', cardDefinition(board, held.card)?.description ?? ''),
    );
    const button = actionButton(label, 'buy', () => onPress(index));
    const item = element('li', 'hand-card', text, button);
    list.append(item);
    return { held, index, item, button };
  });
  return { list, rows };
}

/**
 * 番の社長が、自分の手札と各カードの効果を確認する窓。ほかの社長の手札は出さない。
 * まだ行動を選んでいなければ、ここからカードを1枚選び、確かめてから使える。
 */
export function createHandDialog(
  board: Board,
  state: GameState,
  use: (index: number) => void,
  close: () => void,
): HTMLElement {
  const president = currentPresident(state);
  const canUse = state.turn.phase === 'awaitingRoll';

  let selected: number | null = null;
  const summary = element('p', '');
  const confirm = element(
    'div',
    'buying-confirm',
    summary,
    element(
      'div',
      'buying-confirm-actions',
      actionButton('やめる', 'cancel', () => {
        selected = null;
        update();
      }),
      actionButton('使う', 'primary', () => {
        if (selected !== null) use(selected);
      }),
    ),
  );
  confirm.setAttribute('role', 'group');
  confirm.setAttribute('aria-label', '選んだカード');
  confirm.setAttribute('aria-live', 'polite');
  const closeButton = actionButton('閉じる', 'primary', close);

  const { list, rows } = cardList(board, president.hand, '使う', (index) => {
    selected = selected === index ? null : index;
    update();
  });

  /** 選択に合わせて、行の印と確認の表示を直す。 */
  const update = (): void => {
    for (const { index, item, button } of rows) {
      const chosen = selected === index;
      item.classList.toggle('is-selected', chosen);
      button.textContent = chosen ? '✓ 選択中' : '使う';
      button.setAttribute('aria-pressed', String(chosen));
      button.disabled = !canUse;
      button.title = canUse ? '' : 'カードは、自分の番にサイコロを振る前だけ使えます';
    }
    const row = rows.find((r) => r.index === selected);
    confirm.hidden = !row;
    // カードを選んでいる間は、閉じるボタンを隠す(押し間違いを防ぐ)。
    closeButton.hidden = Boolean(row);
    if (!row) return;
    summary.replaceChildren(
      `「${cardName(board, row.held)}」を使いますか？`,
      element('span', 'buying-confirm-rest', 'カードを使った月は、サイコロを振れません。'),
    );
  };
  update();

  return dialog(
    '手札',
    element(
      'h2',
      'hand-owner',
      element('span', '', presidentLabel(president), ' の手札'),
      element('span', 'hand-count', `${president.hand.length} / ${HAND_LIMIT}枚`),
    ),
    element(
      'p',
      '',
      `自分の番に、サイコロを振る代わりにカードを1枚使えます。カードを使った月は、サイコロを振れません。手札は${HAND_LIMIT}枚までです。`,
    ),
    list,
    confirm,
    closeButton,
  );
}

/** 手札が上限を超えた番の社長が、捨てる1枚を選ぶ窓。選ぶまで閉じられない。 */
export function createDiscardDialog(
  board: Board,
  state: GameState,
  discard: (index: number) => void,
): HTMLElement {
  const president = currentPresident(state);
  const { list, rows } = cardList(board, president.hand, '捨てる', discard);
  // 手に入れたばかりのカード(手札の最後)に、印を付ける。
  const newest = rows.at(-1);
  newest?.button.before(element('span', 'hand-new-badge', '新しいカード'));
  return dialog(
    '捨てるカードを選ぶ',
    element('h2', '', '手札がいっぱいです'),
    element(
      'p',
      '',
      `${president.name}社長の手札が${HAND_LIMIT}枚を超えました。捨てるカードを1枚選んでください。`,
    ),
    list,
  );
}
