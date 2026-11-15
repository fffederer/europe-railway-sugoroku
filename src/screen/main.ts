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
import { createBoardMap, svgElement, type BoardMap, type Point } from './map';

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

  const render = (): void => {
    renderOverlay(map, state, board, dispatch);
    renderPanel(panel, state, board, message, squareName, map, dispatch);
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

  for (const { to, effect } of availableSteps(board, state)) {
    const { x, y } = pointOf(to);
    const target = svgElement('circle', { class: `target target-${effect}`, cx: x, cy: y, r: 15 });
    target.addEventListener('click', () => dispatch({ type: 'step', to }));
    overlay.append(target);
  }

  const { x, y } = pointOf(currentSquare(state));
  const token = svgElement('g', { class: 'president', transform: `translate(${x},${y})` });
  token.append(svgElement('circle', { class: 'president-pulse', r: 17 }));
  token.append(svgElement('circle', { class: 'president-body', r: 17 }));
  token.append(trainPictogram());
  overlay.append(token);

  // 社長のいるマスを押して、サイコロを振る・移動を確定する、もできる。
  if (state.turn.phase === 'awaitingRoll') {
    overlay.append(mapAction('roll', 'サイコロを振る', x, y, () => dispatch({ type: 'rollDice' })));
  } else if (remainingSteps(state) === 0) {
    overlay.append(
      mapAction('confirm', 'ここに止まる', x, y, () => dispatch({ type: 'confirmMove' })),
    );
  }
}

/** 正面から見た電車のピクトグラム。社長の印の中に白で描く。 */
function trainPictogram(): SVGGElement {
  const train = svgElement('g', { class: 'train' });
  train.append(
    svgElement('rect', { class: 'train-body', x: -8, y: -11, width: 16, height: 17, rx: 3.5 }),
    svgElement('rect', { class: 'train-cutout', x: -5.5, y: -8, width: 11, height: 6, rx: 1 }),
    svgElement('circle', { class: 'train-cutout', cx: -4, cy: 2, r: 1.6 }),
    svgElement('circle', { class: 'train-cutout', cx: 4, cy: 2, r: 1.6 }),
    svgElement('line', { class: 'train-leg', x1: -5, y1: 7, x2: -8, y2: 11 }),
    svgElement('line', { class: 'train-leg', x1: 5, y1: 7, x2: 8, y2: 11 }),
  );
  return train;
}

/** 社長のいるマスに出す、押せる輪と札。 */
function mapAction(
  kind: 'roll' | 'confirm',
  label: string,
  x: number,
  y: number,
  onClick: () => void,
): SVGGElement {
  const width = label.length * 14 + 28;
  const action = svgElement('g', {
    class: `map-action map-action-${kind}`,
    transform: `translate(${x},${y})`,
    role: 'button',
    'aria-label': label,
  });
  const caption = svgElement('text', { class: 'map-action-caption', y: -43 });
  caption.textContent = label;
  action.append(
    svgElement('circle', { class: 'map-action-ring', r: 24 }),
    svgElement('rect', { class: 'map-action-tag', x: -width / 2, y: -62, width, height: 28, rx: 14 }),
    caption,
  );
  action.addEventListener('click', onClick);
  return action;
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
