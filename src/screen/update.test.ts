import { describe, expect, it } from 'vitest';
import { createUpdater } from './update';

describe('新しい版への更新', () => {
  const setup = () => {
    let applied = 0;
    const updater = createUpdater(() => {
      applied += 1;
    });
    return { updater, applied: () => applied };
  };

  it('ゲームを始める前に新しい版が届いたら、すぐに更新する', () => {
    const { updater, applied } = setup();
    updater.ready();
    expect(applied()).toBe(1);
  });

  it('新しい版が届いていなければ、更新しない', () => {
    const { updater, applied } = setup();
    updater.setPlaying(true);
    updater.setPlaying(false);
    expect(applied()).toBe(0);
  });

  it('ゲームの途中で新しい版が届いても、遊んでいる間は更新しない', () => {
    const { updater, applied } = setup();
    updater.setPlaying(true);
    updater.ready();
    expect(applied()).toBe(0);
  });

  it('ゲームの途中で届いた新しい版には、設定画面へ戻ったときに更新する', () => {
    const { updater, applied } = setup();
    updater.setPlaying(true);
    updater.ready();
    updater.setPlaying(false);
    expect(applied()).toBe(1);
  });

  it('更新は1度だけ行う', () => {
    const { updater, applied } = setup();
    updater.ready();
    updater.ready();
    updater.setPlaying(true);
    updater.setPlaying(false);
    expect(applied()).toBe(1);
  });
});
