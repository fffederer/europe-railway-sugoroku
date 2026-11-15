import { svgElement } from './map';

/**
 * 社長の印に使う、高速列車を横から見たピクトグラム。
 * 半径17の丸の中に収まる大きさで、原点を中心に描く。
 * solid は白い面、cutout は地の色で抜く窓、line は白い線。
 */
type Shape = [
  tag: 'rect' | 'path' | 'line',
  part: 'solid' | 'cutout' | 'line',
  attributes: Record<string, string | number>,
];

const HIGH_SPEED_TRAIN: Shape[] = [
  ['path', 'solid', { d: 'M-12,-5 H2 C7,-5 12,-1 12,3.5 V4.5 H-12 Z' }],
  ['rect', 'cutout', { x: -9.6, y: -2.6, width: 3.2, height: 3.2 }],
  ['rect', 'cutout', { x: -5, y: -2.6, width: 3.2, height: 3.2 }],
  ['rect', 'cutout', { x: -0.4, y: -2.6, width: 3.2, height: 3.2 }],
  ['path', 'cutout', { d: 'M4.5,-2.6 C7,-2 8.8,-0.6 9.6,0.9 H4.5 Z' }],
  ['line', 'line', { x1: -12, y1: 8, x2: 12, y2: 8 }],
];

/** ピクトグラムを SVG の要素として描く。 */
export function drawTrainIcon(): SVGGElement {
  const group = svgElement('g', { class: 'train-icon' });
  for (const [tag, part, attributes] of HIGH_SPEED_TRAIN) {
    group.append(svgElement(tag, { class: `train-icon-${part}`, ...attributes }));
  }
  return group;
}
