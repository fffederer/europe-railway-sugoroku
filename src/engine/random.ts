/**
 * 乱数源。状態を受け取り、0以上1未満の値と次の状態を返す純粋な関数。
 * 状態はゲーム状態に含めて保存するので、再開しても続きが再現できる。
 */
export type RandomSource = {
  next(state: number): { value: number; state: number };
};

/** 実際のゲームで使う乱数源(mulberry32)。 */
export const mulberry32: RandomSource = {
  next(state) {
    const s = (state + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return { value, state: s };
  },
};
