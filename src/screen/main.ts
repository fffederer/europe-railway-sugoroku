import './style.css';
import { loadBundledBoard } from '../board/bundled';
import type { Board, Square, SquareId } from '../board/types';
import {
  applyCommand,
  availableSteps,
  currentSquare,
  remainingSteps,
  startGame,
  type Command,
  type GameEvent,
  type GameState,
  type RejectionReason,
} from '../engine/engine';
import { mulberry32 } from '../engine/random';
import { TRAIN_ICONS, drawTrainIcon, findTrainIcon, type TrainIcon } from './icons';
import { createBoardMap,svgElement, type BoardMap, type Point } from './map';

const REJECTION_MESSAGES: Record<RejectionReason, string> = {
  alreadyRolled: 'サイコロはもう振っています。',
  notRolled: '先にサイコロを振ってください。',
  notAdjacent: 'そのマスへは路線がつながっていません。',
  noStepsRemaining: '歩数を使い切りました。確定するか、来た道を戻ってやり直せます。',
  stepsRemaining: '歩数が残っています。出目の数だけ進んでください。',
};

const KIND_NAMES: Record<Square['kind'], string> = {
  station: '駅',
  plus: 'プラスマス',
  minus: 'マイナスマス',
  card: 'カードマス',
};

const COMPASS = ['東', '南東', '南', '南西', '西', '北西', '北', '北東'] as const;

const ICON_SETTING = 'europe-railway-sugoroku.presidentIcon';

/** ブラウザに覚えさせる画面の好み。保存領域が使えなくても動くようにする。 */
function readSetting(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSetting(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // 覚えられないだけで、遊ぶのに支障はない。
  }
}

function start(root: HTMLElement): void {
  let board: Board;
  try {
    board = loadBundledBoard();
  } catch (error) {
    root.textContent = error instanceof Error ? error.message : String(error);
    return;
  }

  const squaresById = new Map(board.squares.map((s) => [s.id, s]));
  const squareName = (id: SquareId): string => {
    const square = squaresById.get(id);
    if (!square) return id;
    return square.kind === 'station'
      ? `${square.nameKana} / ${square.nameEn}`
      : KIND_NAMES[square.kind];
  };

  const map = createBoardMap(board);
  const panel = document.createElement('aside');
  panel.className = 'panel';
  const mapArea = document.createElement('main');
  mapArea.className = 'map-area';
  mapArea.append(map.svg);
  root.append(mapArea, panel);

  let state = startGame(board, Date.now() >>> 0);
  let message = 'サイコロを振ってください。';

  const dispatch = (command: Command): void => {
    const result = applyCommand(board, state, command, mulberry32);
    state = result.state;
    for (const event of result.events) {
      message = describe(event, squareName) ?? message;
    }
    render();
  };

  let icon = findTrainIcon(readSetting(ICON_SETTING));
  const selectIcon = (selected: TrainIcon): void => {
    icon = selected;
    writeSetting(ICON_SETTING, selected.id);
    render();
  };

  const render = (): void => {
    renderOverlay(map, state, board, icon, dispatch);
    renderPanel(panel, state, board, message, squareName, map, dispatch);
    panel.append(iconPicker(icon, selectIcon));
  };
  render();
}

function describe(event: GameEvent, squareName: (id: SquareId) => string): string | null {
  switch (event.type) {
    case 'diceRolled':
      return `${event.value} が出ました。進む方向を選んでください。`;
    case 'stepped':
      return event.remaining > 0
        ? `あと ${event.remaining} 歩。`
        : `「${squareName(event.to)}」に止まれます。確定してください。`;
    case 'stepUndone':
      return `1歩戻しました。あと ${event.remaining} 歩。`;
    case 'moveConfirmed':
      return `「${squareName(event.to)}」に止まりました。サイコロを振ってください。`;
    case 'commandRejected':
      return REJECTION_MESSAGES[event.reason];
  }
}

/** 画面上で from から見た to の方角(8方位)。 */
function compass(from: Point, to: Point): string {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const index = ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;
  return COMPASS[index]!;
}

