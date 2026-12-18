import Phaser from 'phaser';
import { ENEMY_CONFIG } from '../config/constants';
import { SLIME_SPRITE_DATA } from '../config/spriteData';
import { audioManager } from '../systems/AudioManager';
import { gameState } from '../systems/GameState';
import { spawnPixelBurst } from '../systems/ParticleFX';
import { Enemy } from './Enemy';
import { Player } from './Player';

const CROWN_TEX_KEY = 'slime_king_crown';
const GLOB_TEX_KEY = 'slime_king_glob';

export function ensureBossProceduralTextures(scene: Phaser.Scene): void {
  if (!scene.textures.exists(CROWN_TEX_KEY)) {
    const g = scene.make.graphics({ x: 0, y: 0 });
    // Crisp pixel-art gold crown (20x12)
    g.fillStyle(0x78350f, 1);
    g.fillRect(1, 3, 18, 9);
    g.fillStyle(0xfbbf24, 1);
    g.fillRect(2, 5, 16, 6);
    g.fillRect(2, 2, 3, 4);
    g.fillRect(8, 1, 4, 5);
    g.fillRect(15, 2, 3, 4);
    // Jewels
    g.fillStyle(0xef4444, 1);
    g.fillRect(9, 6, 2, 2);
    g.fillStyle(0x38bdf8, 1);
    g.fillRect(4, 7, 2, 2);
    g.fillRect(14, 7, 2, 2);
    g.generateTexture(CROWN_TEX_KEY, 20, 12);
    g.destroy();
  }

  if (!scene.textures.exists(GLOB_TEX_KEY)) {
    const g = scene.make.graphics({ x: 0, y: 0 });
    g.fillStyle(0x581c87, 1);
    g.fillRect(1, 1, 8, 8);
    g.fillStyle(0xc084fc, 1);
    g.fillRect(2, 2, 6, 6);
    g.fillStyle(0xf5d0fe, 1);
    g.fillRect(3, 3, 2, 2);
    g.generateTexture(GLOB_TEX_KEY, 10, 10);
    g.destroy();
  }
}

export class SlimeKingBoss extends Enemy {
  public activated = false;
  public phase = 1;
  private crown: Phaser.GameObjects.Image;
  private hopTimer = 900;
  private attackPatternCount = 0;
  private wasAirborne = false;
  private onSummonSlime: (x: number, y: number) => void;
  private onSpawnGlob: (x: number, y: number, vx: number, vy: number) => void;
  private onShockwave: (x: number, y: number) => void;
  private onDefeated: () => void;

