import { describe, expect, it } from 'vitest';
import { loadBundledBoard } from '../board/bundled';
import { labelMinZooms, stationPriority, type MapLabel } from './marks';

/** (x, y) の右に、幅 60・高さ 20 の駅名を置く。 */
const label = (x: number, y: number, priority: number): MapLabel => ({
  at: { x, y },
  box: { left: 10, top: -10, width: 60, height: 20 },
  priority,
});

describe('縮小したときに省く駅名', () => {
  it('どの駅名にも重ならない駅名は、どの倍率でも描く', () => {
    expect(labelMinZooms([label(0, 0, 1), label(0, 1000, 2)], 0.4)).toEqual([0, 0]);
  });

  it('2つの駅名が重なる倍率では、優先度の低いほうを省く', () => {
    // 100 離れた幅 60 の駅名は、0.6倍より縮小すると重なる。
    expect(labelMinZooms([label(0, 0, 1), label(100, 0, 2)], 0.4)).toEqual([0.6, 0]);
    expect(labelMinZooms([label(0, 0, 2), label(100, 0, 1)], 0.4)).toEqual([0, 0.6]);
  });

  it('優先度が同じなら、先に並んだほうを描く', () => {
    expect(labelMinZooms([label(0, 0, 1), label(100, 0, 1)], 0.4)).toEqual([0, 0.6]);
  });

  it('省かれた駅名は、ほかの駅名を省かせない', () => {
    // まん中は左に負けて 0.75倍より下で省かれる。右はまん中とだけ、0.6倍より下で重なる。
    expect(labelMinZooms([label(0, 0, 3), label(80, 0, 2), label(180, 0, 1)], 0.4)).toEqual([0, 0.75, 0]);
  });

  it('いちばん拡大した倍率(1倍)で重なる駅名も、1倍では描く', () => {
    expect(labelMinZooms([label(0, 0, 2), label(30, 0, 1)], 0.4)).toEqual([0, 1]);
  });

  it('描かない倍率(全体図)でだけ重なる駅名は、省かない', () => {
    expect(labelMinZooms([label(0, 0, 2), label(200, 0, 1)], 0.4)).toEqual([0, 0]);
  });
});

describe('駅名を残す優先度', () => {
  const board = loadBundledBoard();
  const priorityOf = (id: string): number => {
    const station = board.squares.find((s) => s.id === id);
    if (station?.kind !== 'station') throw new Error(`駅 ${id} がありません`);
    return stationPriority(station);
  };

  it('首都は、物件の合計額がより大きい駅よりも優先する', () => {
    expect(priorityOf('brussels')).toBeGreaterThan(priorityOf('leuven'));
    expect(priorityOf('vaduz')).toBeGreaterThan(priorityOf('munich'));
  });

  it('首都どうし、首都でない駅どうしは、物件の合計額が大きいほうを優先する', () => {
    expect(priorityOf('paris')).toBeGreaterThan(priorityOf('brussels'));
    expect(priorityOf('frankfurt')).toBeGreaterThan(priorityOf('mainz'));
  });
});
