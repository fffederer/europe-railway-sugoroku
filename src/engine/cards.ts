import {
  squaresWithin,
  type Board,
  type CardDefinition,
  type CardEffect,
  type CardId,
  type CardTarget,
  type SquareId,
} from '../board/types';
import type { GameEvent, GameState, President, RejectionReason, Result } from './engine';
import { closedSquares } from './events';
import { moveKobold } from './kobold';
import { pickWeighted, rollFaces, type RandomSource } from './random';

/**
 * カードの「効果の処理」の表と、カードマスでの抽選。
 * カードの定義(名前、効果、出やすさ)は盤面データが持ち、ここには効果の種類ごとの処理を登録する。
 * 新しい種類の効果は、CardEffect に種類を足し、CARD_EFFECTS に処理を足せば使える。
 */

/** 手札の上限(枚)。超えたら、捨てる1枚を選ぶ。 */
export const HAND_LIMIT = 8;

/**
 * 手札の1枚。remainingUses は、あと何回使えるか。きっぷは 1、定期券は入手時に抽選した回数から減っていく。
 * 定期券の残り回数は、画面には出さない。
 */
export type HeldCard = { card: CardId; remainingUses: number };

/** カードの使い方。target は、使った社長が選んだ対象の社長(行動順での番号)。選んでいなければ null。 */
export type CardUse = { board: Board; card: CardId; target: number | null; random: RandomSource };

/** 社長 president を、candidates から抽選したマスへ移動させる指示。抽選と移動は、エンジンが順に行う。 */
export type Warp = { president: number; candidates: SquareId[] };

/**
 * 効果の結果。warps があれば、エンジンが並びの順に社長を移動させる
 * (移動先で到着になることがあるので、移動はエンジンの進行の側で扱う)。
 */
export type CardEffectResult = Result & { warps?: Warp[] };

/**
 * 効果の処理。いまの番の社長がカードを使ったあとの状態(手札からは、もう減らしてある)を受け取り、
 * 効果を及ぼした状態と、起きた出来事を返す。
 */
type CardEffectHandler<E extends CardEffect> = (
  state: GameState,
  effect: E,
  use: CardUse,
) => CardEffectResult;

