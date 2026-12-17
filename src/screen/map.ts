import { geoPath, type GeoPermissibleObjects, type GeoProjection } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import atlasUrl from 'world-atlas/countries-50m.json?url';
import { BUNDLED_NATURAL_FEATURES, type LatLon, type NaturalFeature } from '../board/natural-features';
import type { GridPoint } from '../board/grid';
import type { Board, Square, SquareId } from '../board/types';
import { GRID_PX, layoutBoard, type Point } from './board-layout';
import {
  MAX_ZOOM,
  cameraTransform,
  centeredOn,
  isOverview,
  panned,
  toggledOverview,
  wholeZoom,
  zoomedAt,
  type Bounds,
  type Camera,
  type Offset,
  type Size,
} from './camera';
import { atlasName, COUNTRY_AREAS, COUNTRY_LABELS, countryFontSize, countryShapes, shapeOf, type CountryAtlas } from './country-areas';
import { labelMinZooms, stationPriority, type MapLabel } from './marks';
import { placeNaturalLabel, type Rect } from './natural-labels';

const SVG_NS = 'http://www.w3.org/2000/svg';
/**
 * 地図の欄の大きさが分かるまでの、表示の大きさ(viewBox)。
 * 表示の大きさは地図の欄の大きさ(px)に合わせ、初めの倍率で1格子を GRID_PX(px)で見せる。
 * そのため縦長の画面では、同じ倍率で見える範囲が狭くなるだけになる。
 */
const INITIAL_VIEW: Size = { width: 1000, height: 760 };
/** 盤面の外側に描いておく地図の幅。 */
const SURROUNDINGS = 1200;
/** この倍率より縮小すると、全体図に切り替わる。1格子が 30px より小さく、隣り合う駅の丸や港の輪が重なり始めるころ。 */
export const OVERVIEW_ZOOM = 0.25;
/** 全体図で、地図を動かし終えてから点の大きさを倍率に合わせ直すまでの時間(ミリ秒)。 */
const MARKS_RESIZE_DELAY = 150;
/**
 * 画面の外のこの幅(地図を描く座標の長さ)までのマスと駅名も、倍率に合わせて大きさを直しておく。
 * いちばん縮小したとき(OVERVIEW_ZOOM)の大きさのまま残った長い駅名(約200px)が、拡大したときに画面の端にはみ出さない幅。
 */
const MARKS_OVERSCAN = 200 / OVERVIEW_ZOOM;

export type { Point };

/** 全体図に描く、社長と目的地の印。 */
export type OverviewMarks = {
  destination: SquareId;
  /** color は社長の色(CSS の色)。current は番の社長。 */
  presidents: { square: SquareId; color: string; current: boolean }[];
};

/** 地図の描き方の指定。ゲームの画面では指定しない。 */
export type BoardMapOptions = {
  /** 開発用の画面: 格子の線と番号を描く。 */
  showGrid?: boolean;
};

export type BoardMap = {
  svg: SVGSVGElement;
  /** 社長や移動経路など、状態に応じて描き直すものを置く層。全体図では描かない。 */
  overlay: SVGGElement;
  /** 「全体」ボタン。押すと全体図まで縮小し、もう一度押すと元の倍率と位置に戻る。地図の欄に置く。 */
  overviewButton: HTMLButtonElement;
  /** マスの地図上の位置。 */
  pointOf(id: SquareId): Point;
  /**
   * マスが表示の中心に来るように、地図を動かす。倍率は変えない。
   * milliseconds は、すべらせる時間。0 なら一瞬で移し、省くと1マス進むときの速さですべらせる。
   */
  centerOn(id: SquareId, milliseconds?: number): void;
  /** 全体図に描く、社長と目的地の印を描き直す。 */
  markOverview(marks: OverviewMarks): void;
};

export function svgElement<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Record<string, string | number> = {},
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, String(value));
  }
  return element;
}

/**
 * 印を地図の上の位置 at に、画面の上で同じ大きさに描くための、CSS の transform。
 * 印の中身は、at を原点とした画面の上の長さで描く。overlay の層に置く印に使う。
 */
export function markTransform(at: Point): string {
  return `translate(${at.x}px, ${at.y}px) scale(var(--mark-scale, 1))`;
}

