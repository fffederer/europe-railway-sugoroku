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
export function zoomedAt(camera: Camera, at: Offset, factor: number, bounds: Bounds): Camera {
  const zoom = clamp(camera.zoom * factor, MIN_ZOOM, MAX_ZOOM);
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
