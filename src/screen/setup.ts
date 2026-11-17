import {
  CPU_LEVELS,
  DEFAULT_YEARS,
  INITIAL_MONEY,
  MAX_PRESIDENTS,
  MAX_YEARS,
  MIN_PRESIDENTS,
  MIN_YEARS,
  PRESIDENT_COLORS,
  checkSetup,
  type CpuLevel,
  type GameSetup,
  type PresidentColor,
  type SetupProblem,
} from '../engine/engine';
import { COLOR_NAMES, colorCode } from './colors';
import { formatMoney } from './money';

const DEFAULT_NAMES = ['たろう', 'はなこ', 'じろう', 'さくら'];

const CPU_LEVEL_NAMES: Record<CpuLevel, string> = {
  weak: 'よわい',
  normal: 'ふつう',
  strong: 'つよい',
};

const PROBLEM_MESSAGES: Record<SetupProblem, string> = {
  presidentCount: `社長は${MIN_PRESIDENTS}〜${MAX_PRESIDENTS}人にしてください。`,
  years: `年数は${MIN_YEARS}〜${MAX_YEARS}の整数にしてください。`,
  nameMissing: '名前が空の社長がいます。',
  colorDuplicated: '同じ色の社長がいます。色を変えてください。',
};

/** 最初に設定画面へ出す内容。 */
export function defaultSetup(): GameSetup {
  return {
    presidents: [0, 1].map((i) => ({ name: DEFAULT_NAMES[i]!, color: PRESIDENT_COLORS[i]! })),
    years: DEFAULT_YEARS,
    quiz: true,
  };
}

/**
 * 設定画面。社長の人数・名前・色、人間か CPU か(CPU なら強さ)と、年数、クイズのオン・オフを決めて、ゲームを始める。
 * initial は最初に出す内容、startStationName は開始駅の名前、slotName はゲームを保存する保存枠の名前。
 * 問題のない設定で開始が押されたら onStart を、保存枠を選び直すなら onBack を呼ぶ。
 */
