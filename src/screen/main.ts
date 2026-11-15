import './style.css';
import { loadBundledBoard } from '../board/bundled';
import type { Board, Square, SquareId } from '../board/types';
import {
  applyCommand,
  availableSteps,
  calendar,
  currentPresident,
  currentSquare,
  distanceToDestination,
  isOver,
  remainingSteps,
  startGame,
  type Command,
  type GameEvent,
  type GameSetup,
  type GameState,
  type President,
  type RejectionReason,
} from '../engine/engine';
import { mulberry32 } from '../engine/random';
import { colorCode } from './colors';
import { createHud, renderHud, tumbleDie } from './hud';
import { drawTrainIcon } from './icons';
import { createBoardMap, svgElement, type BoardMap, type Point } from './map';
import { balancePart, changePart, renderMessage, type Message } from './message';
import { moneyElement } from './money';
import { createSetupScreen, defaultSetup } from './setup';

const REJECTION_MESSAGES: Record<RejectionReason, string> = {
  alreadyRolled: 'サイコロはもう振っています。',
  notRolled: '先にサイコロを振ってください。',
  notAdjacent: 'そのマスへは路線がつながっていません。',
  noStepsRemaining: '歩数を使い切りました。確定するか、来た道を戻ってやり直せます。',
  stepsRemaining: '歩数が残っています。出目の数だけ進んでください。',
  gameOver: 'ゲームは終わっています。',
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
    // 英語名を併記するのは地図の上の駅名だけで、ほかはカタカナ名だけを出す。
    return square.kind === 'station' ? square.nameKana : KIND_NAMES[square.kind];
  };

  // 地図は最初のゲームで作り、以後のゲームでも使い回す。
  let map: BoardMap | null = null;
  let lastSetup = defaultSetup();

  const showSetup = (): void => {
    root.replaceChildren(
      createSetupScreen(lastSetup, squareName(board.startStationId), showGame),
    );
  };

  const showGame = (setup: GameSetup): void => {
    lastSetup = setup;
    map ??= createBoardMap(board);
    const gameMap = map;
    const panel = document.createElement('aside');
    panel.className = 'panel';
    const mapArea = document.createElement('main');
    mapArea.className = 'map-area';
    const hud = createHud();
    mapArea.append(gameMap.svg, hud);
    root.replaceChildren(mapArea, panel);

    let state = startGame(board, setup, mulberry32, Date.now() >>> 0);
    let message: Message = [
      `行動順が決まりました。最初の目的地は「${squareName(state.destination)}」です。\n` +
        turnMessage(currentPresident(state)),
    ];
    // 地図の上のメッセージ欄は、メッセージが変わってから次の操作(1歩進むなど)が始まるまで出す。
    let messageOnMap = true;

    // サイコロを振る演出の間は、操作を受け付けない。
    let rolling = false;

    const dispatch = (command: Command): void => {
      if (rolling) return;
      const result = applyCommand(board, state, command, mulberry32);
      state = result.state;
      const described: Message = [];
      for (const event of result.events) {
        const description = describe(event, state, squareName);
        if (description === null) continue;
        // 番の案内・援助金・次の目的地・月の変わり目は、前に文章があれば行を改めて出す。
        const ownLine =
          event.type === 'turnStarted' ||
          (event.type === 'moneyChanged' && event.cause === 'destinationReward') ||
          event.type === 'destinationChosen' ||
          event.type === 'monthStarted';
        if (described.length > 0) described.push(ownLine ? '\n' : ' ');
        described.push(...description);
      }
      if (described.length > 0) message = described;
      messageOnMap = !result.events.every(isMidMoveStep);
      if (result.events.some((event) => event.type === 'diceRolled')) {
        rolling = true;
        tumbleDie(hud, () => {
          rolling = false;
          render();
        });
        return;
      }
      render();
    };

    const render = (): void => {
      renderOverlay(gameMap, state, board, dispatch);
      // 番の社長がいるマスが、いつも地図の中心に来るようにする。
      gameMap.centerOn(currentSquare(state));
      const destination = {
        name: squareName(state.destination),
        distance: distanceToDestination(board, state, currentSquare(state)),
      };
      renderHud(hud, state, destination, messageOnMap ? message : null, dispatch);
      renderPanel(panel, state, board, message, squareName, gameMap, dispatch, showSetup);
      root.querySelector('.ending')?.remove();
      if (isOver(state)) root.append(createEnding(state, squareName, showSetup));
    };
    render();
  };

  showSetup();
}

