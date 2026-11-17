import { geoConicConformal, geoPath, type GeoPath, type GeoPermissibleObjects } from 'd3-geo';
import type { MultiPoint } from 'geojson';
import { feature, mesh } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import atlasUrl from 'world-atlas/countries-50m.json?url';
import type { Board, Square, SquareId } from '../board/types';
import { cameraTransform, centeredOn, panned, zoomedAt, type Bounds, type Camera, type Offset } from './camera';

const SVG_NS = 'http://www.w3.org/2000/svg';
const WIDTH = 1000;
const HEIGHT = 760;
const PADDING = 80;
/** 盤面の外側に描いておく地図の幅。 */
const SURROUNDINGS = 1200;

type Atlas = Topology<{ countries: GeometryCollection; land: GeometryCollection }>;

export type Point = { x: number; y: number };

export type BoardMap = {
  svg: SVGSVGElement;
  /** 社長や移動経路など、状態に応じて描き直すものを置く層。 */
  overlay: SVGGElement;
  /** マスの地図上の位置。 */
  pointOf(id: SquareId): Point;
  /** マスが表示の中心に来るように、地図を動かす。倍率は変えない。 */
  centerOn(id: SquareId): void;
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
export function createBoardMap(board: Board): BoardMap {
  const extent: MultiPoint = {
    type: 'MultiPoint',
    coordinates: board.squares.map((s) => [s.lon, s.lat]),
  };
  const projection = geoConicConformal()
    .parallels([43, 62])
    .rotate([-10, 0])
    .fitExtent(
      [
        [PADDING, PADDING],
        [WIDTH - PADDING, HEIGHT - PADDING],
      ],
      extent,
    )
    // 地図は番の社長を中心に動くので、盤面の外側も広めに描いておく。
    .clipExtent([
      [-SURROUNDINGS, -SURROUNDINGS],
      [WIDTH + SURROUNDINGS, HEIGHT + SURROUNDINGS],
    ]);

  const points = new Map<SquareId, Point>();
  for (const square of board.squares) {
    const projected = projection([square.lon, square.lat]);
    if (!projected) throw new Error(`マス ${square.id} を地図上に投影できません`);
    points.set(square.id, { x: projected[0], y: projected[1] });
  }
  const pointOf = (id: SquareId): Point => {
    const point = points.get(id);
    if (!point) throw new Error(`マス ${id} は盤面にありません`);
    return point;
  };

  const svg = svgElement('svg', {
    viewBox: `0 0 ${WIDTH} ${HEIGHT}`,
    class: 'board-map',
    role: 'img',
    'aria-label': 'ヨーロッパの地図と盤面',
  });
  // 海は動かさず、表示の全体を覆う。
  svg.append(
    svgElement('rect', {
      class: 'sea',
      x: -SURROUNDINGS,
      y: -SURROUNDINGS,
      width: WIDTH + SURROUNDINGS * 2,
      height: HEIGHT + SURROUNDINGS * 2,
    }),
  );

  const geography = svgElement('g', { class: 'geography' });
  const links = svgElement('g', { class: 'links' });
  const squares = svgElement('g', { class: 'squares' });
  const labels = svgElement('g', { class: 'labels' });
  const overlay = svgElement('g', { class: 'overlay' });
  // 地図の全体をまとめて動かす層。
  const camera = svgElement('g', { class: 'camera' });
  camera.append(geography, links, squares, labels, overlay);
  svg.append(camera);
  // 表示の中心は、盤面を収めた範囲の中で動かせる(盤面が画面の外へ出きらないようにする)。
  const bounds: Bounds = { minX: 0, minY: 0, maxX: WIDTH, maxY: HEIGHT };
  // いまの表示位置と倍率。
  let shown: Camera = { x: WIDTH / 2, y: HEIGHT / 2, zoom: 1 };
  const show = (next: Camera): void => {
    shown = next;
    camera.style.transform = cameraTransform(shown, { width: WIDTH, height: HEIGHT });
  };
  const centerOn = (id: SquareId): void => show(centeredOn(shown, pointOf(id)));
  enableGestures(svg, {
    pan: (drag) => show(panned(shown, drag, bounds)),
    zoom: (at, factor) => show(zoomedAt(shown, at, factor, bounds)),
  });

  for (const link of board.links) {
    const a = pointOf(link.a);
    const b = pointOf(link.b);
    links.append(svgElement('line', { class: 'link', x1: a.x, y1: a.y, x2: b.x, y2: b.y }));
  }

  for (const square of board.squares) {
    const { x, y } = pointOf(square.id);
    squares.append(
      svgElement('circle', {
        class: `square square-${square.kind}`,
        cx: x,
        cy: y,
        r: square.kind === 'station' ? 9 : 7,
      }),
    );
    // プラスマス・マイナスマスは、色だけでなく記号でも見分けられるようにする。
    // 文字は字形によって中心からずれるので、線で描いてマスの中心に合わせる。
    const sign = SIGNS[square.kind];
    if (sign) squares.append(svgElement('path', { class: 'square-sign', d: `M${x},${y}${sign}` }));
    if (square.kind === 'station') {
      // カード売り場のある駅は、駅の丸の中にカードの印を描いて見分けられるようにする。
      if (square.cardShop) squares.append(shopBadge({ x, y }));
      const others = board.squares.filter((s) => s.id !== square.id).map((s) => pointOf(s.id));
      labels.append(stationLabel(square, { x, y }, others));
    }
  }

  void drawGeography(geography, geoPath(projection));

  return { svg, overlay, pointOf, centerOn };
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
function enableGestures(svg: SVGSVGElement, gestures: Gestures): void {
  /**
   * 画面の上の長さと位置を、地図を描く座標に直す道具を作る。
   * length は長さを直し、fromCenter は画面の位置を、表示の中心から見た位置に直す。
   */
  const measure = (): { length(pixels: number): number; fromCenter(at: ScreenPoint): Offset } => {
    const rect = svg.getBoundingClientRect();
    // 地図は縦横の比を保って表示領域に収まるので、縦と横のうち、余裕のないほうで比が決まる。
    const ratio = Math.max(WIDTH / rect.width, HEIGHT / rect.height);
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

/** マスの中心から描く記号の線。プラスは「+」、マイナスは「−」。 */
const SIGNS: Partial<Record<Square['kind'], string>> = {
  plus: 'm-4,0h8m-4,-4v8',
  minus: 'm-4,0h8',
};

/**
 * 駅名をカタカナと英語名の2行で併記する。
 * 駅の右・左・上・下のうち、ほかのマスに重なりにくい側に置く。
 */
function stationLabel(
  station: Extract<Square, { kind: 'station' }>,
  at: Point,
  others: Point[],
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
    ).length;
  let best = candidates[0]!;
  for (const candidate of candidates) {
    if (overlaps(candidate) < overlaps(best)) best = candidate;
  }

  const group = svgElement('g', { class: 'station-label', 'text-anchor': best.anchor });
  const kana = svgElement('text', { class: 'name-kana', x: best.x, y: best.top + 14 });
  kana.textContent = station.nameKana;
  const english = svgElement('text', { class: 'name-en', x: best.x, y: best.top + 28 });
  english.textContent = station.nameEn;
  group.append(kana, english);
  return group;
}

async function drawGeography(layer: SVGGElement, path: GeoPath): Promise<void> {
  try {
    const response = await fetch(atlasUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const atlas = (await response.json()) as Atlas;
    const { countries, land } = atlas.objects;
    const shapes: [string, GeoPermissibleObjects][] = [
      ['land', feature(atlas, land)],
      ['border', mesh(atlas, countries, (a, b) => a !== b)],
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
