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

/** 休みの月数の範囲。使うたびに、この中から抽選する。 */
const REST_MONTHS = { min: 3, max: 5 };

/** チャーター機カードで着くマスの、目的地からのマス数の上限。 */
const CHARTER_RANGE = 3;

/** 徐行の月数と、その間のサイコロの目の上限。 */
const SLOW = { months: 3, maxFace: 3 };

/**
 * 遠距離移動・妨害・お金のカード。
 * 夜行列車・一斉夜行・チャーター機・信号故障・全線運休・妖精おまかせ・債務免除は、カード売り場には置かず、
 * カードマスで低い確率で出る。
 * 5か月の休みは非常に強いので、信号故障カードと全線運休カードの出やすさは、特に低く保つ。
 */
const specials: CardDefinition[] = [
  {
    id: 'night-train',
    name: '夜行列車カード',
    description: 'どこかの駅へ、ランダムに移動する。着いた駅に止まる。',
    effect: { kind: 'warp', target: 'self' },
    weight: 1.5,
  },
  {
    id: 'night-train-all',
    name: '一斉夜行カード',
    description: '全社長が、それぞれ、どこかの駅へランダムに移動する。',
    effect: { kind: 'warp', target: 'all' },
    weight: 1,
  },
  {
    id: 'charter',
    name: 'チャーター機カード',
    description: `目的地から${CHARTER_RANGE}マス以内のどこかのマスへ、ランダムに移動する。着いたマスに止まる。`,
    effect: { kind: 'charter', range: CHARTER_RANGE },
    weight: 1,
  },
  {
    id: 'signal-failure',
    name: '信号故障カード',
    description: `選んだ社長1人を、${REST_MONTHS.min}〜${REST_MONTHS.max}か月休みにする。`,
    effect: { kind: 'rest', target: 'one', months: REST_MONTHS },
    weight: 1,
  },
  {
    id: 'suspension',
    name: '全線運休カード',
    description: `自分以外の全社長を、同じ月数だけ、${REST_MONTHS.min}〜${REST_MONTHS.max}か月休みにする。`,
    effect: { kind: 'rest', target: 'others', months: REST_MONTHS },
    weight: 0.5,
  },
  {
    id: 'slow',
    name: '徐行カード',
    description: `選んだ社長1人のサイコロの目を、${SLOW.months}か月の間、最大${SLOW.maxFace}にする。`,
    effect: { kind: 'slow', ...SLOW },
    weight: 3,
  },
  {
    id: 'blow',
    name: 'ふっとばしカード',
    description: '選んだ社長1人を、どこかの駅へランダムに移動させる。',
    effect: { kind: 'warp', target: 'one' },
    weight: 3,
  },
  {
    id: 'blow-all',
    name: '一斉ふっとばしカード',
    description: '自分以外の全社長を、それぞれ、どこかの駅へランダムに移動させる。',
    effect: { kind: 'warp', target: 'others' },
    weight: 2,
  },
  {
    id: 'fairy',
    name: '妖精おまかせカード',
    description: '自分に付いているコボルトを、選んだ社長1人に移す。コボルトが付いていないときは使えない。',
    effect: { kind: 'passKobold' },
    weight: 1,
  },
  {
    id: 'debt-relief',
    name: '債務免除カード',
    description: '自分の借金を帳消しにする。借金がないときは使えない。',
    effect: { kind: 'clearDebt' },
    weight: 1,
  },
];

export const BUNDLED_CARDS: CardDefinition[] = [...tickets, ...passes, ...fixedSteps, ...specials];
