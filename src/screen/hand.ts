import type { Board } from '../board/types';
import { cardDefinition, cardUseProblem, HAND_LIMIT, needsTarget, type HeldCard } from '../engine/cards';
import { currentPresident, type GameState } from '../engine/engine';
import { actionButton, dialog, element, presidentLabel } from './assets';
import { conditionLabels } from './condition';

/** 手札の一覧の1行。button は、カードごとに付けるボタン。 */
type CardRow = { held: HeldCard; index: number; item: HTMLLIElement; button: HTMLButtonElement };

function cardName(board: Board, held: HeldCard): string {
  return cardDefinition(board, held.card)?.name ?? held.card;
}

/**
 * 手札の一覧。カードの名前と効果を出す。定期券の残り回数は出さない。
 * カードごとに label のボタンを付け、押されたら onPress に手札の中の番号を渡す。
 */
export function cardList(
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
 * 対象の社長を選ぶカードでは、使う前に、対象の社長を選ぶ。use には、手札の中の番号と、選んだ社長を渡す。
 */
export function createHandDialog(
  board: Board,
  state: GameState,
  use: (index: number, target?: number) => void,
  close: () => void,
): HTMLElement {
  const president = currentPresident(state);
  const canUse = state.turn.phase === 'awaitingRoll';

  let selected: number | null = null;
  let target: number | null = null;
  const summary = element('p', '');
  // 対象にできるのは、自分以外の社長。
  const targetButtons = state.presidents.flatMap((other, index) => {
    if (index === state.currentIndex) return [];
    const button = actionButton('', 'hand-target', () => {
      target = index;
      update();
    });
    button.append(
      presidentLabel(other),
      ...conditionLabels(state, index).map((label) => element('span', 'president-condition', label)),
    );
    return [{ index, button }];
  });
  const targets = element('div', 'hand-targets', ...targetButtons.map(({ button }) => button));
  targets.setAttribute('role', 'group');
  targets.setAttribute('aria-label', '対象の社長');
  const useButton = actionButton('使う', 'primary', () => {
    if (selected === null) return;
    if (target === null) use(selected);
    else use(selected, target);
  });
  const confirm = element(
    'div',
    'buying-confirm',
    summary,
    targets,
    element(
      'div',
      'buying-confirm-actions',
      actionButton('やめる', 'cancel', () => {
        selected = null;
        target = null;
        update();
      }),
      useButton,
    ),
  );
  confirm.setAttribute('role', 'group');
  confirm.setAttribute('aria-label', '選んだカード');
  confirm.setAttribute('aria-live', 'polite');
  const closeButton = actionButton('閉じる', 'primary', close);

  const { list, rows } = cardList(board, president.hand, '使う', (index) => {
    selected = selected === index ? null : index;
    target = null;
    update();
  });

  /** カードを選べない理由。選べるなら空。 */
  const blockedReason = (held: HeldCard): string => {
    if (!canUse) return 'カードは、自分の番にサイコロを振る前だけ使えます';
    const definition = cardDefinition(board, held.card);
    const problem = definition ? cardUseProblem(board, state, definition) : null;
    if (problem === 'noDebt') return '借金がないときは使えません';
    if (problem === 'noKobold') return 'コボルトが付いていないときは使えません';
    if (problem === 'notAtStation') return '駅にいるときだけ使えます';
    if (problem === 'nothingToBuy') return 'この駅には、持ち主のいない物件がありません';
    return '';
  };

  /** 選択に合わせて、行の印と確認の表示を直す。 */
  const update = (): void => {
    for (const { held, index, item, button } of rows) {
      const chosen = selected === index;
      const blocked = blockedReason(held);
      item.classList.toggle('is-selected', chosen);
      button.textContent = chosen ? '✓ 選択中' : '使う';
      button.setAttribute('aria-pressed', String(chosen));
      button.disabled = blocked !== '';
      button.title = blocked;
      // 使えない理由は、カードの説明の下にも出す(押せないボタンの説明は、見落としやすい)。
      item.classList.toggle('is-blocked', blocked !== '' && canUse);
      item.querySelector('.hand-card-blocked')?.remove();
      if (blocked !== '' && canUse) {
        item.querySelector('.hand-card-text')?.append(element('span', 'hand-card-blocked', blocked));
      }
    }
    const row = rows.find((r) => r.index === selected);
    confirm.hidden = !row;
    // カードを選んでいる間は、閉じるボタンを隠す(押し間違いを防ぐ)。
    closeButton.hidden = Boolean(row);
    if (!row) return;
    const definition = cardDefinition(board, row.held.card);
    const targeting = definition !== undefined && needsTarget(definition.effect);
    targets.hidden = !targeting;
    for (const { index, button } of targetButtons) {
      button.classList.toggle('is-selected', target === index);
      button.setAttribute('aria-pressed', String(target === index));
    }
    // 対象を選ぶカードは、対象を選ぶまで使えない。
    useButton.disabled = targeting && target === null;
    summary.replaceChildren(
      targeting
        ? `「${cardName(board, row.held)}」を、どの社長に使いますか？`
        : `「${cardName(board, row.held)}」を使いますか？`,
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

/**
 * 手札が上限を超えた番の社長が、捨てる1枚を選ぶ窓。選ぶまで閉じられない。
 * 押し間違いを防ぐため、カードを選んだら、捨ててよいかを確かめてから捨てる。
 */
export function createDiscardDialog(
  board: Board,
  state: GameState,
  discard: (index: number) => void,
): HTMLElement {
  const president = currentPresident(state);
  let selected: number | null = null;
  const summary = element('p', '');
  const discardButton = actionButton('捨てる', 'primary', () => {
    if (selected !== null) discard(selected);
  });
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
      discardButton,
    ),
  );
  confirm.setAttribute('role', 'group');
  confirm.setAttribute('aria-label', '選んだカード');
  confirm.setAttribute('aria-live', 'polite');

  const { list, rows } = cardList(board, president.hand, '捨てる', (index) => {
    selected = selected === index ? null : index;
    update();
  });
  // 手に入れたばかりのカード(手札の最後)に、印を付ける。
  const newest = rows.at(-1);
  newest?.button.before(element('span', 'hand-new-badge', '新しいカード'));

  /** 選択に合わせて、行の印と確認の表示を直す。 */
  const update = (): void => {
    for (const { index, item, button } of rows) {
      const chosen = selected === index;
      item.classList.toggle('is-selected', chosen);
      button.textContent = chosen ? '✓ 選択中' : '捨てる';
      button.setAttribute('aria-pressed', String(chosen));
    }
    const row = rows.find((r) => r.index === selected);
    confirm.hidden = !row;
    if (!row) return;
    summary.replaceChildren(
      `「${cardName(board, row.held)}」を捨てますか？`,
      element('span', 'buying-confirm-rest', '捨てたカードは戻りません。'),
    );
    discardButton.focus();
  };
  update();

  return dialog(
    '捨てるカードを選ぶ',
    element('h2', '', '手札がいっぱいです'),
    element(
      'p',
      '',
      `${president.name}社長の手札が${HAND_LIMIT}枚を超えました。捨てるカードを1枚選んでください。`,
    ),
    list,
    confirm,
  );
}