function renderOverlay(
  map: BoardMap,
  state: GameState,
  board: Board,
  icon: TrainIcon,
  dispatch: (command: Command) => void,
): void {
  const { overlay, pointOf } = map;
  overlay.replaceChildren();

  if (state.turn.phase === 'moving' && state.turn.path.length > 1) {
    const points = state.turn.path.map((id) => {
      const { x, y } = pointOf(id);
      return `${x},${y}`;
    });
    overlay.append(svgElement('polyline', { class: 'trail', points: points.join(' ') }));
  }

  const steps = availableSteps(board, state);
  for (const { to, effect } of steps) {
    const { x, y } = pointOf(to);
    const target = svgElement('circle', { class: `target target-${effect}`, cx: x, cy: y, r: 15 });
    target.addEventListener('click', () => dispatch({ type: 'step', to }));
    overlay.append(target);
  }

  const here = pointOf(currentSquare(state));
  const token = svgElement('g', {
    class: 'president',
    transform: `translate(${here.x},${here.y})`,
  });
  token.append(svgElement('circle', { class: 'president-pulse', r: 17 }));
  token.append(svgElement('circle', { class: 'president-body', r: 17 }));
  token.append(drawTrainIcon(icon));
  overlay.append(token);

  // 社長のいるマスに札を出す。振る前は「サイコロを振る」、移動中は残り歩数、
  // 使い切ったら「ここに止まる」。振ると止まるは、札か輪を押して実行できる。
  const avoid = steps.map((s) => pointOf(s.to));
  if (state.turn.phase === 'awaitingRoll') {
    overlay.append(
      mapTag('roll', 'サイコロを振る', here, avoid, () => dispatch({ type: 'rollDice' })),
    );
  } else if (remainingSteps(state) === 0) {
    overlay.append(
      mapTag('confirm', 'ここに止まる', here, avoid, () => dispatch({ type: 'confirmMove' })),
    );
  } else {
    overlay.append(mapTag('remaining', `あと ${remainingSteps(state)}`, here, avoid));
  }
}

/**
 * 社長のいるマスに添える札。onClick があれば、札とマスを囲む輪を押せる。
 * 札は上・下・右・左のうち、進める先のマス(avoid)からいちばん離れた側に置く。
 */
function mapTag(
  kind: 'roll' | 'confirm' | 'remaining',
  label: string,
  at: Point,
  avoid: Point[],
  onClick?: () => void,
): SVGGElement {
  const width = label.length * 14 + 28;
  const height = 28;
  const sideways = width / 2 + 30;
  const offsets: Point[] = [
    { x: 0, y: -48 },
    { x: 0, y: 48 },
    { x: sideways, y: 0 },
    { x: -sideways, y: 0 },
  ];
  const clearance = (offset: Point): number =>
    Math.min(
      ...avoid.map((p) => Math.hypot(at.x + offset.x - p.x, at.y + offset.y - p.y)),
      Infinity,
    );
  let offset = offsets[0]!;
  for (const candidate of offsets) {
    if (clearance(candidate) > clearance(offset)) offset = candidate;
  }

  const tag = svgElement('g', {
    class: `map-tag map-tag-${kind}`,
    transform: `translate(${at.x},${at.y})`,
  });
  if (onClick) {
    tag.setAttribute('role', 'button');
    tag.setAttribute('aria-label', label);
    tag.classList.add('map-tag-action');
    tag.append(svgElement('circle', { class: 'map-tag-ring', r: 24 }));
    tag.addEventListener('click', onClick);
  }
  const caption = svgElement('text', { class: 'map-tag-caption', x: offset.x, y: offset.y + 5 });
  caption.textContent = label;
  tag.append(
    svgElement('rect', {
      class: 'map-tag-plate',
      x: offset.x - width / 2,
      y: offset.y - height / 2,
      width,
      height,
      rx: height / 2,
    }),
    caption,
  );
  return tag;
}

