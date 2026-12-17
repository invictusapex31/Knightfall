import Phaser from 'phaser';
import { FRUIT_SPRITE_DATA, PLATFORM_SPRITE_DATA } from '../config/spriteData';
import { TILES } from '../config/tileset';
import { audioManager } from '../systems/AudioManager';
import { spawnFloatingText, spawnPixelBurst } from '../systems/ParticleFX';

export function ensurePlatformTextures(scene: Phaser.Scene): void {
  const srcTex = scene.textures.get('platforms');
  const sourceImage = srcTex.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  if (!sourceImage) return;

  for (const [variant, data] of Object.entries(PLATFORM_SPRITE_DATA.variants)) {
    const smallKey = `plat_small_${variant}`;
    if (!scene.textures.exists(smallKey)) {
      const canvasTex = scene.textures.createCanvas(smallKey, data.smallRect.w, data.smallRect.h);
      if (canvasTex) {
        canvasTex.context.drawImage(
          sourceImage,
          data.smallRect.x,
          data.smallRect.y,
          data.smallRect.w,
          data.smallRect.h,
          0,
          0,
          data.smallRect.w,
          data.smallRect.h
        );
        canvasTex.refresh();
      }
    }

    const wideKey = `plat_wide_${variant}`;
    if (!scene.textures.exists(wideKey)) {
      const canvasTex = scene.textures.createCanvas(wideKey, data.wideRect.w, data.wideRect.h);
      if (canvasTex) {
        canvasTex.context.drawImage(
          sourceImage,
          data.wideRect.x,
          data.wideRect.y,
          data.wideRect.w,
          data.wideRect.h,
          0,
          0,
          data.wideRect.w,
          data.wideRect.h
        );
        canvasTex.refresh();
      }
    }
  }
}