const CARD_EFFECTS: { [K in CardEffect['kind']]: CardEffectHandler<Extract<CardEffect, { kind: K }>> } = {
  /** サイコロを dice 個振って、合計の数だけ進む。 */
  dice(state, effect, { card, random }) {
    const maxFace = state.presidents[state.currentIndex]!.slow?.maxFace;
    const rolled = rollFaces(effect.dice, random, state.rngState, maxFace);
    const value = rolled.faces.reduce((sum, face) => sum + face, 0);
    return {
      state: {
        ...state,
        rngState: rolled.rngState,
        turn: startMoving(state, value, rolled.faces, card),
      },
      events: [{ type: 'diceRolled', value, faces: rolled.faces }],
    };
  },
  /** サイコロを振らずに、steps マスちょうど進む。 */
  steps(state, effect, { card }) {
    return { state: { ...state, turn: startMoving(state, effect.steps, [], card) }, events: [] };
  },
  /** 対象の社長が、それぞれ、いまいる駅を除くランダムな駅へ移動する。 */
  warp(state, effect, { board, target }) {
    const stations = board.squares.filter((s) => s.kind === 'station').map((s) => s.id);
    const warps = targetsOf(state, effect.target, target).map((president) => ({
      president,
      candidates: stations.filter((id) => id !== state.presidents[president]!.position),
    }));
    return { state, events: [], warps };
  },
  /**
   * 使った社長が、目的地から range マス以内の、いまいるマスを除くランダムなマスへ移動する。
   * ランダムイベントで通れない区間の途中のマスには移動しない。
   */
  charter(state, effect, { board }) {
    const president = state.currentIndex;
    const here = state.presidents[president]!.position;
    const closed = closedSquares(board, state);
    const candidates = squaresWithin(board, state.destination, effect.range).filter(
      (id) => id !== here && !closed.has(id),
    );
    return { state, events: [], warps: [{ president, candidates }] };
  },
  /** 対象の社長を休みにする。月数は1回だけ抽選し、対象の全員に同じ値を使う。すでに休みなら、長いほうが残る。 */
  rest(state, effect, { target, random }) {
    const { min, max } = effect.months;
    const drawn = random.next(state.rngState);
    const months = min + Math.floor(drawn.value * (max - min + 1));
    const targets = targetsOf(state, effect.target, target);
    const rested = (p: President): President => ({ ...p, restMonths: Math.max(p.restMonths, months) });
    const presidents = state.presidents.map((p, i) => (targets.includes(i) ? rested(p) : p));
    return {
      state: { ...state, rngState: drawn.state, presidents },
      events: targets.map(
        (president): GameEvent => ({
          type: 'restStarted',
          president,
          months: presidents[president]!.restMonths,
        }),
      ),
    };
  },
  /** 選んだ社長1人のサイコロの目を、months か月の間、1〜maxFace にする。 */
  slow(state, effect, { target }) {
    const { months, maxFace } = effect;
    const [president] = targetsOf(state, 'one', target);
    if (president === undefined) return { state, events: [] };
    return {
      state: {
        ...state,
        presidents: state.presidents.map((p, i) =>
          i === president ? { ...p, slow: { months, maxFace } } : p,
        ),
      },
      events: [{ type: 'slowStarted', president, months, maxFace }],
    };
  },
  /** 使った社長の借金を帳消しにする。 */
  clearDebt(state) {
    const president = state.currentIndex;
    const debt = -state.presidents[president]!.money;
    return {
      state: {
        ...state,
        presidents: state.presidents.map((p, i) => (i === president ? { ...p, money: 0 } : p)),
      },
      events: [{ type: 'moneyChanged', president, cause: 'debtCleared', amount: debt, money: 0 }],
    };
  },
  /** 使った社長に付いているコボルトを、選んだ社長1人に移す。failChance の確率で失敗し、何も起きない。 */
  passKobold(state, effect, { card, target, random }) {
    const [president] = targetsOf(state, 'one', target);
    if (president === undefined) return { state, events: [] };
    if (effect.failChance) {
      const drawn = random.next(state.rngState);
      const next = { ...state, rngState: drawn.state };
      if (drawn.value < effect.failChance) {
        return { state: next, events: [{ type: 'cardFailed', president: state.currentIndex, card }] };
      }
      return moveKobold(next, president, 'card');
    }
    return moveKobold(state, president, 'card');
  },
  /** 止まった駅で物件を買っている社長が、この駅の物件を、割引の価格で買えるようになる。 */
  discount(state, effect) {
    const president = state.currentIndex;
    const { percentOff } = effect;
    const limit = effect.limit ?? null;
    return {
      state: { ...state, turn: { phase: 'buying', discount: { percentOff, remaining: limit } } },
      events: [
        {
          type: 'discountOffered',
          president,
          station: state.presidents[president]!.position,
          percentOff,
          limit,
        },
      ],
    };
  },
};

/**
 * 効果が及ぶ社長(行動順での番号)。使った社長は、いつも最後に並ぶ
 * (使った社長の移動は、止まったマスでの処理が続くので、最後に行う)。
 */
function targetsOf(state: GameState, target: CardTarget, chosen: number | null): number[] {
  const self = state.currentIndex;
  const others = state.presidents.map((_, i) => i).filter((i) => i !== self);
  switch (target) {
    case 'self':
      return [self];
    case 'one':
      return chosen === null ? [] : [chosen];
    case 'others':
      return others;
    case 'all':
      return [...others, self];
  }
}

