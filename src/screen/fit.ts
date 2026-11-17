/** PC と同じ画面構成(地図、上下の窓、右の欄)が収まる、いちばん小さい画面の大きさ。 */
const DESIGN = { width: 1280, height: 600 };

export type Fit = {
  /** 画面を縮小する倍率。1 なら縮小しない。 */
  scale: number;
  /** 縮小する前の画面の大きさ。scale 倍すると、表示領域をちょうど埋める。 */
  width: number;
  height: number;
};

/**
 * 表示領域 viewport に、PC と同じ画面構成が収まるように、画面を縮小する倍率と大きさを決める。
 * スマホの横向きの画面では、画面の全体を同じ比率で縮小して使う。
 */
export function fitScreen(viewport: { width: number; height: number }): Fit {
  if (viewport.width <= 0 || viewport.height <= 0) return { scale: 1, ...viewport };
  const scale = Math.min(1, viewport.width / DESIGN.width, viewport.height / DESIGN.height);
  return { scale, width: viewport.width / scale, height: viewport.height / scale };
}
