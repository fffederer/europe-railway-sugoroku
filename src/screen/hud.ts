import {
  calendar,
  currentPresident,
  isOver,
  type Command,
  type GameState,
  type MovingTurn,
} from '../engine/engine';
import { colorCode } from './colors';
import { KOBOLD_ICON } from './condition';
import { createStopButton, prefersReducedMotion } from './effects';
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

/**
 * message が null のときは、メッセージ欄を出さない。openHand は、手札の窓を開く。
 * routeChoices は、移動中に経路の結果を選ぶ選択肢(なければ null)。メッセージ欄と同じ中央の列に出す。
 * locked は、CPU の番で操作を受け付けないか。行動を選ぶ窓を出さない。
 * mapTools は、地図の操作を切り替えるボタン(出さないときは null)。左下の窓の上に出す。
 * onMessageNext は、メッセージ欄を押して次の文章へ進めるときに呼ぶ(進めないときは null)。
 */
export function renderHud(
  hud: HTMLElement,
  state: GameState,
  destination: HudDestination,
  message: Message | null,
  dispatch: (command: Command) => void,
  openHand: () => void,
  routeChoices: HTMLElement | null = null,
  locked = false,
  onMessageNext: (() => void) | null = null,
  mapTools: HTMLElement | null = null,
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
  const left = document.createElement('div');
  left.className = 'hud-left';
  bottom.append(left);
  if (mapTools) left.append(mapTools);
  if (state.turn.phase === 'moving') left.append(movingWindow(state.turn, destination));
  else if (state.turn.phase === 'awaitingRoll' && !locked) {
    left.append(actionWindow(currentPresident(state).hand.length > 0, dispatch, openHand));
  }
  if (routeChoices !== null) bottom.append(routeChoices);
  if (message !== null) {
    const bar = document.createElement('p');
    bar.className = 'hud-message';
    // 色を付けた部分が欄の中でばらばらに並ばないよう、文章は1つの要素にまとめる。
    const text = document.createElement('span');
    renderMessage(text, message);
    bar.append(text);
    if (onMessageNext !== null) {
      // 押すと次の文章へ進む。進めることが分かるよう、右下に印を出す。
      bar.classList.add('is-next');
      bar.tabIndex = 0;
      bar.setAttribute('role', 'button');
      bar.setAttribute('aria-label', 'メッセージを進める');
      const mark = document.createElement('span');
      mark.className = 'hud-message-next';
      mark.setAttribute('aria-hidden', 'true');
      mark.textContent = '▼';
      bar.append(mark);
      bar.addEventListener('click', onMessageNext);
      bar.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onMessageNext();
        }
      });
    }
    bottom.append(bar);
  }

  hud.replaceChildren(statusWindow(state, destination), bottom);
}

/** CPU の番に、サイコロを自動で止めるまでの時間。 */
const TUMBLE_AUTO_MILLISECONDS = 800;
const TUMBLE_FACE_MILLISECONDS = 90;

/**
 * サイコロを振る演出。左下の窓で count 個のサイコロを同時に転がし続け、host のどこかを押すと、同時に止めて onStop を呼ぶ。
 * auto なら、押さなくても少し待って止まる(CPU の番)。
 * onCancel を渡すと「やめる」ボタン(と Esc キー)を出し、押されたら、止めずに onCancel を呼ぶ。
 * 転がっている間の目は見た目だけのもので、出目は止めた瞬間にエンジンが決める。
 */