export class Collectible extends Phaser.Physics.Arcade.Sprite {
  public kind: 'coin' | 'fruit' | 'rare_fruit';
  public collected = false;
  private baseY: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    kind: 'coin' | 'fruit' | 'rare_fruit',
    fruitFrame?: number
  ) {
    const tex = kind === 'coin' ? 'coin' : 'fruit';
    const frame =
      kind === 'coin'
        ? 0
        : fruitFrame ??
          (kind === 'rare_fruit'
            ? FRUIT_SPRITE_DATA.royalKeyFrame
            : FRUIT_SPRITE_DATA.healingFrames[
                Math.floor(Math.random() * FRUIT_SPRITE_DATA.healingFrames.length)
              ]);

    super(scene, x, y, tex, frame);
    this.kind = kind;
    this.baseY = y;

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(14);

    if (kind === 'coin') {
      this.play('coin_spin');
    } else {
      scene.tweens.add({
        targets: this,
        y: this.baseY - 3,
        duration: 700,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  collect(): void {
    if (this.collected) return;
    this.collected = true;
    const body = this.body as Phaser.Physics.Arcade.StaticBody;
    body.enable = false;
    this.setVisible(false).setActive(false);

    if (this.kind === 'coin') {
      audioManager.playSfx('sfx_coin', { volume: 0.75 });
      spawnPixelBurst(this.scene, this.x, this.y, {
        count: 7,
        colors: [0xfde047, 0xf59e0b, 0xffffff],
        speedMin: 25,
        speedMax: 70,
        gravityY: 160,
        lifespan: 260,
      });
      spawnFloatingText(this.scene, this.x, this.y - 6, '+1', '#fde047');
    } else {
      audioManager.playSfx('sfx_power_up', { volume: 0.8 });
      spawnPixelBurst(this.scene, this.x, this.y, {
        count: 10,
        colors: [0x4ade80, 0xfbbf24, 0xffffff],
        speedMin: 30,
        speedMax: 85,
        gravityY: 140,
        lifespan: 320,
      });
    }
  }
}

export class Checkpoint extends Phaser.Physics.Arcade.Sprite {
  public checkpointId: number;
  public activated = false;

  constructor(scene: Phaser.Scene, x: number, y: number, checkpointId: number) {
    super(scene, x, y, 'world_tileset_sheet', TILES.POTION_BLUE);
    this.checkpointId = checkpointId;
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(12);
    this.setTint(0x94a3b8);
  }

  activate(silent = false): void {
    if (this.activated) return;
    this.activated = true;
    this.setFrame(TILES.POTION_GOLD);
    this.clearTint();
    if (!silent) {
      audioManager.playSfx('sfx_power_up', { volume: 0.85 });
      spawnPixelBurst(this.scene, this.x, this.y - 4, {
        count: 12,
        colors: [0xfde047, 0x38bdf8, 0xffffff],
        speedMin: 30,
        speedMax: 90,
        gravityY: 90,
        lifespan: 380,
      });
      spawnFloatingText(this.scene, this.x, this.y - 14, 'CHECKPOINT!', '#38bdf8');
    }
  }
}

export class StaticPlatform extends Phaser.Physics.Arcade.Image {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    variant: 'green' | 'brown' | 'gold' | 'ice',
    wide = true
  ) {
    ensurePlatformTextures(scene);
    super(scene, x, y, `${wide ? 'plat_wide' : 'plat_small'}_${variant}`);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(12);
    const body = this.body as Phaser.Physics.Arcade.StaticBody;
    body.checkCollision.down = false;
    body.checkCollision.left = false;
    body.checkCollision.right = false;
  }
}

export class MovingPlatform extends Phaser.Physics.Arcade.Image {
  public prevX: number;
  public prevY: number;
  public deltaX = 0;
  public deltaY = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    variant: 'green' | 'brown' | 'gold' | 'ice',
    axis: 'h' | 'v',
    distance = 56,
    duration = 2200
  ) {
    ensurePlatformTextures(scene);
    super(scene, x, y, `plat_wide_${variant}`);
    this.prevX = x;
    this.prevY = y;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(12);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setImmovable(true);
    body.setAllowGravity(false);
    body.checkCollision.down = false;
    body.checkCollision.left = false;
    body.checkCollision.right = false;

    scene.tweens.add({
      targets: this,
      x: axis === 'h' ? x + distance : x,
      y: axis === 'v' ? y - distance : y,
      duration,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  syncMotion(): void {
    this.deltaX = this.x - this.prevX;
    this.deltaY = this.y - this.prevY;
    this.prevX = this.x;
    this.prevY = this.y;
  }
}

export class QuestionBlock extends Phaser.Physics.Arcade.Sprite {
  public used = false;
  private usedFrame: number;
  private rewardType: 'coin' | 'fruit';

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    qFrame: number,
    usedFrame: number,
    rewardType: 'coin' | 'fruit' = 'coin'
  ) {
    super(scene, x, y, 'world_tileset_sheet', qFrame);
    this.usedFrame = usedFrame;
    this.rewardType = rewardType;
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(11);
  }

  trigger(onSpawnReward: (x: number, y: number, kind: 'coin' | 'fruit') => void): void {
    if (this.used) return;
    this.used = true;
    this.setFrame(this.usedFrame);

    const startY = this.y;
    this.scene.tweens.add({
      targets: this,
      y: startY - 4,
      duration: 75,
      yoyo: true,
      ease: 'Stepped',
    });

    spawnPixelBurst(this.scene, this.x, this.y - 8, {
      count: 6,
      colors: [0xfde047, 0xffffff],
      speedMin: 25,
      speedMax: 70,
      lifespan: 240,
    });

    onSpawnReward(this.x, this.y - 16, this.rewardType);
  }
}

export class FallingBlock extends Phaser.Physics.Arcade.Sprite {
  private spawnX: number;
  private spawnY: number;
  private triggered = false;

  constructor(scene: Phaser.Scene, x: number, y: number, tileFrame: number) {
    super(scene, x, y, 'world_tileset_sheet', tileFrame);
    this.spawnX = x;
    this.spawnY = y;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(11);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setImmovable(true);
    body.setAllowGravity(false);
  }

  stepOn(): void {
    if (this.triggered) return;
    this.triggered = true;

    // Shake before collapsing
    this.scene.tweens.add({
      targets: this,
      x: this.spawnX + 1.5,
      duration: 45,
      yoyo: true,
      repeat: 6,
      onComplete: () => {
        if (!this.scene) return;
        this.x = this.spawnX;
        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setAllowGravity(true);
        body.setImmovable(false);
        body.checkCollision.none = true;
        audioManager.playSfx('sfx_tap', { volume: 0.4, rate: 0.7 });

        this.scene.time.delayedCall(2800, () => {
          if (!this.scene) return;
          this.resetBlock();
        });
      },
    });
  }

  resetBlock(): void {
    this.triggered = false;
    this.setPosition(this.spawnX, this.spawnY);
    this.setAlpha(1);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setVelocity(0, 0);
    body.checkCollision.none = false;
  }
}

export class FakeWall extends Phaser.Physics.Arcade.Sprite {
  public revealed = false;

  constructor(scene: Phaser.Scene, x: number, y: number, tileFrame: number) {
    super(scene, x, y, 'world_tileset_sheet', tileFrame);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(18);
  }

  reveal(onFirstSecret?: () => void): void {
    if (this.revealed) return;
    this.revealed = true;
    const body = this.body as Phaser.Physics.Arcade.StaticBody;
    body.enable = false;
    this.scene.tweens.add({
      targets: this,
      alpha: 0.16,
      duration: 240,
      ease: 'Stepped',
    });
    if (onFirstSecret) onFirstSecret();
  }
}

export class SpringMushroom extends Phaser.Physics.Arcade.Sprite {
  constructor(scene: Phaser.Scene, x: number, y: number, tileFrame: number = TILES.MUSHROOM_RED_BIG) {
    super(scene, x, y, 'world_tileset_sheet', tileFrame);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(12);
    const body = this.body as Phaser.Physics.Arcade.StaticBody;
    body.setSize(14, 10);
    body.setOffset(1, 6);
  }

  bounce(): void {
    this.scene.tweens.killTweensOf(this);
    this.setScale(1.25, 0.7);
    this.scene.tweens.add({
      targets: this,
      scaleX: 1,
      scaleY: 1,
      duration: 160,
      ease: 'Stepped',
    });
    audioManager.playSfx('sfx_jump', { volume: 0.8, rate: 1.4 });
    spawnPixelBurst(this.scene, this.x, this.y - 4, {
      count: 6,
      colors: [0xfde047, 0xfb7185],
      speedMin: 25,
      speedMax: 65,
      lifespan: 240,
    });
  }
}

export class ExitGate extends Phaser.Physics.Arcade.Sprite {
  public unlocked = false;
  private keystone: Phaser.GameObjects.Sprite;
  private leftLamp: Phaser.GameObjects.Sprite;
  private rightLamp: Phaser.GameObjects.Sprite;

  constructor(scene: Phaser.Scene, x: number, y: number, unlockedInitially = true) {
    super(scene, x, y, 'world_tileset_sheet', unlockedInitially ? TILES.DIAMOND_BLOCK : TILES.FENCE);
    this.unlocked = unlockedInitially;
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(12);

    // Decorative archway built purely from world_tileset_sheet
    scene.add.sprite(x - 14, y, 'world_tileset_sheet', TILES.WOOD_POST).setDepth(11);
    scene.add.sprite(x + 14, y, 'world_tileset_sheet', TILES.WOOD_POST).setDepth(11);
    scene.add.sprite(x - 14, y - 16, 'world_tileset_sheet', TILES.SLATE_STONE).setDepth(11);
    scene.add.sprite(x + 14, y - 16, 'world_tileset_sheet', TILES.SLATE_STONE).setDepth(11);
    this.keystone = scene.add
      .sprite(x, y - 16, 'world_tileset_sheet', unlockedInitially ? TILES.DIAMOND_BLOCK : TILES.SLATE_BRICK)
      .setDepth(11);
    this.leftLamp = scene.add
      .sprite(x - 14, y - 30, 'world_tileset_sheet', unlockedInitially ? TILES.POTION_GOLD : TILES.POTION_BLUE)
      .setDepth(11);
    this.rightLamp = scene.add
      .sprite(x + 14, y - 30, 'world_tileset_sheet', unlockedInitially ? TILES.POTION_GOLD : TILES.POTION_BLUE)
      .setDepth(11);

    this.refreshVisual();
  }

  unlock(): void {
    if (this.unlocked) return;
    this.unlocked = true;
    this.setFrame(TILES.DIAMOND_BLOCK);
    this.keystone.setFrame(TILES.DIAMOND_BLOCK);
    this.leftLamp.setFrame(TILES.POTION_GOLD);
    this.rightLamp.setFrame(TILES.POTION_GOLD);
    this.refreshVisual();
    audioManager.playSfx('sfx_power_up', { volume: 0.9 });
    spawnPixelBurst(this.scene, this.x, this.y, {
      count: 16,
      colors: [0x38bdf8, 0xfde047, 0xffffff],
      speedMin: 40,
      speedMax: 110,
      lifespan: 420,
    });
    spawnFloatingText(this.scene, this.x, this.y - 24, 'GATE OPEN!', '#38bdf8');
  }

  private refreshVisual(): void {
    const tint = this.unlocked ? 0xffffff : 0x64748b;
    this.setTint(tint);
    this.keystone.setTint(tint);
    this.leftLamp.setTint(this.unlocked ? 0xffffff : 0x475569);
    this.rightLamp.setTint(this.unlocked ? 0xffffff : 0x475569);
  }
}
