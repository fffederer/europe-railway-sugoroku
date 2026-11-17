import { describe, expect, it } from 'vitest';
import { MAX_ZOOM, MIN_ZOOM, cameraTransform, centeredOn, panned, zoomedAt, type Camera } from './camera';

const BOUNDS = { minX: 0, minY: 0, maxX: 1000, maxY: 760 };
const VIEW = { width: 1000, height: 760 };

describe('地図の表示位置と倍率', () => {
  it('中心にした点が、表示の中心に来る', () => {
    const camera = centeredOn({ x: 0, y: 0, zoom: 1 }, { x: 300, y: 200 });
    expect(cameraTransform(camera, VIEW)).toBe('translate(200px, 180px) scale(1)');
  });

  it('中心を変えても、倍率は変わらない', () => {
    expect(centeredOn({ x: 0, y: 0, zoom: 2 }, { x: 300, y: 200 })).toEqual({ x: 300, y: 200, zoom: 2 });
  });

  it('拡大しているときも、中心にした点が表示の中心に来る', () => {
    // 2倍では、地図上の (300, 200) は (600, 400) に描かれるので、(500, 380) へ寄せる。
    expect(cameraTransform({ x: 300, y: 200, zoom: 2 }, VIEW)).toBe('translate(-100px, -20px) scale(2)');
  });

  it('指で右下へ引くと、地図が指についてくる(中心は左上へ移る)', () => {
    const camera: Camera = { x: 500, y: 380, zoom: 1 };
    expect(panned(camera, { x: 100, y: 50 }, BOUNDS)).toEqual({ x: 400, y: 330, zoom: 1 });
  });

  it('拡大しているときは、同じ指の動きで動く地図上の距離が短くなる', () => {
    const camera: Camera = { x: 500, y: 380, zoom: 2 };
    expect(panned(camera, { x: 100, y: 50 }, BOUNDS)).toEqual({ x: 450, y: 355, zoom: 2 });
  });

  it('盤面の外までは動かせない', () => {
    const camera: Camera = { x: 50, y: 700, zoom: 1 };
    expect(panned(camera, { x: 400, y: -400 }, BOUNDS)).toEqual({ x: 0, y: 760, zoom: 1 });
  });

  it('表示の中心で拡大すると、中心は変わらず倍率だけが上がる', () => {
    const camera: Camera = { x: 500, y: 380, zoom: 1 };
    expect(zoomedAt(camera, { x: 0, y: 0 }, 2, BOUNDS)).toEqual({ x: 500, y: 380, zoom: 2 });
  });

  it('指の下の点は、拡大しても指の下にとどまる', () => {
    // 表示の中心から右へ 200 の位置(地図上の x=700)で2倍にする。
    // 拡大後も x=700 が中心から右へ 200 に見えるには、中心は 700 - 200 / 2 = 600。
    const camera: Camera = { x: 500, y: 380, zoom: 1 };
    expect(zoomedAt(camera, { x: 200, y: 0 }, 2, BOUNDS)).toEqual({ x: 600, y: 380, zoom: 2 });
  });

  it('決めた倍率より大きくも小さくもならない', () => {
    const camera: Camera = { x: 500, y: 380, zoom: 1 };
    expect(zoomedAt(camera, { x: 0, y: 0 }, 100, BOUNDS).zoom).toBe(MAX_ZOOM);
    expect(zoomedAt(camera, { x: 0, y: 0 }, 0.01, BOUNDS).zoom).toBe(MIN_ZOOM);
  });

  it('倍率の限界では、指の下で拡大しようとしても地図が動かない', () => {
    const camera: Camera = { x: 500, y: 380, zoom: MAX_ZOOM };
    expect(zoomedAt(camera, { x: 200, y: 100 }, 2, BOUNDS)).toEqual(camera);
  });
});
