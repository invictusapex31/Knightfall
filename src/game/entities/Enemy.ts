import Phaser from 'phaser';
import { audioManager } from '../systems/AudioManager';
import { spawnFloatingText, spawnPixelBurst } from '../systems/ParticleFX';
import { Player } from './Player';

export abstract class Enemy extends Phaser.Physics.Arcade.Sprite {
  public hp: number;
  public maxHp: number;
  public damage: number;
  public isDead = false;
  protected hurtFlashTimer = 0;
  protected scoreCoins: number;
  protected activeRangePx = 740;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    texture: string,
    frame: number,
    hp: number,
    damage: number,
    scoreCoins = 1
  ) {
    super(scene, x, y, texture, frame);
    this.hp = hp;
    this.maxHp = hp;
    this.damage = damage;
    this.scoreCoins = scoreCoins;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(16);
  }

  isNearPlayer(player: Player): boolean {
    return Math.abs(this.x - player.x) <= this.activeRangePx;
  }

  abstract updateAI(delta: number, player: Player, solidLayer: Phaser.Tilemaps.TilemapLayer): void;

  takeDamage(
    amount: number,
    sourceX: number,
    onKill?: (x: number, y: number, dropCoin: boolean) => void
  ): void {
    if (this.isDead) return;
    this.hp = Math.max(0, this.hp - amount);
    this.hurtFlashTimer = 150;
    this.setTintFill();

    const body = this.body as Phaser.Physics.Arcade.Body;
    const knockDir = this.x < sourceX ? -1 : 1;
    body.setVelocity(knockDir * 95, -135);

    spawnFloatingText(this.scene, this.x, this.y - 12, `-${amount}`, '#fca5a5');
    spawnPixelBurst(this.scene, this.x, this.y, {
      count: 6,
      colors: [0xffffff, 0xef4444],
      speedMin: 30,
      speedMax: 80,
      gravityY: 220,
      lifespan: 240,
    });

    if (this.hp <= 0) {
      this.killEnemy(onKill);
    } else {
      audioManager.playSfx('sfx_hurt', { volume: 0.65, rate: 1.2 });
    }
  }

  protected killEnemy(onKill?: (x: number, y: number, dropCoin: boolean) => void): void {
    if (this.isDead) return;
    this.isDead = true;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.checkCollision.none = true;
    body.setAllowGravity(false);
    this.clearTint();

    audioManager.playSfx('sfx_explosion', { volume: 0.55 });
    spawnPixelBurst(this.scene, this.x, this.y, {
      count: 14,
      colors: [0x86efac, 0x4ade80, 0xfef08a],
      speedMin: 40,
      speedMax: 120,
      gravityY: 260,
      lifespan: 380,
    });

    if (onKill) {
      onKill(this.x, this.y, Math.random() < 0.65);
    }
  }
}
