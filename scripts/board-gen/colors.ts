import { COLOR_KEYS, type ColorKey } from '../../src/board/design-metrics';
import { pickOne, pickWeighted, type Rng } from './rng';

/** 色マスの割合の目標(設計ルール4-1): 青25%・赤35%・黄40%。 */
export const COLOR_TARGET: Record<ColorKey, number> = { plus: 0.25, minus: 0.35, card: 0.4 };

/** 同じ色が続く確率(設計ルール4-2 の 50〜65% の真ん中)。違う色に移るときは、残りの2色に割合どおりに分ける。 */
const SAME_COLOR = 0.575;

/**
 * 区間の色マスの数ごとの、1色・2色・3色にする割合(設計ルール4-3 の表の範囲の真ん中。足して1にならない分は比で分ける)。
 * 色マス3個の区間は3色にしない。
 */
function colorCountWeights(n: number): [number, number, number] {
  if (n <= 1) return [1, 0, 0];
  if (n === 2) return [62.5, 37.5, 0];
  if (n === 3) return [45, 55, 0];
  if (n === 4) return [42.5, 37.5, 17.5];
  if (n <= 6) return [35, 42.5, 25];
  return [0, 47.5, 50];
}

/** 決めた色の数になるまで、遷移確率で並べ直す回数の上限。 */
const MAX_TRIES = 500;

const colorWeights = (colors: readonly ColorKey[]) => colors.map((c) => COLOR_TARGET[c]);

/** 色の遷移確率(4-2)に従って、n 個の色を並べる。 */
function chain(n: number, rng: Rng): ColorKey[] {
  const colors: ColorKey[] = [COLOR_KEYS[pickWeighted(rng, colorWeights(COLOR_KEYS))!]!];
  while (colors.length < n) {
    const last = colors[colors.length - 1]!;
    if (rng() < SAME_COLOR) colors.push(last);
    else {
      const others = COLOR_KEYS.filter((c) => c !== last);
      colors.push(others[pickWeighted(rng, colorWeights(others))!]!);
    }
  }
  return colors;
}

/** 色の数がちょうど k の、n 個の色の並び(4-6 の手順2)。やり直しても出なければ、区切りで色を変えて作る。 */
function sectionOf(n: number, k: number, rng: Rng): ColorKey[] {
  if (k === 1) return Array<ColorKey>(n).fill(COLOR_KEYS[pickWeighted(rng, colorWeights(COLOR_KEYS))!]!);
  for (let t = 0; t < MAX_TRIES; t++) {
    const colors = chain(n, rng);
    if (new Set(colors).size === k) return colors;
  }
  return Array.from({ length: n }, (_, i) => COLOR_KEYS[Math.min(k - 1, Math.floor((i * k) / n))]!);
}

/**
 * 区間ごとの色マスの色を、設計ルール4-6 の手順で決める。lengths は区間ごとの色マスの数
 * (生成する盤面では、手で書いた分岐を除いて分岐が駅でしか起きないので、駅間ごとの色マスの数を渡す)。
 * 1. 区間ごとに、色マスの数に応じて1色・2色・3色のどれにするかを、4-3 の表の割合で決める。
 * 2. 1色の区間は1色で埋め、2色・3色の区間は、4-2 の遷移確率で並べて、決めた色の数になるまでやり直す。
 * 3. 色の割合が目標からずれていれば、2色の区間の中で色を入れ替えて合わせる。それでも合わなければ(設計ルールにない補い)、
 *    1色の区間を丸ごと別の1色にする。4-5 のほかの目標値(遷移・駅間ルートの色の数)は、ここでは合わせず、検査の報告に任せる。
 * fixed に色がある区間(手で書いた色)は、そのまま使い、3 でも変えない。
 */
export function colorSections(
  lengths: number[],
  rng: Rng,
  fixed: readonly (ColorKey[] | undefined)[] = [],
): ColorKey[][] {
  const sections = lengths.map((n, i) => {
    const given = fixed[i];
    if (given) return [...given];
    if (n === 0) return [];
    const k = pickWeighted(rng, colorCountWeights(n))! + 1;
    return sectionOf(n, k, rng);
  });
  balance(sections, lengths.map((_, i) => fixed[i] === undefined), rng);
  return sections;
}

