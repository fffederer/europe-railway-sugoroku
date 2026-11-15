import type { Board, Industry, Property, StationSquare } from '../board/types';
import {
  currentPresident,
  monopolistOf,
  ownerOf,
  standings,
  type Command,
  type GameState,
  type President,
  type SettlementResult,
  type Standing,
} from '../engine/engine';
import { colorCode } from './colors';
import { formatMoney, moneyElement } from './money';

/** 物件の業種の呼び名。 */
export const INDUSTRY_NAMES: Record<Industry, string> = {
  food: '農業・食品',
  manufacturing: '工業',
  commerce: '商業',
  tourism: '観光・名所',
  culture: '文化・芸術',
};

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className !== '') node.className = className;
  node.append(...children);
  return node;
}

function actionButton(label: string, className: string, onClick: () => void): HTMLButtonElement {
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
function monopolyBadge(president: President): HTMLSpanElement {
  const badge = element('span', 'monopoly-badge', `★ ${president.name}社長が独占`);
  badge.style.setProperty('--president-color', colorCode(president.color));
  return badge;
}

function stationsOf(board: Board): StationSquare[] {
  return board.squares.filter((s): s is StationSquare => s.kind === 'station');
}

/**
 * 駅の物件の一覧。名称・業種・価格・収益率・所有者・解説を出す。
 * 持ち主のいない物件には「買う」のボタンを付け、番の社長の所持金で足りないものは押せなくする。
 * 「買う」が押されたら、その物件と行を onSelect に渡す(買うのは、確認のあと)。
 */
function propertyTable(
  state: GameState,
  station: StationSquare,
  onSelect: (property: Property, row: HTMLTableRowElement) => void,
): HTMLTableElement {
  const head = element('tr', '');
  for (const title of ['物件', '業種', '価格', '収益率', '所有者']) {
    head.append(element('th', '', title));
  }
  head.append(element('th', '', ''));
  const body = element('tbody', '');
  for (const property of station.properties) {
    const owner = ownerOf(state, property.id);
    const source = element('a', 'property-source', '出典');
    source.href = property.source;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    const row = element(
      'tr',
      owner === null ? '' : 'is-owned',
      element(
        'td',
        'property-name',
        element('strong', '', property.name),
        element('span', 'property-description', property.description, ' ', source),
      ),
      element('td', 'property-industry', INDUSTRY_NAMES[property.industry]),
      element('td', 'number', formatMoney(property.price)),
      element('td', 'number', `${property.ratePercent}%`),
      element(
        'td',
        'property-owner',
        owner === null ? '持ち主なし' : presidentLabel(state.presidents[owner]!),
      ),
    );
    const cell = element('td', '');
    if (owner === null) {
      const affordable = property.price <= currentPresident(state).money;
      const buy = actionButton('買う', 'buy', () => onSelect(property, row));
      buy.disabled = !affordable;
      if (!affordable) buy.title = '所持金が足りません';
      buy.setAttribute('aria-label', `${property.name}を買う`);
      cell.append(buy);
    }
    row.append(cell);
    body.append(row);
  }
  return element('table', 'property-table', element('thead', '', head), body);
}

/** 番の社長が止まった駅で、物件を買う窓。地図の上に重ねて出す。 */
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
  const monopolist = monopolistOf(board, state, station.id);
  if (monopolist !== null) heading.append(monopolyBadge(state.presidents[monopolist]!));
  const wallet = element(
    'p',
    'buying-wallet',
    presidentLabel(president),
    ' の所持金 ',
    moneyElement('buying-money', president.money),
  );
  const finish = actionButton('購入を終える', 'primary', () => dispatch({ type: 'finishBuying' }));

  // 「買う」を押すと、買う前に確認を出す。「やめる」で取り消せる。
  const confirmation = element('div', 'buying-confirm');
  confirmation.setAttribute('role', 'alertdialog');
  confirmation.hidden = true;
  const table = propertyTable(state, station, (property, row) => {
    const cancel = (): void => {
      row.classList.remove('is-selected');
      confirmation.hidden = true;
      finish.hidden = false;
    };
    for (const selected of table.querySelectorAll('.is-selected')) {
      selected.classList.remove('is-selected');
    }
    row.classList.add('is-selected');
    const confirm = actionButton('買う', 'primary', () =>
      dispatch({ type: 'buyProperty', property: property.id }),
    );
    confirmation.replaceChildren(
      element(
        'p',
        '',
        `「${property.name}」を ${formatMoney(property.price)} で買いますか？`,
        element(
          'span',
          'buying-confirm-rest',
          `買ったあとの所持金は ${formatMoney(president.money - property.price)}`,
        ),
      ),
      element('div', 'buying-confirm-actions', actionButton('やめる', 'cancel', cancel), confirm),
    );
    confirmation.setAttribute('aria-label', `${property.name}を買う確認`);
    confirmation.hidden = false;
    // 確認が出ている間は、購入を終えるボタンを隠す(押し間違いを防ぐ)。
    finish.hidden = true;
    confirm.focus();
  });

  box.append(
    element('header', 'buying-header', heading, wallet),
    element('div', 'buying-list', table),
    confirmation,
    finish,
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
function dialog(label: string, ...children: (Node | string)[]): HTMLElement {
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
