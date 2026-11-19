import { describe, expect, it } from 'vitest';
import { monthly, noMischief } from '../board/testing';
import { MAN, type Board, type CardDefinition, type Property, type Square } from '../board/types';
import type { GameState } from '../engine/engine';
import { HAND_LIMIT } from '../engine/cards';
import { diceSequence, newGame, play, roll, step } from '../engine/testing';
import { stopPreview } from './stop-preview';

const property = (id: string): Property => ({
  id,
  name: id,
  industry: 'food',
  price: 1000 * MAN,
  ratePercent: 10,
  description: '説明',
});

const station = (id: string, extra: Partial<Extract<Square, { kind: 'station' }>> = {}): Square => ({
  id,
  kind: 'station',
  lat: 0,
  lon: 0,
  nameKana: id,
  nameEn: id,
  properties: [],
  ...extra,
});

const plain = (id: string, kind: 'plus' | 'minus' | 'card'): Square => ({ id, kind, lat: 0, lon: 0 });

const TICKET: CardDefinition = {
  id: 'ticket',
  name: 'きっぷ',
  description: 'きっぷ',
  effect: { kind: 'dice', dice: 1 },
  weight: 1,
};

/**
 * S(開始駅) から1歩で着くマス。
 *   S - P(プラス) / M(マイナス) / K(カード) / B(物件2件・売り場・クイズ・解説) / E(物件なし)
 *   Z(どこともつながっていない駅)
 */
const board: Board = {
  startStationId: 'S',
  squares: [
    station('S'),
    plain('P', 'plus'),
    plain('M', 'minus'),
    plain('K', 'card'),
    station('B', {
      properties: [property('b1'), property('b2')],
      cardShop: true,
      info: { population: 1_000_000, description: '説明', history: '歴史' },
      quizzes: [{ question: '問', choices: ['あ', 'い', 'う', 'え'], answer: 0, topic: 'capital' }],
    }),
    station('E'),
    station('Z'),
  ],
  links: ['P', 'M', 'K', 'B', 'E'].map((b) => ({ a: 'S', b })),
  squareAmounts: {
    plus: monthly(() => [1000 * MAN, 3000 * MAN]),
    minus: monthly(() => [500 * MAN]),
    yearlyGrowth: 0,
  },
  cards: [TICKET],
  kobold: noMischief,
};

/** 1の目を出して、to まで1歩進んだところ(まだ確定していない)。 */
const movedTo = (to: string, from: GameState = newGame(undefined, 0, board)): GameState =>
  play(diceSequence(1), [roll, step(to)], from, board).state;

