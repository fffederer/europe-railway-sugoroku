import { PRICE_STEPS, RATE_STEPS } from '../board/property-rules';
import { serializePropertyTable, type PropertyTableColumn } from '../board/property-table';
import { FAMES, INDUSTRIES, INDUSTRY_NAMES, MAN, PRICE_BASIS_KINDS, PRICE_BASIS_NAMES, PRICE_BASIS_UNITS, PROPERTY_TAGS, PROPERTY_TAG_NAMES } from '../board/types';
import { checkPropertySheet, sheetRowsOf, type SheetCheck, type SheetIssue, type SheetRow } from '../edit/property-sheet';
import { formatMoney } from './money';

/**
 * 物件の表の編集画面(開発用): 全物件を1つの表に並べ、列ごとの抽出・並べ替えをしながら直し、物件データの表(TSV)に保存する。
 * 値の確かめは checkPropertySheet で行い、セルの色と「確認」の列で示す。
 * - 読めない値(赤): 保存できない。 ルール違反(橙): テストが通らないが、確かめたうえで保存できる。 目安から外れた値(黄): 保存してよい。
 */

/** 表に並べる駅: 物件を置ける格子の盤面の駅。 */
export type EditorStation = { id: string; nameKana: string; country: string; region: string };

export type PropertyEditorOptions = {
  stations: readonly EditorStation[];
  rows: readonly SheetRow[];
  /** 物件データの表の文字列を保存し、結果の文を返す(失敗したら例外)。 */
  save: (text: string) => Promise<string>;
};

type Level = SheetIssue['level'];

const LEVEL_ORDER: readonly Level[] = ['error', 'rule', 'warning'];

const LEVEL_LABELS: Record<Level, string> = {
  error: '読めない値(保存できない)',
  rule: 'ルール違反(テストが通らない)',
  warning: '目安から外れた値',
};

const LEVEL_MARKS: Record<Level, string> = { error: '✖', rule: '▲', warning: '△' };

type FilterKind = 'text' | 'number' | 'select' | 'level' | 'none';

/** 表示する列。cell は編集する物件データの表の列(駅の地域・国のように、駅から決まる列にはない)。 */
type ViewColumn = {
  key: string;
  label: string;
  kind: 'station' | 'derived' | 'text' | 'select' | 'tags' | 'number' | 'issues' | 'actions';
  cell?: PropertyTableColumn;
  /** 抽出と並べ替えに使う値。 */
  value: (row: SheetRow, index: number) => string;
  numeric?: boolean;
  filter: FilterKind;
  options?: readonly string[];
  list?: string;
  /** 見出しに添える説明(単位など)。 */
  hint?: string;
};

const INDUSTRY_LABELS = INDUSTRIES.map((industry) => INDUSTRY_NAMES[industry]);
const TAG_LABELS = PROPERTY_TAGS.map((tag) => PROPERTY_TAG_NAMES[tag]);
const FAME_LABELS = FAMES.map(String);
/** 根拠の指標の選択肢。空は根拠なし(企業と歴史のある名所のほかの物件)。 */
const BASIS_LABELS = ['', ...PRICE_BASIS_KINDS.map((kind) => PRICE_BASIS_NAMES[kind])];
const BASIS_UNITS_TITLE = PRICE_BASIS_KINDS.map((kind) => `${PRICE_BASIS_NAMES[kind]}: ${PRICE_BASIS_UNITS[kind]}`).join('、');

/** 価格の入力の候補(万円): 刻みの値のうち、10億以上は頭の数字が 1・2・3・5・8 のもの。 */
const PRICE_SUGGESTIONS = PRICE_STEPS.map((price) => price / MAN).filter((man) => /^[12358]0*$/.test(String(man)));

/** 新しく足す行の値(1000万の店・知名度3・50%)。 */
const NEW_ROW: Omit<SheetRow, '駅ID'> = {
  物件名: '',
  種別: INDUSTRY_NAMES.food,
  タグ: '',
  知名度: '3',
  '価格(万円)': '1000',
  '収益率(%)': '50',
  件数: '1',
  根拠の指標: '',
  根拠の値: '',
  言語版の数: '',
  解説: '',
};

