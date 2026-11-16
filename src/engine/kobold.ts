import {
  MONEY_UNIT,
  type Board,
  type CardId,
  type MischiefEffect,
  type PropertyId,
  type SquareId,
} from '../board/types';
import {
  distanceToDestination,
  monopolistOf,
  propertiesOf,
  salePriceOf,
  type GameEvent,
  type GameState,
  type President,
  type Result,
} from './engine';
import { pickOne, pickWeighted, type RandomSource } from './random';

/**
 * コボルト: 誰が付かれるか、どう移るか、どんな悪さをするか。
 * 悪さの定義(効果、出やすさ)は盤面データが持ち、ここには効果の種類ごとの処理を登録する。
 * 新しい種類の悪さは、MischiefEffect に種類を足し、MISCHIEFS に処理を足せば使える。
 */

/**
 * コボルトが付いた理由。farthest は到着された目的地から最も遠かった、
 * passed は移動した社長がほかの社長と重なったか、すれ違った、
 * undone は移動の1歩を取り消して、その1歩で移る前の社長に戻った、card は妖精おまかせカード。
 */
export type KoboldMoveCause = 'farthest' | 'passed' | 'undone' | 'card';

/** コボルトを社長 to に付ける。 */
export function moveKobold(state: GameState, to: number, cause: KoboldMoveCause): Result {
  return {
    state: { ...state, kobold: to },
    events: [{ type: 'koboldMoved', from: state.kobold, to, cause }],
  };
}

/**
 * 社長 arrived が目的地に到着したとき、到着された目的地(まだ次の目的地を抽選していない)から
 * 最短のマス数が最も遠い社長に、コボルトを付ける。同じ距離なら抽選する。到着した社長には付かない。
 */
export function attachToFarthest(
  board: Board,
  state: GameState,
  arrived: number,
  random: RandomSource,
): Result {
  const others = state.presidents
    .map((president, index) => ({
      index,
      distance: distanceToDestination(board, state, president.position),
    }))
    .filter(({ index }) => index !== arrived);
  const farthest = Math.max(...others.map(({ distance }) => distance));
  const candidates = others.filter(({ distance }) => distance === farthest);
  // 最も遠い社長が1人なら、乱数を使わない。
  if (candidates.length === 1) return moveKobold(state, candidates[0]!.index, 'farthest');
  const drawn = pickOne(candidates, random, state.rngState);
  return moveKobold({ ...state, rngState: drawn.rngState }, drawn.item.index, 'farthest');
}

/**
 * 悪さの結果。money は、悪さのあとの所持金。
 * propertySold は物件を定価の半額(price)で売った、moneyTaken は所持金から amount を持ち出した、
 * cardDiscarded は手札を1枚捨てた、nothing は何もしなかった、moneyFound は amount を拾ってきた。
 */
export type MischiefOutcome =
  | { kind: 'propertySold'; property: PropertyId; price: number; money: number }
  | { kind: 'moneyTaken'; amount: number; money: number }
  | { kind: 'cardDiscarded'; card: CardId }
  | { kind: 'nothing' }
  | { kind: 'moneyFound'; amount: number; money: number };

/** 悪さを受ける社長と、抽選に使うもの。 */
type MischiefContext = { board: Board; president: number; random: RandomSource };

/**
 * 悪さの処理。possible は、いまその社長に起こせるか(省くと、いつでも起こせる)。
 * apply は、悪さを及ぼした状態と結果を返す。events は、結果に続けて返す出来事。
 */
type MischiefHandler<E extends MischiefEffect> = {
  possible?(state: GameState, context: Omit<MischiefContext, 'random'>): boolean;
  apply(
    state: GameState,
    effect: E,
    context: MischiefContext,
  ): { state: GameState; outcome: MischiefOutcome; events?: GameEvent[] };
};

/** 社長 president を、change で書き換える。 */
function withPresident(
  state: GameState,
  president: number,
  change: (president: President) => President,
): GameState {
  return { ...state, presidents: state.presidents.map((p, i) => (i === president ? change(p) : p)) };
}

