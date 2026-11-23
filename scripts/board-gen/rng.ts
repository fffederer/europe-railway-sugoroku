/** 0以上1未満の乱数を返す関数。同じ種からは、同じ並びが出る。 */
export type Rng = () => number;

/** 種を固定した乱数(mulberry32)。盤面の生成を、同じ入力と種から同じ結果にするために使う。 */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 重みに比例した確率で、選択肢の番号を1つ選ぶ。重みがすべて0なら undefined。 */
export function pickWeighted(rng: Rng, weights: readonly number[]): number | undefined {
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (total <= 0) return undefined;
  let r = rng() * total;
  let last = 0;
  for (let i = 0; i < weights.length; i++) {
    if (weights[i]! <= 0) continue;
    last = i;
    r -= weights[i]!;
    if (r < 0) return i;
  }
  return last;
}

/** 配列から1つを同じ確率で選ぶ。 */
export function pickOne<T>(rng: Rng, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)]!;
}