/** 画面の上で同じ大きさに描く、マスか駅名。minZoom より縮小したら描かない。 */
type Mark = { element: SVGGElement; at: Point; minZoom: number; drawnZoom: number };

/**
 * 格子の盤面を、実地図の上に描く。マスは格子点に置き、実地図は格子と同じ投影で変形せずに描く。
 * 海岸線と国境(Natural Earth)は読み込みが終わりしだい背景に加わる。
 */
export function createBoardMap(board: Board, options: BoardMapOptions = {}): BoardMap {
  const layout = layoutBoard(board.squares);
  const { pointOf } = layout;
  const mapSize: Size = { width: layout.width, height: layout.height };
  // 地図は番の社長を中心に動き、全体図では盤面の全体を縮小して見せるので、盤面の外側も広めに描いておく。
  const around = Math.max(SURROUNDINGS, Math.round(Math.max(layout.width, layout.height) / 4));
  const projection = layout.projection.clipExtent([
    [-around, -around],
    [layout.width + around, layout.height + around],
  ]);

  const svg = svgElement('svg', {
    viewBox: `0 0 ${INITIAL_VIEW.width} ${INITIAL_VIEW.height}`,
    class: 'board-map',
    role: 'img',
    'aria-label': 'ヨーロッパの地図と盤面',
  });
  // 表示の大きさ(viewBox)。地図の欄の大きさに合わせる。
  let view: Size = INITIAL_VIEW;
  // 海は動かさず、表示の全体を覆う。
  const sea = svgElement('rect', { class: 'sea' });
  const coverView = (): void => {
    sea.setAttribute('x', String(-SURROUNDINGS));
    sea.setAttribute('y', String(-SURROUNDINGS));
    sea.setAttribute('width', String(view.width + SURROUNDINGS * 2));
    sea.setAttribute('height', String(view.height + SURROUNDINGS * 2));
  };
  coverView();
  svg.append(sea);

  const geography = svgElement('g', { class: 'geography' });
  const natural = svgElement('g', { class: 'natural-features' });
  // 国名は、線路・マス・駅名の下に敷く。
  const countryNames = svgElement('g', { class: 'country-names' });
  const links = svgElement('g', { class: 'links' });
  // 山脈・河川・海・海峡の名称は、線路の上に重ねて描き、線路に隠れて読めなくならないようにする。
  const naturalLabels = svgElement('g', { class: 'natural-labels' });
  const squares = svgElement('g', { class: 'squares' });
  const labels = svgElement('g', { class: 'labels' });
  const overlay = svgElement('g', { class: 'overlay' });
  // 全体図で、駅の点を描く層。
  const overviewStations = svgElement('g', { class: 'overview-stations' });
  // 全体図で、社長と目的地の印を描く層。
  const overviewMarks = svgElement('g', { class: 'overview-marks' });
  // 開発用の画面で、格子の線と番号を描く層。
  const gridLines = svgElement('g', { class: 'grid-lines' });
  // 地図の全体をまとめて動かす層。
  const camera = svgElement('g', { class: 'camera' });
  camera.append(geography, natural, countryNames, gridLines, links, naturalLabels, squares, labels, overlay, overviewStations, overviewMarks);
  svg.append(camera);
  // 表示の中心は、盤面を収めた範囲の中で動かせる(盤面が画面の外へ出きらないようにする)。
  // 端の駅も表示の中心まで動かせるので、上部の窓やメッセージ欄に隠れた駅も見て押せる。
  const bounds: Bounds = { minX: 0, minY: 0, maxX: layout.width, maxY: layout.height };
  // 縮小の下限は、盤面の全体が表示に入る倍率。
  const zoomLimits = () => ({ min: Math.min(MAX_ZOOM, wholeZoom(mapSize, view)), max: MAX_ZOOM });
  const overviewButton = document.createElement('button');
  overviewButton.type = 'button';
  overviewButton.className = 'overview-button';
  overviewButton.textContent = '全体';
  overviewButton.title = '盤面の全体を見る(もう一度押すと元の倍率と位置に戻る)';
  // いまの表示位置と倍率(shown)と、「全体」を押す前の表示位置と倍率(saved。押していなければ null)。
  let shown: Camera = { x: layout.width / 2, y: layout.height / 2, zoom: 1 };
  let saved: Camera | null = null;
  // 全体図の点の大きさを倍率に合わせ直す時を待つタイマー。
  let resizeMarksTimer: number | null = null;
  // 画面の上で同じ大きさに描く、マスと駅名。
  const marks: Mark[] = [];
  /**
   * 表示 before から after に動く間に見えるマスと駅名の大きさを、after の倍率に合わせる。
   * 約1,400のマスと駅名をすべて直すとスマホで引っかかるので、見える分だけを直し、残りは見えるときに直す。
   */
  const resizeMarks = (before: Camera, after: Camera): void => {
    const halfWidth = (c: Camera) => view.width / 2 / c.zoom + MARKS_OVERSCAN;
    const halfHeight = (c: Camera) => view.height / 2 / c.zoom + MARKS_OVERSCAN;
    const left = Math.min(before.x - halfWidth(before), after.x - halfWidth(after));
    const right = Math.max(before.x + halfWidth(before), after.x + halfWidth(after));
    const top = Math.min(before.y - halfHeight(before), after.y - halfHeight(after));
    const bottom = Math.max(before.y + halfHeight(before), after.y + halfHeight(after));
    for (const mark of marks) {
      const { x, y } = mark.at;
      if (mark.drawnZoom === after.zoom || x < left || x > right || y < top || y > bottom) continue;
      mark.element.setAttribute('transform', `translate(${x},${y}) scale(${1 / after.zoom})`);
      const hidden = after.zoom < mark.minZoom;
      if (hidden !== mark.element.classList.contains('is-omitted')) mark.element.classList.toggle('is-omitted', hidden);
      mark.drawnZoom = after.zoom;
    }
    // 線路と、状態に応じて描き直す印は、数が少ないので、まとめて CSS で合わせる。
    const scale = String(1 / after.zoom);
    for (const layer of [geography, links, overlay]) {
      if (layer.style.getPropertyValue('--mark-scale') !== scale) layer.style.setProperty('--mark-scale', scale);
    }
  };
  const countryLabels = COUNTRY_LABELS.flatMap(({ name, label: [lat, lon], span }) => {
    const at = projection([lon, lat]);
    if (!at) return [];
    const element = svgElement('text', { class: 'country-name', x: at[0], y: at[1] });
    element.textContent = name;
    countryNames.append(element);
    return [{ element, name, span }];
  });
  let countryNamesZoom = 0;
  /** 国名の文字の大きさを、倍率に合わせる。 */
  const sizeCountryNames = (zoom: number, overview: boolean): void => {
    if (zoom === countryNamesZoom) return;
    countryNamesZoom = zoom;
    for (const { element, name, span } of countryLabels) {
      const size = countryFontSize(name, span * GRID_PX * zoom, zoom, overview);
      element.classList.toggle('is-omitted', size === null);
      if (size !== null) element.setAttribute('font-size', String(size / zoom));
    }
  };
  const show = (next: Camera): void => {
    // 地図の欄の大きさが変わると縮小の下限も変わるので、中心を変えるだけのときも倍率を下限の中に収める。
    const limits = zoomLimits();
    const before = shown;
    shown = { ...next, zoom: Math.min(limits.max, Math.max(limits.min, next.zoom)) };
    camera.style.transform = cameraTransform(shown, view);
    const overview = isOverview(shown, OVERVIEW_ZOOM);
    sizeCountryNames(shown.zoom, overview);
    svg.classList.toggle('is-overview', overview);
    overviewButton.setAttribute('aria-pressed', String(overview));
    if (!overview) {
      resizeMarks(before, shown);
      return;
    }
    // 全体図の点は、倍率によらず画面の上で同じ大きさに見せる(倍率を CSS に渡して割り戻す)。
    // 倍率を渡すと約1,000の点の大きさを計算し直すので、指やホイールで動かしている間は渡さず、止まってから渡す。
    if (resizeMarksTimer !== null) window.clearTimeout(resizeMarksTimer);
    const zoom = shown.zoom;
    resizeMarksTimer = window.setTimeout(() => {
      resizeMarksTimer = null;
      svg.style.setProperty('--zoom', String(zoom));
    }, MARKS_RESIZE_DELAY);
  };
  const centerOn = (id: SquareId, milliseconds?: number): void => {
    camera.style.transitionDuration = milliseconds === undefined ? '' : `${milliseconds}ms`;
    camera.classList.toggle('is-flying', (milliseconds ?? 0) > 0);
    show(centeredOn(shown, pointOf(id)));
  };
  // ボタンや指で動かすときは、いつもの速さに戻す。
  const resetSpeed = (): void => {
    camera.style.transitionDuration = '';
    camera.classList.remove('is-flying');
  };
  overviewButton.addEventListener('click', () => {
    resetSpeed();
    const next = toggledOverview({ shown, saved }, mapSize, view, OVERVIEW_ZOOM);
    saved = next.saved;
    show(next.shown);
  });
  enableGestures(svg, () => view, {
    pan: (drag) => {
      resetSpeed();
      show(panned(shown, drag, bounds));
    },
    zoom: (at, factor) => {
      resetSpeed();
      show(zoomedAt(shown, at, factor, bounds, zoomLimits()));
    },
  });
  fitViewToElement(svg, (size) => {
    view = size;
    svg.setAttribute('viewBox', `0 0 ${size.width} ${size.height}`);
    coverView();
    show(shown);
  });
  show(shown);
  if (options.showGrid) drawGridLines(gridLines, board, layout.pointOfGridPoint);

  // 航路は、路線と見分けられるよう、海の色の破線で描く。
  // 太さを倍率に合わせて直す手間が少ないよう、路線と航路をそれぞれ1つの図形にまとめる。
  const linkPath = (sea: boolean): string =>
    board.links
      .filter((link) => (link.sea ?? false) === sea)
      .map((link) => {
        const a = pointOf(link.a);
        const b = pointOf(link.b);
        return `M${a.x},${a.y}L${b.x},${b.y}`;
      })
      .join('');
  links.append(
    svgElement('path', { class: 'link', d: linkPath(false) }),
    svgElement('path', { class: 'link link-sea', d: linkPath(true) }),
  );

  const project = ([lat, lon]: LatLon): Point | null => {
    const projected = projection([lon, lat]);
    return projected ? { x: projected[0], y: projected[1] } : null;
  };
  for (const feature of BUNDLED_NATURAL_FEATURES) natural.append(...naturalFeatureShapes(feature, project));

  // これまでに置いた駅名の範囲。近い駅どうしの駅名が重ならないようにする。
  const placedLabels: Rect[] = [];
  const squarePoints = board.squares.map((s) => pointOf(s.id));
  // 駅名と、駅名どうしの重なりを調べるための範囲。
  const labelMarks: { mark: Mark; label: MapLabel }[] = [];
  const addMark = (layer: SVGGElement, at: Point): Mark => {
    // 画面の外のマスと駅名も位置は合わせておく。大きさは、見えるときに resizeMarks が直す。
    const element = svgElement('g', { class: 'mark', transform: `translate(${at.x},${at.y})` });
    const mark = { element, at, minZoom: 0, drawnZoom: MAX_ZOOM };
    layer.append(element);
    marks.push(mark);
    return mark;
  };
  for (const square of board.squares) {
    const at = pointOf(square.id);
    const { element } = addMark(squares, at);
    const dot = svgElement('circle', {
      class: `square square-${square.kind}`,
      r: square.kind === 'station' ? 9 : 7,
    });
    // 開発用の画面では、マスにマウスを合わせると、ID・種類・格子点が出る。
    if (options.showGrid && square.gridPoint) {
      const tip = svgElement('title');
      tip.textContent = `${square.id}(${square.kind})格子 ${square.gridPoint.col},${square.gridPoint.row}`;
      dot.append(tip);
    }
    element.append(dot);
    // プラスマス・マイナスマスは、色だけでなく記号でも見分けられるようにする。
    // 文字は字形によって中心からずれるので、線で描いてマスの中心に合わせる。
    const sign = SIGNS[square.kind];
    if (sign) element.append(svgElement('path', { class: 'square-sign', d: `M0,0${sign}` }));
    if (square.kind === 'station') {
      // 港のある駅は、駅の丸の外側に海の色の輪を描いて見分けられるようにする。
      if (square.port) element.append(portRing());
      // カード売り場のある駅は、駅の丸の中にカードの印を描いて見分けられるようにする。
      if (square.cardShop) element.append(shopBadge());
      overviewStations.append(svgElement('circle', { class: 'overview-station', cx: at.x, cy: at.y }));
      const placed = stationLabel(square, at, squarePoints, placedLabels);
      const mark = addMark(labels, at);
      mark.element.append(placed.element);
      labelMarks.push({ mark, label: { at, box: placed.box, priority: stationPriority(square) } });
    }
  }
  const minZooms = labelMinZooms(labelMarks.map(({ label }) => label), OVERVIEW_ZOOM);
  labelMarks.forEach(({ mark }, i) => (mark.minZoom = minZooms[i]!));
  resizeMarks(shown, shown);

  // 自然地理の名称は、駅名を置いたあとで、線路・マス・駅名に重なりにくい位置に置く。
  const railSegments = board.links.map((link) => [pointOf(link.a), pointOf(link.b)] as const);
  for (const feature of BUNDLED_NATURAL_FEATURES) {
    const label = naturalFeatureLabel(feature, project, railSegments, squarePoints, placedLabels);
    if (label) naturalLabels.append(label);
  }

  void drawGeography(geography, projection);

  const markOverview = ({ destination, presidents }: OverviewMarks): void => {
    const at = pointOf(destination);
    const marks: SVGElement[] = [svgElement('circle', { class: 'overview-destination', cx: at.x, cy: at.y })];
    // 番の社長の印を、ほかの社長の印より上に描く。
    for (const president of [...presidents].sort((a, b) => Number(a.current) - Number(b.current))) {
      const p = pointOf(president.square);
      const mark = svgElement('circle', {
        class: president.current ? 'overview-president is-current' : 'overview-president',
        cx: p.x,
        cy: p.y,
      });
      mark.style.setProperty('fill', president.color);
      marks.push(mark);
    }
    overviewMarks.replaceChildren(...marks);
  };

  return { svg, overlay, overviewButton, pointOf, centerOn, markOverview };
}