const splitTags = (text: string): string[] =>
  text
    .split(/[,、]/)
    .map((t) => t.trim())
    .filter((t) => t !== '');

export function createPropertyEditor(options: PropertyEditorOptions): HTMLElement {
  const stationsById = new Map(options.stations.map((s) => [s.id, s]));
  const stationIds = new Set(stationsById.keys());
  let rows: SheetRow[] = options.rows.map((r) => ({ ...r }));
  let check: SheetCheck = checkPropertySheet(rows, stationIds);
  let dirty = false;
  const filters = new Map<string, string>();
  let sort: { key: string; direction: 1 | -1 } | null = null;

  const stationOf = (row: SheetRow): EditorStation | undefined => stationsById.get(row.駅ID.trim());
  const issuesByRow = (): Map<number, SheetIssue[]> => {
    const map = new Map<number, SheetIssue[]>();
    for (const issue of check.issues) {
      if (issue.row === null) continue;
      const list = map.get(issue.row);
      if (list) list.push(issue);
      else map.set(issue.row, [issue]);
    }
    return map;
  };
  let rowIssues = issuesByRow();

  const columns: ViewColumn[] = [
    { key: 'station', label: '駅', kind: 'station', cell: '駅ID', filter: 'text', list: 'pe-stations', value: (r) => `${r.駅ID} ${stationOf(r)?.nameKana ?? ''}` },
    { key: 'region', label: '地域', kind: 'derived', filter: 'text', value: (r) => stationOf(r)?.region ?? '' },
    { key: 'country', label: '国', kind: 'derived', filter: 'text', value: (r) => stationOf(r)?.country ?? '' },
    { key: 'name', label: '物件名', kind: 'text', cell: '物件名', filter: 'text', value: (r) => r.物件名 },
    { key: 'industry', label: '種別', kind: 'select', cell: '種別', filter: 'select', options: INDUSTRY_LABELS, value: (r) => r.種別 },
    { key: 'tags', label: 'タグ', kind: 'tags', cell: 'タグ', filter: 'text', value: (r) => r.タグ },
    { key: 'fame', label: '知名度', kind: 'select', cell: '知名度', filter: 'select', options: FAME_LABELS, numeric: true, value: (r) => r.知名度 },
    { key: 'price', label: '価格(万円)', kind: 'number', cell: '価格(万円)', filter: 'number', numeric: true, list: 'pe-prices', value: (r) => r['価格(万円)'] },
    { key: 'rate', label: '収益率(%)', kind: 'number', cell: '収益率(%)', filter: 'number', numeric: true, list: 'pe-rates', value: (r) => r['収益率(%)'] },
    { key: 'count', label: '件数', kind: 'number', cell: '件数', filter: 'number', numeric: true, value: (r) => r.件数 },
    { key: 'basis', label: '根拠の指標', kind: 'select', cell: '根拠の指標', filter: 'text', options: BASIS_LABELS, value: (r) => r.根拠の指標 },
    { key: 'basis-value', label: '根拠の値', kind: 'number', cell: '根拠の値', filter: 'number', numeric: true, hint: `単位は ${BASIS_UNITS_TITLE}(小数でよい)`, value: (r) => r.根拠の値 },
    {
      key: 'editions',
      label: '言語版の数',
      kind: 'number',
      cell: '言語版の数',
      filter: 'number',
      numeric: true,
      hint: '来訪者数を根拠にする名所だけ: 題材の記事がある Wikipedia の言語版の数(名所の格を決める)',
      value: (r) => r.言語版の数,
    },
    { key: 'description', label: '解説', kind: 'text', cell: '解説', filter: 'text', value: (r) => r.解説 },
    {
      key: 'issues',
      label: '確認',
      kind: 'issues',
      filter: 'level',
      value: (_, index) => (rowIssues.get(index) ?? []).map((i) => i.message).join(' '),
    },
    { key: 'actions', label: '', kind: 'actions', filter: 'none', value: () => '' },
  ];

  // ---- 画面の骨組み ----
  const root = document.createElement('div');
  root.className = 'property-editor';

  const bar = document.createElement('header');
  bar.className = 'pe-bar';
  const title = document.createElement('h1');
  title.textContent = '物件の表の編集(開発用)';
  const summary = document.createElement('span');
  summary.className = 'pe-summary';
  const addSelect = document.createElement('select');
  addSelect.className = 'pe-add-station';
  addSelect.title = '行を足す駅(件数は、同一物件を含めたいまの件数)';
  const addButton = button('行を追加', 'pe-add');
  const saveButton = button('保存', 'pe-save');
  const status = document.createElement('span');
  status.className = 'pe-status';
  status.setAttribute('role', 'status');
  bar.append(title, summary, addSelect, addButton, saveButton, status);

  const globalIssues = document.createElement('ul');
  globalIssues.className = 'pe-global';

  const wrap = document.createElement('div');
  wrap.className = 'pe-table-wrap';
  const table = document.createElement('table');
  table.className = 'pe-table';
  const thead = document.createElement('thead');
  const tbody = document.createElement('tbody');
  table.append(thead, tbody);
  wrap.append(table);

  const tagPicker = document.createElement('div');
  tagPicker.className = 'pe-tag-picker';
  tagPicker.hidden = true;

  root.append(bar, globalIssues, wrap, tagPicker, datalist('pe-stations', options.stations.map((s) => [s.id, `${s.nameKana}(${s.region})`])));
  root.append(datalist('pe-prices', PRICE_SUGGESTIONS.map((man) => [String(man), formatMoney(man * MAN)])));
  root.append(datalist('pe-rates', RATE_STEPS.map((rate) => [String(rate), `${rate}%`])));

  // ---- 見出し: 並べ替えと抽出 ----
  const labelRow = document.createElement('tr');
  const filterRow = document.createElement('tr');
  filterRow.className = 'pe-filters';
  const sortButtons = new Map<string, HTMLButtonElement>();
  let filterTimer: number | undefined;
  for (const column of columns) {
    const th = document.createElement('th');
    th.className = `pe-col-${column.key}`;
    if (column.kind === 'actions') {
      th.textContent = '';
    } else {
      const sortButton = button(column.label, 'pe-sort');
      sortButton.title = `${column.hint ? `${column.hint}
` : ''}クリックで並べ替え(昇順 → 降順 → 元の順)`;
      sortButton.addEventListener('click', () => {
        if (sort?.key !== column.key) sort = { key: column.key, direction: 1 };
        else if (sort.direction === 1) sort = { key: column.key, direction: -1 };
        else sort = null;
        renderBody();
      });
      sortButtons.set(column.key, sortButton);
      th.append(sortButton);
    }
    labelRow.append(th);

    const filterCell = document.createElement('th');
    const control = filterControl(column);
    if (control) {
      const apply = (): void => {
        if (control.value === '') filters.delete(column.key);
        else filters.set(column.key, control.value);
        renderBody();
      };
      if (control instanceof HTMLSelectElement) control.addEventListener('change', apply);
      else
        control.addEventListener('input', () => {
          window.clearTimeout(filterTimer);
          filterTimer = window.setTimeout(apply, 200);
        });
      filterCell.append(control);
    }
    filterRow.append(filterCell);
  }
  thead.append(labelRow, filterRow);

  function filterControl(column: ViewColumn): HTMLInputElement | HTMLSelectElement | null {
    switch (column.filter) {
      case 'none':
        return null;
      case 'select': {
        const select = document.createElement('select');
        select.append(new Option('すべて', ''), ...(column.options ?? []).map((o) => new Option(o, o)));
        return select;
      }
      case 'level': {
        const select = document.createElement('select');
        select.append(new Option('すべて', ''), new Option('問題のある行', 'any'));
        for (const level of LEVEL_ORDER) select.append(new Option(`${LEVEL_MARKS[level]} ${LEVEL_LABELS[level]}`, level));
        return select;
      }
      case 'number': {
        const input = document.createElement('input');
        input.placeholder = '例: >=1000, 5..20';
        input.title = '数(=), >=, <=, >, < と数、または「下限..上限」で絞り込む';
        return input;
      }
      case 'text': {
        const input = document.createElement('input');
        input.placeholder = '含む文字';
        return input;
      }
    }
  }

  // ---- 表の本体 ----
  type RenderedRow = { tr: HTMLTableRowElement; cells: Map<string, HTMLTableCellElement>; refresh: () => void };
  const rendered = new Map<number, RenderedRow>();

  function visibleIndices(): number[] {
    const indices = rows.map((_, index) => index).filter((index) => matchesFilters(index));
    if (sort) {
      const column = columns.find((c) => c.key === sort!.key)!;
      const direction = sort.direction;
      indices.sort((a, b) => compare(column, a, b) * direction || a - b);
    }
    return indices;
  }

  function matchesFilters(index: number): boolean {
    const row = rows[index]!;
    for (const [key, filter] of filters) {
      const column = columns.find((c) => c.key === key)!;
      if (column.filter === 'level') {
        const issues = rowIssues.get(index) ?? [];
        if (filter === 'any' ? issues.length === 0 : !issues.some((i) => i.level === filter)) return false;
      } else if (column.filter === 'select') {
        if (column.value(row, index).trim() !== filter) return false;
      } else if (column.filter === 'number') {
        if (!matchesNumber(column.value(row, index), filter)) return false;
      } else if (!column.value(row, index).toLowerCase().includes(filter.trim().toLowerCase())) {
        return false;
      }
    }
    return true;
  }

  function compare(column: ViewColumn, a: number, b: number): number {
    const va = column.value(rows[a]!, a).trim();
    const vb = column.value(rows[b]!, b).trim();
    if (column.numeric) {
      const na = va === '' ? NaN : Number(va);
      const nb = vb === '' ? NaN : Number(vb);
      if (Number.isNaN(na) || Number.isNaN(nb)) return Number.isNaN(na) ? (Number.isNaN(nb) ? 0 : 1) : -1;
      return na - nb;
    }
    return va.localeCompare(vb, 'ja');
  }

  function renderBody(): void {
    closeTagPicker();
    rendered.clear();
    const indices = visibleIndices();
    tbody.replaceChildren(...indices.map((index) => renderRow(index)));
    for (const [key, sortButton] of sortButtons) {
      sortButton.dataset.sort = sort?.key === key ? (sort.direction === 1 ? 'asc' : 'desc') : '';
    }
    updateSummary(indices.length);
  }

  function renderRow(index: number): HTMLTableRowElement {
    const row = rows[index]!;
    const tr = document.createElement('tr');
    const cells = new Map<string, HTMLTableCellElement>();
    const refreshers: (() => void)[] = [];
    for (const column of columns) {
      const td = document.createElement('td');
      td.className = `pe-col-${column.key}`;
      cells.set(column.key, td);
      const edit = column.cell;
      switch (column.kind) {
        case 'station': {
          const input = textInput(row.駅ID, column.list);
          const name = document.createElement('span');
          name.className = 'pe-station-name';
          refreshers.push(() => (name.textContent = stationOf(rows[index]!)?.nameKana ?? '(盤面にない駅)'));
          input.addEventListener('change', () => update(index, '駅ID', input.value));
          td.append(input, name);
          break;
        }
        case 'derived':
          refreshers.push(() => (td.textContent = column.value(rows[index]!, index)));
          break;
        case 'text': {
          const input = textInput(row[edit!], column.list);
          input.addEventListener('change', () => update(index, edit!, input.value));
          td.append(input);
          break;
        }
        case 'number': {
          const input = textInput(row[edit!], column.list);
          input.inputMode = 'numeric';
          input.addEventListener('change', () => update(index, edit!, input.value));
          td.append(input);
          if (edit === '価格(万円)') {
            const money = document.createElement('span');
            money.className = 'pe-money';
            refreshers.push(() => {
              const man = Number(rows[index]!['価格(万円)']);
              money.textContent = Number.isInteger(man) && man > 0 ? formatMoney(man * MAN) : '';
            });
            td.append(money);
          }
          break;
        }
        case 'select': {
          const select = document.createElement('select');
          const values = column.options ?? [];
          select.append(...values.map((o) => new Option(o || '—', o)));
          // 一覧にない値(読めない値)も、そのまま見せる。
          if (!values.includes(row[edit!])) select.prepend(new Option(row[edit!] || '(空)', row[edit!]));
          select.value = row[edit!];
          select.addEventListener('change', () => update(index, edit!, select.value));
          td.append(select);
          break;
        }
        case 'tags': {
          const tagButton = button('', 'pe-tags');
          refreshers.push(() => (tagButton.textContent = rows[index]!.タグ.trim() || '—'));
          tagButton.addEventListener('click', (event) => {
            event.stopPropagation();
            openTagPicker(index, tagButton);
          });
          td.append(tagButton);
          break;
        }
        case 'issues':
          refreshers.push(() => {
            const issues = sortedIssues(rowIssues.get(index) ?? []);
            td.replaceChildren(...issues.map((issue) => issueElement('div', issue)));
          });
          break;
        case 'actions': {
          const remove = button('削除', 'pe-remove');
          remove.title = 'この行を削除する(保存するまでファイルは変わらない)';
          remove.addEventListener('click', () => removeRow(index));
          td.append(remove);
          break;
        }
      }
      tr.append(td);
    }
    const entry: RenderedRow = {
      tr,
      cells,
      refresh: () => {
        refreshers.forEach((refresh) => refresh());
        decorate(index, entry);
      },
    };
    rendered.set(index, entry);
    entry.refresh();
    return tr;
  }

  /** 行とセルに、問題の重さの色と、問題の文(title)を付ける。 */
  function decorate(index: number, entry: RenderedRow): void {
    const issues = rowIssues.get(index) ?? [];
    setLevel(entry.tr, worst(issues), '');
    for (const column of columns) {
      const td = entry.cells.get(column.key)!;
      const cellIssues = column.cell ? issues.filter((i) => i.column === column.cell) : [];
      setLevel(td, worst(cellIssues), cellIssues.map((i) => i.message).join('\n'));
    }
  }

  function setLevel(element: HTMLElement, level: Level | undefined, message: string): void {
    for (const l of LEVEL_ORDER) element.classList.toggle(`is-${l}`, l === level);
    if (element instanceof HTMLTableCellElement) {
      if (message) element.title = message;
      else element.removeAttribute('title');
    }
  }

  // ---- 編集 ----
  function update(index: number, column: PropertyTableColumn, value: string): void {
    rows[index] = { ...rows[index]!, [column]: value };
    changed();
  }

  function changed(): void {
    dirty = true;
    recheck();
  }

  function recheck(): void {
    check = checkPropertySheet(rows, stationIds);
    rowIssues = issuesByRow();
    for (const entry of rendered.values()) entry.refresh();
    updateSummary(rendered.size);
  }

  function removeRow(index: number): void {
    const row = rows[index]!;
    if (!window.confirm(`${row.駅ID} の「${row.物件名 || '(物件名なし)'}」の行を削除しますか(保存するまでファイルは変わりません)。`)) return;
    rows.splice(index, 1);
    rowsMoved();
  }

  /** 行を足したり削除したりして、行の番号がずれたあと: 描いた行は古い番号を持つので、確かめ直す前に捨てて描き直す。 */
  function rowsMoved(): void {
    rendered.clear();
    changed();
    renderBody();
  }

  function addRow(): void {
    const station = addSelect.value;
    if (!station) return;
    let last = -1;
    rows.forEach((row, index) => {
      if (row.駅ID.trim() === station) last = index;
    });
    const index = last === -1 ? rows.length : last + 1;
    rows.splice(index, 0, { 駅ID: station, ...NEW_ROW });
    rowsMoved();
    const entry = rendered.get(index);
    if (entry) {
      entry.tr.scrollIntoView({ block: 'center' });
      entry.cells.get('name')?.querySelector('input')?.focus();
      showStatus(`${station} に行を足しました。物件名と解説を書いてください。`, 'info');
    } else {
      showStatus(`${station} に行を足しました(いまの抽出では表示されていません)。`, 'info');
    }
  }

  // ---- タグを一覧から選ぶ ----
  let pickerIndex: number | null = null;

  function openTagPicker(index: number, anchor: HTMLElement): void {
    if (pickerIndex === index && !tagPicker.hidden) return closeTagPicker();
    pickerIndex = index;
    const current = splitTags(rows[index]!.タグ);
    // 一覧にないタグ(読めない値)も、外せるように並べる。
    const names = [...TAG_LABELS, ...current.filter((t) => !TAG_LABELS.includes(t))];
    tagPicker.replaceChildren(
      ...names.map((name) => {
        const label = document.createElement('label');
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = current.includes(name);
        checkbox.addEventListener('change', () => {
          const selected = new Set(splitTags(rows[index]!.タグ));
          if (checkbox.checked) selected.add(name);
          else selected.delete(name);
          update(index, 'タグ', names.filter((n) => selected.has(n)).join(','));
        });
        label.append(checkbox, ` ${name}`);
        if (!TAG_LABELS.includes(name)) label.classList.add('is-error');
        return label;
      }),
    );
    const rect = anchor.getBoundingClientRect();
    tagPicker.style.left = `${rect.left + window.scrollX}px`;
    tagPicker.style.top = `${rect.bottom + window.scrollY + 2}px`;
    tagPicker.hidden = false;
  }

  function closeTagPicker(): void {
    tagPicker.hidden = true;
    pickerIndex = null;
  }

  tagPicker.addEventListener('click', (event) => event.stopPropagation());
  document.addEventListener('click', closeTagPicker);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeTagPicker();
  });
  wrap.addEventListener('scroll', closeTagPicker);

  // ---- 見出しの欄: 件数・表全体の問題・行の追加・保存 ----
  function updateSummary(visible: number): void {
    const counts = Object.fromEntries(LEVEL_ORDER.map((l) => [l, check.issues.filter((i) => i.level === l).length])) as Record<Level, number>;
    const stationTotals = stationCounts();
    const properties = [...stationTotals.values()].reduce((sum, n) => sum + n, 0);
    const empty = options.stations.filter((s) => !stationTotals.has(s.id)).length;
    summary.textContent =
      `${rows.length} 行(${properties} 件)・表示 ${visible} 行・物件のない駅 ${empty} 駅 / ` +
      LEVEL_ORDER.map((l) => `${LEVEL_MARKS[l]} ${counts[l]}`).join('  ') +
      (dirty ? ' ・未保存の変更あり' : '');
    summary.classList.toggle('is-dirty', dirty);

    globalIssues.replaceChildren(...check.issues.filter((i) => i.row === null).map((issue) => issueElement('li', issue)));
    globalIssues.hidden = globalIssues.childElementCount === 0;
    updateAddSelect(stationTotals);
  }

  /** 駅ごとの物件の件数(同一物件を含め、件数の列が読めない行は数えない)。行のある駅だけを持つ。 */
  function stationCounts(): Map<string, number> {
    const counts = new Map<string, number>();
    for (const row of rows) {
      const station = row.駅ID.trim();
      counts.set(station, (counts.get(station) ?? 0) + (Number.parseInt(row.件数, 10) || 0));
    }
    return counts;
  }

  function updateAddSelect(counts: ReadonlyMap<string, number>): void {
    const selected = addSelect.value;
    addSelect.replaceChildren(
      new Option('行を足す駅を選ぶ', ''),
      ...options.stations.map((s) => new Option(`${s.nameKana}(${s.id})・${s.region}・${counts.get(s.id) ?? 0}件`, s.id)),
    );
    addSelect.value = selected;
  }

  addButton.addEventListener('click', addRow);

  saveButton.addEventListener('click', async () => {
    // 入力中のセルの変更を確定させてから確かめる。
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    if (!check.table) {
      showErrorsOnly();
      showStatus('読めない値があるので保存できません(赤のセル)。直してから保存してください。', 'error');
      return;
    }
    const rules = check.issues.filter((i) => i.level === 'rule').length;
    if (rules > 0 && !window.confirm(`ルールに反する値が ${rules} 件あります(橙のセル)。このままではテストが通りません。保存しますか。`)) return;
    const text = serializePropertyTable(check.table);
    saveButton.disabled = true;
    try {
      const message = await options.save(text);
      const saved = sheetRowsOf(text);
      if (saved.ok) rows = saved.rows;
      dirty = false;
      recheck();
      renderBody();
      showStatus(`保存しました: ${message}`, 'info');
    } catch (error) {
      showStatus(`保存できませんでした: ${error instanceof Error ? error.message : String(error)}`, 'error');
    } finally {
      saveButton.disabled = false;
    }
  });

  function showErrorsOnly(): void {
    filters.set('issues', 'error');
    const index = columns.findIndex((c) => c.key === 'issues');
    const select = filterRow.children[index]?.querySelector('select');
    if (select) select.value = 'error';
    renderBody();
  }

  function showStatus(message: string, kind: 'info' | 'error'): void {
    status.textContent = message;
    status.className = `pe-status is-${kind}`;
  }

  window.addEventListener('beforeunload', (event) => {
    if (dirty) event.preventDefault();
  });

  renderBody();
  return root;
}

