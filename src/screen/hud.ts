import {
  calendar,
  currentPresident,
  isOver,
  type Command,
  type GameState,
} from '../engine/engine';
import { colorCode } from './colors';
import { renderMessage, type Message } from './message';
import { moneyElement } from './money';

/**
 * 地図の上に重ねる表示。
 * 上部に番の社長の状況、左下に番の行動の選択(振ったあとはサイコロ)、下部にメッセージ欄を出す。
 */
export function createHud(): HTMLElement {
  const hud = document.createElement('div');
  hud.className = 'hud';
  return hud;
}

/** 帯に出す目的地。name は駅名、distance は番の社長がいまいるマスからのマス数。 */
export type HudDestination = { name: string; distance: number };

/** message が null のときは、メッセージ欄を出さない。 */
export function renderHud(
  hud: HTMLElement,
  state: GameState,
  destination: HudDestination,
  message: Message | null,
  dispatch: (command: Command) => void,
): void {
  if (isOver(state)) {
    hud.replaceChildren();
    return;
  }
  // 上部の帯の枠は、番の社長の色。
  hud.style.setProperty('--president-color', colorCode(currentPresident(state).color));

  const bottom = document.createElement('div');
  bottom.className = 'hud-bottom';
  // 物件を買う段階では、行動の窓を出さない(物件を買う窓が代わりに出る)。
  if (state.turn.phase === 'moving') bottom.append(movingWindow(state.turn.roll, destination));
  else if (state.turn.phase === 'awaitingRoll') bottom.append(actionWindow(dispatch));
  if (message !== null) {
    const bar = document.createElement('p');
    bar.className = 'hud-message';
    // 色を付けた部分が欄の中でばらばらに並ばないよう、文章は1つの要素にまとめる。
    const text = document.createElement('span');
    renderMessage(text, message);
    bar.append(text);
    bottom.append(bar);
  }

  hud.replaceChildren(statusWindow(state, destination), bottom);
}

const TUMBLE_MILLISECONDS = 500;
const TUMBLE_FACE_MILLISECONDS = 90;

/**
 * サイコロを振る演出。左下の窓でサイコロを転がし、終わったら onDone を呼ぶ。
 * 転がっている間の目は見た目だけのもので、出目はエンジンが決める。
 * 動きを減らす設定の利用者には、演出を省く。
 */
export function tumbleDie(hud: HTMLElement, onDone: () => void): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    onDone();
    return;
  }
  const box = dieWindow(1);
  box.classList.add('is-tumbling');
  const bottom = hud.querySelector('.hud-bottom');
  if (!bottom) {
    onDone();
    return;
  }
  bottom.replaceChildren(box);

  let face = 1;
  const timer = window.setInterval(() => {
    // 同じ目が続くと止まって見えるので、必ず別の目に変える。
    face = ((face - 1 + 1 + Math.floor(Math.random() * 5)) % 6) + 1;
    box.replaceChildren(drawDie(face));
  }, TUMBLE_FACE_MILLISECONDS);
  window.setTimeout(() => {
    window.clearInterval(timer);
    onDone();
  }, TUMBLE_MILLISECONDS);
}

/**
 * 上部の窓。左側は2行で、社長名と所持金、目的地と何年目。右側に何月を大きく出す。
 * 枠の色は番の社長の色。
 */
function statusWindow(state: GameState, destination: HudDestination): HTMLElement {
  const president = currentPresident(state);
  const { year, month } = calendar(state);

  const box = document.createElement('div');
  box.className = 'hud-status';

  const main = document.createElement('div');
  main.className = 'hud-status-main';
  // 2つの行は、左右の幅をそれぞれで決める。所持金は「99兆9999億9990万円」まで欠けずに出す。
  main.append(
    row(cell('hud-name', `${president.name}社長`), moneyElement('hud-money', president.money)),
    row(destinationCell(destination), cell('hud-year', `${year}年目`)),
  );

  const monthCell = document.createElement('div');
  monthCell.className = 'hud-month';
  const number = document.createElement('span');
  number.className = 'hud-month-number';
  number.textContent = String(month);
  monthCell.append(number, '月');

  box.append(main, monthCell);
  return box;
}

/** 目的地の駅名と、目的地までのマス数。 */
function destinationCell(destination: HudDestination): HTMLElement {
  const element = cell('hud-destination', '');
  element.title = '目的地';
  const name = document.createElement('span');
  name.className = 'hud-destination-name';
  name.textContent = destination.name;
  const distance = document.createElement('span');
  distance.className = 'hud-destination-distance';
  distance.textContent = `あと${destination.distance}マス`;
  element.append(name, ' ', distance);
  return element;
}

function row(left: HTMLElement, right: HTMLElement): HTMLElement {
  const element = document.createElement('div');
  element.className = 'hud-row';
  element.append(left, right);
  return element;
}

function cell(className: string, text: string): HTMLElement {
  const element = document.createElement('div');
  element.className = className;
  element.textContent = text;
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

/** 左下: 移動中は、目的地までのマス数と、振ったサイコロを出す。 */
function movingWindow(face: number, destination: HudDestination): HTMLElement {
  const box = document.createElement('div');
  box.className = 'hud-moving';
  const distance = document.createElement('p');
  distance.className = 'hud-distance';
  distance.title = '目的地';
  distance.textContent = `${destination.name}まで ${destination.distance}マス`;
  box.append(distance, dieWindow(face));
  return box;
}

/** 左下の窓: 振ったサイコロ。 */
function dieWindow(face: number): HTMLElement {
  const box = document.createElement('div');
  box.className = 'hud-die-window';
  box.append(drawDie(face));
  return box;
}

/** 目の位置。3×3 のます目に左上から 0〜8 の番号を振ったもの。 */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function drawDie(face: number): HTMLElement {
  const die = document.createElement('div');
  die.className = `die die-${face}`;
  die.setAttribute('role', 'img');
  die.setAttribute('aria-label', `サイコロの目 ${face}`);
  const pips = PIPS[face] ?? [];
  for (let i = 0; i < 9; i++) {
    const spot = document.createElement('span');
    if (pips.includes(i)) spot.className = 'pip';
    die.append(spot);
  }
  return die;
}
