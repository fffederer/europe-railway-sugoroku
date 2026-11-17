import { countryOf } from '../board/countries';
import type { Board, Quiz, StationSquare } from '../board/types';
import type { GameState } from '../engine/engine';
import { actionButton, dialog, element, presidentLabel } from './assets';
import { formatMoney } from './money';

/**
 * 学習の画面: 駅の解説、クイズの出題と答え合わせ、ゲーム終了時の学習の記録。
 */

/** クイズの題材の区分の名前。 */
export const QUIZ_TOPIC_NAMES: Record<Quiz['topic'], string> = {
  capital: '首都',
  industry: '特産品・産業',
  landmark: '名所',
  nature: '山脈・河川・海',
  history: '歴史',
};

/** 選択肢の記号(A〜)。 */
export const choiceMark = (index: number): string => String.fromCharCode('A'.charCodeAt(0) + index);

/** 人口を、規模の目安として「約○万人」で書く。1万人に満たないときは「約○千人」。 */
export function populationLabel(population: number): string {
  if (population < 10_000) return `約${Math.max(1, Math.round(population / 1000))}千人`;
  const man = population / 10_000;
  // 100万人以上は10万人単位、それより少なければ1万人単位にまるめる。
  const rounded = man >= 100 ? Math.round(man / 10) * 10 : Math.round(man);
  return `約${rounded.toLocaleString('ja-JP')}万人`;
}

/** 出典の URL を、読める名前にする(英語版 Wikipedia なら「Wikipedia: 記事名」)。URL として読めなければそのまま。 */
export function sourceLabel(url: string): string {
  const label = url.replace(/^https:\/\/en\.wikipedia\.org\/wiki\//, 'Wikipedia: ');
  try {
    return decodeURIComponent(label);
  } catch {
    return label;
  }
}

/** 出典へのリンク。 */
function sourceLink(url: string): HTMLParagraphElement {
  const link = element('a', '', sourceLabel(url));
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener';
  return element('p', 'learning-source', '出典: ', link);
}

/** 駅の解説の窓。国名・国旗・人口規模・一言の解説・歴史上の出来事を出す。 */
export function createStationInfoDialog(station: StationSquare, close: () => void): HTMLElement {
  const info = station.info;
  const country = countryOf(station.country);
  const heading = element('h2', '', `${station.nameKana}`);
  heading.append(element('span', 'station-name-en', station.nameEn));
  const facts = element('dl', 'station-facts');
  const fact = (term: string, value: string): void => {
    facts.append(element('dt', '', term), element('dd', '', value));
  };
  if (country) fact('国', `${country.flag} ${country.nameKana}`);
  if (info) {
    fact('人口規模', populationLabel(info.population));
    fact('どんな町', info.description);
    fact('歴史', info.history);
  }
  return dialog(
    `${station.nameKana}の解説`,
    element('p', 'learning-kicker', '📖 駅の解説'),
    heading,
    facts,
    ...(info ? [sourceLink(info.source)] : []),
    actionButton('閉じる', 'primary', close),
  );
}

/**
 * クイズの出題の窓。選択肢を押すと answer に選んだ番号を渡す。
 * reward は正解したときに受け取る額の説明(「賞金 560万円」など)。
 */
export function createQuizDialog(
  station: StationSquare,
  quiz: Quiz,
  reward: string,
  answer: (choice: number) => void,
): HTMLElement {
  const choices = element('div', 'quiz-choices');
  quiz.choices.forEach((text, index) => {
    const button = actionButton(`${choiceMark(index)}. ${text}`, 'quiz-choice', () => answer(index));
    choices.append(button);
  });
  return dialog(
    `${station.nameKana}のクイズ`,
    element('p', 'learning-kicker', `❓ ${station.nameKana}のクイズ(${QUIZ_TOPIC_NAMES[quiz.topic]})`),
    element('h2', 'quiz-question', quiz.question),
    element('p', 'quiz-reward', `正解すると ${reward}`),
    choices,
  );
}

/** クイズの答え合わせの窓。不正解でも罰はなく、正解を示す。 */
export function createQuizResultDialog(
  quiz: Quiz,
  choice: number,
  reward: number | null,
  close: () => void,
): HTMLElement {
  const correct = choice === quiz.answer;
  const verdict = element(
    'p',
    `quiz-verdict ${correct ? 'is-correct' : 'is-wrong'}`,
    correct ? '⭕ 正解！' : '❌ ざんねん、不正解',
  );
  const list = element('ol', 'quiz-answers');
  quiz.choices.forEach((text, index) => {
    const item = element('li', '', `${choiceMark(index)}. ${text}`);
    if (index === quiz.answer) {
      item.classList.add('is-answer');
      item.append(element('span', 'quiz-mark', ' ← 正解'));
    } else if (index === choice) {
      item.classList.add('is-chosen');
      item.append(element('span', 'quiz-mark', ' ← あなたの答え'));
    }
    list.append(item);
  });
  return dialog(
    'クイズの答え',
    verdict,
    element('h2', 'quiz-question', quiz.question),
    list,
    ...(correct && reward !== null ? [element('p', 'quiz-reward', `${formatMoney(reward)} を受け取りました。`)] : []),
    sourceLink(quiz.source),
    actionButton('次へ', 'primary', close),
  );
}

/** ゲーム終了時の、各社長のクイズの正答率と、訪れた駅の数の表。 */
export function learningTable(board: Board, state: GameState): HTMLElement {
  const total = board.squares.filter((s) => s.kind === 'station').length;
  const head = element('tr', '');
  for (const title of ['社長', 'クイズの正答率', '訪れた駅']) head.append(element('th', '', title));
  const body = element('tbody', '');
  for (const president of state.presidents) {
    const { quizzesAsked: asked, quizzesCorrect: correct, visited } = president;
    const rate =
      asked === 0 ? '—(出題なし)' : `${Math.round((correct / asked) * 100)}%(${asked}問中${correct}問)`;
    body.append(
      element(
        'tr',
        '',
        element('td', '', presidentLabel(president)),
        element('td', 'number', rate),
        element('td', 'number', `${visited.length}駅 / ${total}駅`),
      ),
    );
  }
  return element(
    'section',
    'learning-record',
    element('h3', '', '📚 学習の記録'),
    element('table', 'standings-table learning-table', element('thead', '', head), body),
  );
}
