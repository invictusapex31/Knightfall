import Phaser from 'phaser';
import { PLAYER_CONFIG } from '../config/constants';
import { KNIGHT_SPRITE_DATA } from '../config/spriteData';
import { audioManager } from '../systems/AudioManager';
import { gameState } from '../systems/GameState';
import { InputManager } from '../systems/InputManager';
import { SLASH_TEXTURE_KEY, spawnPixelBurst } from '../systems/ParticleFX';

export class Player extends Phaser.Physics.Arcade.Sprite {
  private inputMgr: InputManager;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private rollTimer = 0;
  private rollCooldownTimer = 0;
  private attackTimer = 0;
  private attackCooldownTimer = 0;
  private attackSparkStep = 0;
  private invulnTimer = 0;
  private dustTimer = 0;
  private wasOnGround = false;
  private facing = 1; // 1 right, -1 left

  public health: number = PLAYER_CONFIG.maxHealth;
  public isDead = false;
  public isRolling = false;
  public isAttacking = false;
  public slashZone: Phaser.Physics.Arcade.Sprite;
  public attackHitIds = new Set<object>();
  private jumpHeldNow = false;

  constructor(scene: Phaser.Scene, x: number, y: number, inputMgr: InputManager) {
    super(scene, x, y, 'knight', 0);
    this.inputMgr = inputMgr;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(20);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(KNIGHT_SPRITE_DATA.body.width, KNIGHT_SPRITE_DATA.body.height);
    body.setOffset(KNIGHT_SPRITE_DATA.body.offsetX, KNIGHT_SPRITE_DATA.body.offsetY);
    body.setMaxVelocity(220, 480);
    body.setCollideWorldBounds(true);

    // Procedural pixel-art sword slash sprite + hitbox
    this.slashZone = scene.physics.add.sprite(x, y, SLASH_TEXTURE_KEY);
    this.slashZone.setDepth(22);
    this.slashZone.setVisible(false);
    const slashBody = this.slashZone.body as Phaser.Physics.Arcade.Body;
    slashBody.setAllowGravity(false);
    slashBody.setEnable(false);
    slashBody.setSize(PLAYER_CONFIG.attackHitboxW, PLAYER_CONFIG.attackHitboxH);

    this.play('knight_idle');
  }

  get isInvulnerable(): boolean {
    return this.invulnTimer > 0 || this.isRolling || this.isDead;
  }

  get isJumpHeld(): boolean {
    return this.jumpHeldNow;
  }

  updatePlayer(delta: number): { pausePressed: boolean } {
    const input = this.inputMgr.read();
    this.jumpHeldNow = input.jumpHeld;
    if (this.isDead) {
      return { pausePressed: input.pauseJustPressed };
    }

    const body = this.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;

    // Landing dust & sound feedback
    if (onGround && !this.wasOnGround && body.velocity.y >= 0) {
      spawnPixelBurst(this.scene, this.x, body.bottom, {
        count: 5,
        colors: [0xd6d3d1, 0xa8a29e],
        speedMin: 18,
        speedMax: 48,
        gravityY: 160,
        lifespan: 220,
        angleDeg: -90,
        spreadDeg: 130,
      });
    }
    this.wasOnGround = onGround;

    // Timers
    if (onGround) {
      this.coyoteTimer = PLAYER_CONFIG.coyoteTimeMs;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - delta);
    }

