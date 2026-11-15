import {
  calendar,
  currentPresident,
  isOver,
  type Command,
  type GameState,
} from '../engine/engine';
import { colorCode } from './colors';
import { formatMoney } from './money';

/**
 * 地図の上に重ねる表示。
 * 上部に番の社長の状況、左下に番の行動の選択、下部にメッセージ欄を出す。
 */
export function createHud(): HTMLElement {
  const hud = document.createElement('div');
  hud.className = 'hud';
  return hud;
}

/** message が null のときは、メッセージ欄を出さない。 */
export function renderHud(
  hud: HTMLElement,
  state: GameState,
  message: string | null,
  dispatch: (command: Command) => void,
): void {
  if (isOver(state)) {
    hud.replaceChildren();
    return;
  }

  const bottom = document.createElement('div');
  bottom.className = 'hud-bottom';
  if (state.turn.phase === 'awaitingRoll') bottom.append(actionWindow(dispatch));
  if (message !== null) {
    const bar = document.createElement('p');
    bar.className = 'hud-message';
    bar.textContent = message;
    bottom.append(bar);
  }

  hud.replaceChildren(statusBar(state), bottom);
}

/** 上部の帯: 社長名・所持金・目的地・何年目の何月。 */
function statusBar(state: GameState): HTMLElement {
  const president = currentPresident(state);
  const { year, month } = calendar(state);

  const bar = document.createElement('div');
  bar.className = 'hud-status';
  bar.style.setProperty('--president-color', colorCode(president.color));

  const name = document.createElement('div');
  name.className = 'hud-name';
  name.textContent = `${president.name}社長`;

  const date = document.createElement('div');
  date.className = 'hud-date';
  date.textContent = `${year}年目 ${month}月`;

  bar.append(
    name,
    cell('所持金', formatMoney(president.money), 'hud-money'),
    // 目的地は、目的地の仕組みができるまで空欄にしておく。
    cell('目的地', '—', 'hud-destination'),
    date,
  );
  return bar;
}

function cell(term: string, value: string, className: string): HTMLElement {
  const element = document.createElement('div');
  element.className = `hud-cell ${className}`;
  const label = document.createElement('span');
  label.className = 'hud-term';
  label.textContent = term;
  const content = document.createElement('span');
  content.className = 'hud-value';
  content.textContent = value;
  element.append(label, content);
  return element;
}

/** 左下の窓: 番の行動(サイコロ / カード)を選ぶ。 */
function actionWindow(dispatch: (command: Command) => void): HTMLElement {
  const box = document.createElement('div');
  box.className = 'hud-actions';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', '行動を選ぶ');

  const dice = choice('🎲', 'サイコロ');
  dice.addEventListener('click', () => dispatch({ type: 'rollDice' }));

  const card = choice('🃏', 'カード');
  card.disabled = true;
  card.title = 'カードはまだ持っていません';

  box.append(dice, card);
  return box;
}

function choice(icon: string, label: string): HTMLButtonElement {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'hud-choice';
  const picture = document.createElement('span');
  picture.className = 'hud-choice-icon';
  picture.setAttribute('aria-hidden', 'true');
  picture.textContent = icon;
  const caption = document.createElement('span');
  caption.textContent = label;
  element.append(picture, caption);
  return element;
}