/**
 * 表示の大きさ(viewBox)を、地図の欄の大きさ(画面全体を縮小する前の px)に合わせ続ける。
 * 大きさが変わるたびに resized を呼ぶ。
 */
function fitViewToElement(svg: SVGSVGElement, resized: (size: Size) => void): void {
  if (typeof ResizeObserver === 'undefined') return;
  new ResizeObserver(() => {
    const width = svg.clientWidth;
    const height = svg.clientHeight;
    if (width > 0 && height > 0) resized({ width, height });
  }).observe(svg);
}

/** 開発用の画面: マスのある範囲(と1格子の余白)に、格子の線と、線ごとの列・行の番号を描く。 */
function drawGridLines(layer: SVGGElement, board: Board, pointOfGridPoint: (p: GridPoint) => Point): void {
  const cols = board.squares.map((s) => s.gridPoint!.col);
  const rows = board.squares.map((s) => s.gridPoint!.row);
  const minCol = Math.min(...cols) - 1;
  const maxCol = Math.max(...cols) + 1;
  const minRow = Math.min(...rows) - 1;
  const maxRow = Math.max(...rows) + 1;
  const topLeft = pointOfGridPoint({ col: minCol, row: minRow });
  const bottomRight = pointOfGridPoint({ col: maxCol, row: maxRow });
  for (let col = minCol; col <= maxCol; col++) {
    const x = pointOfGridPoint({ col, row: minRow }).x;
    layer.append(svgElement('line', { class: 'grid-line', x1: x, y1: topLeft.y, x2: x, y2: bottomRight.y }));
    const label = svgElement('text', { class: 'grid-number', x, y: topLeft.y - 6 });
    label.textContent = String(col);
    layer.append(label);
  }
  for (let row = minRow; row <= maxRow; row++) {
    const y = pointOfGridPoint({ col: minCol, row }).y;
    layer.append(svgElement('line', { class: 'grid-line', x1: topLeft.x, y1: y, x2: bottomRight.x, y2: y }));
    const label = svgElement('text', { class: 'grid-number', x: topLeft.x - 10, y: y + 4 });
    label.textContent = String(row);
    layer.append(label);
  }
}

