import { countryOf } from '../board/countries';
import {
  MAN,
  QUIZ_CHOICES,
  QUIZ_TOPICS,
  type Board,
  type Property,
  type Quiz,
  type StationSquare,
} from '../board/types';
import {
  checkEdits,
  editProperty,
  editQuizzes,
  exportEdits,
  importEdits,
  loadEdits,
  resetEdits,
  saveEdits,
  NO_EDITS,
  type DataEdits,
  type EditProblem,
  type EditStorage,
  type PropertyEdit,
} from '../edit/edits';
import { actionButton, element, INDUSTRY_NAMES } from './assets';
import { choiceMark, QUIZ_TOPIC_NAMES, sourceLabel } from './learning';

/**
 * 編集画面(PC のブラウザ向け): 駅を選んで、物件(名称・価格・収益率・解説文)とクイズ(問題文・選択肢・正解)を編集する。
 * 編集結果は、入力に不正な箇所がなければ、そのたびにブラウザ内に保存し、次に始めるゲームに反映する。
 * JSON ファイルへの書き出しと読み込み、同梱のデータへの戻しもここで行う。
 */

const EXPORT_FILE_NAME = 'europe-railway-sugoroku-edits.json';

/** 同梱の盤面 bundled のデータを、storage に保存してある編集結果とともに編集する画面。 */
export function createEditor(bundled: Board, storage: EditStorage): HTMLElement {
  const stations = bundled.squares.filter((s): s is StationSquare => s.kind === 'station');
  const loaded = loadEdits(storage, bundled);
  let edits: DataEdits = loaded.edits;
  let problems: EditProblem[] = [];
  let saved = true;
  let selected = stations[0]!;

  const screen = element('div', 'editor');

  // 見出しと、ファイルの操作。
  const back = element('a', 'editor-back', '← ゲームに戻る');
  back.href = './';
  const exportButton = actionButton('JSON ファイルに書き出す', '', () => downloadEdits(edits));
  const fileInput = element('input', 'editor-file');
  fileInput.type = 'file';
  // 受け付ける種類は絞らない。スマホでは、.json のファイルが選べなくなることがある。
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (file) void file.text().then((text) => importFile(file.name, text));
  });
  const importLabel = element('label', 'editor-import', 'JSON ファイルを読み込む', fileInput);
  const resetArea = element('span', 'editor-reset');
  const showReset = (): void => {
    resetArea.replaceChildren(actionButton('同梱のデータに戻す', 'editor-danger', askReset));
  };
  const askReset = (): void => {
    resetArea.replaceChildren(
      element('span', 'editor-confirm', 'すべての編集内容を捨てて、同梱のデータに戻しますか?'),
      actionButton('戻す', 'editor-danger', () => {
        resetEdits(storage);
        edits = NO_EDITS;
        saved = true;
        notify('info', ['編集内容を捨てて、同梱のデータに戻しました。']);
        showReset();
        validate(false);
        renderStation();
      }),
      actionButton('やめる', '', showReset),
    );
  };
  showReset();
  const toolbar = element('div', 'editor-toolbar', exportButton, importLabel, resetArea);
  const header = element(
    'header',
    'editor-header',
    back,
    element('h1', '', '物件とクイズの編集'),
    element(
      'p',
      'editor-lead',
      '駅を選んで、物件とクイズを直します。編集結果はこのブラウザ内に自動で保存され、次に始めるゲームに反映されます。' +
        '駅・マス・路線・航路は、ここでは直せません。',
    ),
    toolbar,
  );

  // 読み込みなどの知らせと、編集結果の状態。
  const notice = element('div', 'editor-notice');
  const status = element('p', 'editor-status');
  status.setAttribute('role', 'status');
  const problemList = element('ul', 'editor-problems');

  // 駅の一覧と、選んだ駅の編集欄。
  const stationList = element('nav', 'editor-stations');
  stationList.setAttribute('aria-label', '駅');
  const stationButtons = new Map<string, HTMLButtonElement>();
  for (const station of stations) {
    const flag = countryOf(station.country)?.flag ?? '';
    const button = actionButton(`${flag} ${station.nameKana}`, 'editor-station', () => {
      selected = station;
      renderStation();
    });
    stationButtons.set(station.id, button);
    stationList.append(button);
  }
  const panel = element('section', 'editor-panel');

  screen.append(
    header,
    notice,
    status,
    problemList,
    element('div', 'editor-body', stationList, panel),
  );

  /** 知らせを出す。kind が error なら、読み込みの失敗などの警告として出す。 */
  function notify(kind: 'info' | 'error', lines: string[], details: EditProblem[] = []): void {
    notice.className = `editor-notice is-${kind}`;
    notice.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    const list = element('ul', '');
    list.append(...details.map((p) => element('li', '', element('code', '', p.at), ` ${p.message}`)));
    notice.replaceChildren(...lines.map((line) => element('p', '', line)), ...(details.length > 0 ? [list] : []));
  }

  function importFile(name: string, text: string): void {
    const result = importEdits(storage, text, bundled);
    if (!result.ok) {
      notify(
        'error',
        [`「${name}」は読み込めませんでした。次の箇所が不正です。いまの編集結果は変わっていません。`],
        result.problems,
      );
      return;
    }
    edits = result.edits;
    saved = true;
    notify('info', [`「${name}」を読み込み、編集結果をその中身に替えました。`]);
    validate(false);
    renderStation();
  }

  /** 編集結果を確かめ、不正な箇所がなければブラウザ内に保存する。 */
  function commit(next: DataEdits): void {
    edits = next;
    validate(true);
  }

  /**
   * 編集結果を確かめて、状態と印を出し直す。save なら、不正な箇所がないときにブラウザ内に保存する。
   * 開いたとき・読み込んだとき・戻したときは保存済みの中身のままなので、保存しない
   * (保存してあった編集結果が読めなかったときに、開いただけで消してしまわないため)。
   */
  function validate(save: boolean): void {
    problems = checkEdits(edits, bundled);
    if (save) saved = problems.length === 0 && saveEdits(storage, edits);
    renderStatus();
    markFields();
    markEdited();
  }

  function renderStatus(): void {
    const propertyCount = Object.keys(edits.properties).length;
    const quizStations = Object.keys(edits.quizzes).length;
    const summary =
      propertyCount === 0 && quizStations === 0
        ? '同梱のデータのままです。'
        : `物件 ${propertyCount} 件と、${quizStations} 駅のクイズを編集しています。`;
    if (problems.length > 0) {
      status.className = 'editor-status is-error';
      status.textContent = `${summary}入力に不正な箇所が ${problems.length} か所あります。直すまで、ブラウザ内には保存しません。`;
    } else if (!saved) {
      status.className = 'editor-status is-error';
      status.textContent = `${summary}ブラウザ内に保存できませんでした。JSON ファイルに書き出して残してください。`;
    } else {
      status.className = 'editor-status';
      status.textContent = `${summary}ブラウザ内に保存してあり、次に始めるゲームに反映されます。`;
    }
    exportButton.disabled = problems.length > 0;
    problemList.replaceChildren(
      ...problems.map((p) => element('li', '', `${placeName(p.at)}: ${p.message}`)),
    );
  }

  /** 不正な箇所の場所を、駅名の入った読める名前にする。 */
  function placeName(at: string): string {
    const quiz = /^quizzes\.([^[]+)\[(\d+)\]/.exec(at);
    if (quiz) {
      const station = stations.find((s) => s.id === quiz[1]);
      return `${station?.nameKana ?? quiz[1]}のクイズ ${Number(quiz[2]) + 1}`;
    }
    const property = /^properties\.([^.]+)/.exec(at);
    if (property) {
      const owner = stations.find((s) => s.properties.some((p) => p.id === property[1]));
      const name = owner?.properties.find((p) => p.id === property[1])?.name;
      return `${owner?.nameKana ?? ''}の物件「${name ?? property[1]}」`;
    }
    return at;
  }

  /** 編集欄のうち、不正な箇所の欄に印と説明を付ける。 */
  function markFields(): void {
    for (const field of panel.querySelectorAll<HTMLElement>('[data-at]')) {
      const places = field.dataset.at!.split(' ');
      const messages = problems.filter((p) => places.includes(p.at)).map((p) => p.message);
      field.classList.toggle('is-invalid', messages.length > 0);
      field.querySelector('.editor-error')!.textContent = messages.join(' ');
    }
  }

  /** 同梱から変えた物件と、編集した駅に印を付ける。 */
  function markEdited(): void {
    for (const station of stations) {
      const edited =
        station.id in edits.quizzes || station.properties.some((p) => p.id in edits.properties);
      stationButtons.get(station.id)!.classList.toggle('is-edited', edited);
      stationButtons.get(station.id)!.classList.toggle('is-selected', station === selected);
    }
    for (const card of panel.querySelectorAll<HTMLElement>('[data-property]')) {
      card.classList.toggle('is-edited', card.dataset.property! in edits.properties);
    }
    panel.querySelector('.editor-quizzes')?.classList.toggle('is-edited', selected.id in edits.quizzes);
  }

  function renderStation(): void {
    const station = selected;
    const heading = element('h2', '', station.nameKana, element('span', 'editor-name-en', station.nameEn));
    const parts: Node[] = [heading];
    if (station.info) parts.push(sourceLine('駅の解説の出典', station.info.source));

    // 物件
    parts.push(element('h3', '', '物件'));
    for (const property of station.properties) parts.push(propertyCard(property));

    // クイズ
    const quizzes = element('div', 'editor-quizzes');
    const current = (): Quiz[] => structuredClone(edits.quizzes[station.id] ?? station.quizzes ?? []);
    const change = (update: (list: Quiz[]) => void, rerender = false): void => {
      const list = current();
      update(list);
      commit(editQuizzes(edits, bundled, station.id, list));
      if (rerender) renderStation();
    };
    current().forEach((quiz, index) => quizzes.append(quizCard(station, quiz, index, change)));
    const add = actionButton('クイズを追加', 'editor-add', () => {
      change(
        (list) =>
          void list.push({
            question: '',
            choices: Array.from({ length: QUIZ_CHOICES }, () => ''),
            answer: 0,
            topic: QUIZ_TOPICS[0],
            source: '',
          }),
        true,
      );
      panel.querySelector<HTMLTextAreaElement>('.editor-quiz:last-of-type textarea')?.focus();
    });
    parts.push(element('h3', '', 'クイズ'), quizzes, add);

    panel.replaceChildren(...parts);
    markFields();
    markEdited();
  }

  function propertyCard(property: Property): HTMLElement {
    const value = (): Required<PropertyEdit> => ({ ...property, ...edits.properties[property.id] });
    const set = (change: PropertyEdit): void => commit(editProperty(edits, bundled, property.id, change));
    const at = (field: string): string => `properties.${property.id}.${field}`;

    const name = element('input', '');
    name.value = value().name;
    name.addEventListener('input', () => set({ name: name.value }));
    const price = element('input', '');
    price.type = 'number';
    price.min = '10';
    price.step = '10';
    price.value = String(value().price / MAN);
    price.addEventListener('input', () => set({ price: price.value === '' ? NaN : Number(price.value) * MAN }));
    const rate = element('input', '');
    rate.type = 'number';
    rate.min = '0';
    rate.step = '1';
    rate.value = String(value().ratePercent);
    rate.addEventListener('input', () => set({ ratePercent: rate.value === '' ? NaN : Number(rate.value) }));
    const description = element('textarea', '');
    description.rows = 2;
    description.value = value().description;
    description.addEventListener('input', () => set({ description: description.value }));

    const card = element(
      'div',
      'editor-card',
      element('p', 'editor-card-kind', `${INDUSTRY_NAMES[property.industry]}`, element('span', 'editor-edited-mark', '編集済み')),
      field('名称', at('name'), [name]),
      element(
        'div',
        'editor-row',
        field('価格(万円)', at('price'), [price]),
        field('収益率(%)', at('ratePercent'), [rate]),
      ),
      field('解説文', at('description'), [description]),
      sourceLine('出典', property.source),
    );
    card.dataset.property = property.id;
    return card;
  }

  function quizCard(
    station: StationSquare,
    quiz: Quiz,
    index: number,
    change: (update: (list: Quiz[]) => void, rerender?: boolean) => void,
  ): HTMLElement {
    const at = (field: string): string => `quizzes.${station.id}[${index}].${field}`;
    const edit = (update: (q: Quiz) => void): void => change((list) => update(list[index]!));

    const question = element('textarea', '');
    question.rows = 2;
    question.value = quiz.question;
    question.addEventListener('input', () => edit((q) => (q.question = question.value)));

    const choices = element('div', 'editor-choices');
    for (let i = 0; i < QUIZ_CHOICES; i++) {
      const radio = element('input', '');
      radio.type = 'radio';
      radio.name = `answer-${station.id}-${index}`;
      radio.checked = quiz.answer === i;
      radio.setAttribute('aria-label', `${choiceMark(i)} を正解にする`);
      radio.addEventListener('change', () => edit((q) => (q.answer = i)));
      const text = element('input', '');
      text.value = quiz.choices[i] ?? '';
      text.setAttribute('aria-label', `選択肢 ${choiceMark(i)}`);
      text.addEventListener('input', () => edit((q) => (q.choices[i] = text.value)));
      choices.append(element('div', 'editor-choice', radio, element('span', 'editor-choice-mark', choiceMark(i)), text));
    }

    const topic = element('select', '');
    for (const t of QUIZ_TOPICS) {
      const option = element('option', '', QUIZ_TOPIC_NAMES[t]);
      option.value = t;
      option.selected = quiz.topic === t;
      topic.append(option);
    }
    topic.addEventListener('change', () => edit((q) => (q.topic = topic.value as Quiz['topic'])));

    const source = element('input', '');
    source.type = 'url';
    source.placeholder = 'https://en.wikipedia.org/wiki/...';
    source.value = quiz.source;
    const sourceLink = element('a', 'editor-source-open', '開く');
    sourceLink.target = '_blank';
    sourceLink.rel = 'noopener';
    const updateLink = (): void => {
      sourceLink.href = source.value;
      sourceLink.hidden = !/^https?:\/\//.test(source.value);
    };
    updateLink();
    source.addEventListener('input', () => {
      updateLink();
      edit((q) => (q.source = source.value));
    });

    const removeArea = element('span', 'editor-remove');
    const showRemove = (): void => {
      removeArea.replaceChildren(actionButton('このクイズを削除', 'editor-danger', askRemove));
    };
    const askRemove = (): void => {
      removeArea.replaceChildren(
        element('span', 'editor-confirm', '削除しますか?'),
        actionButton('削除する', 'editor-danger', () => change((list) => void list.splice(index, 1), true)),
        actionButton('やめる', '', showRemove),
      );
    };
    showRemove();

    return element(
      'div',
      'editor-card editor-quiz',
      element('p', 'editor-card-kind', `クイズ ${index + 1}`, removeArea),
      field('問題文', at('question'), [question]),
      field('選択肢(丸を付けたものが正解)', `${at('choices')} ${at('answer')}`, [choices], true),
      element('div', 'editor-row', field('題材', at('topic'), [topic]), field('出典', at('source'), [source, sourceLink])),
    );
  }

  validate(false);
  renderStation();
  if (loaded.problems.length > 0) {
    notify(
      'error',
      ['ブラウザ内に保存してあった編集結果が読めませんでした。同梱のデータを表示しています。'],
      loaded.problems,
    );
  }
  return screen;
}

