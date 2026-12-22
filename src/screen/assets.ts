import { countryOf } from '../board/countries';
import { INDUSTRY_NAMES, type Board, type Property, type StationSquare } from '../board/types';
import { cardDefinition, cardUseProblem } from '../engine/cards';
import {
  buyingPriceOf,
  currentPresident,
  discountOf,
  monopolistOf,
  ownerOf,
  salePriceOf,
  standings,
  type Command,
  type GameState,
  type President,
  type SettlementResult,
  type Standing,
} from '../engine/engine';
import { colorCode } from './colors';
import { formatMoney, moneyElement } from './money';

export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className !== '') node.className = className;
  node.append(...children);
  return node;
}

export function actionButton(
  label: string,
  className: string,
  onClick: () => void,
): HTMLButtonElement {
  const node = element('button', className, label);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

/** 社長の色の丸と、社長の名前。 */
export function presidentLabel(president: President): HTMLSpanElement {
  const chip = element('span', 'color-chip');
  chip.style.setProperty('--president-color', colorCode(president.color));
  return element('span', 'president-label', chip, `${president.name}社長`);
}

/** 独占の印。色だけでなく、記号と文字でも分かるようにする。 */
export function monopolyBadge(president: President): HTMLSpanElement {
  const badge = element('span', 'monopoly-badge', `★ ${president.name}社長が独占`);
  badge.style.setProperty('--president-color', colorCode(president.color));
  return badge;
}

function stationsOf(board: Board): StationSquare[] {
  return board.squares.filter((s): s is StationSquare => s.kind === 'station');
}

/** 物件の一覧の1行。toggle は、持ち主のいない物件に付く「選ぶ」のボタン。 */
type PropertyRow = { property: Property; row: HTMLTableRowElement; toggle: HTMLButtonElement | null };

/**
 * 駅の物件の一覧。名称・種別・価格・収益率・所有者・解説を出す。
 * 持ち主のいない物件には「選ぶ」のボタンを付け、押されたら onToggle に物件を渡す。
 * 割引のカードで買う段階では、持ち主のいない物件の価格を、定価を消して割引の価格で出す。
 */
function propertyTable(
  state: GameState,
  station: StationSquare,
  onToggle: (property: Property) => void,
): { table: HTMLTableElement; rows: PropertyRow[] } {
  const head = element('tr', '');
  for (const title of ['物件', '種別', '価格', '収益率', '所有者']) {
    head.append(element('th', '', title));
  }
  head.append(element('th', '', ''));
  const body = element('tbody', '');
  const rows: PropertyRow[] = [];
  for (const property of station.properties) {
    const owner = ownerOf(state, property.id);
    const price = buyingPriceOf(state, property);
    const priceCell = element('td', 'number', formatMoney(property.price));
    if (owner === null && price !== property.price) {
      priceCell.replaceChildren(
        element('s', 'property-list-price', formatMoney(property.price)),
        element('strong', 'property-discount-price', formatMoney(price)),
      );
    }
    const row = element(
      'tr',
      owner === null ? '' : 'is-owned',
      element(
        'td',
        'property-name',
        element('strong', '', property.name),
        element('span', 'property-description', property.description),
      ),
      element('td', 'property-industry', INDUSTRY_NAMES[property.industry]),
      priceCell,
      element('td', 'number', `${property.ratePercent}%`),
      element(
        'td',
        'property-owner',
        owner === null ? '持ち主なし' : presidentLabel(state.presidents[owner]!),
      ),
    );
    const toggle = owner === null ? actionButton('選ぶ', 'buy', () => onToggle(property)) : null;
    row.append(element('td', '', ...(toggle ? [toggle] : [])));
    body.append(row);
    rows.push({ property, row, toggle });
  }
  return { table: element('table', 'property-table', element('thead', '', head), body), rows };
}

/**
 * 駅に着いた番の社長に、物件を買うかどうかを尋ねる窓。地図の上に重ねて出す。
 * 「はい」で物件を買う窓を開き(onYes)、「いいえ」で買わずに番を終える(onNo)。
 */
export function createBuyingPrompt(
  president: President,
  stationName: string,
  onYes: () => void,
  onNo: () => void,
): HTMLElement {
  const box = element(
    'section',
    'buying buying-prompt',
    element('h2', '', `「${stationName}」に着きました`),
    element('p', 'buying-prompt-question', presidentLabel(president), ' 物件を買いますか？'),
    element(
      'div',
      'buying-prompt-actions',
      actionButton('はい', 'primary', onYes),
      actionButton('いいえ', 'cancel', onNo),
    ),
  );
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', '物件を買いますか？');
  return box;
}

/**
 * 番の社長が止まった駅で、物件を買う窓。地図の上に重ねて出す。
 * 物件をいくつでも選び、合計を確かめてから、まとめて買う。買う前なら、選択を外してやめられる。
 * 手札に割引のカードがあれば、確かめてから使える。使ったあとは割引の価格で買い、割引で買える件数までしか選べない。
 */
export function createBuyingWindow(
  board: Board,
  state: GameState,
  dispatch: (command: Command) => void,
): HTMLElement {
  const president = currentPresident(state);
  const station = stationsOf(board).find((s) => s.id === president.position);
  const box = element('section', 'buying');
  box.setAttribute('role', 'dialog');
  if (!station) return box;
  box.setAttribute('aria-label', `${station.nameKana}の物件`);

  const heading = element('h2', '', `${station.nameKana}の物件`);
  const country = countryOf(station.country);
  if (country) heading.append(element('span', 'station-country', country.nameKana));
  const monopolist = monopolistOf(board, state, station.id);
  if (monopolist !== null) heading.append(monopolyBadge(state.presidents[monopolist]!));
  const discount = discountOf(state);
  const limit = discount?.remaining ?? null;
  if (discount) {
    heading.append(element('span', 'discount-badge', `${discount.percentOff}%引き`));
  }
  const wallet = element(
    'p',
    'buying-wallet',
    presidentLabel(president),
    ' の所持金 ',
    moneyElement('buying-money', president.money),
  );
  const finish = actionButton('購入を終える', 'primary', () => dispatch({ type: 'finishBuying' }));

  // 手札の割引のカード。同じカードを何枚持っていても1つにまとめる。
  const usable = new Map<string, { index: number; name: string; description: string }>();
  for (const [index, held] of president.hand.entries()) {
    const definition = cardDefinition(board, held.card);
    if (!definition || usable.has(definition.id)) continue;
    if (cardUseProblem(board, state, definition) !== null) continue;
    usable.set(definition.id, { index, name: definition.name, description: definition.description });
  }
  let chosenCard: { index: number; name: string; description: string } | null = null;
  const cardQuestion = element('p', '');
  const cardConfirm = element(
    'div',
    'buying-confirm',
    cardQuestion,
    element(
      'div',
      'buying-confirm-actions',
      actionButton('やめる', 'cancel', () => {
        chosenCard = null;
        update();
      }),
      actionButton('使う', 'primary', () => {
        if (chosenCard) dispatch({ type: 'useCard', index: chosenCard.index });
      }),
    ),
  );
  cardConfirm.setAttribute('role', 'group');
  cardConfirm.setAttribute('aria-label', '使う割引のカード');
  cardConfirm.setAttribute('aria-live', 'polite');
  const cardButtons = [...usable.values()].map((card) => {
    const button = actionButton(`🃏 ${card.name}を使う`, 'buy', () => {
      chosenCard = card;
      selected = [];
      update();
    });
    button.title = card.description;
    return button;
  });
  const cards =
    cardButtons.length > 0 ? element('div', 'buying-cards', ...cardButtons) : null;

  // 選んだ物件(選んだ順)。窓を作り直すと、選択は空に戻る。
  let selected: Property[] = [];
  const summary = element('p', '');
  const buy = actionButton('', 'primary', () =>
    dispatch({ type: 'buyProperties', properties: selected.map((p) => p.id) }),
  );
  const clear = actionButton('選択をやめる', 'cancel', () => {
    selected = [];
    update();
  });
  const cart = element(
    'div',
    'buying-confirm',
    summary,
    element('div', 'buying-confirm-actions', clear, buy),
  );
  cart.setAttribute('role', 'group');
  cart.setAttribute('aria-label', '選んだ物件');
  cart.setAttribute('aria-live', 'polite');

  const { table, rows } = propertyTable(state, station, (property) => {
    selected = selected.includes(property)
      ? selected.filter((p) => p !== property)
      : [...selected, property];
    update();
  });

  /** 選択に合わせて、行の印・押せるボタン・合計の表示を直す。 */
  const update = (): void => {
    if (selected.length > 0) chosenCard = null;
    cardConfirm.hidden = chosenCard === null;
    if (cards) cards.hidden = chosenCard !== null;
    if (chosenCard) {
      cardQuestion.replaceChildren(
        `「${chosenCard.name}」を使いますか？`,
        element('span', 'buying-confirm-rest', chosenCard.description),
      );
    }
    const total = selected.reduce((sum, p) => sum + buyingPriceOf(state, p), 0);
    const rest = president.money - total;
    const limitReached = limit !== null && selected.length >= limit;
    for (const { property, row, toggle } of rows) {
      if (!toggle) continue;
      const chosen = selected.includes(property);
      row.classList.toggle('is-selected', chosen);
      toggle.textContent = chosen ? '✓ 選択中' : '選ぶ';
      toggle.setAttribute('aria-pressed', String(chosen));
      toggle.setAttribute('aria-label', `${property.name}を選ぶ`);
      // まだ選んでいない物件は、残りの所持金で買えるものだけを選べる。割引で買える件数までしか選べない。
      const tooExpensive = buyingPriceOf(state, property) > rest;
      toggle.disabled = !chosen && (tooExpensive || limitReached);
      toggle.title = !toggle.disabled
        ? ''
        : tooExpensive
          ? '所持金が足りません'
          : `割引で買えるのは${limit}件までです`;
    }
    const some = selected.length > 0;
    cart.hidden = !some;
    // 物件やカードを選んでいる間は、購入を終えるボタンを隠す(押し間違いを防ぐ)。
    finish.hidden = some || chosenCard !== null;
    if (!some) return;
    const what = selected.length === 1 ? `「${selected[0]!.name}」` : `選んだ ${selected.length}件`;
    const price = selected.length === 1 ? formatMoney(total) : `合計 ${formatMoney(total)}`;
    summary.replaceChildren(
      `${what}を ${price} で買いますか？`,
      element('span', 'buying-confirm-rest', `買ったあとの所持金は ${formatMoney(rest)}`),
    );
    buy.textContent = selected.length === 1 ? '買う' : `${selected.length}件をまとめて買う`;
  };
  update();

  box.append(
    element('header', 'buying-header', heading, wallet),
    element(
      'p',
      'buying-hint',
      !discount
        ? '買う物件を選んでください。いくつでも選んで、まとめて買えます。'
        : limit === null
          ? `カードの効果で、持ち主のいない物件を${discount.percentOff}%引きで、何件でも買えます。総資産には定価で数えます。`
          : `カードの効果で、物件を${limit}件だけ、${discount.percentOff}%引きで買えます。そのあとは定価で買えます。総資産には定価で数えます。`,
    ),
    element('div', 'buying-list', table),
    ...(cards ? [cards] : []),
    cardConfirm,
    cart,
    finish,
  );
  return box;
}

/**
 * 所持金がマイナスになった番の社長が、売る物件を選ぶ窓。地図の上に重ねて出す。
 * 物件をいくつでも選び、売ったあとの所持金を確かめてから、まとめて売る。売る前なら、選択を外してやめられる。
 * 所持金が 0円以上に戻る分を選んだら、それ以上は選べない。
 */
export function createSellingWindow(
  board: Board,
  state: GameState,
  dispatch: (command: Command) => void,
): HTMLElement {
  const president = currentPresident(state);
  const index = state.currentIndex;
  const box = element('section', 'buying selling');
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', '物件の売却');

  const wallet = element(
    'p',
    'buying-wallet',
    presidentLabel(president),
    ' の所持金 ',
    moneyElement('buying-money', president.money),
  );

  // 選んだ物件(選んだ順)。窓を作り直すと、選択は空に戻る。
  let selected: Property[] = [];
  const summary = element('p', '');
  const sell = actionButton('', 'primary', () =>
    dispatch({ type: 'sellProperties', properties: selected.map((p) => p.id) }),
  );
  const clear = actionButton('選択をやめる', 'cancel', () => {
    selected = [];
    update();
  });
  const confirm = element(
    'div',
    'buying-confirm',
    summary,
    element('div', 'buying-confirm-actions', clear, sell),
  );
  confirm.setAttribute('role', 'group');
  confirm.setAttribute('aria-label', '選んだ物件');
  confirm.setAttribute('aria-live', 'polite');

  const head = element('tr', '');
  for (const title of ['駅', '物件', '定価', '売値(半額)', '']) head.append(element('th', '', title));
  const body = element('tbody', '');
  const rows: { property: Property; row: HTMLTableRowElement; toggle: HTMLButtonElement }[] = [];
  for (const station of stationsOf(board)) {
    const monopolized = monopolistOf(board, state, station.id) === index;
    for (const property of station.properties) {
      if (ownerOf(state, property.id) !== index) continue;
      const toggle = actionButton('選ぶ', 'buy', () => {
        selected = selected.includes(property)
          ? selected.filter((p) => p !== property)
          : [...selected, property];
        update();
      });
      toggle.setAttribute('aria-label', `${property.name}を選ぶ`);
      const place = element('td', '', station.nameKana);
      if (monopolized) place.append(element('span', 'monopoly-mark', '★独占'));
      const row = element(
        'tr',
        '',
        place,
        element('td', 'property-name', element('strong', '', property.name)),
        element('td', 'number', formatMoney(property.price)),
        element('td', 'number', formatMoney(salePriceOf(property))),
        element('td', '', toggle),
      );
      body.append(row);
      rows.push({ property, row, toggle });
    }
  }

  /** 選択に合わせて、行の印・押せるボタン・合計の表示を直す。 */
  const update = (): void => {
    const total = selected.reduce((sum, p) => sum + salePriceOf(p), 0);
    const rest = president.money + total;
    for (const { property, row, toggle } of rows) {
      const chosen = selected.includes(property);
      row.classList.toggle('is-selected', chosen);
      toggle.textContent = chosen ? '✓ 選択中' : '選ぶ';
      toggle.setAttribute('aria-pressed', String(chosen));
      // 売れるのは所持金がマイナスの間だけなので、0円以上に戻る分を選んだら、それ以上は選べない。
      toggle.disabled = !chosen && rest >= 0;
      toggle.title = toggle.disabled ? 'これ以上、売る必要はありません' : '';
    }
    const some = selected.length > 0;
    confirm.hidden = !some;
    if (!some) return;
    const what = selected.length === 1 ? `「${selected[0]!.name}」` : `選んだ ${selected.length}件`;
    const price = selected.length === 1 ? formatMoney(total) : `合計 ${formatMoney(total)}`;
    summary.replaceChildren(
      `${what}を ${price} で売りますか？`,
      element('span', 'buying-confirm-rest', `売ったあとの所持金は ${formatMoney(rest)}`),
    );
    sell.textContent = selected.length === 1 ? '売る' : `${selected.length}件をまとめて売る`;
  };
  update();

  box.append(
    element('header', 'buying-header', element('h2', '', '物件の売却'), wallet),
    element(
      'p',
      'buying-hint',
      '所持金がマイナスです。所持金が 0円以上になるまで、売る物件を選んでください(定価の半額で売れます)。いくつでも選んで、まとめて売れます。物件がなくなっても足りない分は、借金として持ち越します。',
    ),
    element('div', 'buying-list', element('table', 'property-table', element('thead', '', head), body)),
    confirm,
  );
  return box;
}

/**
 * 順位の表。順位の高い順に並べる。
 * rows に income(決算の収益)があれば、収益の列を足す。
 */
function standingsTable(state: GameState, rows: (Standing & { income?: number })[]): HTMLTableElement {
  const withIncome = rows.some((r) => r.income !== undefined);
  const head = element('tr', '');
  const titles = ['順位', '社長', ...(withIncome ? ['収益'] : []), '所持金', '総資産'];
  for (const title of titles) head.append(element('th', '', title));
  const body = element('tbody', '');
  const sorted = [...rows].sort((a, b) => a.rank - b.rank || a.president - b.president);
  for (const row of sorted) {
    const line = element(
      'tr',
      '',
      element('td', 'number', `${row.rank}位`),
      element('td', '', presidentLabel(state.presidents[row.president]!)),
    );
    if (withIncome) line.append(element('td', 'number tone-gain', `＋${formatMoney(row.income ?? 0)}`));
    line.append(
      element('td', '', moneyElement('number', row.money)),
      element('td', '', moneyElement('number', row.totalAssets)),
    );
    body.append(line);
  }
  return element('table', 'standings-table', element('thead', '', head), body);
}

/** 各社長の所有物件を、駅ごとにまとめた一覧。独占している駅には印を付ける。 */
function holdings(board: Board, state: GameState): HTMLElement {
  const box = element('div', 'holdings');
  state.presidents.forEach((president, index) => {
    const section = element('section', 'holding', element('h3', '', presidentLabel(president)));
    const list = element('ul', '');
    for (const station of stationsOf(board)) {
      const owned = station.properties.filter((p) => ownerOf(state, p.id) === index);
      if (owned.length === 0) continue;
      const item = element('li', '', element('strong', '', station.nameKana));
      if (monopolistOf(board, state, station.id) === index) {
        item.append(element('span', 'monopoly-mark', '★独占'));
      }
      const names = owned.map(
        (p) => `${p.name}(${INDUSTRY_NAMES[p.industry]}・${formatMoney(p.price)}・${p.ratePercent}%)`,
      );
      item.append(element('span', 'holding-properties', names.join('、')));
      list.append(item);
    }
    section.append(list.children.length > 0 ? list : element('p', 'holding-none', '物件なし'));
    box.append(section);
  });
  return box;
}

/** いまの順位の表と、各社長の所有物件。 */
export function assetsOverview(board: Board, state: GameState): HTMLElement[] {
  return [standingsTable(state, standings(board, state)), holdings(board, state)];
}

/** 画面の全体に重ねる窓。 */
export function dialog(label: string, ...children: (Node | string)[]): HTMLElement {
  const card = element('section', 'dialog-card', ...children);
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-label', label);
  return element('div', 'dialog', card);
}

/** 総資産と順位、各社長の所有物件を確認する窓。 */
export function createAssetsDialog(board: Board, state: GameState, close: () => void): HTMLElement {
  return dialog(
    '資産と物件',
    element('h2', '', '資産と物件'),
    ...assetsOverview(board, state),
    actionButton('閉じる', 'primary', close),
  );
}

/** 決算の結果の窓。全社長の収益・所持金・総資産・順位を出す。 */
export function createSettlementDialog(
  state: GameState,
  year: number,
  results: SettlementResult[],
  close: () => void,
): HTMLElement {
  return dialog(
    `${year}年目の決算`,
    element('h2', '', `${year}年目の決算`),
    element('p', '', '物件の収益を受け取りました。独占している駅の収益は2倍です。'),
    standingsTable(state, results),
    actionButton('閉じる', 'primary', close),
  );
}
