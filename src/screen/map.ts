import { geoPath, type GeoPath, type GeoPermissibleObjects, type GeoProjection } from 'd3-geo';
import type { Polygon } from 'geojson';
import { feature, mesh } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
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
import { enlargedIsland, islandOf, landPolygonsOf } from './island';

const SVG_NS = 'http://www.w3.org/2000/svg';
/**
 * 同梱の盤面の表示の大きさ(viewBox)。地図の欄の大きさによらず、この範囲を欄に収める(今までの表示のまま)。
 * 格子の盤面では、表示の大きさを地図の欄の大きさ(px)に合わせ、初めの倍率で1格子を GRID_PX(px)で見せる。
 * そのため縦長の画面では、同じ倍率で見える範囲が狭くなるだけになる。
 */
const BUNDLED_VIEW: Size = { width: 1000, height: 760 };
/** 盤面の外側に描いておく地図の幅。 */
const SURROUNDINGS = 1200;
/** この倍率より縮小すると、全体図に切り替わる。格子の盤面では1格子が 48px より小さく、駅名が読めなくなるころ。 */
export const OVERVIEW_ZOOM = 0.4;
/** 全体図で、地図を動かし終えてから点の大きさを倍率に合わせ直すまでの時間(ミリ秒)。 */
const MARKS_RESIZE_DELAY = 150;
/** 小さな島を大きく描くときに、駅の格子点から岸までにとる余白(格子)。 */
const ISLAND_MARGIN = 0.35;

type Atlas = Topology<{ countries: GeometryCollection; land: GeometryCollection }>;

export type { Point };

/** 全体図に描く、社長と目的地の印。 */
export type OverviewMarks = {
  destination: SquareId;
  /** color は社長の色(CSS の色)。current は番の社長。 */
  presidents: { square: SquareId; color: string; current: boolean }[];
};