/**
 * 指やマウスで引き始めたとみなす、動きの大きさ(画面のピクセル)。これより小さい動きは、押しただけとみなす。
 * 指で押すときは少しぶれるので、ぶれた分で引いたことにならない大きさにする。
 */
const DRAG_THRESHOLD = 10;
/** ホイールを回し終えたとみなすまでの時間。この間は、地図をすべらせずに、すぐ動かす。 */
const WHEEL_SETTLE_MILLISECONDS = 200;
/** マウスのホイールを1目盛り回したときの倍率を決める係数。 */
const WHEEL_ZOOM_RATE = 0.0015;

/** 画面の上の位置(ピクセル)。 */
type ScreenPoint = { x: number; y: number };

type Gestures = {
  /** drag は、引いた分。 */
  pan(drag: Offset): void;
  /** at は、表示の中心から見た、拡大・縮小の中心。 */
  zoom(at: Offset, factor: number): void;
};

/**
 * 地図を、指やマウスで動かせるようにする。
 * 1本の指(またはマウス)で引くとスクロールし、2本の指を開く・閉じる(またはホイールを回す)と拡大・縮小する。
 * 長さは、地図を描く座標(viewBox)に直して渡す。
 */
function enableGestures(svg: SVGSVGElement, viewOf: () => Size, gestures: Gestures): void {
  /**
   * 画面の上の長さと位置を、地図を描く座標に直す道具を作る。
   * length は長さを直し、fromCenter は画面の位置を、表示の中心から見た位置に直す。
   */
  const measure = (): { length(pixels: number): number; fromCenter(at: ScreenPoint): Offset } => {
    const rect = svg.getBoundingClientRect();
    // 地図は縦横の比を保って表示領域に収まるので、縦と横のうち、余裕のないほうで比が決まる。
    const view = viewOf();
    const ratio = Math.max(view.width / rect.width, view.height / rect.height);
    return {
      length: (pixels) => pixels * ratio,
      fromCenter: (at) => ({
        x: (at.x - (rect.left + rect.width / 2)) * ratio,
        y: (at.y - (rect.top + rect.height / 2)) * ratio,
      }),
    };
  };

  // 地図に触れている指(またはマウス)の、画面の上の位置。
  const pointers = new Map<number, ScreenPoint>();
  let dragging = false;
  // 引いたあとに指を離したときは、その下のマスを押したことにしない。
  let suppressClick = false;

  /** 地図の外へ出ても引き続けられ、離したことも必ず分かるように、触れている指をすべて地図につなぎとめる。 */
  const capturePointers = (): void => {
    for (const id of pointers.keys()) {
      if (!svg.hasPointerCapture(id)) svg.setPointerCapture(id);
    }
  };

  const startDragging = (): void => {
    dragging = true;
    suppressClick = true;
    svg.classList.add('is-moving');
    capturePointers();
  };

  svg.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    // 最初に触れた指なら、ほかの指は触れていない。離したことを取りこぼした指が残っていても、ここで捨てる。
    if (event.isPrimary) pointers.clear();
    if (pointers.size === 0) {
      dragging = false;
      suppressClick = false;
    }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    // 2本目の指が触れたら、すぐに拡大・縮小を始める。
    if (pointers.size === 2 || dragging) startDragging();
  });

  svg.addEventListener('pointermove', (event) => {
    const last = pointers.get(event.pointerId);
    if (!last) return;
    const now = { x: event.clientX, y: event.clientY };
    if (!dragging) {
      if (Math.hypot(now.x - last.x, now.y - last.y) < DRAG_THRESHOLD) return;
      startDragging();
    }
    const { length, fromCenter } = measure();
    const others = [...pointers].filter(([id]) => id !== event.pointerId).map(([, at]) => at);
    const other = others[0];
    if (other && pointers.size === 2) {
      // 2本の指: 指の間の距離が変わった分だけ拡大・縮小し、指の中点が動いた分だけスクロールする。
      const before = Math.hypot(last.x - other.x, last.y - other.y);
      const after = Math.hypot(now.x - other.x, now.y - other.y);
      const middle = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
      gestures.pan({ x: length((now.x - last.x) / 2), y: length((now.y - last.y) / 2) });
      if (before > 0 && after > 0) gestures.zoom(fromCenter(middle), after / before);
    } else if (pointers.size === 1) {
      gestures.pan({ x: length(now.x - last.x), y: length(now.y - last.y) });
    }
    pointers.set(event.pointerId, now);
  });

  const release = (event: PointerEvent): void => {
    if (!pointers.delete(event.pointerId)) return;
    if (pointers.size === 0) {
      dragging = false;
      svg.classList.remove('is-moving');
      // 指を離したときの click を捨てたあとは、次の click(キーボードで押したときなど)を捨てない。
      window.setTimeout(() => {
        suppressClick = false;
      }, 0);
    }
  };
  svg.addEventListener('pointerup', release);
  svg.addEventListener('pointercancel', release);

  svg.addEventListener(
    'click',
    (event) => {
      if (!suppressClick) return;
      suppressClick = false;
      event.stopPropagation();
      event.preventDefault();
    },
    { capture: true },
  );

  let wheelTimer: number | null = null;
  svg.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      // 回している間は、マウスの下の点が動かずに見えるよう、地図をすべらせない。
      svg.classList.add('is-moving');
      if (wheelTimer !== null) window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        wheelTimer = null;
        if (!dragging) svg.classList.remove('is-moving');
      }, WHEEL_SETTLE_MILLISECONDS);
      gestures.zoom(
        measure().fromCenter({ x: event.clientX, y: event.clientY }),
        Math.exp(-event.deltaY * WHEEL_ZOOM_RATE),
      );
    },
    { passive: false },
  );
}