/** 社長のアイコンを選ぶ欄。 */
function iconPicker(selected: TrainIcon, onSelect: (icon: TrainIcon) => void): HTMLElement {
  const picker = document.createElement('div');
  picker.className = 'icon-picker';
  const heading = document.createElement('h2');
  heading.textContent = '社長のアイコン';
  const choices = document.createElement('div');
  choices.className = 'icon-choices';
  for (const icon of TRAIN_ICONS) {
    const choice = document.createElement('button');
    choice.type = 'button';
    choice.className = 'icon-choice';
    choice.title = icon.label;
    choice.setAttribute('aria-label', icon.label);
    choice.setAttribute('aria-pressed', String(icon.id === selected.id));
    const svg = svgElement('svg', { viewBox: '-20 -20 40 40', width: 40, height: 40 });
    svg.append(svgElement('circle', { class: 'president-body', r: 17 }), drawTrainIcon(icon));
    const name = document.createElement('span');
    name.textContent = icon.label;
    choice.append(svg, name);
    choice.addEventListener('click', () => onSelect(icon));
    choices.append(choice);
  }
  picker.append(heading, choices);
  return picker;
}

function button(label: string, enabled: boolean, onClick: () => void): HTMLButtonElement {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = label;
  element.disabled = !enabled;
  element.addEventListener('click', onClick);
  return element;
}

function renderPanel(
  panel: HTMLElement,
  state: GameState,
  board: Board,
  message: string,
  squareName: (id: SquareId) => string,
  map: BoardMap,
  dispatch: (command: Command) => void,
): void {
  const moving = state.turn.phase === 'moving';
  const remaining = remainingSteps(state);
  const here = currentSquare(state);

  const title = document.createElement('h1');
  title.textContent = 'ヨーロッパ鉄道すごろく';

  const status = document.createElement('dl');
  status.className = 'status';
  const rows: [string, string][] = [
    ['いまいるマス', squareName(here)],
    ['出目', state.turn.phase === 'moving' ? `🎲 ${state.turn.roll}` : '—'],
    ['残り歩数', moving ? `${remaining} 歩` : '—'],
  ];
  for (const [term, value] of rows) {
    const dt = document.createElement('dt');
    dt.textContent = term;
    const dd = document.createElement('dd');
    dd.textContent = value;
    status.append(dt, dd);
  }

  const note = document.createElement('p');
  note.className = 'message';
  note.setAttribute('aria-live', 'polite');
  const steps = availableSteps(board, state);
  const stuck = remaining > 0 && steps.every((s) => s.effect === 'undo');
  note.textContent = stuck
    ? `行き止まりです。あと ${remaining} 歩残っているので、ここには止まれません。来た道を戻ってやり直してください。`
    : message;

  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.append(
    button('🎲 サイコロを振る', !moving, () => dispatch({ type: 'rollDice' })),
    button('このマスに止まる(確定)', moving && remaining === 0, () =>
      dispatch({ type: 'confirmMove' }),
    ),
  );

  const directions = document.createElement('div');
  directions.className = 'directions';
  if (steps.length > 0) {
    const heading = document.createElement('h2');
    heading.textContent = '進む方向(地図のマスも押せます)';
    directions.append(heading);
    const from = map.pointOf(here);
    for (const { to, effect } of steps) {
      const direction = compass(from, map.pointOf(to));
      const label =
        effect === 'advance'
          ? `${direction}へ進む: ${squareName(to)}`
          : `${direction}へ戻る(やり直し): ${squareName(to)}`;
      const element = button(label, true, () => dispatch({ type: 'step', to }));
      element.classList.add(`step-${effect}`);
      directions.append(element);
    }
  }

  const legend = document.createElement('ul');
  legend.className = 'legend';
  for (const kind of ['station', 'plus', 'minus', 'card'] as const) {
    const item = document.createElement('li');
    const swatch = document.createElement('span');
    swatch.className = `swatch swatch-${kind}`;
    item.append(swatch, KIND_NAMES[kind]);
    legend.append(item);
  }

  panel.replaceChildren(title, status, note, actions, directions, legend);
}

const root = document.getElementById('app');
if (root) start(root);