const MISCHIEFS: {
  [K in MischiefEffect['kind']]: MischiefHandler<Extract<MischiefEffect, { kind: K }>>;
} = {
  /** 所有物件を1件抽選して、定価の半額で売る。売った物件は持ち主なしに戻る。 */
  sellProperty: {
    possible: (state, { board, president }) => propertiesOf(board, state, president).length > 0,
    apply(state, _effect, { board, president, random }) {
      const drawn = pickOne(propertiesOf(board, state, president), random, state.rngState);
      const property = drawn.item;
      const price = salePriceOf(property);
      const money = state.presidents[president]!.money + price;
      const { [property.id]: _sold, ...owners } = state.owners;
      const station = board.squares.find(
        (s) => s.kind === 'station' && s.properties.some((p) => p.id === property.id),
      );
      const monopolyLost =
        station !== undefined && monopolistOf(board, state, station.id) === president;
      return {
        state: withPresident({ ...state, rngState: drawn.rngState, owners }, president, (p) => ({
          ...p,
          money,
        })),
        outcome: { kind: 'propertySold', property: property.id, price, money },
        events: monopolyLost ? [{ type: 'monopolyLost', president, station: station.id }] : [],
      };
    },
  },
  /**
   * 所持金のうち、抽選した割合を持ち出す。10万円未満は四捨五入し、少なくとも10万円は持ち出す。
   * 所持金を超えては持ち出さないので、悪さで借金にはならない。
   */
  takeMoney: {
    possible: (state, { president }) => state.presidents[president]!.money > 0,
    apply(state, effect, { president, random }) {
      const drawn = pickOne(effect.percents, random, state.rngState);
      const before = state.presidents[president]!.money;
      const share = Math.round((before * drawn.item) / 100 / MONEY_UNIT) * MONEY_UNIT;
      const amount = Math.min(before, Math.max(MONEY_UNIT, share));
      const money = before - amount;
      return {
        state: withPresident({ ...state, rngState: drawn.rngState }, president, (p) => ({
          ...p,
          money,
        })),
        outcome: { kind: 'moneyTaken', amount, money },
      };
    },
  },
  /** 手札を1枚抽選して捨てる。 */
  discardCard: {
    possible: (state, { president }) => state.presidents[president]!.hand.length > 0,
    apply(state, _effect, { president, random }) {
      const { hand } = state.presidents[president]!;
      const drawn = pickOne(
        hand.map((_, index) => index),
        random,
        state.rngState,
      );
      return {
        state: withPresident({ ...state, rngState: drawn.rngState }, president, (p) => ({
          ...p,
          hand: hand.filter((_, index) => index !== drawn.item),
        })),
        outcome: { kind: 'cardDiscarded', card: hand[drawn.item]!.card },
      };
    },
  },
  /** 何もしない。 */
  nothing: {
    apply: (state) => ({ state, outcome: { kind: 'nothing' } }),
  },
  /** 抽選した金額を拾ってくる。 */
  findMoney: {
    apply(state, effect, { president, random }) {
      const drawn = pickOne(effect.amounts, random, state.rngState);
      const money = state.presidents[president]!.money + drawn.item;
      return {
        state: withPresident({ ...state, rngState: drawn.rngState }, president, (p) => ({
          ...p,
          money,
        })),
        outcome: { kind: 'moneyFound', amount: drawn.item, money },
      };
    },
  },
};

/**
 * 番の終わりの悪さ。いまの番の社長にコボルトが付いていれば、いま起こせる悪さから、
 * 出やすさの割合で1つを抽選して起こす。付いていないか、起こせる悪さがなければ、何も起きない。
 */
export function doMischief(board: Board, state: GameState, random: RandomSource): Result {
  const president = state.currentIndex;
  if (state.kobold !== president) return { state, events: [] };
  const possible = board.kobold.mischiefs.filter(
    ({ effect }) => MISCHIEFS[effect.kind].possible?.(state, { board, president }) ?? true,
  );
  const drawn = pickWeighted(possible, random, state.rngState);
  if (!drawn.item) return { state, events: [] };
  const { effect } = drawn.item;
  const handler = MISCHIEFS[effect.kind] as MischiefHandler<typeof effect>;
  const done = handler.apply({ ...state, rngState: drawn.rngState }, effect, {
    board,
    president,
    random,
  });
  return {
    state: done.state,
    events: [{ type: 'koboldMischief', president, outcome: done.outcome }, ...(done.events ?? [])],
  };
}

/**
 * いまの番の社長の移動で、コボルトが移る。before は移動の前に付いていた社長、
 * entered は移動で入ったマス(入った順。移動を始めたマスは含まない)。入ったマスごとに、
 * 動いた社長に付いていれば、そこにいるほかの社長に移り(何人もいるときは、行動順の早い社長)、
 * そこにいる社長に付いていれば、動いた社長に移る。受け取ったコボルトを、その先のマスで移すこともある。
 * 結果がいまの相手と違えば、cause を理由にして付け替える。
 * 1歩ごとに経路の全体から決め直すので、1歩を取り消すと、その1歩で移ったコボルトは元に戻る。
 */
export function meetAlongPath(
  state: GameState,
  before: number | null,
  entered: readonly SquareId[],
  cause: KoboldMoveCause,
): Result {
  const mover = state.currentIndex;
  let holder = before;
  for (const square of entered) {
    if (holder === null) break;
    if (holder === mover) {
      const met = state.presidents.findIndex((p, i) => i !== mover && p.position === square);
      if (met >= 0) holder = met;
    } else if (state.presidents[holder]!.position === square) {
      holder = mover;
    }
  }
  return holder === null || holder === state.kobold
    ? { state, events: [] }
    : moveKobold(state, holder, cause);
}