    if (input.jumpJustPressed) {
      this.jumpBufferTimer = PLAYER_CONFIG.jumpBufferMs;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - delta);
    }

    this.rollCooldownTimer = Math.max(0, this.rollCooldownTimer - delta);
    this.attackCooldownTimer = Math.max(0, this.attackCooldownTimer - delta);

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - delta);
      this.setAlpha(Math.floor(this.invulnTimer / 65) % 2 === 0 ? 0.38 : 1);
      if (this.invulnTimer === 0) {
        this.setAlpha(1);
      }
    }

    // Roll trigger
    if (input.rollJustPressed && this.rollCooldownTimer <= 0 && !this.isRolling && !this.isAttacking) {
      this.startRoll(input.left ? -1 : input.right ? 1 : this.facing);
    }

    // Attack trigger
    if (input.attackJustPressed && this.attackCooldownTimer <= 0 && !this.isRolling) {
      this.startAttack();
    }

    // Update active roll
    if (this.isRolling) {
      this.rollTimer -= delta;
      body.setVelocityX(this.facing * PLAYER_CONFIG.rollSpeed);
      if (this.rollTimer <= 0) {
        this.endRoll();
      }
    } else {
      // Horizontal movement with acceleration & drag
      const accel = onGround ? PLAYER_CONFIG.groundAccel : PLAYER_CONFIG.airAccel;
      const drag = onGround ? PLAYER_CONFIG.groundDrag : PLAYER_CONFIG.airDrag;

      if (input.left && !input.right) {
        this.facing = -1;
        this.setFlipX(true);
        body.setAccelerationX(-accel);
        body.setDragX(0);
      } else if (input.right && !input.left) {
        this.facing = 1;
        this.setFlipX(false);
        body.setAccelerationX(accel);
        body.setDragX(0);
      } else {
        body.setAccelerationX(0);
        body.setDragX(drag);
      }

      // Clamp horizontal run speed gently (allow knockback/lunge to decay naturally)
      if (Math.abs(body.velocity.x) > PLAYER_CONFIG.maxSpeedX && !this.isAttacking) {
        const sign = Math.sign(body.velocity.x);
        const decayed = Math.max(PLAYER_CONFIG.maxSpeedX, Math.abs(body.velocity.x) - 650 * (delta / 1000));
        body.setVelocityX(sign * decayed);
      }

      // Jump with coyote time & jump buffer
      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        body.setVelocityY(PLAYER_CONFIG.jumpVelocity);
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        audioManager.playSfx('sfx_jump', { volume: 0.75 });
        spawnPixelBurst(this.scene, this.x, body.bottom, {
          count: 5,
          colors: [0xf1f5f9, 0xcbd5e1],
          speedMin: 20,
          speedMax: 45,
          gravityY: 120,
          lifespan: 200,
          angleDeg: -90,
          spreadDeg: 110,
        });
      }

      // Variable jump height (cut upward velocity on release)
      if (!input.jumpHeld && body.velocity.y < -60) {
        body.setVelocityY(body.velocity.y * PLAYER_CONFIG.jumpCutMultiplier);
      }
    }

    // Running dust trail
    if (onGround && !this.isRolling && Math.abs(body.velocity.x) > 70) {
      this.dustTimer += delta;
      if (this.dustTimer >= 160) {
        this.dustTimer = 0;
        spawnPixelBurst(this.scene, this.x - this.facing * 4, body.bottom - 1, {
          count: 2,
          colors: [0xd6d3d1, 0x9ca3af],
          speedMin: 10,
          speedMax: 24,
          gravityY: 80,
          lifespan: 180,
          angleDeg: this.facing > 0 ? -150 : -30,
          spreadDeg: 40,
        });
      }
    }

    // Active sword slash positioning + sweeping arc pixel sparks
    if (this.isAttacking) {
      this.attackTimer -= delta;
      const sx = Math.round(this.x + this.facing * 15);
      const sy = Math.round(this.y + 3);
      this.slashZone.setPosition(sx, sy);
      this.slashZone.setFlipX(this.facing < 0);

      const elapsed = PLAYER_CONFIG.attackDurationMs - Math.max(0, this.attackTimer);
      const step = Math.floor(elapsed / 26);
      if (step > this.attackSparkStep) {
        this.attackSparkStep = step;
        this.emitSwordArcSparks(Math.min(1, elapsed / PLAYER_CONFIG.attackDurationMs));
      }

      if (this.attackTimer <= 0) {
        this.endAttack();
      }
    }

    this.updateAnimation(onGround, body);

    return { pausePressed: input.pauseJustPressed };
  }

  private startRoll(dir: number): void {
    this.facing = dir;
    this.setFlipX(dir < 0);
    this.isRolling = true;
    this.rollTimer = PLAYER_CONFIG.rollDurationMs;
    this.rollCooldownTimer = PLAYER_CONFIG.rollCooldownMs;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(KNIGHT_SPRITE_DATA.rollBody.width, KNIGHT_SPRITE_DATA.rollBody.height);
    body.setOffset(KNIGHT_SPRITE_DATA.rollBody.offsetX, KNIGHT_SPRITE_DATA.rollBody.offsetY);
    body.setAccelerationX(0);
    body.setVelocityX(dir * PLAYER_CONFIG.rollSpeed);
    this.play('knight_roll', true);
    audioManager.playSfx('sfx_tap', { volume: 0.45, rate: 1.25 });
  }

  private endRoll(): void {
    this.isRolling = false;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(KNIGHT_SPRITE_DATA.body.width, KNIGHT_SPRITE_DATA.body.height);
    body.setOffset(KNIGHT_SPRITE_DATA.body.offsetX, KNIGHT_SPRITE_DATA.body.offsetY);
  }

  private startAttack(): void {
    this.isAttacking = true;
    this.attackTimer = PLAYER_CONFIG.attackDurationMs;
    this.attackCooldownTimer = PLAYER_CONFIG.attackCooldownMs;
    this.attackSparkStep = 0;
    this.attackHitIds.clear();

    const body = this.body as Phaser.Physics.Arcade.Body;
    if (Math.abs(body.velocity.x) < PLAYER_CONFIG.maxSpeedX) {
      body.setVelocityX(body.velocity.x + this.facing * PLAYER_CONFIG.attackLungeSpeed);
    }

    // Crisp squash/tilt feedback on Knight sprite
    this.scene.tweens.killTweensOf(this);
    this.setScale(1.12, 0.92);
    this.scene.tweens.add({
      targets: this,
      scaleX: 1,
      scaleY: 1,
      duration: 110,
      ease: 'Stepped',
    });

    this.slashZone.setPosition(Math.round(this.x + this.facing * 15), Math.round(this.y + 3));
    this.slashZone.setFlipX(this.facing < 0);
    this.slashZone.setVisible(true);
    this.slashZone.setAlpha(1);
    const slashBody = this.slashZone.body as Phaser.Physics.Arcade.Body;
    slashBody.setEnable(true);

    // Initial crisp steel-gold spark burst at top of sword crescent
    this.emitSwordArcSparks(0.1);

    audioManager.playSfx('sfx_tap', { volume: 0.85, rate: 0.95 });
  }

  private emitSwordArcSparks(progress: number): void {
    // Sweep angle from upper-front (-68 deg) down through lower-front (+68 deg) along crescent radius
    const localAngleDeg = -68 + progress * 136;
    const rad = Phaser.Math.DegToRad(localAngleDeg);
    const radius = 15;
    const px = Math.round(this.x + this.facing * (6 + Math.cos(rad) * radius));
    const py = Math.round(this.y + 2 + Math.sin(rad) * radius);
    const tangentDeg = this.facing > 0 ? localAngleDeg + 75 : 180 - (localAngleDeg + 75);

    spawnPixelBurst(this.scene, px, py, {
      count: 3,
      colors: [0xf8fafc, 0xbae6fd, 0xfde047],
      speedMin: 26,
      speedMax: 68,
      gravityY: 60,
      lifespan: 170,
      angleDeg: tangentDeg,
      spreadDeg: 45,
      depth: 24,
    });
  }

  private endAttack(): void {
    this.isAttacking = false;
    this.slashZone.setVisible(false);
    const slashBody = this.slashZone.body as Phaser.Physics.Arcade.Body;
    slashBody.setEnable(false);
  }

  private updateAnimation(onGround: boolean, body: Phaser.Physics.Arcade.Body): void {
    if (this.isRolling) return;
    if (this.anims.currentAnim?.key === 'knight_hit' && this.anims.isPlaying) return;

    if (!onGround) {
      this.play(body.velocity.y < 0 ? 'knight_jump' : 'knight_fall', true);
    } else if (Math.abs(body.velocity.x) > 12) {
      this.play('knight_run', true);
    } else {
      this.play('knight_idle', true);
    }
  }

  heal(amount: number): boolean {
    if (this.isDead || this.health >= PLAYER_CONFIG.maxHealth) return false;
    this.health = Math.min(PLAYER_CONFIG.maxHealth, this.health + amount);
    gameState.setHealth(this.health);
    spawnPixelBurst(this.scene, this.x, this.y, {
      count: 8,
      colors: [0x4ade80, 0xfef08a],
      speedMin: 25,
      speedMax: 65,
      gravityY: -40,
      lifespan: 340,
    });
    return true;
  }

  takeDamage(amount: number, sourceX: number, onDeath: () => void): void {
    if (this.isInvulnerable) return;

    this.health = Math.max(0, this.health - amount);
    gameState.setHealth(this.health);
    gameState.resetCombo();
    audioManager.playSfx('sfx_hurt', { volume: 0.9 });

    this.endAttack();
    if (this.isRolling) this.endRoll();

    const body = this.body as Phaser.Physics.Arcade.Body;
    const knockDir = this.x < sourceX ? -1 : 1;
    body.setVelocity(knockDir * 135, -185);

    this.scene.cameras.main.shake(140, 0.014);
    this.scene.cameras.main.flash(90, 220, 38, 38, false);
    spawnPixelBurst(this.scene, this.x, this.y, {
      count: 10,
      colors: [0xef4444, 0xfca5a5],
      speedMin: 40,
      speedMax: 110,
      gravityY: 260,
      lifespan: 300,
    });

    if (this.health <= 0) {
      this.triggerDeath(onDeath);
    } else {
      this.invulnTimer = PLAYER_CONFIG.invulnMs;
      this.play('knight_hit', true);
    }
  }

  triggerDeath(onDeathComplete: () => void): void {
    if (this.isDead) return;
    this.isDead = true;
    this.endAttack();
    if (this.isRolling) this.endRoll();

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAcceleration(0, 0);
    body.setVelocity(0, -160);
    body.checkCollision.none = true;

    this.setAlpha(1);
    this.play('knight_death');
    audioManager.playSfx('sfx_hurt', { volume: 0.9 });
    audioManager.playSfx('sfx_explosion', { volume: 0.35 });
    this.scene.cameras.main.shake(200, 0.018);

    this.scene.time.delayedCall(750, () => {
      onDeathComplete();
    });
  }

  respawnAt(x: number, y: number): void {
    this.isDead = false;
    this.health = PLAYER_CONFIG.maxHealth;
    this.invulnTimer = 800;
    this.setAlpha(1);
    this.setPosition(x, y);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.checkCollision.none = false;
    body.setVelocity(0, 0);
    body.setAcceleration(0, 0);
    this.play('knight_idle');
    gameState.setHealth(this.health);
  }
}
