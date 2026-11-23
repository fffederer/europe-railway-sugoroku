/**
 * 地図の表示位置と倍率。
 * x, y は表示の中心に来る地図上の点、zoom は倍率。
 * 長さの単位は、地図を描く座標(SVG の viewBox)のもの。
 */
export type Camera = { x: number; y: number; zoom: number };

export type Offset = { x: number; y: number };

/** 表示の中心を動かせる範囲。 */
export type Bounds = { minX: number; minY: number; maxX: number; maxY: number };

/** 縮小の下限。盤面の全体(地図を描く大きさ)が表示に収まる倍率。 */
export const MIN_ZOOM = 0.3;
export const MAX_ZOOM = 3;

/** 倍率の上下限。 */
export type ZoomLimits = { min: number; max: number };

/** 長方形の大きさ(地図を描く大きさや、表示の大きさ)。 */
export type Size = { width: number; height: number };

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

const within = (camera: Camera, bounds: Bounds): Camera => ({
  x: clamp(camera.x, bounds.minX, bounds.maxX),
  y: clamp(camera.y, bounds.minY, bounds.maxY),
  zoom: camera.zoom,
});

/** 地図上の点 point を表示の中心にする。倍率は変えない。 */
export function centeredOn(camera: Camera, point: Offset): Camera {
  return { x: point.x, y: point.y, zoom: camera.zoom };
}

/** 指で引いた分 drag だけ、地図を指についてくるように動かす。 */
export function panned(camera: Camera, drag: Offset, bounds: Bounds): Camera {
  return within(
    { x: camera.x - drag.x / camera.zoom, y: camera.y - drag.y / camera.zoom, zoom: camera.zoom },
    bounds,
  );
}

/**
 * 倍率を factor 倍にする。at は表示の中心から見た指の位置で、その下の地図上の点は動かない。
 */
export function zoomedAt(
  camera: Camera,
  at: Offset,
  factor: number,
  bounds: Bounds,
  limits: ZoomLimits = { min: MIN_ZOOM, max: MAX_ZOOM },
): Camera {
  const zoom = clamp(camera.zoom * factor, limits.min, limits.max);
  if (zoom === camera.zoom) return camera;
  // 指の下の地図上の点。
  const anchor = { x: camera.x + at.x / camera.zoom, y: camera.y + at.y / camera.zoom };
  return within({ x: anchor.x - at.x / zoom, y: anchor.y - at.y / zoom, zoom }, bounds);
}

/** 地図の全体を動かす層に付ける、CSS の transform。view は表示の大きさ。 */
export function cameraTransform(camera: Camera, view: { width: number; height: number }): string {
  const x = view.width / 2 - camera.x * camera.zoom;
  const y = view.height / 2 - camera.y * camera.zoom;
  return `translate(${x}px, ${y}px) scale(${camera.zoom})`;
}

/** 地図の全体(大きさ map)が表示(大きさ view)に収まる倍率。 */
export function wholeZoom(map: Size, view: Size): number {
  return Math.min(view.width / map.width, view.height / map.height);
}

/** 全体図: 倍率が overviewZoom より小さいときの、簡略な表示。 */
export function isOverview(camera: Camera, overviewZoom: number): boolean {
  return camera.zoom < overviewZoom;
}

/**
 * 「全体」ボタンの状態。shown はいまの表示位置と倍率、saved は「全体」を押す前の表示位置と倍率(押していなければ null)。
 */
export type OverviewToggle = { shown: Camera; saved: Camera | null };

/**
 * 「全体」ボタンを押したあとの状態。全体図を「全体」で出しているなら、押す前の倍率と位置に戻す。
 * そうでなければ(押していないか、押したあとに指で拡大して全体図でなくなったなら)、いまの倍率と位置を覚えて、
 * 盤面の全体が入る倍率で盤面の中心を見せる。
 */
export function toggledOverview(
  { shown, saved }: OverviewToggle,
  map: Size,
  view: Size,
  overviewZoom: number,
): OverviewToggle {
  const whole = wholeZoom(map, view);
  // 小さな盤面では、全体が入る倍率でも全体図にならないので、全体が入る倍率まで縮小していることでも見分ける。
  if (saved && (isOverview(shown, overviewZoom) || shown.zoom <= whole)) return { shown: saved, saved: null };
  return { shown: { x: map.width / 2, y: map.height / 2, zoom: whole }, saved: shown };
}
