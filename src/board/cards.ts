import { MAN, type CardDefinition } from './types';

/**
 * 同梱のカードの定義。効果の処理は、エンジンの効果の表(engine/cards.ts)にある。
 * weight(カードマスでの出やすさ)、定期券の使える回数、price(カード売り場での1年目の価格)は、
 * 遊びながら調整する数値。価格は万円で書く。
 */

/** 列車の種別。きっぷと定期券に、同じ4種がある。ticketPrice・passPrice は、売り場での価格(万円)。 */
const TRAINS = [
  { id: 'rapid', name: '快速', dice: 2, ticketWeight: 14, passWeight: 4, ticketPrice: 400, passPrice: 8000 },
  { id: 'express', name: '特急', dice: 3, ticketWeight: 10, passWeight: 3, ticketPrice: 4000, passPrice: 30_000 },
  { id: 'high-speed', name: '高速鉄道', dice: 4, ticketWeight: 6, passWeight: 2, ticketPrice: 7000, passPrice: 50_000 },
  {
    id: 'transcontinental',
    name: '大陸横断急行',
    dice: 5,
    ticketWeight: 3,
    passWeight: 1,
    ticketPrice: 20_000,
    passPrice: 100_000,
  },
] as const;

/** 定期券の使える回数の範囲。入手するたびに、この中から抽選する。 */
const PASS_USES = { min: 5, max: 7 };

/** マスきっぷの歩数。 */
const FIXED_STEPS = [1, 2, 3, 4, 5, 6] as const;
const FIXED_STEPS_WEIGHT = 6;
/** マスきっぷの、売り場での価格(万円)。 */
const FIXED_STEPS_PRICE = 5000;

const tickets: CardDefinition[] = TRAINS.map(({ id, name, dice, ticketWeight, ticketPrice }) => ({
  id: `ticket-${id}`,
  name: `${name}きっぷ`,
  description: `サイコロを${dice}個振って、合計の数だけ進む。1回使うとなくなる。`,
  effect: { kind: 'dice', dice },
  weight: ticketWeight,
  price: ticketPrice * MAN,
}));

const passes: CardDefinition[] = TRAINS.map(({ id, name, dice, passWeight, passPrice }) => ({
  id: `pass-${id}`,
  name: `${name}定期券`,
  description: `サイコロを${dice}個振って、合計の数だけ進む。何回か使えるが、あと何回使えるかは分からない。`,
  effect: { kind: 'dice', dice },
  uses: PASS_USES,
  weight: passWeight,
  price: passPrice * MAN,
}));

const fixedSteps: CardDefinition[] = FIXED_STEPS.map((steps) => ({
  id: `steps-${steps}`,
  name: `${steps}マスきっぷ`,
  description: `サイコロを振らずに、ちょうど${steps}マス進む。1回使うとなくなる。`,
  effect: { kind: 'steps', steps },
  weight: FIXED_STEPS_WEIGHT,
  price: FIXED_STEPS_PRICE * MAN,
}));

/** 休みの月数の範囲。使うたびに、この中から抽選する。 */
const REST_MONTHS = { min: 3, max: 5 };

/** チャーター機カードで着くマスの、目的地からのマス数の上限。 */
const CHARTER_RANGE = 3;

/** 徐行の月数と、その間のサイコロの目の上限。 */
const SLOW = { months: 3, maxFace: 3 };

/** 妖精おまかせカードが失敗する確率。 */
const FAIRY_FAIL_CHANCE = 1 / 8;

/** 割引カードの割引の割合(%)と買える件数、見本市カードの割引の割合(%)。 */
const DISCOUNT = { percentOff: 50, limit: 1 };
const FAIR_PERCENT_OFF = 20;

/**
 * 遠距離移動・妨害・お金・物件割引のカード。
 * チャーター機・信号故障・全線運休・徐行・債務免除は、カード売り場には置かず
 * (売り場での価格を付けない)、カードマスで低い確率で出る。
 * 5か月の休みは非常に強いので、信号故障カードと全線運休カードの出やすさは、特に低く保つ。
 */
const specials: CardDefinition[] = [
  {
    id: 'night-train',
    name: '夜行列車カード',
    description: 'どこかの駅へ、ランダムに移動する。着いた駅に止まる。',
    effect: { kind: 'warp', target: 'self' },
    weight: 1.5,
    price: 4000 * MAN,
  },
  {
    id: 'night-train-all',
    name: '一斉夜行カード',
    description: '全社長が、それぞれ、どこかの駅へランダムに移動する。',
    effect: { kind: 'warp', target: 'all' },
    weight: 1,
    price: 30_000 * MAN,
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
    price: 10_000 * MAN,
  },
  {
    id: 'blow-all',
    name: '一斉ふっとばしカード',
    description: '自分以外の全社長を、それぞれ、どこかの駅へランダムに移動させる。',
    effect: { kind: 'warp', target: 'others' },
    weight: 2,
    price: 60_000 * MAN,
  },
  {
    id: 'fairy',
    name: '妖精おまかせカード',
    description: `自分に付いているコボルトを、選んだ社長1人に移す。${Math.round(1 / FAIRY_FAIL_CHANCE)}回に1回くらい失敗する。コボルトが付いていないときは使えない。`,
    effect: { kind: 'passKobold', failChance: FAIRY_FAIL_CHANCE },
    weight: 1,
    price: 10_000 * MAN,
  },
  {
    id: 'debt-relief',
    name: '債務免除カード',
    description: '自分の借金を帳消しにする。借金がないときは使えない。',
    effect: { kind: 'clearDebt' },
    weight: 1,
  },
  {
    id: 'discount',
    name: '割引カード',
    description: `止まった駅の持ち主のいない物件を、${DISCOUNT.limit}件だけ半額で買える。駅に止まって物件を買うときに使う。`,
    effect: { kind: 'discount', ...DISCOUNT },
    weight: 3,
    price: 10_000 * MAN,
  },
  {
    id: 'fair',
    name: '見本市カード',
    description: `止まった駅の持ち主のいない物件を、何件でも${FAIR_PERCENT_OFF / 10}割引で買える。駅に止まって物件を買うときに使う。`,
    effect: { kind: 'discount', percentOff: FAIR_PERCENT_OFF },
    weight: 2,
    price: 5000 * MAN,
  },
];

export const BUNDLED_CARDS: CardDefinition[] = [...tickets, ...passes, ...fixedSteps, ...specials];
