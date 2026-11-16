import { geoConicConformal, geoPath, type GeoPath, type GeoPermissibleObjects } from 'd3-geo';
import type { MultiPoint } from 'geojson';
import { feature, mesh } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import atlasUrl from 'world-atlas/countries-50m.json?url';
import type { Board, Square, SquareId } from '../board/types';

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
  /** マスが表示の中心に来るように、地図を動かす。 */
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
  const centerOn = (id: SquareId): void => {
    const { x, y } = pointOf(id);
    camera.style.transform = `translate(${WIDTH / 2 - x}px, ${HEIGHT / 2 - y}px)`;
  };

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
