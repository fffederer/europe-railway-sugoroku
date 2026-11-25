import { describe, expect, it } from 'vitest';
import type { WorkingBoardData } from '../../src/board/working';
import { checkWorkingBoard } from './working-check';

const everywhereLand = () => true;

/** パリとリールをつなぎ、ダブリンとコークを航路なしで離して置いた、地域の盤面のデータ(島へは航路を足すまで行けない)。 */
const regional: WorkingBoardData = {
  startStationId: 'paris',
  stations: [
    { id: 'paris', col: 30, row: 63, lat: 48.86, lon: 2.35, nameKana: 'パリ', nameEn: 'Paris', country: 'FR' },
    { id: 'lille', col: 32, row: 59, lat: 50.63, lon: 3.06, nameKana: 'リール', nameEn: 'Lille', country: 'FR' },
    { id: 'dublin', col: 17, row: 49, lat: 53.35, lon: -6.26, nameKana: 'ダブリン', nameEn: 'Dublin', country: 'IE', port: true },
    { id: 'cork', col: 13, row: 52, lat: 51.9, lon: -8.48, nameKana: 'コーク', nameEn: 'Cork', country: 'IE' },
  ],
  squares: [
    { id: 'p1', kind: 'plus', col: 30, row: 61 },
    { id: 'p2', kind: 'card', col: 32, row: 61 },
    { id: 'i1', kind: 'minus', col: 13, row: 49 },
  ],
  links: [
    { a: 'paris', b: 'p1' },
    { a: 'p1', b: 'p2' },
    { a: 'p2', b: 'lille' },
    { a: 'dublin', b: 'i1' },
    { a: 'i1', b: 'cork' },
  ],
};

describe('作業用の盤面の検査', () => {
  it('航路を足す前の地域の盤面(行けないマス・航路のない港の駅だけが問題)でも、問題を報告したうえで数値を計算する', () => {
    const { problems, graph } = checkWorkingBoard(regional, everywhereLand);
    expect(problems.join('\n')).toMatch(/unreachableSquare: dublin/);
    expect(problems.join('\n')).toMatch(/portWithoutSeaRoute: dublin/);
    expect(graph.squares).toHaveLength(7);
    expect(graph.links).toHaveLength(5);
  });

  it('ほかの整合性の問題があれば、数値は計算しない', () => {
    const broken = { ...regional, links: [...regional.links, { a: 'p2', b: 'nowhere' }] };
    const { problems, graph } = checkWorkingBoard(broken, everywhereLand);
    expect(problems.join('\n')).toMatch(/unknownSquareInLink/);
    expect(graph.squares).toEqual([]);
  });
});
