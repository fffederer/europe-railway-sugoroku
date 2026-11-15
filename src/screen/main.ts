import './style.css';
import { loadBundledBoard } from '../board/bundled';
import type { Board, Square, SquareId } from '../board/types';
import {
  applyCommand,
  availableSteps,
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
  nothingToUndo: 'まだ1歩も進んでいません。',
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

function currentSquare(state: GameState): SquareId {
  const { turn } = state;
  return turn.phase === 'moving' ? turn.path[turn.path.length - 1]! : state.president.position;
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
  token.append(svgElement('circle', { r: 12 }));
  const face = svgElement('text', { y: 5 });
  face.textContent = '🚂';
  token.append(face);
  overlay.append(token);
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
  note.textContent = message;

  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.append(
    button('🎲 サイコロを振る', !moving, () => dispatch({ type: 'rollDice' })),
    button('このマスに止まる(確定)', moving && remaining === 0, () =>
      dispatch({ type: 'confirmMove' }),
    ),
    button('1歩戻す', state.turn.phase === 'moving' && state.turn.path.length > 1, () =>
      dispatch({ type: 'undoStep' }),
    ),
  );

  const directions = document.createElement('div');
  directions.className = 'directions';
  const steps = availableSteps(board, state);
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