export function tumbleDice(
  hud: HTMLElement,
  host: HTMLElement,
  count: number,
  auto: boolean,
  onStop: () => void,
  onCancel?: () => void,
): void {
  // 動きを減らす設定の利用者には、転がさずに、押すのを待つ。
  const still = prefersReducedMotion();
  let faces = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * 6));
  const dice = document.createElement('div');
  dice.className = 'hud-tumbling-dice';
  if (count > 1) dice.classList.add('is-multi');
  if (!still) dice.classList.add('is-tumbling');
  dice.append(...faces.map(drawDie));
  const box = document.createElement('div');
  box.className = 'hud-die-window';
  box.append(dice);
  hud.querySelector('.hud-left')?.replaceChildren(box);
  const layer = document.createElement('div');
  layer.className = 'spotlight';
  host.append(layer);
  // 「止める」「やめる」を押せるよう、転がしている間は、窓を、押すと止まる覆いより上に出す。
  hud.classList.add('is-rolling');

  const timer = still
    ? 0
    : window.setInterval(() => {
        // 同じ目が続くと止まって見えるので、必ず別の目に変える。
        faces = faces.map((face) => ((face - 1 + 1 + Math.floor(Math.random() * 5)) % 6) + 1);
        dice.replaceChildren(...faces.map(drawDie));
      }, TUMBLE_FACE_MILLISECONDS);
  let stopped = false;
  const end = (then: () => void): void => {
    if (stopped) return;
    stopped = true;
    window.clearInterval(timer);
    window.clearTimeout(autoTimer);
    document.removeEventListener('keydown', onKey);
    hud.classList.remove('is-rolling');
    layer.remove();
    box.remove();
    then();
  };
  const stop = (): void => end(onStop);
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && onCancel) end(onCancel);
  };
  const autoTimer = auto ? window.setTimeout(stop, TUMBLE_AUTO_MILLISECONDS) : 0;
  layer.addEventListener('click', stop);
  if (auto) return;
  const button = createStopButton();
  button.addEventListener('click', stop);
  const buttons = document.createElement('div');
  buttons.className = 'hud-die-buttons';
  buttons.append(button);
  if (onCancel) {
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'cancel-roll-button';
    cancel.textContent = 'やめる';
    cancel.title = '振るのをやめて、振る前に戻ります';
    cancel.addEventListener('click', () => end(onCancel));
    buttons.append(cancel);
    document.addEventListener('keydown', onKey);
  }
  box.append(buttons);
  button.focus();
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
    row(nameCell(state), moneyElement('hud-money', president.money)),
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

/** 番の社長の名前。コボルトが付いていれば、印を添える。 */
function nameCell(state: GameState): HTMLElement {
  const element = cell('hud-name', `${currentPresident(state).name}社長`);
  if (state.kobold === state.currentIndex) {
    const kobold = document.createElement('span');
    kobold.className = 'hud-kobold';
    kobold.title = 'コボルトが付いています';
    kobold.setAttribute('role', 'img');
    kobold.setAttribute('aria-label', 'コボルトが付いています');
    kobold.textContent = KOBOLD_ICON;
    element.append(' ', kobold);
  }
  return element;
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

/** 左下の窓: 番の行動(サイコロ / カード)を選ぶ。カードは、手札の窓から選ぶ。 */
function actionWindow(
  hasCards: boolean,
  dispatch: (command: Command) => void,
  openHand: () => void,
): HTMLElement {
  const box = document.createElement('div');
  box.className = 'hud-actions';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', '行動を選ぶ');

  const dice = choice('🎲', 'サイコロ');
  dice.addEventListener('click', () => dispatch({ type: 'rollDice' }));

  const card = choice('🃏', 'カード');
  card.disabled = !hasCards;
  if (!hasCards) card.title = 'カードを持っていません';
  card.addEventListener('click', openHand);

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

/** 左下: 移動中は、目的地までのマス数と、振ったサイコロ(マスきっぷなら、進める歩数)を出す。 */
function movingWindow(turn: MovingTurn, destination: HudDestination): HTMLElement {
  const box = document.createElement('div');
  box.className = 'hud-moving';
  const distance = document.createElement('p');
  distance.className = 'hud-distance';
  distance.title = '目的地';
  distance.textContent = `${destination.name}まで ${destination.distance}マス`;
  box.append(distance, turn.faces.length > 0 ? dieWindow(turn.faces) : stepsWindow(turn.roll));
  return box;
}

/**
 * 左下の窓: 振ったサイコロ。
 * 1個のときは大きく出す。2個以上のときは小さくして2列に並べ、進める歩数である合計を下に大きく出す。
 */
function dieWindow(faces: number[], withTotal = true): HTMLElement {
  const box = document.createElement('div');
  box.className = 'hud-die-window';
  if (faces.length > 1) box.classList.add('is-multi');
  box.append(...faces.map(drawDie));
  if (faces.length > 1 && withTotal) {
    const total = document.createElement('p');
    total.className = 'dice-total';
    const number = document.createElement('strong');
    number.textContent = String(faces.reduce((sum, face) => sum + face, 0));
    total.append('合計 ', number);
    box.append(total);
  }
  return box;
}

/** 左下の窓: サイコロを振らないマスきっぷで進める歩数。 */
function stepsWindow(steps: number): HTMLElement {
  const box = document.createElement('div');
  box.className = 'hud-die-window hud-steps';
  const icon = document.createElement('span');
  icon.className = 'hud-steps-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = '🎫';
  const number = document.createElement('strong');
  number.textContent = String(steps);
  const caption = document.createElement('p');
  caption.className = 'dice-total';
  caption.append(number, ' マス');
  box.append(icon, caption);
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