  private phase2HpThreshold: number;
  private phase3HpThreshold: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    callbacks: {
      onSummonSlime: (x: number, y: number) => void;
      onSpawnGlob: (x: number, y: number, vx: number, vy: number) => void;
      onShockwave: (x: number, y: number) => void;
      onDefeated: () => void;
      maxHp?: number;
    }
  ) {
    const bossHp = callbacks.maxHp ?? ENEMY_CONFIG.boss.maxHp;
    super(scene, x, y, 'slime_purple', 4, bossHp, 2, 25);
    ensureBossProceduralTextures(scene);

    this.phase2HpThreshold = Math.round(bossHp * 0.65);
    this.phase3HpThreshold = Math.round(bossHp * 0.3);
    this.onSummonSlime = callbacks.onSummonSlime;
    this.onSpawnGlob = callbacks.onSpawnGlob;
    this.onShockwave = callbacks.onShockwave;
    this.onDefeated = callbacks.onDefeated;

    this.setScale(4);
    this.setDepth(17);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(SLIME_SPRITE_DATA.body.width, SLIME_SPRITE_DATA.body.height);
    body.setOffset(SLIME_SPRITE_DATA.body.offsetX, SLIME_SPRITE_DATA.body.offsetY);
    body.setCollideWorldBounds(true);

    this.crown = scene.add.image(x, y - 28, CROWN_TEX_KEY).setScale(2).setDepth(18);
    this.play('slime_purple_idle');
  }

  activate(): void {
    if (this.activated || this.isDead) return;
    this.activated = true;
    gameState.setBossState(true, this.hp, this.maxHp, this.phase);
    audioManager.playSfx('sfx_explosion', { volume: 0.7 });
    this.scene.cameras.main.shake(260, 0.015);
  }

  resetBoss(x: number, y: number): void {
    this.activated = false;
    this.isDead = false;
    this.phase = 1;
    this.hp = this.maxHp;
    this.hopTimer = 900;
    this.attackPatternCount = 0;
    this.clearTint();
    this.setActive(true).setVisible(true);
    this.crown.setVisible(true);
    this.setPosition(x, y);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.checkCollision.none = false;
    body.setAllowGravity(true);
    body.setVelocity(0, 0);
    this.play('slime_purple_idle');
    gameState.setBossState(false, this.hp, this.maxHp, 1);
  }

  override takeDamage(amount: number, sourceX: number): void {
    if (!this.activated || this.isDead) return;

    this.hp = Math.max(0, this.hp - amount);
    this.hurtFlashTimer = 140;
    this.setTintFill();

    const body = this.body as Phaser.Physics.Arcade.Body;
    const knock = this.x < sourceX ? -1 : 1;
    body.setVelocityX(knock * 35);

    spawnPixelBurst(this.scene, this.x, this.y, {
      count: 10,
      colors: [0xffffff, 0xe879f9],
      speedMin: 40,
      speedMax: 110,
      lifespan: 280,
    });

    const prevPhase = this.phase;
    if (this.hp <= this.phase3HpThreshold) {
      this.phase = 3;
    } else if (this.hp <= this.phase2HpThreshold) {
      this.phase = 2;
    }

    gameState.setBossState(true, this.hp, this.maxHp, this.phase);

    if (this.hp <= 0) {
      this.killEnemy();
      return;
    }

    if (this.phase !== prevPhase) {
      audioManager.playSfx('sfx_explosion', { volume: 0.85 });
      this.scene.cameras.main.shake(300, 0.02);
      this.scene.cameras.main.flash(140, 217, 70, 239, false);
      if (this.phase === 2) {
        this.onSummonSlime(this.x - 56, this.y - 80);
        this.onSummonSlime(this.x + 56, this.y - 80);
      }
    } else {
      audioManager.playSfx('sfx_hurt', { volume: 0.75, rate: 0.85 });
    }
  }

  protected override killEnemy(): void {
    if (this.isDead) return;
    this.isDead = true;
    this.clearTint();
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.checkCollision.none = true;
    body.setAllowGravity(false);

    gameState.setBossState(false, 0, this.maxHp, this.phase);

    // Multi-stage boss explosion
    for (let i = 0; i < 4; i++) {
      this.scene.time.delayedCall(i * 180, () => {
        if (!this.scene) return;
        audioManager.playSfx('sfx_explosion', { volume: 0.8 });
        this.scene.cameras.main.shake(180, 0.02);
        spawnPixelBurst(
          this.scene,
          this.x + Phaser.Math.Between(-24, 24),
          this.y + Phaser.Math.Between(-24, 16),
          {
            count: 20,
            colors: [0xc084fc, 0xfbbf24, 0xffffff, 0xef4444],
            speedMin: 45,
            speedMax: 150,
            gravityY: 220,
            lifespan: 500,
            scale: 2,
          }
        );
      });
    }

    this.play('slime_purple_death');
    this.scene.tweens.add({
      targets: this.crown,
      y: this.crown.y - 36,
      alpha: 0,
      duration: 750,
      ease: 'Stepped',
    });

    this.scene.time.delayedCall(760, () => {
      this.setActive(false).setVisible(false);
      this.crown.setVisible(false);
      body.enable = false;
      this.onDefeated();
    });
  }

  updateAI(delta: number, player: Player): void {
    if (this.isDead) return;
    const body = this.body as Phaser.Physics.Arcade.Body;

    // Keep crown bobbing cleanly on boss head
    this.crown.setPosition(Math.round(this.x), Math.round(this.y - 14 + Math.sin(this.scene.time.now * 0.008) * 2));

    if (!this.activated) {
      if (Math.abs(player.x - this.x) < 175) {
        this.activate();
      }
      return;
    }

    if (this.hurtFlashTimer > 0) {
      this.hurtFlashTimer -= delta;
      if (this.hurtFlashTimer <= 0) {
        if (this.phase === 3) {
          this.setTint(0xff6b8b);
        } else {
          this.clearTint();
        }
      }
    } else if (this.phase === 3) {
      this.setTint(0xff6b8b);
    }

    const onGround = body.blocked.down || body.touching.down;

    // Landing shockwave!
    if (onGround && this.wasAirborne) {
      this.wasAirborne = false;
      body.setVelocityX(0);
      audioManager.playSfx('sfx_explosion', { volume: 0.45, rate: 0.75 });
      this.scene.cameras.main.shake(120, 0.01);
      this.onShockwave(this.x, body.bottom);
    } else if (!onGround) {
      this.wasAirborne = true;
    }

    if (onGround) {
      this.hopTimer -= delta;
      if (this.hopTimer <= 0) {
        this.attackPatternCount++;
        const dir = player.x < this.x ? -1 : 1;
        this.setFlipX(dir < 0);

        if (this.phase === 1) {
          body.setVelocity(dir * 75, -245);
          this.hopTimer = 1100;
        } else if (this.phase === 2) {
          body.setVelocity(dir * 105, -275);
          this.hopTimer = 820;
          if (this.attackPatternCount % 4 === 0) {
            this.onSummonSlime(this.x + (Math.random() < 0.5 ? -50 : 50), this.y - 75);
          }
        } else {
          // Phase 3: Enraged rapid hops + slime globs
          body.setVelocity(dir * 128, -295);
          this.hopTimer = 540;
          if (this.attackPatternCount % 2 === 0) {
            this.onSpawnGlob(this.x, this.y - 12, dir * 135, -180);
            this.onSpawnGlob(this.x, this.y - 12, -dir * 95, -210);
          }
        }
        this.play('slime_purple_lunge', true);
      }
    }
  }
}
