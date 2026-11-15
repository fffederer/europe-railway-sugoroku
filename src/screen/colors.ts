import type { PresidentColor } from '../engine/engine';

/** 社長の色の、画面での色。白いピクトグラムが読める濃さにそろえる。 */
const COLOR_CODES: Record<PresidentColor, string> = {
  red: '#e63946',
  blue: '#1d6fd6',
  green: '#23894b',
  orange: '#d96c00',
  purple: '#7c3aed',
  teal: '#0e7f8c',
};

export const COLOR_NAMES: Record<PresidentColor, string> = {
  red: 'あか',
  blue: 'あお',
  green: 'みどり',
  orange: 'オレンジ',
  purple: 'むらさき',
  teal: 'あおみどり',
};

export function colorCode(color: PresidentColor): string {
  return COLOR_CODES[color];
}
