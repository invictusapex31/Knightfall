import Phaser from 'phaser';
import { ENEMY_CONFIG, TILE_SIZE } from '../config/constants';
import { SLIME_SPRITE_DATA } from '../config/spriteData';
import { audioManager } from '../systems/AudioManager';
import { spawnPixelBurst } from '../systems/ParticleFX';
import { Enemy } from './Enemy';
import { Player } from './Player';

export type SlimeVariant = 'green' | 'purple';

export class Slime extends Enemy {
  public variant: SlimeVariant;
  private levelId: number;
  private dir = 1;
  private patrolSpeed: number;
  private chaseSpeed: number;
  private detectRange: number;
  private lungeRange: number;
  private lungeCooldownMs: number;
  private lungeTimer = 400;
  private spitCooldownTimer = 1800;
  private telegraphTimer = 0;
  private pendingAttack: 'lunge' | 'spit' = 'lunge';
  private isLunging = false;
  private spawnX: number;
  private spawnY: number;
  private onSpitGlob?: (x: number, y: number, vx: number, vy: number) => void;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    variant: SlimeVariant,
    levelId: number,
    onSpitGlob?: (x: number, y: number, vx: number, vy: number) => void
  ) {
    const cfg = variant === 'green' ? ENEMY_CONFIG.greenSlime : ENEMY_CONFIG.purpleSlime;
    const dmg = variant === 'purple' && levelId === 5 ? ENEMY_CONFIG.purpleSlime.level5Damage : cfg.damage;
    const key = variant === 'green' ? 'slime_green' : 'slime_purple';

    super(scene, x, y, key, 4, cfg.hp, dmg, 1);
    this.variant = variant;
    this.levelId = levelId;
    this.onSpitGlob = onSpitGlob;
    this.patrolSpeed = cfg.speed;
    this.chaseSpeed = cfg.chaseSpeed;
    this.detectRange = cfg.detectRange;
    this.lungeRange = cfg.lungeRange;
    this.lungeCooldownMs = cfg.lungeCooldownMs;
    this.spawnX = x;
    this.spawnY = y;

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(SLIME_SPRITE_DATA.body.width, SLIME_SPRITE_DATA.body.height);
    body.setOffset(SLIME_SPRITE_DATA.body.offsetX, SLIME_SPRITE_DATA.body.offsetY);
    body.setCollideWorldBounds(true);

    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.play(`${key}_move`);
  }

  setSpitHandler(handler: (x: number, y: number, vx: number, vy: number) => void): void {
    this.onSpitGlob = handler;
  }

  resetToSpawn(): void {
    this.isDead = false;
    this.hp = this.maxHp;
    this.telegraphTimer = 0;
    this.spitCooldownTimer = 1500;
    this.isLunging = false;
    this.clearTint();
    this.setActive(true).setVisible(true);
    this.setPosition(this.spawnX, this.spawnY);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.checkCollision.none = false;
    body.setAllowGravity(true);
    body.setVelocity(0, 0);
    const key = this.variant === 'green' ? 'slime_green' : 'slime_purple';
    this.play(`${key}_move`);
  }

  override takeDamage(
    amount: number,
    sourceX: number,
    onKill?: (x: number, y: number, dropCoin: boolean) => void
  ): void {
    if (this.isDead) return;
    this.telegraphTimer = 0;
    this.isLunging = false;
    super.takeDamage(amount, sourceX, onKill);
    if (!this.isDead) {
      const key = this.variant === 'green' ? 'slime_green' : 'slime_purple';
      this.play(`${key}_hurt`, true);
    }
  }

  protected override killEnemy(onKill?: (x: number, y: number, dropCoin: boolean) => void): void {
    super.killEnemy(onKill);
    const key = this.variant === 'green' ? 'slime_green' : 'slime_purple';
    this.play(`${key}_death`);
    this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.setActive(false).setVisible(false);
      (this.body as Phaser.Physics.Arcade.Body).enable = false;
    });
  }

  updateAI(delta: number, player: Player, solidLayer: Phaser.Tilemaps.TilemapLayer): void {
    if (this.isDead) return;

    const body = this.body as Phaser.Physics.Arcade.Body;

    // Cull far-away slimes
    if (!this.isNearPlayer(player)) {
      body.setVelocityX(0);
      return;
    }

    if (this.hurtFlashTimer > 0) {
      this.hurtFlashTimer -= delta;
      if (this.hurtFlashTimer <= 0) {
        this.clearTint();
        const key = this.variant === 'green' ? 'slime_green' : 'slime_purple';
        this.play(`${key}_move`, true);
      }
      return;
    }

    const onGround = body.blocked.down || body.touching.down;
    this.lungeTimer = Math.max(0, this.lungeTimer - delta);
    this.spitCooldownTimer = Math.max(0, this.spitCooldownTimer - delta);

    if (this.isLunging) {
      if (onGround && body.velocity.y >= 0) {
        this.isLunging = false;
      }
      return;
    }

    const dist = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
    const dy = Math.abs(this.y - player.y);
    const key = this.variant === 'green' ? 'slime_green' : 'slime_purple';

    // Telegraph before lunge hop or purple slime glob spit
    if (this.telegraphTimer > 0) {
      this.telegraphTimer -= delta;
      body.setVelocityX(0);
      const flashColor = this.pendingAttack === 'spit' ? 0xe879f9 : 0xfef08a;
      this.setTint(Math.floor(this.telegraphTimer / 55) % 2 === 0 ? flashColor : 0xffffff);
      if (this.telegraphTimer <= 0) {
        this.clearTint();
        this.dir = player.x < this.x ? -1 : 1;
        this.setFlipX(this.dir < 0);

        if (this.pendingAttack === 'spit' && this.onSpitGlob) {
          this.spitCooldownTimer = this.levelId >= 5 ? 2400 : 3000;
          this.play(`${key}_lunge`, true);
          this.onSpitGlob(this.x + this.dir * 8, this.y - 4, this.dir * 118, -145);
          audioManager.playSfx('sfx_tap', { volume: 0.45, rate: 0.75 });
          spawnPixelBurst(this.scene, this.x + this.dir * 8, this.y - 4, {
            count: 5,
            color: 0xe879f9,
            speedMin: 18,
            speedMax: 48,
            lifespan: 200,
          });
        } else {
          this.isLunging = true;
          this.lungeTimer = this.lungeCooldownMs;
          const jumpVy = this.variant === 'purple' ? -220 : -165;
          const lungeVx = this.variant === 'purple' ? 105 : 78;
          body.setVelocity(this.dir * lungeVx, jumpVy);
          this.play(`${key}_lunge`, true);
          audioManager.playSfx('sfx_jump', { volume: 0.35, rate: 1.35 });
          spawnPixelBurst(this.scene, this.x, body.bottom, {
            count: 4,
            color: this.variant === 'purple' ? 0xc084fc : 0x86efac,
            speedMin: 15,
            speedMax: 45,
            lifespan: 200,
          });
        }
      }
      return;
    }

    if (!player.isDead && dist <= this.detectRange && dy < 48) {
      // Chase player
      this.dir = player.x < this.x ? -1 : 1;
      this.setFlipX(this.dir < 0);

      if (
        this.variant === 'purple' &&
        this.levelId >= 3 &&
        this.onSpitGlob &&
        onGround &&
        dist > 56 &&
        dist <= 116 &&
        this.spitCooldownTimer <= 0
      ) {
        this.pendingAttack = 'spit';
        this.telegraphTimer = 340;
        return;
      }

      if (onGround && dist <= this.lungeRange && this.lungeTimer <= 0 && this.hasGroundAhead(solidLayer)) {
        this.pendingAttack = 'lunge';
        this.telegraphTimer = 260;
        return;
      }

      if (onGround && !this.hasGroundAhead(solidLayer)) {
        body.setVelocityX(0);
      } else {
        body.setVelocityX(this.dir * this.chaseSpeed);
      }
    } else {
      // Patrol back and forth between walls & ledge edges
      if (body.blocked.left) this.dir = 1;
      else if (body.blocked.right) this.dir = -1;
      else if (onGround && !this.hasGroundAhead(solidLayer)) {
        this.dir *= -1;
      }
      this.setFlipX(this.dir < 0);
      body.setVelocityX(this.dir * this.patrolSpeed);
    }

    if (!this.anims.isPlaying || this.anims.currentAnim?.key === `${key}_lunge`) {
      this.play(`${key}_move`, true);
    }
  }

  private hasGroundAhead(solidLayer: Phaser.Tilemaps.TilemapLayer): boolean {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const probeX = this.x + this.dir * (body.width * 0.65 + 4);
    const probeY = body.bottom + 5;
    const tileX = Math.floor(probeX / TILE_SIZE);
    const tileY = Math.floor(probeY / TILE_SIZE);
    const tile = solidLayer.getTileAt(tileX, tileY);
    return Boolean(tile && tile.collides);
  }
}
