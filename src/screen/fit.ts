/**
 * 画面構成が収まる、いちばん小さい画面の大きさ。
 * 横長の画面では PC と同じ画面構成(地図、上下の窓、右の欄)を使い、
 * 縦長の画面では、右の欄を地図の下に積んだ縦長の画面構成を使う(切り替えは style.css の orientation で行う)。
 */
const LANDSCAPE = { width: 1280, height: 600 };
const PORTRAIT = { width: 600, height: 900 };

export type Fit = {
  /** 画面を縮小する倍率。1 なら縮小しない。 */
  scale: number;
  /** 縮小する前の画面の大きさ。scale 倍すると、表示領域をちょうど埋める。 */
  width: number;
  height: number;
};

/**
 * 表示領域 viewport に画面構成が収まるように、画面を縮小する倍率と大きさを決める。
 * スマホの画面では、画面の全体を同じ比率で縮小して使う。
 */
export function fitScreen(viewport: { width: number; height: number }): Fit {
  if (viewport.width <= 0 || viewport.height <= 0) return { scale: 1, ...viewport };
  // CSS の orientation: portrait と同じく、高さが幅以上なら縦長とみなす。
  const design = viewport.height >= viewport.width ? PORTRAIT : LANDSCAPE;
  const scale = Math.min(1, viewport.width / design.width, viewport.height / design.height);
  return { scale, width: viewport.width / scale, height: viewport.height / scale };
}