describe('移動を確定する前に見せる、止まるマスの効果', () => {
  it('プラスマスは、増える金額の幅を示す', () => {
    expect(stopPreview(board, movedTo('P'))).toEqual(['プラスマス: 所持金が1000万円〜3000万円増えます。']);
  });

  it('マイナスマスは、減る金額を示す(候補が1つなら幅にしない)', () => {
    expect(stopPreview(board, movedTo('M'))).toEqual(['マイナスマス: 所持金が500万円減ります。']);
  });

  it('当たりのある月なら、大当たりがあることも示す', () => {
    const boosted: Board = {
      ...board,
      squareAmounts: {
        ...board.squareAmounts,
        boosts: { plus: { months: [4], chance: 0.1, factors: [2], untilYear: 63 } },
      },
    };
    const state = play(diceSequence(1), [roll, step('P')], newGame(undefined, 0, boosted), boosted).state;
    expect(stopPreview(boosted, state)).toEqual([
      'プラスマス: 所持金が1000万円〜3000万円増えます。',
      'まれに「大当たり」で、金額が何倍かになります。',
    ]);
  });

  it('カードマスは、カードが手に入ることを示す', () => {
    expect(stopPreview(board, movedTo('K'))).toEqual(['カードマス: カードが1枚手に入ります。']);
  });

  it('手札がいっぱいなら、カードマスで1枚捨てることになると示す', () => {
    const start = newGame(undefined, 0, board);
    const full: GameState = {
      ...start,
      presidents: start.presidents.map((p, i) =>
        i === start.currentIndex ? { ...p, hand: Array.from({ length: HAND_LIMIT }, () => ({ card: 'ticket', remainingUses: 1 })) } : p,
      ),
    };
    expect(stopPreview(board, movedTo('K', full))).toEqual([
      'カードマス: カードが1枚手に入ります。',
      `手札が${HAND_LIMIT}枚を超えるので、1枚を捨てます。`,
    ]);
  });

  it('駅は、買える物件・カード売り場・解説・クイズを示す', () => {
    expect(stopPreview(board, movedTo('B'))).toEqual([
      '駅: 持ち主のいない物件が2件あり、買えます。',
      'カード売り場があります。',
      '初めて止まる駅なので、駅の解説が出ます。',
      'クイズが出ることがあります。',
    ]);
  });

  it('持ち主のいない物件がなければ、そう示す。物件のない駅は、駅とだけ示す', () => {
    const start = newGame(undefined, 0, board);
    const owned: GameState = { ...start, owners: { b1: 1, b2: 1 } };
    expect(stopPreview(board, movedTo('B', owned))[0]).toBe('駅: 物件はすべて持ち主がいます。');
    expect(stopPreview(board, movedTo('E'))).toEqual(['駅: 物件はありません。']);
  });

  it('目的地なら、到着して援助金をもらえることを先に示し、クイズは必ず出る', () => {
    const state: GameState = { ...newGame(undefined, 0, board), destination: 'B' };
    const lines = stopPreview(board, movedTo('B', state));
    expect(lines[0]).toBe('目的地です！ 到着すると援助金をもらえます。');
    expect(lines).toContain('クイズが出ます。');
  });

  it('クイズがオフなら、クイズのことは示さない', () => {
    const state: GameState = { ...newGame(undefined, 0, board), quiz: false };
    expect(stopPreview(board, movedTo('B', state)).some((line) => line.includes('クイズ'))).toBe(false);
  });

  it('一度止まった駅では、解説が出ることは示さない', () => {
    const start = newGame(undefined, 0, board);
    const visited: GameState = {
      ...start,
      presidents: start.presidents.map((p, i) => (i === start.currentIndex ? { ...p, visited: ['B'] } : p)),
    };
    expect(stopPreview(board, movedTo('B', visited))).not.toContain('初めて止まる駅なので、駅の解説が出ます。');
  });

  it('いまの経路で確定するとコボルトが付くなら、そう示す', () => {
    const start = newGame(undefined, 0, board);
    const other = 1 - start.currentIndex;
    // ほかの社長が P にいて、コボルトが付いている。P に止まると出会って受け取る。
    const state: GameState = {
      ...start,
      kobold: other,
      presidents: start.presidents.map((p, i) => (i === other ? { ...p, position: 'P' } : p)),
    };
    expect(stopPreview(board, movedTo('P', state))).toContain('コボルトが付いてしまいます。');
  });

  it('自分に付いたコボルトを移せるなら、だれに移るかを示す', () => {
    const start = newGame(undefined, 0, board);
    const other = 1 - start.currentIndex;
    const state: GameState = {
      ...start,
      kobold: start.currentIndex,
      presidents: start.presidents.map((p, i) => (i === other ? { ...p, position: 'P' } : p)),
    };
    const name = state.presidents[other]!.name;
    expect(stopPreview(board, movedTo('P', state))).toContain(`コボルトを${name}社長に移せます。`);
  });

  it('目的地では、出会った社長ではなく、目的地から最も遠い社長にコボルトが付くと示す', () => {
    const start = newGame(undefined, 0, board);
    const other = 1 - start.currentIndex;
    // 自分に付いていて、目的地 B にほかの社長がいる。出会っても、到着でコボルトは付け直される。
    const state: GameState = {
      ...start,
      destination: 'B',
      kobold: start.currentIndex,
      presidents: start.presidents.map((p, i) => (i === other ? { ...p, position: 'B' } : p)),
    };
    const lines = stopPreview(board, movedTo('B', state));
    expect(lines).toContain('到着すると、コボルトは目的地から最も遠い社長に付きます。');
    expect(lines.some((line) => line.includes('移せます') || line.includes('付いてしまいます'))).toBe(false);
  });
});