/** カード売り場の印: 駅の丸の中に描く、小さなカード。駅名やほかのマスに重ならない。 */
function shopBadge(): SVGGElement {
  const badge = svgElement('g', {
    class: 'shop-badge',
    transform: 'rotate(15)',
  });
  const label = svgElement('title');
  label.textContent = 'カード売り場';
  badge.append(
    label,
    svgElement('rect', { class: 'shop-badge-card', x: -3.5, y: -4.75, width: 7, height: 9.5, rx: 1.5 }),
  );
  return badge;
}

/** 港の印: 駅の丸を囲む、海の色の輪。 */
function portRing(): SVGGElement {
  const ring = svgElement('g', { class: 'port-ring' });
  const label = svgElement('title');
  label.textContent = '港';
  ring.append(label, svgElement('circle', { r: 13 }));
  return ring;
}

/**
 * 点の並びを、点を通るなめらかな曲線(Catmull-Rom 曲線を3次ベジェ曲線に直したもの)の path にする。
 */
function smoothPath(points: Point[]): string {
  const f = (n: number): string => n.toFixed(1);
  let d = `M${f(points[0]!.x)},${f(points[0]!.y)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += `C${f(c1.x)},${f(c1.y)} ${f(c2.x)},${f(c2.y)} ${f(p2.x)},${f(p2.y)}`;
  }
  return d;
}

/**
 * 自然地理の図形。河川は、点を通るなめらかな流れの線で描く。
 * 山脈は、尾根に沿ったやわらかな帯で描く。名称は naturalFeatureLabel で別に置く。
 * project は、緯度経度を地図上の位置にする(投影できない位置は null)。
 */
function naturalFeatureShapes(
  feature: NaturalFeature,
  project: (at: LatLon) => Point | null,
): SVGElement[] {
  const line = (feature.line ?? []).map(project).filter((p): p is Point => p !== null);
  if (line.length < 2) return [];
  const d = smoothPath(line);
  if (feature.kind === 'river') {
    return [
      svgElement('path', { class: 'natural-line natural-river-bank', d }),
      svgElement('path', { class: 'natural-line natural-river', d }),
    ];
  }
  if (feature.kind !== 'mountains') return [];
  return [svgElement('path', { class: 'natural-line natural-mountains', d })];
}

/**
 * 自然地理の名称(カタカナと英語名の2行)。線路・マス・駅名(placed)に重なりにくい位置に置き、置いた範囲を placed に加える。
 */
function naturalFeatureLabel(
  feature: NaturalFeature,
  project: (at: LatLon) => Point | null,
  rails: readonly (readonly [Point, Point])[],
  squares: Point[],
  placed: Rect[],
): SVGTextElement | null {
  const placement = placeNaturalLabel(feature, project, rails, squares, placed);
  if (!placement) return null;
  const { x, y } = placement.at;
  const label = svgElement('text', { class: `natural-label natural-label-${feature.kind}`, x, y });
  const kana = svgElement('tspan', { x });
  kana.textContent = feature.nameKana;
  const english = svgElement('tspan', { class: 'natural-label-en', x, dy: '1.15em' });
  english.textContent = feature.nameEn;
  label.append(kana, english);
  return label;
}

/** マスの中心から描く記号の線。プラスは「+」、マイナスは「−」。 */
const SIGNS: Partial<Record<Square['kind'], string>> = {
  plus: 'm-4,0h8m-4,-4v8',
  minus: 'm-4,0h8',
};


/** 先に置いた駅名に重なることは、ほかのマスに1つ重なることより、この数だけ悪いとみなす。 */
const LABEL_OVERLAP_PENALTY = 10;

/**
 * 駅名をカタカナと英語名の2行で併記する。地図が見づらくならないよう、国旗や国名は添えない。
 * 駅の右・左・上・下のうち、先に置いた駅名(placed)とほかのマスに重なりにくい側に置き、置いた範囲を placed に加える。
 * 駅名は駅を原点として描く。box は、駅から見た駅名の範囲。
 */
function stationLabel(
  station: Extract<Square, { kind: 'station' }>,
  at: Point,
  squares: readonly Point[],
  placed: Rect[],
): { element: SVGGElement; box: Rect } {
  const width = Math.max(station.nameKana.length * 15, station.nameEn.length * 6.5);
  const height = 30;
  const gap = 13;
  // 駅を原点とした位置。x は文字の基準位置、top は2行の上端。
  const candidates = [
    { anchor: 'start', x: gap, left: gap, top: -13 },
    { anchor: 'end', x: -gap, left: -gap - width, top: -13 },
    { anchor: 'middle', x: 0, left: -width / 2, top: -gap - height },
    { anchor: 'middle', x: 0, left: -width / 2, top: gap },
  ];
  /** 初めの倍率での、地図の上の駅名の範囲。 */
  const rectOf = (c: (typeof candidates)[number]): Rect => ({
    left: at.x + c.left,
    top: at.y + c.top,
    width,
    height,
  });
  const margin = 8;
  const overlaps = (c: (typeof candidates)[number]): number => {
    const rect = rectOf(c);
    const right = rect.left + rect.width;
    const bottom = rect.top + rect.height;
    return (
      squares.filter(
        (p) =>
          p !== at &&
          p.x > rect.left - margin &&
          p.x < right + margin &&
          p.y > rect.top - margin &&
          p.y < bottom + margin,
      ).length +
      LABEL_OVERLAP_PENALTY *
        placed.filter(
          (r) => r.left < right && rect.left < r.left + r.width && r.top < bottom && rect.top < r.top + r.height,
        ).length
    );
  };
  let best = candidates[0]!;
  for (const candidate of candidates) {
    if (overlaps(candidate) < overlaps(best)) best = candidate;
  }
  placed.push(rectOf(best));

  const group = svgElement('g', { class: 'station-label', 'text-anchor': best.anchor });
  const kana = svgElement('text', { class: 'name-kana', x: best.x, y: best.top + 14 });
  kana.textContent = station.nameKana;
  const english = svgElement('text', { class: 'name-en', x: best.x, y: best.top + 28 });
  english.textContent = station.nameEn;
  group.append(kana, english);
  return { element: group, box: { left: best.left, top: best.top, width, height } };
}

async function drawGeography(layer: SVGGElement, projection: GeoProjection): Promise<void> {
  const path = geoPath(projection);
  try {
    const response = await fetch(atlasUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const atlas = (await response.json()) as CountryAtlas;
    const countries = countryShapes(atlas);
    const colors = new Map(Object.values(COUNTRY_AREAS).map((area) => [area.atlas, area.color]));
    const borders = mesh(atlas, countries, (a, b) => a !== b);
    const shapes: [string, GeoPermissibleObjects][] = [
      ['land', feature(atlas, atlas.objects.land)],
      // 盤面にある国は、国ごとに淡く塗り分ける。盤面にない国は、陸地の色のままにする。
      ...countries.geometries.flatMap((shape): [string, GeoPermissibleObjects][] => {
        const color = colors.get(atlasName(shape));
        return color === undefined ? [] : [[`country country-${color}`, shapeOf(atlas, shape)]];
      }),
      ['border border-edge', borders],
      ['border', borders],
      ['coastline', mesh(atlas, countries, (a, b) => a === b)],
    ];
    for (const [className, shape] of shapes) {
      const d = path(shape);
      if (d) layer.append(svgElement('path', { class: className, d }));
    }
  } catch (error) {
    // 地図の背景が読めなくても、盤面だけで遊べるようにする。
    console.error('地図データを読み込めませんでした', error);
  }
}
