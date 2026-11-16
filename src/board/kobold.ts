import { MAN, type KoboldSettings } from './types';

/**
 * 同梱のコボルトの悪さ。効果の処理は、エンジンの悪さの表(engine/kobold.ts)にある。
 * weight(出やすさ)と、持ち出す割合・拾ってくる金額の候補は、遊びながら調整する数値。
 * いま起こせない悪さ(物件がない、所持金がない、手札がない)は抽選から外れ、残りの中で割合が決まる。
 */
export const BUNDLED_KOBOLD: KoboldSettings = {
  mischiefs: [
    // 所有物件を1件、定価の半額で売る。
    { effect: { kind: 'sellProperty' }, weight: 3 },
    // 所持金の一部(%)を持ち出す。
    { effect: { kind: 'takeMoney', percents: [10, 20, 30] }, weight: 4 },
    // 手札を1枚捨てる。
    { effect: { kind: 'discardCard' }, weight: 3 },
    // 何もしない。
    { effect: { kind: 'nothing' }, weight: 4 },
    // たまに、少額(万円で書く)を拾ってくる。
    { effect: { kind: 'findMoney', amounts: [100 * MAN, 200 * MAN, 300 * MAN] }, weight: 2 },
  ],
};
