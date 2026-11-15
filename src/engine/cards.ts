import type { Board, CardDefinition, CardEffect, CardId } from '../board/types';
import type { GameState, Result } from './engine';
import { rollFaces, type RandomSource } from './random';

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

/**
 * 効果の処理。いまの番の社長がカードを使ったあとの状態(手札からは、もう減らしてある)を受け取り、
 * 効果を及ぼした状態と、起きた出来事を返す。
 */
type CardEffectHandler<E extends CardEffect> = (
  state: GameState,
  effect: E,
  card: CardId,
  random: RandomSource,
) => Result;

const CARD_EFFECTS: { [K in CardEffect['kind']]: CardEffectHandler<Extract<CardEffect, { kind: K }>> } = {
  /** サイコロを dice 個振って、合計の数だけ進む。 */
  dice(state, effect, card, random) {
    const rolled = rollFaces(effect.dice, random, state.rngState);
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
  steps(state, effect, card) {
    return { state: { ...state, turn: startMoving(state, effect.steps, [], card) }, events: [] };
  },
};

/** いまの番の社長が、今いるマスから steps 歩の移動を始める。 */
function startMoving(state: GameState, steps: number, faces: number[], card: CardId): GameState['turn'] {
  const { position } = state.presidents[state.currentIndex]!;
  return { phase: 'moving', roll: steps, faces, path: [position], card };
}

/** カードの効果を及ぼす。 */
export function applyCardEffect(
  state: GameState,
  definition: CardDefinition,
  random: RandomSource,
): Result {
  const { effect } = definition;
  const handler = CARD_EFFECTS[effect.kind] as CardEffectHandler<typeof effect>;
  return handler(state, effect, definition.id, random);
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
  const candidates = board.cards.filter((card) => card.weight > 0);
  const total = candidates.reduce((sum, card) => sum + card.weight, 0);
  if (total <= 0) return { held: null, rngState };
  const drawn = random.next(rngState);
  let rest = drawn.value * total;
  // 端数の誤差でどれにも当たらなかったときは、最後の候補にする。
  let chosen = candidates[candidates.length - 1]!;
  for (const card of candidates) {
    if (rest < card.weight) {
      chosen = card;
      break;
    }
    rest -= card.weight;
  }
  if (!chosen.uses) return { held: { card: chosen.id, remainingUses: 1 }, rngState: drawn.state };
  const { min, max } = chosen.uses;
  const uses = random.next(drawn.state);
  return {
    held: { card: chosen.id, remainingUses: min + Math.floor(uses.value * (max - min + 1)) },
    rngState: uses.state,
  };
}
