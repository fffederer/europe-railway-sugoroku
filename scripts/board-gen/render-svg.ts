import { geoPath } from 'd3-geo';
import type { Feature, FeatureCollection, Geometry, MultiLineString } from 'geojson';
import { feature, mesh } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import { createGridProjection, gridPositionOf, type GridPoint } from '../../src/board/grid';
import type { WorkingBoardData } from '../../src/board/working';

/** 地図の表示に使う海岸線・国境のデータ(world-atlas の countries-50m.json)。 */
export type MapAtlas = Topology<{ land: GeometryCollection; countries: GeometryCollection }>;

/** 画像で目立たせる所: 1格子以内に置けなかった駅と、つなげなかった線。 */
export type RenderMarks = { stationIssues: string[]; unroutedLinks: [string, string][] };

/** 1格子の大きさ(px)。 */
const PX = 72;
const MARGIN = 1.5;

const SQUARE_COLORS = { plus: '#2f6fd0', minus: '#d0402f', card: '#e3b51c' } as const;

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * 作業用の盤面を、実地図(海岸線・国境)と格子の上に描いた SVG にする。確かめる用の画像で、ゲームの表示とは別。
 * 駅の実際の位置は小さな点で示し、置いた格子点と細い線で結ぶ。
 */
export function renderBoardSvg(data: WorkingBoardData, atlas: MapAtlas, title: string, marks: RenderMarks): string {
  const points = [...data.stations, ...data.squares];
  const minCol = Math.min(...points.map((p) => p.col)) - MARGIN;
  const maxCol = Math.max(...points.map((p) => p.col)) + MARGIN;
  const minRow = Math.min(...points.map((p) => p.row)) - MARGIN;
  const maxRow = Math.max(...points.map((p) => p.row)) + MARGIN;
  const width = Math.round((maxCol - minCol) * PX);
  const height = Math.round((maxRow - minRow) * PX);
  const x = (col: number) => ((col - minCol) * PX).toFixed(1);
  const y = (row: number) => ((row - minRow) * PX).toFixed(1);

  const projection = createGridProjection().clipExtent([
    [minCol, minRow],
    [maxCol, maxRow],
  ]);
  const path = geoPath(projection);
  const land = feature(atlas, atlas.objects.land) as Feature<Geometry> | FeatureCollection<Geometry>;
  const borders = mesh(atlas, atlas.objects.countries, (a, b) => a !== b) as MultiLineString;
  const transform = `scale(${PX}) translate(${-minCol} ${-minRow})`;

  const legend = [
    ['□ 駅(橙の枠: 実際の位置から1格子以内に置けなかった駅)', '#222'],
    ['● プラスマス', SQUARE_COLORS.plus],
    ['● マイナスマス', SQUARE_COLORS.minus],
    ['● カードマス', SQUARE_COLORS.card],
    ['紫の点と線: 駅の実際の位置と、置いた格子点へのずれ', '#7b3fa0'],
    ['赤の破線: つなげなかった線', '#d0402f'],
    ['青の破線: 航路', '#1f5fa8'],
  ];
  const footer = legend.length * 18 + 12;
  const out: string[] = [];
  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height + 40 + footer}" viewBox="0 -40 ${width} ${height + 40 + footer}" font-family="sans-serif">`,
    `<rect x="0" y="-40" width="${width}" height="${height + 40 + footer}" fill="#ffffff"/>`,
    `<text x="10" y="-14" font-size="18" font-weight="bold">${escape(title)}</text>`,
    `<rect x="0" y="0" width="${width}" height="${height}" fill="#cfe2ef"/>`,
    `<g transform="${transform}">`,
    `<path d="${path(land) ?? ''}" fill="#f3efe2" stroke="#9fb7c7" stroke-width="1" vector-effect="non-scaling-stroke"/>`,
    `<path d="${path(borders) ?? ''}" fill="none" stroke="#b09a7a" stroke-width="1" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>`,
    `</g>`,
  );
  // 格子
  for (let c = Math.ceil(minCol); c <= maxCol; c++) {
    out.push(`<line x1="${x(c)}" y1="0" x2="${x(c)}" y2="${height}" stroke="#7a8a99" stroke-opacity="0.25"/>`);
    out.push(`<text x="${x(c)}" y="12" font-size="10" fill="#556" text-anchor="middle">${c}</text>`);
  }
  for (let r = Math.ceil(minRow); r <= maxRow; r++) {
    out.push(`<line x1="0" y1="${y(r)}" x2="${width}" y2="${y(r)}" stroke="#7a8a99" stroke-opacity="0.25"/>`);
    out.push(`<text x="3" y="${y(r)}" font-size="10" fill="#556" dominant-baseline="middle">${r}</text>`);
  }

  const at = new Map<string, GridPoint>(points.map((p) => [p.id, p]));
  for (const [a, b] of marks.unroutedLinks) {
    const p = at.get(a);
    const q = at.get(b);
    if (!p || !q) continue;
    out.push(
      `<line x1="${x(p.col)}" y1="${y(p.row)}" x2="${x(q.col)}" y2="${y(q.row)}" stroke="#d0402f" stroke-width="2" stroke-dasharray="6 5" stroke-opacity="0.8"/>`,
    );
  }
  for (const { a, b, sea } of data.links) {
    const p = at.get(a)!;
    const q = at.get(b)!;
    const style = sea ? 'stroke="#1f5fa8" stroke-width="4" stroke-dasharray="10 6"' : 'stroke="#333" stroke-width="5"';
    out.push(`<line x1="${x(p.col)}" y1="${y(p.row)}" x2="${x(q.col)}" y2="${y(q.row)}" ${style}/>`);
  }
  // 駅の実際の位置と、置いた格子点のずれ
  for (const s of data.stations) {
    const real = gridPositionOf(s.lat, s.lon);
    out.push(
      `<line x1="${x(real.col)}" y1="${y(real.row)}" x2="${x(s.col)}" y2="${y(s.row)}" stroke="#7b3fa0" stroke-width="1.5"/>`,
      `<circle cx="${x(real.col)}" cy="${y(real.row)}" r="3" fill="#7b3fa0"/>`,
    );
  }
  for (const s of data.squares) {
    out.push(`<circle cx="${x(s.col)}" cy="${y(s.row)}" r="${PX * 0.2}" fill="${SQUARE_COLORS[s.kind]}" stroke="#222" stroke-width="1.5"/>`);
  }
  const issues = new Set(marks.stationIssues);
  const size = PX * 0.4;
  for (const s of data.stations) {
    const flagged = issues.has(s.id);
    // 横に並ぶ駅の名前が重ならないよう、偶数の列は駅の下、奇数の列は駅の上に書く。
    const labelY = Number(y(s.row)) + (s.col % 2 === 0 ? size / 2 + 14 : -size / 2 - 5);
    out.push(
      `<rect x="${(Number(x(s.col)) - size / 2).toFixed(1)}" y="${(Number(y(s.row)) - size / 2).toFixed(1)}" width="${size}" height="${size}" fill="#fff" stroke="${flagged ? '#f07800' : '#222'}" stroke-width="${flagged ? 5 : 2.5}"/>`,
      `<text x="${x(s.col)}" y="${labelY.toFixed(1)}" font-size="13" font-weight="bold" text-anchor="middle" stroke="#fff" stroke-width="4" paint-order="stroke">${escape(s.nameKana)}</text>`,
    );
  }
  legend.forEach(([text, color], i) => {
    out.push(`<text x="10" y="${height + 20 + i * 18}" font-size="13" fill="${color}">${escape(text!)}</text>`);
  });
  out.push('</svg>');
  return out.join('\n');
}