/** 使うときに、対象の社長を1人選ぶカードか。 */
export function needsTarget(effect: CardEffect): boolean {
  if (effect.kind === 'slow' || effect.kind === 'passKobold') return true;
  return (effect.kind === 'warp' || effect.kind === 'rest') && effect.target === 'one';
}

/**
 * いまの番の社長が、このカードを target に向けて使えない理由。使えるなら null。
 * target を省くと、対象の選び方は確かめない(対象を選ぶ前に、使えるカードかを確かめるとき)。
 */
export function cardUseProblem(
  board: Board,
  state: GameState,
  definition: CardDefinition,
  target?: number | null,
): RejectionReason | null {
  const { effect } = definition;
  const president = state.presidents[state.currentIndex]!;
  if (effect.kind === 'clearDebt' && president.money >= 0) return 'noDebt';
  if (effect.kind === 'passKobold' && state.kobold !== state.currentIndex) return 'noKobold';
  if (effect.kind === 'discount') {
    // 物件を割引で買うカードは、止まった駅で物件を買う途中で、持ち主のいない物件が残っているときだけ使える。
    if (state.turn.phase !== 'buying') return 'onlyWhileBuying';
    if (state.turn.discount) return 'discountActive';
    const here = board.squares.find((s) => s.id === president.position);
    if (here?.kind !== 'station') return 'notAtStation';
    if (here.properties.every((p) => state.owners[p.id] !== undefined)) return 'nothingToBuy';
  } else if (state.turn.phase === 'buying') {
    // 物件を買う途中で使えるのは、割引のカードだけ。
    return 'notDiscountCard';
  }
  if (target === undefined || !needsTarget(effect)) return null;
  if (target === null) return 'targetRequired';
  const exists = Number.isInteger(target) && target >= 0 && target < state.presidents.length;
  return exists && target !== state.currentIndex ? null : 'invalidTarget';
}

/** いまの番の社長が、今いるマスから steps 歩の移動を始める。 */
function startMoving(state: GameState, steps: number, faces: number[], card: CardId): GameState['turn'] {
  const { position } = state.presidents[state.currentIndex]!;
  return { phase: 'moving', roll: steps, faces, path: [position], card };
}

/** カードの効果を及ぼす。使えるかどうか(cardUseProblem)は、先に確かめておく。 */
export function applyCardEffect(
  state: GameState,
  definition: CardDefinition,
  use: Omit<CardUse, 'card'>,
): CardEffectResult {
  const { effect } = definition;
  const handler = CARD_EFFECTS[effect.kind] as CardEffectHandler<typeof effect>;
  return handler(state, effect, { ...use, card: definition.id });
}

/** カードの定義。盤面データにない ID なら undefined。 */
export function cardDefinition(board: Board, id: CardId): CardDefinition | undefined {
  return board.cards.find((card) => card.id === id);
}

/**
 * カードマスでの抽選。盤面データの出やすさの割合でカードを1枚選び、定期券なら使える回数も抽選する。
 * 出るカードが1つもない盤面では、乱数を使わずに null を返す。
 */
export function drawCard(
  board: Board,
  random: RandomSource,
  rngState: number,
): { held: HeldCard | null; rngState: number } {
  const drawn = pickWeighted(board.cards, random, rngState);
  const chosen = drawn.item;
  if (!chosen) return { held: null, rngState };
  return holdCard(chosen, random, drawn.rngState);
}

/**
 * 手に入れたカードを、手札の1枚にする。定期券なら、使える回数を抽選する。
 * カードマスでも、カード売り場でも、同じように抽選する。
 */
export function holdCard(
  definition: CardDefinition,
  random: RandomSource,
  rngState: number,
): { held: HeldCard; rngState: number } {
  if (!definition.uses) return { held: { card: definition.id, remainingUses: 1 }, rngState };
  const { min, max } = definition.uses;
  const uses = random.next(rngState);
  return {
    held: { card: definition.id, remainingUses: min + Math.floor(uses.value * (max - min + 1)) },
    rngState: uses.state,
  };
}
