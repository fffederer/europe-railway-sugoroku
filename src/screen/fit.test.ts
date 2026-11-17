import { describe, expect, it } from 'vitest';
import { fitScreen } from './fit';

describe('画面を表示領域に合わせて縮小する', () => {
  it('PC の広い画面では、縮小せずに表示領域の全体を使う', () => {
    expect(fitScreen({ width: 1920, height: 1080 })).toEqual({ scale: 1, width: 1920, height: 1080 });
  });

  it('スマホの横向きの画面では、PC と同じ画面構成が収まるまで縮小する', () => {
    // 高さ 390 に、画面構成に必要な高さ 600 を収めるので、0.65倍。
    const fit = fitScreen({ width: 844, height: 390 });
    expect(fit.scale).toBeCloseTo(0.65);
    expect(fit.height).toBeCloseTo(600);
  });

  it('縮小した画面は、表示領域をちょうど埋める', () => {
    const fit = fitScreen({ width: 844, height: 390 });
    expect(fit.width * fit.scale).toBeCloseTo(844);
    expect(fit.height * fit.scale).toBeCloseTo(390);
  });

  it('幅のほうが足りない画面では、幅に合わせて縮小する', () => {
    const fit = fitScreen({ width: 640, height: 600 });
    expect(fit.scale).toBeCloseTo(0.5);
    expect(fit.width).toBeCloseTo(1280);
  });

  it('スマホの縦向きの画面では、地図の下に右の欄を積んだ縦長の画面構成が収まるまで縮小する', () => {
    // 幅 390 に、縦長の画面構成に必要な幅 600 を収めるので、0.65倍(横向きと同じ文字の大きさ)。
    const fit = fitScreen({ width: 390, height: 844 });
    expect(fit.scale).toBeCloseTo(0.65);
    expect(fit.width).toBeCloseTo(600);
    expect(fit.height * fit.scale).toBeCloseTo(844);
  });

  it('縦長の広い画面(タブレットの縦向きなど)では、縮小しない', () => {
    expect(fitScreen({ width: 820, height: 1180 })).toEqual({ scale: 1, width: 820, height: 1180 });
  });

  it('表示領域の大きさがまだ分からないときは、縮小しない', () => {
    expect(fitScreen({ width: 0, height: 0 })).toEqual({ scale: 1, width: 0, height: 0 });
  });
});