/** 問題の1行: 重さの印と、列の名前(あれば)と、問題の文。 */
function issueElement(tag: 'div' | 'li', issue: SheetIssue): HTMLElement {
  const element = document.createElement(tag);
  element.className = `pe-issue is-${issue.level}`;
  element.textContent = `${LEVEL_MARKS[issue.level]} ${issue.column ? `${issue.column}: ` : ''}${issue.message}`;
  return element;
}

function sortedIssues(issues: readonly SheetIssue[]): SheetIssue[] {
  return [...issues].sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level));
}

function worst(issues: readonly SheetIssue[]): Level | undefined {
  return LEVEL_ORDER.find((level) => issues.some((i) => i.level === level));
}

/** 数の抽出: 「1000」「>=1000」「<50」「5..20」。式でなければ、含む文字として扱う。 */
function matchesNumber(value: string, filter: string): boolean {
  const text = filter.trim().replace(/\s+/g, '');
  const n = Number(value.trim());
  const range = /^(-?\d+)(?:\.\.|〜|~)(-?\d+)$/.exec(text);
  if (range) return value.trim() !== '' && n >= Number(range[1]) && n <= Number(range[2]);
  const comparison = /^(<=|>=|<|>|=)?(-?\d+)$/.exec(text);
  if (!comparison) return value.includes(filter.trim());
  if (value.trim() === '' || Number.isNaN(n)) return false;
  const target = Number(comparison[2]);
  switch (comparison[1]) {
    case '<=':
      return n <= target;
    case '>=':
      return n >= target;
    case '<':
      return n < target;
    case '>':
      return n > target;
    default:
      return n === target;
  }
}

function button(text: string, className: string): HTMLButtonElement {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = className;
  element.textContent = text;
  return element;
}

function textInput(value: string, list?: string): HTMLInputElement {
  const input = document.createElement('input');
  input.value = value;
  if (list) input.setAttribute('list', list);
  return input;
}

function datalist(id: string, entries: readonly [string, string][]): HTMLDataListElement {
  const list = document.createElement('datalist');
  list.id = id;
  list.append(...entries.map(([value, label]) => new Option(label, value)));
  return list;
}
