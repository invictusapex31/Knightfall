import Phaser from 'phaser';
import { saveManager } from './SaveManager';
import { BUS_EVENTS, gameBus } from './GameEvents';

export type SfxKey =
  | 'sfx_coin'
  | 'sfx_explosion'
  | 'sfx_hurt'
  | 'sfx_jump'
  | 'sfx_power_up'
  | 'sfx_tap';

class AudioManagerClass {
  private soundManager: Phaser.Sound.BaseSoundManager | null = null;
  private music: Phaser.Sound.BaseSound | null = null;
  private unlocked = false;
  private pausedDuck = false;
  private pendingMusic = false;

  attach(soundManager: Phaser.Sound.BaseSoundManager): void {
    this.soundManager = soundManager;
    this.applyVolumes();
  }

  unlock(): void {
    if (this.unlocked) return;
    if (this.soundManager && 'context' in this.soundManager) {
      const ctx = (this.soundManager as Phaser.Sound.WebAudioSoundManager).context;
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    }
    this.unlocked = true;
    gameBus.emit(BUS_EVENTS.AUDIO_UNLOCKED);
    if (this.pendingMusic) {
      this.startMusic();
    }
  }

  isUnlocked(): boolean {
    return this.unlocked;
  }

  startMusic(): void {
    if (!this.soundManager) {
      this.pendingMusic = true;
      return;
    }
    if (!this.unlocked) {
      this.pendingMusic = true;
      return;
    }
    if (!this.soundManager.game.cache.audio.exists('bgm_adventure')) {
      return;
    }
    if (this.music && this.music.isPlaying) {
      this.applyVolumes();
      return;
    }
    if (this.music) {
      this.music.destroy();
    }
    const { musicVolume, muted } = saveManager.getSettings();
    const vol = muted ? 0 : musicVolume * (this.pausedDuck ? 0.3 : 1);
    this.music = this.soundManager.add('bgm_adventure', {
      loop: true,
      volume: vol,
    });
    this.music.play();
    this.pendingMusic = false;
  }

  setPausedDuck(paused: boolean): void {
    this.pausedDuck = paused;
    this.applyVolumes();
  }

  applyVolumes(): void {
    const { musicVolume, muted } = saveManager.getSettings();
    if (this.music && 'setVolume' in this.music) {
      const target = muted ? 0 : musicVolume * (this.pausedDuck ? 0.28 : 1);
      (this.music as Phaser.Sound.WebAudioSound).setVolume(target);
    }
  }

  playSfx(key: SfxKey, opts?: { volume?: number; detune?: number; rate?: number }): void {
    if (!this.soundManager) return;
    const { sfxVolume, muted } = saveManager.getSettings();
    if (muted || sfxVolume <= 0.001) return;
    if (!this.soundManager.game.cache.audio.exists(key)) return;

    // Slight ±5% pitch variation to prevent repetitive ear fatigue
    const randomDetune = opts?.detune ?? (Math.random() * 100 - 50);
    const vol = Math.min(1, sfxVolume * (opts?.volume ?? 0.85));

    try {
      this.soundManager.play(key, {
        volume: vol,
        detune: randomDetune,
        rate: opts?.rate ?? 1,
      });
    } catch {
      // Safe guard if audio context isn't unlocked yet
    }
  }

  playUiTap(): void {
    this.unlock();
    this.playSfx('sfx_tap', { volume: 0.65, detune: 0 });
  }
}

export const audioManager = new AudioManagerClass();