/** 移動の途中の1歩(まだ歩数が残っている)。地図の札が残り歩数を出すので、メッセージ欄は出さない。 */
function isMidMoveStep(event: GameEvent): boolean {
  return (event.type === 'stepped' || event.type === 'stepUndone') && event.remaining > 0;
}

function calendarLabel({ year, month }: { year: number; month: number }): string {
  return `${year}年目 ${month}月`;
}

function turnMessage(president: President): string {
  return `${president.name}社長の番です。サイコロを振ってください。`;
}

function endingMessage(state: GameState): string {
  return `${calendarLabel(calendar(state))}が終わりました。ゲーム終了です。`;
}

function describe(
  event: GameEvent,
  state: GameState,
  squareName: (id: SquareId) => string,
): Message | null {
  switch (event.type) {
    case 'diceRolled':
      return [`${event.value} が出ました。進む方向を選んでください。`];
    case 'stepped':
      return [
        event.remaining > 0
          ? `あと ${event.remaining} 歩。`
          : `「${squareName(event.to)}」に止まれます。確定してください。`,
      ];
    case 'stepUndone':
      return [`1歩戻しました。あと ${event.remaining} 歩。`];
    case 'moveConfirmed':
      // 止まったことは地図で分かるので、案内しない。次の番の案内が続く。
      return null;
    case 'moneyChanged': {
      const name = `${state.presidents[event.president]!.name}社長`;
      // 増えた金額は青、減った金額とマイナスの所持金は赤で出す。
      const change = changePart(event.amount);
      const balance = balancePart(event.money);
      const texts: Record<typeof event.cause, Message> = {
        plusSquare: [`プラスマス！ ${name}は `, change, ' を手に入れた。\n所持金は ', balance],
        minusSquare: [`マイナスマス… ${name}は `, change, ' を失った。\n所持金は ', balance],
        destinationReward: ['援助金 ', change, ' を受け取りました。\n所持金は ', balance, ' です。'],
      };
      return texts[event.cause];
    }
    case 'destinationReached': {
      const name = `${state.presidents[event.president]!.name}社長`;
      return [`${name}が目的地「${squareName(event.destination)}」に到着！`];
    }
    case 'destinationChosen':
      return [`次の目的地は「${squareName(event.destination)}」です。`];
    case 'turnStarted':
      return [turnMessage(state.presidents[event.president]!)];
    case 'monthStarted':
      return [`${calendarLabel(event)}になりました。`];
    case 'gameEnded':
      return [endingMessage(state)];
    case 'commandRejected':
      return [REJECTION_MESSAGES[event.reason]];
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

  // 目的地の目印は、進める先の輪や社長の印の下に描く。
  // 地図は番の社長を中心に動くので、目的地が画面の外にあるときは、その方向を示す。
  const destinationAt = pointOf(state.destination);
  overlay.append(destinationMarker(destinationAt));
  const pointer = destinationPointer(pointOf(currentSquare(state)), destinationAt);
  if (pointer) overlay.append(pointer);

  const steps = availableSteps(board, state);
  for (const { to, effect } of steps) {
    const { x, y } = pointOf(to);
    const target = svgElement('circle', { class: `target target-${effect}`, cx: x, cy: y, r: 15 });
    target.addEventListener('click', () => dispatch({ type: 'step', to }));
    overlay.append(target);
  }

  const over = isOver(state);
  const here = pointOf(currentSquare(state));

  // 番でない社長は小さく描く。止まっているマスが見えるように上へずらし、同じマスにいる社長は横に並べる。
  const waiting = new Map<SquareId, President[]>();
  state.presidents.forEach((president, index) => {
    if (!over && index === state.currentIndex) return;
    const group = waiting.get(president.position) ?? [];
    group.push(president);
    waiting.set(president.position, group);
  });
  for (const [squareId, group] of waiting) {
    const at = pointOf(squareId);
    group.forEach((president, i) => {
      const x = at.x + (i - (group.length - 1) / 2) * WAITING_TOKEN_SPACING;
      const y = at.y - WAITING_TOKEN_LIFT;
      overlay.append(presidentToken(president, { x, y }, 'waiting'));
    });
  }
  if (over) return;

  overlay.append(presidentToken(currentPresident(state), here, 'current'));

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

/** 目的地の目印: 駅を囲む輪と旗。広がる輪で、場所が変わっても見つけやすくする。 */
function destinationMarker(at: Point): SVGGElement {
  const marker = svgElement('g', {
    class: 'destination-marker',
    transform: `translate(${at.x},${at.y})`,
  });
  const label = svgElement('title');
  label.textContent = '目的地';
  marker.append(
    label,
    svgElement('circle', { class: 'destination-pulse', r: 15 }),
    svgElement('circle', { class: 'destination-ring', r: 15 }),
    svgElement('path', { class: 'destination-pole', d: 'M0,-15V-44' }),
    svgElement('path', { class: 'destination-flag', d: 'M0,-44L20,-37L0,-30Z' }),
  );
  return marker;
}

/** 地図の中心からこれより離れた目的地は、画面の外か、帯やメッセージ欄の下にあるとみなす。 */
const VISIBLE_HALF_WIDTH = 460;
const VISIBLE_HALF_HEIGHT = 250;
/** 目的地の方向を示す印を置く、中心からの距離の上限。 */
const POINTER_HALF_WIDTH = 430;
const POINTER_HALF_HEIGHT = 170;

/**
 * 目的地が見えていないときに出す、目的地の方向を示す印。
 * center は地図の中心(番の社長がいるマス)。目的地が見えていれば null。
 */
function destinationPointer(center: Point, destination: Point): SVGGElement | null {
  const dx = destination.x - center.x;
  const dy = destination.y - center.y;
  if (Math.abs(dx) <= VISIBLE_HALF_WIDTH && Math.abs(dy) <= VISIBLE_HALF_HEIGHT) return null;
  const scale = Math.min(
    POINTER_HALF_WIDTH / Math.max(Math.abs(dx), 1),
    POINTER_HALF_HEIGHT / Math.max(Math.abs(dy), 1),
  );
  const x = center.x + dx * scale;
  const y = center.y + dy * scale;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const pointer = svgElement('g', {
    class: 'destination-pointer',
    transform: `translate(${x},${y})`,
  });
  const label = svgElement('title');
  label.textContent = '目的地の方向';
  pointer.append(
    label,
    svgElement('path', {
      class: 'destination-pointer-arrow',
      d: 'M20,-9L33,0L20,9Z',
      transform: `rotate(${angle})`,
    }),
    svgElement('circle', { class: 'destination-pointer-plate', r: 17 }),
    svgElement('path', { class: 'destination-pole', d: 'M-5,10V-10' }),
    svgElement('path', { class: 'destination-flag', d: 'M-5,-10L9,-5L-5,0Z' }),
  );
  return pointer;
}

const WAITING_TOKEN_SPACING = 22;
const WAITING_TOKEN_LIFT = 24;

/** 社長の印。番の社長(current)は大きく、広がる輪を付ける。 */
function presidentToken(president: President, at: Point, role: 'current' | 'waiting'): SVGGElement {
  const scale = role === 'current' ? 1 : 0.6;
  const token = svgElement('g', {
    class: `president president-${role}`,
    transform: `translate(${at.x},${at.y}) scale(${scale})`,
  });
  token.style.setProperty('--president-color', colorCode(president.color));
  const label = svgElement('title');
  label.textContent = `${president.name}社長`;
  token.append(label);
  if (role === 'current') token.append(svgElement('circle', { class: 'president-pulse', r: 17 }));
  token.append(svgElement('circle', { class: 'president-body', r: 17 }));
  token.append(drawTrainIcon());
  return token;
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
  message: Message,
  squareName: (id: SquareId) => string,
  map: BoardMap,
  dispatch: (command: Command) => void,
  quit: () => void,
): void {
  const moving = state.turn.phase === 'moving';
  const over = isOver(state);
  const remaining = remainingSteps(state);
  const here = currentSquare(state);

  const title = document.createElement('h1');
  title.textContent = 'ヨーロッパ鉄道すごろく';

  // いまが何年目の何月で、誰の番か。
  const turn = document.createElement('p');
  turn.className = 'turn';
  const date = document.createElement('span');
  date.className = 'turn-date';
  date.textContent = calendarLabel(calendar(state));
  const who = document.createElement('span');
  who.className = 'turn-who';
  if (over) {
    who.textContent = 'ゲーム終了';
    panel.style.removeProperty('--president-color');
  } else {
    const president = currentPresident(state);
    who.append(colorChip(president), `${president.name}社長の番`);
    // 番の案内と、一覧で番の社長を囲む枠は、番の社長の色。
    panel.style.setProperty('--president-color', colorCode(president.color));
  }
  turn.append(date, who);

  const status = document.createElement('dl');
  status.className = 'status';
  const rows: [string, string][] = [
    ['目的地', squareName(state.destination)],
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
  renderMessage(
    note,
    stuck
      ? [
          `行き止まりです。あと ${remaining} 歩残っているので、ここには止まれません。来た道を戻ってやり直してください。`,
        ]
      : message,
  );

  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.append(
    button('🎲 サイコロを振る', !moving && !over, () => dispatch({ type: 'rollDice' })),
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
  const destinationItem = document.createElement('li');
  const destinationSwatch = document.createElement('span');
  destinationSwatch.className = 'swatch swatch-destination';
  destinationItem.append(destinationSwatch, '目的地');
  legend.append(destinationItem);

  const restart = button('新しいゲームを始める', true, () => {
    if (over || window.confirm('いまのゲームをやめて、設定画面に戻りますか?')) quit();
  });
  restart.classList.add('restart');

  panel.replaceChildren(
    title,
    turn,
    // 番の社長は、帯や左下の表示と同じく、移動中のいまいるマスから数える。
    presidentList(state, squareName, (president, index) =>
      distanceToDestination(
        board,
        state,
        index === state.currentIndex ? here : president.position,
      ),
    ),
    status,
    note,
    actions,
    directions,
    legend,
    restart,
  );
}

function colorChip(president: President): HTMLSpanElement {
  const chip = document.createElement('span');
  chip.className = 'color-chip';
  chip.style.setProperty('--president-color', colorCode(president.color));
  return chip;
}

/**
 * 全社長を行動順に並べた一覧。番の社長に印を付ける。
 * distanceOf を渡すと、各社長のいるマスから目的地までのマス数も出す。
 */
function presidentList(
  state: GameState,
  squareName: (id: SquareId) => string,
  distanceOf?: (president: President, index: number) => number,
): HTMLOListElement {
  const list = document.createElement('ol');
  list.className = 'presidents';
  state.presidents.forEach((president, index) => {
    const item = document.createElement('li');
    if (!isOver(state) && index === state.currentIndex) {
      item.className = 'is-current';
      item.setAttribute('aria-current', 'true');
    }
    const name = document.createElement('span');
    name.className = 'president-name';
    name.append(colorChip(president), `${president.name}社長`);
    const money = moneyElement('president-money', president.money);
    const place = document.createElement('span');
    place.className = 'president-place';
    place.textContent = squareName(president.position);
    item.append(name, money, place);
    if (distanceOf) {
      const distance = document.createElement('span');
      distance.className = 'president-distance';
      distance.textContent = `目的地まで ${distanceOf(president, index)} マス`;
      item.append(distance);
    }
    list.append(item);
  });
  return list;
}

/** ゲーム終了画面。地図の上に重ねて出す。 */
function createEnding(
  state: GameState,
  squareName: (id: SquareId) => string,
  restart: () => void,
): HTMLElement {
  const ending = document.createElement('div');
  ending.className = 'ending';
  const card = document.createElement('section');
  card.className = 'ending-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'ゲーム終了');

  const title = document.createElement('h2');
  title.textContent = 'ゲーム終了';
  const lead = document.createElement('p');
  lead.textContent = `${endingMessage(state)}おつかれさまでした。`;

  const again = button('新しいゲームを始める', true, restart);
  again.classList.add('primary');

  card.append(title, lead, presidentList(state, squareName), again);
  ending.append(card);
  return ending;
}

const root = document.getElementById('app');
if (root) start(root);
