import { describe, expect, it } from 'vitest';
import { countryOf } from './countries';

describe('国の一覧', () => {
  it.each([
    ['MC', 'モナコ', '🇲🇨'],
    ['VA', 'バチカン', '🇻🇦'],
    ['XK', 'コソボ', '🇽🇰'],
  ])('%s は %s で、国旗は %s', (code, nameKana, flag) => {
    expect(countryOf(code)).toEqual({ nameKana, flag });
  });

  it('一覧にない国コードは undefined', () => {
    expect(countryOf('JP')).toBeUndefined();
    expect(countryOf(undefined)).toBeUndefined();
  });
});
