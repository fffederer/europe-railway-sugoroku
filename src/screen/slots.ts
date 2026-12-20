import { calendar, isOver, withYears, yearsRange, type GameState } from '../engine/engine';
import type { SaveProblem, SlotContent } from '../save/save';
import { colorCode } from './colors';

const PROBLEM_MESSAGES: Record<SaveProblem, string> = {
  corrupted: '保存データが壊れていて読めません。この枠は使えません。',
  unsupportedVersion: 'この版のゲームでは読めない保存データです。この枠は使えません。',
};

export type SlotActions = {
  /** 保存枠 slot(0始まり)で、新しいゲームを始める。 */
  startNew(slot: number): void;
  /** 保存枠 slot に保存してあるゲーム state を、続きから再開する。 */
  resume(slot: number, state: GameState): void;
  /** 保存枠 slot に保存してあるゲーム state の遊ぶ年数を変えて、保存し直す。 */
  changeYears(slot: number, state: GameState): void;
  /** 読めない保存データを消して、保存枠 slot を空にする。 */
  clear(slot: number): void;
  /** 遊び方の説明を開く。 */
  showHowTo(): void;
};

/**
 * 開始画面。3つの保存枠の概要を出し、枠を選んで新しく始めるか、続きから再開する。
 * 保存データが読めない枠は、その枠だけエラーを出す。
 */
export function createStartScreen(slots: SlotContent[], actions: SlotActions): HTMLElement {
  const screen = document.createElement('main');
  screen.className = 'setup';
  const card = document.createElement('section');
  card.className = 'setup-card';
  const title = document.createElement('h1');
  title.textContent = 'ヨーロッパ鉄道すごろく';
  const lead = document.createElement('p');
  lead.className = 'setup-lead';
  lead.textContent =
    '保存枠を選んでください。ゲームは、毎月の終わりに、選んだ枠へ自動で保存されます。';
  const howTo = button('❓ 遊び方', actions.showHowTo);
  howTo.classList.add('howto-open');
  const list = document.createElement('ul');
  list.className = 'slots';
  list.append(...slots.map((content, slot) => slotItem(slot, content, actions)));
  const editor = document.createElement('a');
  editor.href = 'editor.html';
  editor.textContent = 'クイズの編集(PC 向け)';
  card.append(title, howTo, lead, list, editor);
  screen.append(card);
  return screen;
}

function slotItem(slot: number, content: SlotContent, actions: SlotActions): HTMLLIElement {
  const item = document.createElement('li');
  item.className = `slot slot-${content.kind}`;
  const heading = document.createElement('h2');
  heading.textContent = `保存枠 ${slot + 1}`;
  const summary = document.createElement('div');
  summary.className = 'slot-summary';
  const buttons = document.createElement('div');
  buttons.className = 'slot-actions';

  const showActions = (): void => {
    if (content.kind === 'saved') {
      const { state } = content;
      const resume = button(isOver(state) ? '結果を見る' : '続きから', () =>
        actions.resume(slot, state),
      );
      resume.classList.add('primary');
      const startNew = button('新しく始める', () =>
        askFirst(
          'この枠で新しく始めますか? いま保存してあるゲームは、新しいゲームを始めたときに消えます。',
          () => actions.startNew(slot),
        ),
      );
      const range = yearsRange(state);
      if (range) {
        buttons.replaceChildren(resume, button('📅 年数を変える', () => editYears(state, range)), startNew);
      } else {
        buttons.replaceChildren(resume, startNew);
      }
    } else if (content.kind === 'empty' || content.kind === 'discarded') {
      const startNew = button('新しく始める', () => actions.startNew(slot));
      startNew.classList.add('primary');
      buttons.replaceChildren(startNew);
    } else {
      buttons.replaceChildren(
        button('データを消して、枠を空にする', () =>
          askFirst('この枠の保存データを消しますか? 消したデータは元に戻せません。', () =>
            actions.clear(slot),
          ),
        ),
      );
    }
  };
  /** 遊ぶ年数を、その場で入れて決める。いちばん短くていまいる年まで。 */
  const editYears = (state: GameState, range: { min: number; max: number }): void => {
    const label = document.createElement('label');
    label.className = 'slot-years';
    const input = document.createElement('input');
    input.type = 'number';
    input.min = String(range.min);
    input.max = String(range.max);
    input.step = '1';
    input.value = String(state.years);
    input.setAttribute('aria-label', '遊ぶ年数');
    label.append('遊ぶ年数: 全', input, '年');
    const note = document.createElement('span');
    note.className = 'slot-confirm';
    note.textContent = `${range.min}〜${range.max}年の間で選べます(いまは${calendar(state).year}年目)。`;
    const decide = (): void => {
      const changed = withYears(state, Number(input.value));
      if (!changed) {
        note.textContent = `年数は${range.min}〜${range.max}の整数にしてください。`;
        note.setAttribute('role', 'alert');
        input.focus();
        return;
      }
      actions.changeYears(slot, changed);
    };
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') decide();
    });
    const ok = button('決める', decide);
    ok.classList.add('primary');
    buttons.replaceChildren(note, label, ok, button('やめる', showActions));
    input.focus();
    input.select();
  };
  /** 保存してあるものを消す操作は、その場で確かめてから行う。 */
  const askFirst = (question: string, onYes: () => void): void => {
    const text = document.createElement('span');
    text.className = 'slot-confirm';
    text.textContent = question;
    buttons.replaceChildren(text, button('はい', onYes), button('やめる', showActions));
  };

  if (content.kind === 'saved') {
    const { state, savedAt } = content;
    const { year, month } = calendar(state);
    const progress = document.createElement('p');
    progress.className = 'slot-progress';
    progress.textContent = isOver(state)
      ? `ゲーム終了(全${state.years}年)`
      : `${year}年目 ${month}月(全${state.years}年)`;
    const presidents = document.createElement('p');
    presidents.className = 'slot-presidents';
    for (const president of state.presidents) {
      const entry = document.createElement('span');
      entry.className = 'slot-president';
      const chip = document.createElement('span');
      chip.className = 'slot-chip';
      chip.style.background = colorCode(president.color);
      entry.append(chip, `${president.name}社長${president.cpu === null ? '' : '(CPU)'}`);
      presidents.append(entry);
    }
    const saved = document.createElement('p');
    saved.className = 'slot-saved-at';
    saved.textContent = `保存: ${formatSavedAt(savedAt)}`;
    summary.append(progress, presidents, saved);
  } else if (content.kind === 'empty') {
    const empty = document.createElement('p');
    empty.className = 'slot-empty-note';
    empty.textContent = 'まだ保存していません。';
    summary.append(empty);
  } else if (content.kind === 'discarded') {
    // 古い盤面の保存データは、読み込むときに捨ててあるので、この枠は空の枠として使える。
    const notice = document.createElement('p');
    notice.className = 'slot-error';
    notice.setAttribute('role', 'alert');
    notice.textContent = '盤面が新しくなったため再開できません。保存してあったデータは消しました。';
    summary.append(notice);
  } else {
    const error = document.createElement('p');
    error.className = 'slot-error';
    error.setAttribute('role', 'alert');
    error.textContent = PROBLEM_MESSAGES[content.problem];
    summary.append(error);
  }

  showActions();
  item.append(heading, summary, buttons);
  return item;
}

function formatSavedAt(savedAt: number): string {
  return new Date(savedAt).toLocaleString('ja-JP', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function button(label: string, onClick: () => void): HTMLButtonElement {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = label;
  element.addEventListener('click', onClick);
  return element;
}