/**
 * 名前の付いた編集欄。at は、不正な箇所を示すときの場所(空白区切りで複数)。
 * group なら、選択肢のように中に欄が複数あるので、ラベルで1つの欄に結び付けずにまとめる。
 */
function field(label: string, at: string, inputs: HTMLElement[], group = false): HTMLElement {
  const wrapper = element(
    group ? 'div' : 'label',
    'editor-field',
    element('span', 'editor-label', label),
    ...inputs,
    element('span', 'editor-error'),
  );
  if (group) wrapper.setAttribute('role', 'group');
  wrapper.dataset.at = at;
  return wrapper;
}

/** 出典へのリンク。 */
function sourceLine(label: string, url: string): HTMLElement {
  const link = element('a', '', sourceLabel(url));
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener';
  return element('p', 'editor-source', `${label}: `, link);
}

/** 編集結果を JSON ファイルとしてダウンロードさせる。 */
function downloadEdits(edits: DataEdits): void {
  const url = URL.createObjectURL(new Blob([exportEdits(edits)], { type: 'application/json' }));
  const link = element('a', '');
  link.href = url;
  link.download = EXPORT_FILE_NAME;
  document.body.append(link);
  link.click();
  link.remove();
  // すぐに破棄すると、ダウンロードが始まる前に消えるブラウザがある。
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
