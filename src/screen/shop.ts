import type { Board, CardDefinition } from '../board/types';
import { cardDefinition, HAND_LIMIT } from '../engine/cards';
import {
  cardSalePriceOf,
  currentPresident,
  shopLineup,
  shopPriceFactor,
  shopPriceOf,
  type Command,
  type GameState,
} from '../engine/engine';
import { actionButton, dialog, element, presidentLabel } from './assets';
import { cardList } from './hand';
import { formatMoney, moneyElement } from './money';

/** 売り場で選んでいるもの。買うカードか、売る手札(手札の中の番号)。 */
type Selection = { kind: 'buy'; card: CardDefinition } | { kind: 'sell'; index: number };

/**
 * 番の社長が止まった駅の、カード売り場の窓。地図の上に重ねて出す。
 * 品ぞろえは、止まったときに抽選した4種。カードを1枚選び、価格を確かめてから買う。続けて何枚でも買える。
 * 手札が上限の枚数のときは、買う前に、代わりに捨てる1枚を選ぶ。
 * 手札のカードを、売り場での価格の1/4で売ることもできる。
 */
export function createShopWindow(
  board: Board,
  state: GameState,
  dispatch: (command: Command) => void,
): HTMLElement {
  const president = currentPresident(state);
  const station = board.squares.find((s) => s.id === president.position);
  const name = station?.kind === 'station' ? station.nameKana : '';
  const title = `${name}のカード売り場`;
  const box = element('section', 'buying shop');
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', title);

  const full = president.hand.length >= HAND_LIMIT;
  const wallet = element(
    'p',
    'buying-wallet',
    presidentLabel(president),
    ' の所持金 ',
    moneyElement('buying-money', president.money),
    element('span', 'shop-hand-count', `手札 ${president.hand.length} / ${HAND_LIMIT}枚`),
  );
  const factor = shopPriceFactor(state);
  const hint = element(
    'p',
    'buying-hint',
    '買うカードか、売る手札を選んでください。続けて何枚でも買ったり売ったりできます。',
    full ? `手札がいっぱい(${HAND_LIMIT}枚)なので、買うときは、代わりに捨てるカードを1枚選びます。` : '',
    factor > 1 ? `ダイヤ改正で、価格は1年目の${factor}倍になっています。` : '',
  );
  const finish = actionButton('売り場を出る', 'primary', () => dispatch({ type: 'finishShopping' }));

  let selected: Selection | null = null;
  // 手札がいっぱいのときに、代わりに捨てるカード(手札の中の番号)。
  let discard: number | null = null;
  const summary = element('p', '');
  const act = actionButton('買う', 'primary', () => {
    if (!selected) return;
    if (selected.kind === 'sell') {
      dispatch({ type: 'sellCard', index: selected.index });
      return;
    }
    const card = selected.card.id;
    dispatch(discard === null ? { type: 'buyCard', card } : { type: 'buyCard', card, discard });
  });
  const cancel = actionButton('やめる', 'cancel', () => {
    selected = null;
    discard = null;
    update();
  });
  const confirm = element(
    'div',
    'buying-confirm',
    summary,
    element('div', 'buying-confirm-actions', cancel, act),
  );
  confirm.setAttribute('role', 'group');
  confirm.setAttribute('aria-label', '選んだカード');
  confirm.setAttribute('aria-live', 'polite');

  const tableOf = (headings: string[], body: HTMLElement): HTMLElement => {
    const head = element('tr', '');
    for (const heading of headings) head.append(element('th', '', heading));
    return element('table', 'property-table', element('thead', '', head), body);
  };
  const cardCell = (definition: CardDefinition | undefined, fallback: string): HTMLElement =>
    element(
      'td',
      'property-name',
      element('strong', '', definition?.name ?? fallback),
      element('span', 'property-description', definition?.description ?? ''),
    );

  // 売り場の品ぞろえ。
  const buyBody = element('tbody', '');
  const buyRows = shopLineup(board, state).map((card) => {
    const price = shopPriceOf(state, card);
    const toggle = actionButton('選ぶ', 'buy', () => {
      selected = selected?.kind === 'buy' && selected.card === card ? null : { kind: 'buy', card };
      discard = null;
      update();
    });
    toggle.setAttribute('aria-label', `${card.name}を選ぶ`);
    const row = element(
      'tr',
      '',
      cardCell(card, card.id),
      element('td', 'number', formatMoney(price)),
      element('td', '', toggle),
    );
    buyBody.append(row);
    return { card, price, row, toggle };
  });

  // 売れる手札。売り場に置けないカードは売れない。
  const sellBody = element('tbody', '');
  const sellRows = president.hand.map((held, index) => {
    const definition = cardDefinition(board, held.card);
    const price = definition ? cardSalePriceOf(state, definition) : null;
    const cardName = definition?.name ?? held.card;
    const toggle = actionButton('選ぶ', 'buy', () => {
      selected = selected?.kind === 'sell' && selected.index === index ? null : { kind: 'sell', index };
      discard = null;
      update();
    });
    toggle.setAttribute('aria-label', `${cardName}を売るために選ぶ`);
    const row = element(
      'tr',
      '',
      cardCell(definition, held.card),
      element('td', 'number', price === null ? '売れません' : formatMoney(price)),
      element('td', '', toggle),
    );
    sellBody.append(row);
    return { index, cardName, price, row, toggle };
  });

  const shelf = element(
    'div',
    'shop-sections',
    element('h3', 'shop-section-title', '売り場のカード'),
    tableOf(['カード', '価格', ''], buyBody),
    element('h3', 'shop-section-title', '手札を売る(価格の1/4)'),
    sellRows.length > 0
      ? tableOf(['カード', '売り値', ''], sellBody)
      : element('p', 'hand-none', 'カードなし'),
  );

  // 手札がいっぱいのときに、買うカードを選んだあとで出す、捨てるカードの一覧。
  const hand = cardList(board, president.hand, '捨てる', (index) => {
    discard = discard === index ? null : index;
    update();
  });
  const discarding = element(
    'div',
    'shop-discard',
    element('p', 'buying-hint', '手札がいっぱいです。代わりに捨てるカードを1枚選んでください。'),
    hand.list,
  );
  const listArea = element('div', 'buying-list', shelf);

  /** 選択に合わせて、行の印・押せるボタン・確認の表示を直す。 */
  const update = (): void => {
    for (const { card, price, row, toggle } of buyRows) {
      const chosen = selected?.kind === 'buy' && selected.card === card;
      row.classList.toggle('is-selected', chosen);
      toggle.textContent = chosen ? '✓ 選択中' : '選ぶ';
      toggle.setAttribute('aria-pressed', String(chosen));
      toggle.disabled = price > president.money;
      toggle.title = toggle.disabled ? '所持金が足りません' : '';
    }
    for (const { index, price, row, toggle } of sellRows) {
      const chosen = selected?.kind === 'sell' && selected.index === index;
      row.classList.toggle('is-selected', chosen);
      toggle.textContent = chosen ? '✓ 選択中' : '選ぶ';
      toggle.setAttribute('aria-pressed', String(chosen));
      toggle.disabled = price === null;
      toggle.title = toggle.disabled ? 'このカードは売り場で売れません' : '';
    }
    for (const { index, item, button } of hand.rows) {
      const chosen = discard === index;
      item.classList.toggle('is-selected', chosen);
      button.textContent = chosen ? '✓ 捨てる' : '捨てる';
      button.setAttribute('aria-pressed', String(chosen));
    }
    const choosingDiscard = selected?.kind === 'buy' && full;
    // 捨てるカードを選ぶ間は、売り場の一覧の代わりに、手札を出す。
    listArea.replaceChildren(choosingDiscard ? discarding : shelf);
    confirm.hidden = selected === null;
    // カードを選んでいる間は、売り場を出るボタンを隠す(押し間違いを防ぐ)。
    finish.hidden = selected !== null;
    if (!selected) return;
    if (selected.kind === 'sell') {
      const { index } = selected;
      const row = sellRows.find((r) => r.index === index);
      const price = row?.price ?? 0;
      act.textContent = '売る';
      act.disabled = false;
      summary.replaceChildren(
        `手札の「${row?.cardName ?? ''}」を ${formatMoney(price)} で売りますか？`,
        element('span', 'buying-confirm-rest', `売ったあとの所持金は ${formatMoney(president.money + price)}`),
      );
      return;
    }
    const price = shopPriceOf(state, selected.card);
    act.textContent = '買う';
    act.disabled = choosingDiscard && discard === null;
    summary.replaceChildren(
      `「${selected.card.name}」を ${formatMoney(price)} で買いますか？`,
      element('span', 'buying-confirm-rest', `買ったあとの所持金は ${formatMoney(president.money - price)}`),
    );
  };
  update();

  box.append(
    element('header', 'buying-header', element('h2', '', `🎫 ${title}`), wallet),
    hint,
    listArea,
    confirm,
    finish,
  );
  return box;
}

/** ダイヤ改正の告知の窓。全社長に向けて、売り場の価格が上がったことを知らせる。 */
export function createTimetableDialog(year: number, factor: number, close: () => void): HTMLElement {
  return dialog(
    'ダイヤ改正',
    element('h2', '', '📢 ダイヤ改正'),
    element(
      'p',
      '',
      `${year}年目の4月になり、ダイヤ改正が行われました。カード売り場の全カードの価格が、これまでの2倍(1年目の${factor}倍)になります。`,
    ),
    element('p', '', 'カードマスで手に入るカードには、影響しません。'),
    actionButton('閉じる', 'primary', close),
  );
}
