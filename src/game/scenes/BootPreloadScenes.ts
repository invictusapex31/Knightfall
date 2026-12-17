import Phaser from 'phaser';
import { AUDIO_ASSETS, IMAGE_ASSETS, SPRITESHEET_ASSETS } from '../config/assets';
import {
  COIN_SPRITE_DATA,
  KNIGHT_SPRITE_DATA,
  SLIME_SPRITE_DATA,
} from '../config/spriteData';
import { BUS_EVENTS, gameBus } from '../systems/GameEvents';
import { audioManager } from '../systems/AudioManager';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    this.scene.start('PreloadScene');
  }
}

export class PreloadScene extends Phaser.Scene {
  private failedFiles: string[] = [];

  constructor() {
    super('PreloadScene');
  }

  preload(): void {
    this.failedFiles = [];

    const barW = 180;
    const barH = 12;
    const cx = this.cameras.main.centerX;
    const cy = this.cameras.main.centerY;

    this.add.rectangle(cx, cy, 480, 270, 0x0b0d14);
    this.add.rectangle(cx, cy + 16, barW + 4, barH + 4, 0x1e293b).setStrokeStyle(2, 0x475569);
    const fill = this.add.rectangle(cx - barW / 2, cy + 16, 2, barH, 0xfbbf24).setOrigin(0, 0.5);
    const label = this.add
      .text(cx, cy - 10, 'LOADING KINGDOM ASSETS...', {
        fontFamily: '"PixelOperator8", "Courier New", monospace',
        fontSize: '8px',
        color: '#e2e8f0',
      })
      .setOrigin(0.5);

    this.load.on('progress', (val: number) => {
      fill.width = Math.max(2, Math.round(barW * val));
      gameBus.emit(BUS_EVENTS.LOAD_PROGRESS, val);
    });

    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      const entry = `${file.key} (${file.url})`;
      this.failedFiles.push(entry);
    });

    for (const sheet of SPRITESHEET_ASSETS) {
      this.load.spritesheet(sheet.key, sheet.url, {
        frameWidth: sheet.frameWidth,
        frameHeight: sheet.frameHeight,
      });
    }

    for (const img of IMAGE_ASSETS) {
      this.load.image(img.key, img.url);
    }

    for (const audio of AUDIO_ASSETS) {
      this.load.audio(audio.key, audio.url);
    }

    this.load.once('complete', () => {
      label.setText('READY');
    });
  }

  create(): void {
    // Validate that every required spritesheet and image actually loaded into texture cache
    for (const sheet of SPRITESHEET_ASSETS) {
      if (!this.textures.exists(sheet.key)) {
        this.failedFiles.push(`${sheet.key} (${sheet.url})`);
      }
    }
    for (const img of IMAGE_ASSETS) {
      if (!this.textures.exists(img.key)) {
        this.failedFiles.push(`${img.key} (${img.url})`);
      }
    }

    if (this.failedFiles.length > 0) {
      const unique = Array.from(new Set(this.failedFiles));
      gameBus.emit(BUS_EVENTS.ASSET_ERROR, unique);
      return;
    }

    this.registerAnimations();
    audioManager.attach(this.sound);
    gameBus.emit(BUS_EVENTS.LOAD_COMPLETE);
    this.scene.start('MenuScene');
  }

  private registerAnimations(): void {
    const createAnim = (
      key: string,
      sheet: string,
      frames: readonly number[],
      frameRate: number,
      repeat: number
    ) => {
      if (this.anims.exists(key)) return;
      this.anims.create({
        key,
        frames: this.anims.generateFrameNumbers(sheet, { frames: [...frames] }),
        frameRate,
        repeat,
      });
    };

    // Knight animations (label frames & empty cells strictly excluded)
    createAnim('knight_idle', 'knight', KNIGHT_SPRITE_DATA.animations.idle.frames, 8, -1);
    createAnim('knight_run', 'knight', KNIGHT_SPRITE_DATA.animations.run.frames, 14, -1);
    createAnim('knight_jump', 'knight', KNIGHT_SPRITE_DATA.animations.jump.frames, 1, 0);
    createAnim('knight_fall', 'knight', KNIGHT_SPRITE_DATA.animations.fall.frames, 1, 0);
    createAnim('knight_roll', 'knight', KNIGHT_SPRITE_DATA.animations.roll.frames, 18, 0);
    createAnim('knight_hit', 'knight', KNIGHT_SPRITE_DATA.animations.hit.frames, 14, 0);
    createAnim('knight_death', 'knight', KNIGHT_SPRITE_DATA.animations.death.frames, 8, 0);

    // Coin animation
    createAnim('coin_spin', 'coin', COIN_SPRITE_DATA.frames, COIN_SPRITE_DATA.frameRate, -1);

    // Green & Purple Slime animations
    for (const key of ['slime_green', 'slime_purple'] as const) {
      createAnim(`${key}_idle`, key, SLIME_SPRITE_DATA.animations.idle.frames, 7, -1);
      createAnim(`${key}_move`, key, SLIME_SPRITE_DATA.animations.move.frames, 9, -1);
      createAnim(`${key}_lunge`, key, SLIME_SPRITE_DATA.animations.lunge.frames, 11, 0);
      createAnim(`${key}_hurt`, key, SLIME_SPRITE_DATA.animations.hurt.frames, 16, 0);
      createAnim(`${key}_death`, key, SLIME_SPRITE_DATA.animations.death.frames, 12, 0);
      createAnim(`${key}_emerge`, key, SLIME_SPRITE_DATA.animations.emerge.frames, 10, 0);
    }
  }
}
