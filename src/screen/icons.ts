import { svgElement } from './map';

/**
 * 社長の印に使う、列車を横から見たピクトグラム。
 * 半径17の丸の中に収まる大きさで、原点を中心に描く。
 * solid は白い面、cutout は地の色で抜く窓、line は白い線。
 */
type Shape = [
  tag: 'rect' | 'circle' | 'path' | 'line' | 'polyline',
  part: 'solid' | 'cutout' | 'line',
  attributes: Record<string, string | number>,
];

export type TrainIcon = { id: string; label: string; shapes: Shape[] };

export const TRAIN_ICONS: TrainIcon[] = [
  {
    id: 'commuter',
    label: '電車',
    shapes: [
      ['rect', 'solid', { x: -11, y: -6, width: 22, height: 11, rx: 2 }],
      ['rect', 'cutout', { x: -8.5, y: -3.5, width: 4.6, height: 4 }],
      ['rect', 'cutout', { x: -2.3, y: -3.5, width: 4.6, height: 4 }],
      ['rect', 'cutout', { x: 3.9, y: -3.5, width: 4.6, height: 4 }],
      ['circle', 'solid', { cx: -6, cy: 7.3, r: 2.2 }],
      ['circle', 'solid', { cx: 6, cy: 7.3, r: 2.2 }],
      ['polyline', 'line', { points: '-4,-6 0,-10 4,-6' }],
    ],
  },
  {
    id: 'highSpeed',
    label: '高速列車',
    shapes: [
      ['path', 'solid', { d: 'M-12,-5 H2 C7,-5 12,-1 12,3.5 V4.5 H-12 Z' }],
      ['rect', 'cutout', { x: -9.5, y: -2.3, width: 3, height: 2.6 }],
      ['rect', 'cutout', { x: -5, y: -2.3, width: 3, height: 2.6 }],
      ['rect', 'cutout', { x: -0.5, y: -2.3, width: 3, height: 2.6 }],
      ['path', 'cutout', { d: 'M4.5,-2.6 C7,-2 8.8,-0.6 9.6,0.9 H4.5 Z' }],
      ['line', 'line', { x1: -12, y1: 8, x2: 12, y2: 8 }],
    ],
  },
  {
    id: 'steam',
    label: '蒸気機関車',
    shapes: [
      ['rect', 'solid', { x: -11, y: -9, width: 8, height: 13, rx: 1 }],
      ['rect', 'solid', { x: -4, y: -4, width: 14, height: 8, rx: 1.5 }],
      ['rect', 'solid', { x: 5, y: -9.5, width: 3.4, height: 6 }],
      ['rect', 'cutout', { x: -9.3, y: -7, width: 4.6, height: 4 }],
      ['circle', 'solid', { cx: -6.5, cy: 6.5, r: 3.4 }],
      ['circle', 'solid', { cx: 1.2, cy: 7.3, r: 2.6 }],
      ['circle', 'solid', { cx: 7.4, cy: 7.3, r: 2.6 }],
    ],
  },
  {
    id: 'tram',
    label: '路面電車',
    shapes: [
      ['rect', 'solid', { x: -11, y: -5, width: 22, height: 10, rx: 4.5 }],
      ['rect', 'cutout', { x: -8, y: -2.8, width: 16, height: 3.6, rx: 1 }],
      ['circle', 'solid', { cx: -6, cy: 7, r: 1.9 }],
      ['circle', 'solid', { cx: 6, cy: 7, r: 1.9 }],
      ['line', 'line', { x1: 0, y1: -5, x2: 4, y2: -10 }],
      ['line', 'line', { x1: -9, y1: -10, x2: 9, y2: -10 }],
    ],
  },
];

export const DEFAULT_TRAIN_ICON = TRAIN_ICONS[0]!;

export function findTrainIcon(id: string | null): TrainIcon {
  return TRAIN_ICONS.find((icon) => icon.id === id) ?? DEFAULT_TRAIN_ICON;
}

/** ピクトグラムを SVG の要素として描く。 */
export function drawTrainIcon(icon: TrainIcon): SVGGElement {
  const group = svgElement('g', { class: 'train-icon' });
  for (const [tag, part, attributes] of icon.shapes) {
    group.append(svgElement(tag, { class: `train-icon-${part}`, ...attributes }));
  }
  return group;
}
