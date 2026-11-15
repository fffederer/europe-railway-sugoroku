import type { CardDefinition } from './types';

/**
 * 同梱のカードの定義。効果の処理は、エンジンの効果の表(engine/cards.ts)にある。
 * weight(カードマスでの出やすさ)と定期券の使える回数は、遊びながら調整する数値。
 */

/** 列車の種別。きっぷと定期券に、同じ4種がある。 */
const TRAINS = [
  { id: 'rapid', name: '快速', dice: 2, ticketWeight: 14, passWeight: 4 },
  { id: 'express', name: '特急', dice: 3, ticketWeight: 10, passWeight: 3 },
  { id: 'high-speed', name: '高速鉄道', dice: 4, ticketWeight: 6, passWeight: 2 },
  { id: 'transcontinental', name: '大陸横断急行', dice: 5, ticketWeight: 3, passWeight: 1 },
] as const;

/** 定期券の使える回数の範囲。入手するたびに、この中から抽選する。 */
const PASS_USES = { min: 5, max: 7 };

/** マスきっぷの歩数。 */
const FIXED_STEPS = [1, 2, 3, 4, 5, 6] as const;
const FIXED_STEPS_WEIGHT = 6;

const tickets: CardDefinition[] = TRAINS.map(({ id, name, dice, ticketWeight }) => ({
  id: `ticket-${id}`,
  name: `${name}きっぷ`,
  description: `サイコロを${dice}個振って、合計の数だけ進む。1回使うとなくなる。`,
  effect: { kind: 'dice', dice },
  weight: ticketWeight,
}));

const passes: CardDefinition[] = TRAINS.map(({ id, name, dice, passWeight }) => ({
  id: `pass-${id}`,
  name: `${name}定期券`,
  description: `サイコロを${dice}個振って、合計の数だけ進む。何回か使えるが、あと何回使えるかは分からない。`,
  effect: { kind: 'dice', dice },
  uses: PASS_USES,
  weight: passWeight,
}));

const fixedSteps: CardDefinition[] = FIXED_STEPS.map((steps) => ({
  id: `steps-${steps}`,
  name: `${steps}マスきっぷ`,
  description: `サイコロを振らずに、ちょうど${steps}マス進む。1回使うとなくなる。`,
  effect: { kind: 'steps', steps },
  weight: FIXED_STEPS_WEIGHT,
}));

export const BUNDLED_CARDS: CardDefinition[] = [...tickets, ...passes, ...fixedSteps];