export function createSetupScreen(
  initial: GameSetup,
  startStationName: string,
  slotName: string,
  onStart: (setup: GameSetup) => void,
  onBack: () => void,
): HTMLElement {
  // 人数を減らしても、入力した名前・色・操作する人を覚えておく。
  const rows = Array.from({ length: MAX_PRESIDENTS }, (_, i) => ({
    name: initial.presidents[i]?.name ?? DEFAULT_NAMES[i]!,
    color: initial.presidents[i]?.color ?? null,
    cpu: initial.presidents[i]?.cpu ?? null,
  }));
  let count = initial.presidents.length;
  let years = initial.years;
  let quiz = initial.quiz ?? true;

  /** 色をまだ決めていない社長には、ほかの社長が使っていない色を割り当てる。 */
  const colorOf = (index: number): PresidentColor => {
    const row = rows[index]!;
    if (row.color === null) {
      const used = new Set(rows.map((r) => r.color));
      row.color = PRESIDENT_COLORS.find((c) => !used.has(c)) ?? PRESIDENT_COLORS[0];
    }
    return row.color;
  };
  const currentSetup = (): GameSetup => ({
    presidents: rows
      .slice(0, count)
      .map((row, i) => ({ name: row.name, color: colorOf(i), cpu: row.cpu })),
    years,
    quiz,
  });

  const screen = document.createElement('main');
  screen.className = 'setup';
  const form = document.createElement('form');
  form.className = 'setup-card';
  form.noValidate = true;
  screen.append(form);

  const title = document.createElement('h1');
  title.textContent = 'ヨーロッパ鉄道すごろく';
  const lead = document.createElement('p');
  lead.className = 'setup-lead';
  const money = formatMoney(INITIAL_MONEY);
  lead.textContent = `全員が「${startStationName}」から所持金${money}で始めます。行動順は開始時に抽選します。ゲームは「${slotName}」に保存されます。`;

  const countField = document.createElement('fieldset');
  const countLegend = document.createElement('legend');
  countLegend.textContent = '社長の人数';
  countField.append(countLegend);
  for (let n = MIN_PRESIDENTS; n <= MAX_PRESIDENTS; n++) {
    const label = document.createElement('label');
    label.className = 'choice';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'count';
    radio.value = String(n);
    radio.checked = n === count;
    radio.addEventListener('change', () => {
      count = n;
      renderPresidents();
      renderProblems();
    });
    label.append(radio, `${n}人`);
    countField.append(label);
  }

  const presidentsField = document.createElement('fieldset');
  const problems = document.createElement('ul');
  problems.className = 'setup-problems';
  problems.setAttribute('aria-live', 'polite');

  const renderProblems = (): void => {
    problems.replaceChildren(
      ...checkSetup(currentSetup()).map((problem) => {
        const item = document.createElement('li');
        item.textContent = PROBLEM_MESSAGES[problem];
        return item;
      }),
    );
  };

  const renderPresidents = (): void => {
    const legend = document.createElement('legend');
    legend.textContent = '社長の名前・色と、操作する人';
    presidentsField.replaceChildren(legend);
    for (let i = 0; i < count; i++) {
      const row = rows[i]!;
      const line = document.createElement('div');
      line.className = 'setup-president';

      const name = document.createElement('input');
      name.type = 'text';
      name.value = row.name;
      name.maxLength = 6;
      name.setAttribute('aria-label', `社長${i + 1}の名前`);
      name.addEventListener('input', () => {
        row.name = name.value;
        renderProblems();
      });

      const colors = document.createElement('div');
      colors.className = 'setup-colors';
      colors.setAttribute('role', 'radiogroup');
      colors.setAttribute('aria-label', `社長${i + 1}の色`);
      const chosen = colorOf(i);
      for (const color of PRESIDENT_COLORS) {
        const label = document.createElement('label');
        label.className = 'color-choice';
        label.title = COLOR_NAMES[color];
        label.style.setProperty('--president-color', colorCode(color));
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = `color-${i}`;
        radio.value = color;
        radio.checked = color === chosen;
        radio.setAttribute('aria-label', COLOR_NAMES[color]);
        radio.addEventListener('change', () => {
          row.color = color;
          // 人数を減らして隠れている社長が同じ色を覚えていたら、決め直させる。
          for (const hidden of rows.slice(count)) {
            if (hidden.color === color) hidden.color = null;
          }
          renderProblems();
        });
        const swatch = document.createElement('span');
        swatch.className = 'color-swatch';
        label.append(radio, swatch);
        colors.append(label);
      }

      // 人間が操作するか、CPU に任せるか。CPU は強さも選ぶ。
      const controller = document.createElement('select');
      controller.className = 'setup-controller';
      controller.setAttribute('aria-label', `社長${i + 1}を操作する人`);
      controller.append(new Option('人間', ''));
      for (const level of CPU_LEVELS) {
        controller.append(new Option(`CPU(${CPU_LEVEL_NAMES[level]})`, level));
      }
      controller.value = row.cpu ?? '';
      controller.addEventListener('change', () => {
        row.cpu = CPU_LEVELS.find((level) => level === controller.value) ?? null;
      });

      line.append(name, colors, controller);
      presidentsField.append(line);
    }
  };

  const yearsField = document.createElement('fieldset');
  const yearsLegend = document.createElement('legend');
  yearsLegend.textContent = '遊ぶ年数';
  const yearsLabel = document.createElement('label');
  yearsLabel.className = 'choice';
  const yearsInput = document.createElement('input');
  yearsInput.type = 'number';
  yearsInput.min = String(MIN_YEARS);
  yearsInput.max = String(MAX_YEARS);
  yearsInput.step = '1';
  yearsInput.value = String(years);
  yearsInput.setAttribute('aria-label', '遊ぶ年数');
  yearsInput.addEventListener('input', () => {
    years = yearsInput.value.trim() === '' ? Number.NaN : Number(yearsInput.value);
    renderProblems();
  });
  yearsLabel.append(
    yearsInput,
    `年(${MIN_YEARS}〜${MAX_YEARS}年。4月に始まり、最後の年の3月で終わります)`,
  );
  yearsField.append(yearsLegend, yearsLabel);

  // クイズのオン・オフ。オフでも、駅の解説は表示する。
  const quizField = document.createElement('fieldset');
  const quizLegend = document.createElement('legend');
  quizLegend.textContent = 'クイズ';
  quizField.append(quizLegend);
  for (const [value, text] of [
    [true, 'あり(駅に止まると出題。正解で賞金)'],
    [false, 'なし(駅の解説だけ出す)'],
  ] as const) {
    const label = document.createElement('label');
    label.className = 'choice';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'quiz';
    radio.checked = quiz === value;
    radio.addEventListener('change', () => {
      quiz = value;
    });
    label.append(radio, text);
    quizField.append(label);
  }

  const startButton = document.createElement('button');
  startButton.type = 'submit';
  startButton.className = 'primary';
  startButton.textContent = 'ゲームを始める';
  const backButton = document.createElement('button');
  backButton.type = 'button';
  backButton.textContent = '保存枠の選択に戻る';
  backButton.addEventListener('click', onBack);
  const buttons = document.createElement('div');
  buttons.className = 'setup-buttons';
  buttons.append(startButton, backButton);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const setup = currentSetup();
    if (checkSetup(setup).length > 0) {
      renderProblems();
      return;
    }
    onStart(setup);
  });

  renderPresidents();
  renderProblems();
  form.append(title, lead, countField, presidentsField, yearsField, quizField, problems, buttons);
  return screen;
}