/** 地図の描き方の指定。ゲームの画面では指定しない。 */
export type BoardMapOptions = {
  /** 開発用の画面: 格子の線と番号を描く(格子の盤面だけ)。 */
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
  /** マスが表示の中心に来るように、地図を動かす。倍率は変えない。 */
  centerOn(id: SquareId): void;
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
 * 盤面を、緯度経度を投影した地図として描く。
 * 海岸線と国境(Natural Earth)は読み込みが終わりしだい背景に加わる。
 */
export function createBoardMap(board: Board, options: BoardMapOptions = {}): BoardMap {
  const layout = layoutBoard(board.squares);
  const { pointOf } = layout;
  const mapSize: Size = { width: layout.width, height: layout.height };
  // 地図は番の社長を中心に動き、全体図では盤面の全体を縮小して見せるので、盤面の外側も広めに描いておく。
  const around = layout.grid ? Math.max(SURROUNDINGS, Math.round(Math.max(layout.width, layout.height) / 4)) : SURROUNDINGS;
  const projection = layout.projection.clipExtent([
    [-around, -around],
    [layout.width + around, layout.height + around],
  ]);

  const svg = svgElement('svg', {
    viewBox: `0 0 ${BUNDLED_VIEW.width} ${BUNDLED_VIEW.height}`,
    class: layout.grid ? 'board-map board-map-grid' : 'board-map',
    role: 'img',
    'aria-label': 'ヨーロッパの地図と盤面',
  });
  // 表示の大きさ(viewBox)。格子の盤面では、地図の欄の大きさに合わせる。
  let view: Size = BUNDLED_VIEW;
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
  const links = svgElement('g', { class: 'links' });
  // 山脈・河川・海・海峡の名称は、線路の上に重ねて描き、線路に隠れて読めなくならないようにする。
  const naturalLabels = svgElement('g', { class: 'natural-labels' });
  const squares = svgElement('g', { class: 'squares' });
  const labels = svgElement('g', { class: 'labels' });
  const overlay = svgElement('g', { class: 'overlay' });
  // 全体図で、社長と目的地の印を描く層。
  const overviewMarks = svgElement('g', { class: 'overview-marks' });
  // 開発用の画面で、格子の線と番号を描く層。
  const gridLines = svgElement('g', { class: 'grid-lines' });
  // 地図の全体をまとめて動かす層。
  const camera = svgElement('g', { class: 'camera' });
  camera.append(geography, natural, gridLines, links, naturalLabels, squares, labels, overlay, overviewMarks);
  svg.append(camera);
  // 表示の中心は、盤面を収めた範囲の中で動かせる(盤面が画面の外へ出きらないようにする)。
  // 端の駅も表示の中心まで動かせるので、上部の窓やメッセージ欄に隠れた駅も見て押せる。
  const bounds: Bounds = { minX: 0, minY: 0, maxX: layout.width, maxY: layout.height };
  // 縮小の下限は、盤面の全体が表示に入る倍率。
  const zoomLimits = () => ({ min: Math.min(1, wholeZoom(mapSize, view)), max: MAX_ZOOM });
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
  const show = (next: Camera): void => {
    // 地図の欄の大きさが変わると縮小の下限も変わるので、中心を変えるだけのときも倍率を下限の中に収める。
    const limits = zoomLimits();
    shown = { ...next, zoom: Math.min(limits.max, Math.max(limits.min, next.zoom)) };
    camera.style.transform = cameraTransform(shown, view);
    const overview = isOverview(shown, OVERVIEW_ZOOM);
    svg.classList.toggle('is-overview', overview);
    overviewButton.setAttribute('aria-pressed', String(overview));
    if (!overview) return;
    // 全体図の点は、倍率によらず画面の上で同じ大きさに見せる(倍率を CSS に渡して割り戻す)。
    // 倍率を渡すと約1,000の点の大きさを計算し直すので、指やホイールで動かしている間は渡さず、止まってから渡す。
    if (resizeMarksTimer !== null) window.clearTimeout(resizeMarksTimer);
    const zoom = shown.zoom;
    resizeMarksTimer = window.setTimeout(() => {
      resizeMarksTimer = null;
      svg.style.setProperty('--zoom', String(zoom));
    }, MARKS_RESIZE_DELAY);
  };
  const centerOn = (id: SquareId): void => show(centeredOn(shown, pointOf(id)));
  overviewButton.addEventListener('click', () => {
    const next = toggledOverview({ shown, saved }, mapSize, view, OVERVIEW_ZOOM);
    saved = next.saved;
    show(next.shown);
  });
  enableGestures(svg, () => view, {
    pan: (drag) => show(panned(shown, drag, bounds)),
    zoom: (at, factor) => show(zoomedAt(shown, at, factor, bounds, zoomLimits())),
  });
  if (layout.grid) {
    fitViewToElement(svg, (size) => {
      view = size;
      svg.setAttribute('viewBox', `0 0 ${size.width} ${size.height}`);
      coverView();
      show(shown);
    });
  }
  show(shown);
  if (options.showGrid && layout.grid) drawGridLines(gridLines, board, layout.pointOfGridPoint);

  for (const link of board.links) {
    const a = pointOf(link.a);
    const b = pointOf(link.b);
    // 航路は、路線と見分けられるよう、海の色の破線で描く。
    const className = link.sea ? 'link link-sea' : 'link';
    links.append(svgElement('line', { class: className, x1: a.x, y1: a.y, x2: b.x, y2: b.y }));
  }

  const project = ([lat, lon]: LatLon): Point | null => {
    const projected = projection([lon, lat]);
    return projected ? { x: projected[0], y: projected[1] } : null;
  };
  for (const feature of BUNDLED_NATURAL_FEATURES) natural.append(...naturalFeatureShapes(feature, project));

  // これまでに置いた駅名の範囲。近い駅どうしの駅名が重ならないようにする。
  const placedLabels: Rect[] = [];
  for (const square of board.squares) {
    const { x, y } = pointOf(square.id);
    const dot = svgElement('circle', {
      class: `square square-${square.kind}`,
      cx: x,
      cy: y,
      r: square.kind === 'station' ? 9 : 7,
    });
    // 開発用の画面では、マスにマウスを合わせると、ID・種類・格子点が出る。
    if (options.showGrid && square.gridPoint) {
      const tip = svgElement('title');
      tip.textContent = `${square.id}(${square.kind})格子 ${square.gridPoint.col},${square.gridPoint.row}`;
      dot.append(tip);
    }
    squares.append(dot);
    // プラスマス・マイナスマスは、色だけでなく記号でも見分けられるようにする。
    // 文字は字形によって中心からずれるので、線で描いてマスの中心に合わせる。
    const sign = SIGNS[square.kind];
    if (sign) squares.append(svgElement('path', { class: 'square-sign', d: `M${x},${y}${sign}` }));
    if (square.kind === 'station') {
      // 港のある駅は、駅の丸の外側に海の色の輪を描いて見分けられるようにする。
      if (square.port) squares.append(portRing({ x, y }));
      // カード売り場のある駅は、駅の丸の中にカードの印を描いて見分けられるようにする。
      if (square.cardShop) squares.append(shopBadge({ x, y }));
      const others = board.squares.filter((s) => s.id !== square.id).map((s) => pointOf(s.id));
      labels.append(stationLabel(square, { x, y }, others, placedLabels));
    }
  }

  // 自然地理の名称は、駅名を置いたあとで、線路・マス・駅名に重なりにくい位置に置く。
  const railSegments = board.links.map((link) => [pointOf(link.a), pointOf(link.b)] as const);
  const squarePoints = board.squares.map((s) => pointOf(s.id));
  for (const feature of BUNDLED_NATURAL_FEATURES) {
    const label = naturalFeatureLabel(feature, project, railSegments, squarePoints, placedLabels);
    if (label) naturalLabels.append(label);
  }

  const islands = layout.grid
    ? board.squares.flatMap((s) => (s.kind === 'station' && s.island ? [{ station: s, at: pointOf(s.id) }] : []))
    : [];
  void drawGeography(geography, projection, islands);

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
function drawGridLines(layer: SVGGElement, board: Board, pointOfGridPoint: (p: GridPoint) => Point | null): void {
  const cols = board.squares.map((s) => s.gridPoint!.col);
  const rows = board.squares.map((s) => s.gridPoint!.row);
  const minCol = Math.min(...cols) - 1;
  const maxCol = Math.max(...cols) + 1;
  const minRow = Math.min(...rows) - 1;
  const maxRow = Math.max(...rows) + 1;
  const topLeft = pointOfGridPoint({ col: minCol, row: minRow });
  const bottomRight = pointOfGridPoint({ col: maxCol, row: maxRow });
  if (!topLeft || !bottomRight) return;
  for (let col = minCol; col <= maxCol; col++) {
    const x = pointOfGridPoint({ col, row: minRow })!.x;
    layer.append(svgElement('line', { class: 'grid-line', x1: x, y1: topLeft.y, x2: x, y2: bottomRight.y }));
    const label = svgElement('text', { class: 'grid-number', x, y: topLeft.y - 6 });
    label.textContent = String(col);
    layer.append(label);
  }
  for (let row = minRow; row <= maxRow; row++) {
    const y = pointOfGridPoint({ col: minCol, row })!.y;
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
function shopBadge(at: Point): SVGGElement {
  const badge = svgElement('g', {
    class: 'shop-badge',
    transform: `translate(${at.x},${at.y}) rotate(15)`,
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
function portRing(at: Point): SVGGElement {
  const ring = svgElement('g', { class: 'port-ring' });
  const label = svgElement('title');
  label.textContent = '港';
  ring.append(label, svgElement('circle', { cx: at.x, cy: at.y, r: 13 }));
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

/** 名称を置く位置をずらす候補(名称の中心から、地図の上の長さ)。近い順に試す。 */
const LABEL_SHIFTS: Point[] = [
  { x: 0, y: 0 },
  ...[34, 68, 110].flatMap((r) =>
    Array.from({ length: 8 }, (_, i) => ({
      x: Math.round(r * 1.4 * Math.cos((i * Math.PI) / 4)),
      y: Math.round(r * Math.sin((i * Math.PI) / 4)),
    })),
  ),
];

/**
 * 自然地理の名称(カタカナと英語名の2行)。
 * 決めた位置の近くで、線路・マス・駅名(placed)に重ならない位置を選び、置いた範囲を placed に加える。
 * どこも重なるなら、いちばん重なりの少ない位置にする。
 */
function naturalFeatureLabel(
  feature: NaturalFeature,
  project: (at: LatLon) => Point | null,
  rails: readonly (readonly [Point, Point])[],
  squares: Point[],
  placed: Rect[],
): SVGTextElement | null {
  const base = project(feature.label);
  if (!base) return null;
  const big = feature.kind === 'sea';
  const width = Math.max(feature.nameKana.length * (big ? 18 : 15), feature.nameEn.length * 6.5) + 8;
  const height = big ? 38 : 34;
  const rectAt = (at: Point): Rect => ({ left: at.x - width / 2, top: at.y - (big ? 18 : 15), width, height });
  const inside = (r: Rect, p: Point, margin: number): boolean =>
    p.x > r.left - margin &&
    p.x < r.left + r.width + margin &&
    p.y > r.top - margin &&
    p.y < r.top + r.height + margin;
  const cost = (r: Rect): number => {
    let total = 0;
    for (const [a, b] of rails) {
      const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        if (inside(r, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, 3)) {
          total += 3;
          break;
        }
      }
    }
    total += squares.filter((p) => inside(r, p, 8)).length * 3;
    total +=
      placed.filter(
        (o) =>
          o.left < r.left + r.width &&
          r.left < o.left + o.width &&
          o.top < r.top + r.height &&
          r.top < o.top + o.height,
      ).length * 10;
    return total;
  };
  let best = base;
  let bestCost = Infinity;
  for (const shift of LABEL_SHIFTS) {
    const at = { x: base.x + shift.x, y: base.y + shift.y };
    // 重なりが同じなら、もとの位置に近いほうを選ぶ。
    const c = cost(rectAt(at)) + Math.hypot(shift.x, shift.y) / 200;
    if (c < bestCost) {
      bestCost = c;
      best = at;
    }
  }
  placed.push(rectAt(best));
  const label = svgElement('text', { class: `natural-label natural-label-${feature.kind}`, x: best.x, y: best.y });
  const kana = svgElement('tspan', { x: best.x });
  kana.textContent = feature.nameKana;
  const english = svgElement('tspan', { class: 'natural-label-en', x: best.x, dy: '1.15em' });
  english.textContent = feature.nameEn;
  label.append(kana, english);
  return label;
}

/** マスの中心から描く記号の線。プラスは「+」、マイナスは「−」。 */
const SIGNS: Partial<Record<Square['kind'], string>> = {
  plus: 'm-4,0h8m-4,-4v8',
  minus: 'm-4,0h8',
};

/** 地図上の長方形の範囲。 */
type Rect = { left: number; top: number; width: number; height: number };

/** 先に置いた駅名に重なることは、ほかのマスに1つ重なることより、この数だけ悪いとみなす。 */
const LABEL_OVERLAP_PENALTY = 10;

/**
 * 駅名をカタカナと英語名の2行で併記する。地図が見づらくならないよう、国旗や国名は添えない。
 * 駅の右・左・上・下のうち、先に置いた駅名(placed)とほかのマスに重なりにくい側に置き、置いた範囲を placed に加える。
 */
function stationLabel(
  station: Extract<Square, { kind: 'station' }>,
  at: Point,
  others: Point[],
  placed: Rect[],
): SVGGElement {
  const width = Math.max(station.nameKana.length * 15, station.nameEn.length * 6.5);
  const height = 30;
  const gap = 13;
  // x は文字の基準位置、top は2行の上端。
  const candidates = [
    { anchor: 'start', x: at.x + gap, left: at.x + gap, top: at.y - 13 },
    { anchor: 'end', x: at.x - gap, left: at.x - gap - width, top: at.y - 13 },
    { anchor: 'middle', x: at.x, left: at.x - width / 2, top: at.y - gap - height },
    { anchor: 'middle', x: at.x, left: at.x - width / 2, top: at.y + gap },
  ];
  const margin = 8;
  const overlaps = (c: (typeof candidates)[number]): number =>
    others.filter(
      (p) =>
        p.x > c.left - margin &&
        p.x < c.left + width + margin &&
        p.y > c.top - margin &&
        p.y < c.top + height + margin,
    ).length +
    LABEL_OVERLAP_PENALTY *
      placed.filter(
        (r) =>
          r.left < c.left + width &&
          c.left < r.left + r.width &&
          r.top < c.top + height &&
          c.top < r.top + r.height,
      ).length;
  let best = candidates[0]!;
  for (const candidate of candidates) {
    if (overlaps(candidate) < overlaps(best)) best = candidate;
  }
  placed.push({ left: best.left, top: best.top, width, height });

  const group = svgElement('g', { class: 'station-label', 'text-anchor': best.anchor });
  const kana = svgElement('text', { class: 'name-kana', x: best.x, y: best.top + 14 });
  kana.textContent = station.nameKana;
  const english = svgElement('text', { class: 'name-en', x: best.x, y: best.top + 28 });
  english.textContent = station.nameEn;
  group.append(kana, english);
  return group;
}

/** 大きく描く島の駅: 駅と、その格子点の地図の上の位置。 */
type IslandStation = { station: Extract<Square, { kind: 'station' }>; at: Point };

async function drawGeography(layer: SVGGElement, projection: GeoProjection, islands: IslandStation[]): Promise<void> {
  const path = geoPath(projection);
  try {
    const response = await fetch(atlasUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const atlas = (await response.json()) as Atlas;
    const { countries, land } = atlas.objects;
    const landShape = feature(atlas, land);
    const shapes: [string, GeoPermissibleObjects][] = [
      ['land', landShape],
      ['border', mesh(atlas, countries, (a, b) => a !== b)],
      ['coastline', mesh(atlas, countries, (a, b) => a === b)],
    ];
    for (const [className, shape] of shapes) {
      const d = path(shape);
      if (d) layer.append(svgElement('path', { class: className, d }));
    }
    if (islands.length > 0) drawEnlargedIslands(layer, projection, path, landPolygonsOf(landShape), islands);
  } catch (error) {
    // 地図の背景が読めなくても、盤面だけで遊べるようにする。
    console.error('地図データを読み込めませんでした', error);
  }
}

/**
 * 小さな島の駅の格子点が島の外(海)にあるときは、その島の絵だけを、格子点を含む必要最低限の大きさまで大きく描く。
 * 島は、駅の実際の位置を含む陸の形か、なければ実際の位置から1格子以内にある小さな陸の形のうち、いちばん近いもの。
 * 海岸線のデータに載らないほど小さな島(どちらもない)は、格子点に、格子点を含む小さな島の形を描く。
 */
function drawEnlargedIslands(
  layer: SVGGElement,
  projection: GeoProjection,
  path: GeoPath,
  polygons: Polygon[],
  islands: IslandStation[],
): void {
  const margin = ISLAND_MARGIN * GRID_PX;
  for (const { station, at } of islands) {
    const island = islandOf(station, polygons, projection, GRID_PX);
    if (!island) {
      layer.append(svgElement('circle', { class: 'land enlarged-island', cx: at.x, cy: at.y, r: margin * 1.3 }));
      continue;
    }
    const enlarged = enlargedIsland(island.ring, at, margin);
    const d = enlarged && path(island.polygon);
    if (!enlarged || !d) continue;
    const { center, scale } = enlarged;
    layer.append(
      svgElement('path', {
        class: 'land enlarged-island',
        d,
        transform: `translate(${center.x},${center.y}) scale(${scale}) translate(${-center.x},${-center.y})`,
      }),
    );
  }
}