/** 全体の色マスの数に対する、色ごとの目標の数(端数は大きい順に配る)。 */
function targetCounts(total: number): Record<ColorKey, number> {
  const exact = COLOR_KEYS.map((c) => total * COLOR_TARGET[c]);
  const counts = exact.map(Math.floor);
  const order = COLOR_KEYS.map((_, i) => i).sort((a, b) => exact[b]! - counts[b]! - (exact[a]! - counts[a]!));
  for (let r = total - counts.reduce((s, x) => s + x, 0), j = 0; r > 0; r--, j++) counts[order[j]!]!++;
  return { plus: counts[0]!, minus: counts[1]!, card: counts[2]! };
}

/**
 * 4-6 の手順3: 多すぎる色 over と少なすぎる色 under の2色でできた区間で、under の隣の over を under に変える。
 * 区間の色の数は変わらず、同じ色のまとまりも崩れにくい。直接変えられないときは、3つめの色を経由して2回で変える。
 */
function balance(sections: ColorKey[][], editable: boolean[], rng: Rng): void {
  const total = sections.reduce((s, c) => s + c.length, 0);
  const target = targetCounts(total);
  const counts = (): Record<ColorKey, number> => {
    const c = { plus: 0, minus: 0, card: 0 };
    for (const colors of sections) for (const x of colors) c[x]++;
    return c;
  };

  /** over を under に1つ変えられる所(区間の番号とマスの番号)。 */
  const movesOf = (over: ColorKey, under: ColorKey) => {
    const moves: [number, number][] = [];
    sections.forEach((colors, s) => {
      if (!editable[s]) return;
      const set = new Set(colors);
      if (set.size !== 2 || !set.has(over) || !set.has(under)) return;
      if (colors.filter((c) => c === over).length < 2) return;
      colors.forEach((c, i) => {
        if (c === over && (colors[i - 1] === under || colors[i + 1] === under)) moves.push([s, i]);
      });
    });
    return moves;
  };
  const apply = (over: ColorKey, under: ColorKey): boolean => {
    const moves = movesOf(over, under);
    if (moves.length === 0) return false;
    const [s, i] = pickOne(rng, moves);
    sections[s]![i] = under;
    return true;
  };

  for (let step = 0; step < total; step++) {
    const c = counts();
    const diff = (x: ColorKey) => c[x] - target[x];
    const overs = COLOR_KEYS.filter((x) => diff(x) > 0).sort((a, b) => diff(b) - diff(a));
    const unders = COLOR_KEYS.filter((x) => diff(x) < 0).sort((a, b) => diff(a) - diff(b));
    if (overs.length === 0 || unders.length === 0) return;
    let moved = false;
    for (const over of overs) {
      for (const under of unders) {
        if (apply(over, under)) {
          moved = true;
          break;
        }
        // 3つめの色 via を経由する: over → via、via → under。via の数は変わらない。
        const via = COLOR_KEYS.find((x) => x !== over && x !== under)!;
        if (movesOf(over, via).length > 0 && movesOf(via, under).length > 0) {
          apply(over, via);
          apply(via, under);
          moved = true;
          break;
        }
      }
      if (moved) break;
    }
    if (!moved && !recolorWhole(c)) return;
  }

  /**
   * 2色の区間で合わせられないとき(小さな盤面で2色の区間が少ないなど)は、1色の区間を丸ごと別の1色に変える。
   * 区間の色の数は変わらない。目標とのずれ(色ごとの差の絶対値の合計)が最も減るものを選び、減らなければ何もしない。
   */
  function recolorWhole(c: Record<ColorKey, number>): boolean {
    const error = (x: Record<ColorKey, number>) => COLOR_KEYS.reduce((s, k) => s + Math.abs(x[k] - target[k]), 0);
    const before = error(c);
    let best: { s: number; to: ColorKey; error: number } | undefined;
    sections.forEach((colors, s) => {
      if (!editable[s] || colors.length === 0 || new Set(colors).size !== 1) return;
      const from = colors[0]!;
      for (const to of COLOR_KEYS) {
        if (to === from) continue;
        const after = error({ ...c, [from]: c[from] - colors.length, [to]: c[to] + colors.length });
        if (after < before && (!best || after < best.error)) best = { s, to, error: after };
      }
    });
    if (!best) return false;
    sections[best.s] = sections[best.s]!.map(() => best!.to);
    return true;
  }
}
