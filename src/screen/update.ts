/**
 * 新しい版への更新をいつ行うかを決める。
 * 更新は画面を読み込み直すので、ゲームの途中では行わず、開始画面か設定画面にいるときに行う。
 */
export type Updater = {
  /** 新しい版の読み込みが終わり、更新できるようになった。 */
  ready(): void;
  /** ゲームを遊んでいる間かどうかを知らせる(開始画面か設定画面にいるなら false)。 */
  setPlaying(playing: boolean): void;
};

/** apply は、新しい版に切り替えて画面を読み込み直す。 */
export function createUpdater(apply: () => void): Updater {
  let waiting = false;
  let playing = false;
  let applied = false;
  const applyIfPossible = (): void => {
    if (!waiting || playing || applied) return;
    applied = true;
    apply();
  };
  return {
    ready() {
      waiting = true;
      applyIfPossible();
    },
    setPlaying(next) {
      playing = next;
      applyIfPossible();
    },
  };
}
