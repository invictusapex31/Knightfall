import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, PLAYER_CONFIG, TILE_SIZE } from '../config/constants';
import { TILES } from '../config/tileset';
import { ensureBossProceduralTextures, SlimeKingBoss } from '../entities/Boss';
import { Player } from '../entities/Player';
import { Slime } from '../entities/Slime';
import { Collectible } from '../entities/WorldObjects';
import { getLevelById, LEVELS } from '../levels';
import { LevelDefinition } from '../levels/types';
import { audioManager } from '../systems/AudioManager';
import { BUS_EVENTS, gameBus } from '../systems/GameEvents';
import { gameState } from '../systems/GameState';
import { InputManager } from '../systems/InputManager';
import { BuiltLevel, buildLevel } from '../systems/LevelLoader';
import { ensureProceduralPixelTextures, spawnFloatingText, spawnPixelBurst } from '../systems/ParticleFX';
import { saveManager } from '../systems/SaveManager';

export interface GameSceneInitData {
  levelId: number;
  fromCheckpoint?: boolean;
}

export class GameScene extends Phaser.Scene {
  private levelDef!: LevelDefinition;
  private built!: BuiltLevel;
  private player!: Player;
  private inputMgr!: InputManager;
  private boss: SlimeKingBoss | null = null;
  private bossProjectiles: Phaser.Physics.Arcade.Sprite[] = [];
  private summonedSlimes: Slime[] = [];
  private arenaSealBlocks: Phaser.Physics.Arcade.Image[] = [];
  private arenaSealed = false;

  private respawnPoint = { x: 40, y: 180 };
  private keysCollected = 0;
  private slimesDefeated = 0;
  private levelEnding = false;
  private isPausedByOverlay = false;
  private hitStopActive = false;

  private ambientTimer = 0;
  private darknessMaskTex: Phaser.GameObjects.RenderTexture | null = null;
  private lightStamp: Phaser.GameObjects.Graphics | null = null;
  private activeSignText = '';

  private onPauseReq = () => this.pauseGameplay();
  private onResumeReq = () => this.resumeGameplay();

  constructor() {
    super('GameScene');
  }

  init(data: GameSceneInitData): void {
    const levelId = data?.levelId ?? 1;
    this.levelDef = getLevelById(levelId);
    this.keysCollected = 0;
    this.slimesDefeated = 0;
    this.levelEnding = false;
    this.isPausedByOverlay = false;
    this.hitStopActive = false;
    this.boss = null;
    this.bossProjectiles = [];
    this.summonedSlimes = [];
    this.arenaSealBlocks = [];
    this.arenaSealed = false;
    this.activeSignText = '';
  }

  create(): void {
    ensureProceduralPixelTextures(this);
    ensureBossProceduralTextures(this);
    this.inputMgr = new InputManager(this);
    this.built = buildLevel(this, this.levelDef);
    for (const slime of this.built.slimes) {
      if (slime.variant === 'purple') {
        slime.setSpitHandler((gx, gy, vx, vy) => this.spawnBossGlob(gx, gy, vx, vy));
      }
    }

    // Determine initial spawn (from checkpoint if continuing same level)
    let spawnX = this.built.playerSpawn.x;
    let spawnY = this.built.playerSpawn.y;
    let startCoins = 0;
    let startFruits = 0;
    let startSecrets = 0;

    const savedCp = saveManager.getData().checkpoint;
    if (savedCp && savedCp.levelId === this.levelDef.id) {
      spawnX = savedCp.x;
      spawnY = savedCp.y;
      startCoins = savedCp.coins;
      startFruits = savedCp.fruits;
      startSecrets = savedCp.secrets;
      for (const cp of this.built.checkpoints) {
        if (cp.checkpointId <= savedCp.checkpointId) {
          cp.activate(true);
        }
      }
    }
    this.respawnPoint = { x: spawnX, y: spawnY };

    const isEmperorBoss = this.levelDef.id >= 8;
    const bossMaxHp = isEmperorBoss ? 26 : 20;
    const bossName = isEmperorBoss ? 'Slime Emperor' : 'The Slime King';

    gameState.resetForLevel({
      levelId: this.levelDef.id,
      levelName: this.levelDef.name,
      levelSubtitle: this.levelDef.subtitle,
      totalSecrets: Math.max(1, this.built.secretClusters.length),
      goalText: this.levelDef.goalDescription,
      gateUnlocked: this.levelDef.goalType === 'reach_exit',
      tasks: this.levelDef.tasks,
      coins: startCoins,
      fruits: startFruits,
      secretsFound: startSecrets,
      bossName,
      bossMaxHp,
    });

    this.player = new Player(this, spawnX, spawnY, this.inputMgr);

    // Physics world & camera bounds
    this.physics.world.setBounds(0, 0, this.built.worldWidth, this.built.worldHeight + 48);
    this.cameras.main.setBounds(0, 0, this.built.worldWidth, this.built.worldHeight);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1, -24, 12);
    this.cameras.main.setDeadzone(26, 18);

    // Setup Slime King / Emperor Boss
    if (this.built.bossSpawn) {
      this.boss = new SlimeKingBoss(this, this.built.bossSpawn.x, this.built.bossSpawn.y, {
        maxHp: bossMaxHp,
        onSummonSlime: (sx, sy) => this.spawnBossMinion(sx, sy),
        onSpawnGlob: (gx, gy, vx, vy) => this.spawnBossGlob(gx, gy, vx, vy),
        onShockwave: (sx, sy) => this.spawnBossShockwave(sx, sy),
        onDefeated: () => {
          gameState.markBossDefeated();
          this.unsealBossArena();
          this.built.exitGate.unlock();
          gameState.setGoal('Enter the Exit Gate!', true);
        },
      });
      this.physics.add.collider(this.boss, this.built.solidLayer);
    }

    this.setupCollisions();
    this.setupDarknessOverlay();

    // Start music & emit level intro card
    audioManager.startMusic();
    gameBus.emit(BUS_EVENTS.LEVEL_INTRO, {
      levelId: this.levelDef.id,
      name: this.levelDef.name,
      subtitle: this.levelDef.subtitle,
    });

    this.cameras.main.fadeIn(260, 11, 13, 20);

    gameBus.on(BUS_EVENTS.PAUSE_REQUEST, this.onPauseReq);
    gameBus.on(BUS_EVENTS.RESUME_REQUEST, this.onResumeReq);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      gameBus.off(BUS_EVENTS.PAUSE_REQUEST, this.onPauseReq);
      gameBus.off(BUS_EVENTS.RESUME_REQUEST, this.onResumeReq);
      gameBus.emit(BUS_EVENTS.SIGN_HINT, '');
      if (this.lightStamp) {
        this.lightStamp.destroy();
        this.lightStamp = null;
      }
      if (this.darknessMaskTex) {
        this.darknessMaskTex.destroy();
        this.darknessMaskTex = null;
      }
      for (const blk of this.arenaSealBlocks) {
        if (blk.scene) blk.destroy();
      }
      this.arenaSealBlocks = [];
      this.tweens.killAll();
      this.time.removeAllEvents();
    });
  }

  private setupDarknessOverlay(): void {
    if (!this.levelDef.darknessMask) return;
    this.darknessMaskTex = this.add.renderTexture(0, 0, GAME_WIDTH, GAME_HEIGHT).setOrigin(0, 0).setScrollFactor(0).setDepth(35);
    this.lightStamp = this.make.graphics({ x: 0, y: 0 });
    this.lightStamp.fillStyle(0xffffff, 1);
    this.lightStamp.fillCircle(0, 0, 74);
  }

  private setupCollisions(): void {
    // Solid terrain
    this.physics.add.collider(this.player, this.built.solidLayer);
    this.physics.add.collider(this.built.slimes, this.built.solidLayer);

    // One-way platforms (collide only when falling from above)
    this.physics.add.collider(this.player, this.built.oneWayLayer, undefined, (pObj, tileObj) => {
      const pBody = (pObj as Player).body as Phaser.Physics.Arcade.Body;
      const tile = tileObj as Phaser.Tilemaps.Tile;
      return pBody.velocity.y >= 0 && pBody.prev.y + pBody.height <= tile.pixelY + 6;
    });

    // Moving & Static platforms
    this.physics.add.collider(this.player, this.built.staticPlatforms);
    this.physics.add.collider(this.player, this.built.movingPlatforms);

    // Falling blocks
    this.physics.add.collider(this.player, this.built.fallingBlocks, (pObj, blkObj) => {
      const pBody = (pObj as Player).body as Phaser.Physics.Arcade.Body;
      const blk = blkObj as import('../entities/WorldObjects').FallingBlock;
      if (pBody.blocked.down || pBody.touching.down) {
        blk.stepOn();
      }
    });

    // Question blocks (hit from below)
    this.physics.add.collider(this.player, this.built.questionBlocks, (pObj, qObj) => {
      const pBody = (pObj as Player).body as Phaser.Physics.Arcade.Body;
      const qb = qObj as import('../entities/WorldObjects').QuestionBlock;
      if (pBody.blocked.up || pBody.touching.up) {
        this.activateQuestionBlock(qb);
      }
    });

    // Fake secret walls
    this.physics.add.overlap(this.player, this.built.fakeWalls, (_p, wallObj) => {
      const wall = wallObj as import('../entities/WorldObjects').FakeWall;
      const cluster = this.built.secretClusters.find((cl) => cl.walls.includes(wall));
      if (cluster && !cluster.revealed) {
        cluster.revealed = true;
        cluster.walls.forEach((w) => w.reveal());
        gameState.addSecret();
        audioManager.playSfx('sfx_power_up', { volume: 0.9 });
        gameBus.emit(BUS_EVENTS.TOAST, 'SECRET FOUND!');
      }
    });

    // Springs
    this.physics.add.overlap(this.player, this.built.springs, (pObj, spObj) => {
      const player = pObj as Player;
      const spring = spObj as import('../entities/WorldObjects').SpringMushroom;
      const pBody = player.body as Phaser.Physics.Arcade.Body;
      if (pBody.velocity.y >= -20) {
        pBody.setVelocityY(PLAYER_CONFIG.springBounceVelocity);
        spring.bounce();
      }
    });

    // Collectibles
    this.physics.add.overlap(this.player, this.built.coins, (_p, cObj) => {
      const coin = cObj as Collectible;
      if (coin.collected) return;
      coin.collect();
      this.rewardCoinPickup(coin.x, coin.y);
    });

    this.physics.add.overlap(this.player, this.built.fruits, (_p, fObj) => {
      const fruit = fObj as Collectible;
      if (fruit.collected) return;
      fruit.collect();
      gameState.addFruit(1);

      if (fruit.kind === 'rare_fruit') {
        gameState.addCoins(5);
        gameState.addKey();
        this.player.heal(1);
        if (this.levelDef.goalType === 'collect_keys') {
          this.keysCollected++;
          const req = this.levelDef.requiredCount ?? this.built.totalRoyalKeys;
          if (this.keysCollected >= req) {
            this.built.exitGate.unlock();
            gameState.setGoal('Enter the Exit Gate!', true);
          } else {
            gameState.setGoal(`Royal Fruits: ${this.keysCollected}/${req}`, false);
          }
          spawnFloatingText(this, fruit.x, fruit.y - 10, `KEY ${this.keysCollected}/${req}`, '#fde047');
        } else {
          spawnFloatingText(this, fruit.x, fruit.y - 10, '+5 COINS', '#fde047');
        }
      } else {
        const healed = this.player.heal(1);
        if (healed) {
          spawnFloatingText(this, fruit.x, fruit.y - 10, '+1 HEART', '#4ade80');
        } else {
          gameState.addCoins(2);
          spawnFloatingText(this, fruit.x, fruit.y - 10, '+2 COINS', '#fde047');
        }
      }
    });

    // Checkpoints (save progress + restore 1 missing heart!)
    this.physics.add.overlap(this.player, this.built.checkpoints, (_p, cpObj) => {
      const cp = cpObj as import('../entities/WorldObjects').Checkpoint;
      if (cp.activated) return;
      cp.activate();
      this.player.heal(1);
      this.respawnPoint = { x: cp.x, y: cp.y - 8 };
      const snap = gameState.getSnapshot();
      saveManager.saveCheckpoint({
        levelId: this.levelDef.id,
        checkpointId: cp.checkpointId,
        x: this.respawnPoint.x,
        y: this.respawnPoint.y,
        coins: snap.coins,
        fruits: snap.fruits,
        secrets: snap.secretsFound,
      });
    });

    // Spikes
    this.physics.add.overlap(this.player, this.built.spikes, (_p, spObj) => {
      const sp = spObj as Phaser.Physics.Arcade.Sprite;
      this.player.takeDamage(1, sp.x, () => this.handlePlayerDeath());
    });

    // Slimes vs Player (stomp from above OR take contact damage)
    this.physics.add.overlap(this.player, this.built.slimes, (pObj, sObj) => {
      this.handlePlayerSlimeContact(pObj as Player, sObj as Slime);
    });

    // Boss vs Player
    if (this.boss) {
      this.physics.add.overlap(this.player, this.boss, (pObj, bObj) => {
        const player = pObj as Player;
        const boss = bObj as SlimeKingBoss;
        if (boss.isDead || player.isDead) return;
        const pBody = player.body as Phaser.Physics.Arcade.Body;
        const bBody = boss.body as Phaser.Physics.Arcade.Body;
        if (pBody.velocity.y > 20 && pBody.bottom <= bBody.top + 18) {
          pBody.setVelocityY(player.isJumpHeld ? -310 : PLAYER_CONFIG.stompBounceVelocity);
          boss.takeDamage(1, player.x);
          this.triggerHitStop();
        } else {
          player.takeDamage(boss.damage, boss.x, () => this.handlePlayerDeath());
        }
      });
    }

    // Sword Slash vs Question Blocks & Slimes & Boss
    this.physics.add.overlap(this.player.slashZone, this.built.questionBlocks, (_s, qObj) => {
      const qb = qObj as import('../entities/WorldObjects').QuestionBlock;
      if (!this.player.attackHitIds.has(qb)) {
        this.player.attackHitIds.add(qb);
        this.spawnSwordImpactSparks(qb.x, qb.y);
        this.activateQuestionBlock(qb);
      }
    });

    this.physics.add.overlap(this.player.slashZone, this.built.slimes, (_s, sObj) => {
      const slime = sObj as Slime;
      if (!slime.isDead && !this.player.attackHitIds.has(slime)) {
        this.player.attackHitIds.add(slime);
        this.rewardSwordStrike(slime.x, slime.y, (dmg) => {
          slime.takeDamage(dmg, this.player.x, (dx, dy, dropCoin) =>
            this.onSlimeKilled(dx, dy, dropCoin)
          );
        });
        this.triggerHitStop();
      }
    });

    if (this.boss) {
      this.physics.add.overlap(this.player.slashZone, this.boss, (_s, bObj) => {
        const boss = bObj as SlimeKingBoss;
        if (!boss.isDead && !this.player.attackHitIds.has(boss)) {
          this.player.attackHitIds.add(boss);
          this.rewardSwordStrike(boss.x, boss.y, (dmg) => {
            boss.takeDamage(dmg, this.player.x);
          });
          this.triggerHitStop();
        }
      });
    }

    // Exit Gate
    this.physics.add.overlap(this.player, this.built.exitGate, () => {
      if (this.levelEnding || this.player.isDead) return;
      if (!this.built.exitGate.unlocked) {
        spawnFloatingText(this, this.built.exitGate.x, this.built.exitGate.y - 20, 'LOCKED!', '#fca5a5');
        return;
      }
      this.completeLevel();
    });
  }

  private handlePlayerSlimeContact(player: Player, slime: Slime): void {
    if (slime.isDead || player.isDead) return;
    const pBody = player.body as Phaser.Physics.Arcade.Body;
    const sBody = slime.body as Phaser.Physics.Arcade.Body;

    // Stomp check: player falling & feet above slime midpoint (hold Jump for high bounce!)
    if (pBody.velocity.y > 15 && pBody.bottom <= sBody.top + sBody.height * 0.65) {
      pBody.setVelocityY(player.isJumpHeld ? -310 : PLAYER_CONFIG.stompBounceVelocity);
      slime.takeDamage(1, player.x, (dx, dy, dropCoin) => this.onSlimeKilled(dx, dy, dropCoin));
      this.triggerHitStop();
    } else {
      player.takeDamage(slime.damage, slime.x, () => this.handlePlayerDeath());
    }
  }

  private onSlimeKilled(x: number, y: number, dropCoin: boolean): void {
    this.slimesDefeated++;
    gameState.addSlimeDefeated();
    if (this.levelDef.goalType === 'defeat_slimes') {
      const req = this.levelDef.requiredCount ?? 5;
      if (this.slimesDefeated >= req) {
        this.built.exitGate.unlock();
        gameState.setGoal('Enter the Exit Gate!', true);
      } else {
        gameState.setGoal(`Slimes Purged: ${this.slimesDefeated}/${req}`, false);
      }
    }

    if (dropCoin) {
      const coin = new Collectible(this, x, y - 4, 'coin');
      this.built.coins.push(coin);
      this.physics.add.overlap(this.player, coin, () => {
        if (coin.collected) return;
        coin.collect();
        this.rewardCoinPickup(coin.x, coin.y);
      });
    }
  }

  private spawnSwordImpactSparks(x: number, y: number, isCrit = false): void {
    spawnPixelBurst(this, x, y, {
      count: isCrit ? 12 : 8,
      colors: isCrit ? [0xfde047, 0xf97316, 0xffffff] : [0xf8fafc, 0xbae6fd, 0xfde047],
      speedMin: 40,
      speedMax: 110,
      gravityY: 160,
      lifespan: 240,
      depth: 26,
    });
  }

  private rewardSwordStrike(x: number, y: number, applyHit: (damage: number) => void): void {
    const res = gameState.registerCombo('strike');
    const isCrit = res.multiplier >= 3;
    const damage = isCrit ? 2 : 1;
    this.spawnSwordImpactSparks(x, y, isCrit);
    applyHit(damage);

    if (res.tieredUp) {
      spawnFloatingText(this, x, y - 16, `COMBO x${res.multiplier}!`, '#fde047');
    } else if (isCrit) {
      spawnFloatingText(this, x, y - 14, `CRIT x${res.multiplier}`, '#fb923c');
    } else if (res.combo >= 2) {
      spawnFloatingText(this, x, y - 12, `${res.combo} HIT`, '#bae6fd');
    }
  }

  private rewardCoinPickup(x: number, y: number): void {
    const res = gameState.registerCombo('coin');
    const bonusCoin = res.multiplier >= 3 ? 1 : 0;
    gameState.addCoins(1 + bonusCoin);
    if (res.tieredUp) {
      spawnFloatingText(this, x, y - 14, `COMBO x${res.multiplier}!`, '#fde047');
    } else if (bonusCoin > 0) {
      spawnFloatingText(this, x, y - 12, `+${1 + bonusCoin} (x${res.multiplier})`, '#fde047');
    }
  }

  private activateQuestionBlock(qb: import('../entities/WorldObjects').QuestionBlock): void {
    qb.trigger((rx, ry, kind) => {
      const item = new Collectible(this, rx, ry, kind);
      if (kind === 'coin') {
        this.built.coins.push(item);
        this.physics.add.overlap(this.player, item, () => {
          if (item.collected) return;
          item.collect();
          this.rewardCoinPickup(item.x, item.y);
        });
      } else {
        this.built.fruits.push(item);
        this.physics.add.overlap(this.player, item, () => {
          if (item.collected) return;
          item.collect();
          gameState.addFruit(1);
          const healed = this.player.heal(1);
          if (!healed) gameState.addCoins(2);
        });
      }
    });
  }

  private spawnBossMinion(x: number, y: number): void {
    if (this.summonedSlimes.filter((s) => !s.isDead).length >= 3) return;
    const slime = new Slime(this, x, y, 'green', this.levelDef.id);
    slime.play('slime_green_emerge');
    this.summonedSlimes.push(slime);
    this.physics.add.collider(slime, this.built.solidLayer);
    this.physics.add.overlap(this.player, slime, (pObj, sObj) => {
      this.handlePlayerSlimeContact(pObj as Player, sObj as Slime);
    });
    this.physics.add.overlap(this.player.slashZone, slime, (_s, sObj) => {
      const sl = sObj as Slime;
      if (!sl.isDead && !this.player.attackHitIds.has(sl)) {
        this.player.attackHitIds.add(sl);
        this.rewardSwordStrike(sl.x, sl.y, (dmg) => {
          sl.takeDamage(dmg, this.player.x, (dx, dy, dropCoin) => this.onSlimeKilled(dx, dy, dropCoin));
        });
        this.triggerHitStop();
      }
    });
  }

  private spawnBossGlob(x: number, y: number, vx: number, vy: number): void {
    const glob = this.physics.add.sprite(x, y, 'slime_king_glob').setDepth(19);
    (glob.body as Phaser.Physics.Arcade.Body).setVelocity(vx, vy);
    this.bossProjectiles.push(glob);

    this.physics.add.collider(glob, this.built.solidLayer, () => {
      spawnPixelBurst(this, glob.x, glob.y, { count: 5, color: 0xc084fc, lifespan: 200 });
      glob.destroy();
    });

    this.physics.add.overlap(this.player, glob, () => {
      if (!glob.active) return;
      this.player.takeDamage(1, glob.x, () => this.handlePlayerDeath());
      glob.destroy();
    });

    this.physics.add.overlap(this.player.slashZone, glob, () => {
      if (!glob.active) return;
      this.spawnSwordImpactSparks(glob.x, glob.y);
      gameState.registerCombo('strike');
      spawnFloatingText(this, glob.x, glob.y - 8, 'DEFLECT!', '#bae6fd');
      glob.destroy();
    });
  }

  private spawnBossShockwave(x: number, y: number): void {
    for (const dir of [-1, 1]) {
      const wave = this.add.rectangle(x + dir * 18, y - 4, 8, 8, 0xd946ef, 0.9).setDepth(19);
      this.physics.add.existing(wave);
      const body = wave.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      body.setVelocityX(dir * 130);

      this.physics.add.overlap(this.player, wave, () => {
        if (!wave.active) return;
        this.player.takeDamage(1, wave.x, () => this.handlePlayerDeath());
        wave.destroy();
      });

      this.time.delayedCall(650, () => {
        if (wave.scene) wave.destroy();
      });
    }
  }

  private sealBossArena(): void {
    if (this.arenaSealed || !this.boss) return;
    const sealX = Math.floor((this.boss.x - 196) / TILE_SIZE) * TILE_SIZE + TILE_SIZE / 2;
    // Wait until Knight has stepped comfortably past the gate threshold so they never get stuck inside it
    if (this.player.x <= sealX + 14) return;
    this.arenaSealed = true;
    const baseRow = 12;
    for (let i = 0; i < 6; i++) {
      const sy = (baseRow - i) * TILE_SIZE + TILE_SIZE / 2;
      const tileFrame = i % 2 === 0 ? TILES.SLATE_STONE : TILES.DIAMOND_BLOCK;
      const blk = this.physics.add.staticImage(sealX, sy, 'world_tileset_sheet', tileFrame).setDepth(13);
      this.physics.add.collider(this.player, blk);
      this.physics.add.collider(this.boss, blk);
      this.arenaSealBlocks.push(blk);
      spawnPixelBurst(this, sealX, sy, {
        count: 5,
        colors: [0x38bdf8, 0xe879f9],
        speedMin: 20,
        speedMax: 55,
        lifespan: 250,
      });
    }
    audioManager.playSfx('sfx_explosion', { volume: 0.45, rate: 0.8 });
    spawnFloatingText(this, sealX + 18, (baseRow - 3) * TILE_SIZE, 'ARENA SEALED!', '#f87171');
  }

  private unsealBossArena(): void {
    if (!this.arenaSealed && this.arenaSealBlocks.length === 0) return;
    this.arenaSealed = false;
    for (const blk of this.arenaSealBlocks) {
      if (blk.scene) {
        spawnPixelBurst(this, blk.x, blk.y, {
          count: 6,
          colors: [0x38bdf8, 0xffffff],
          speedMin: 25,
          speedMax: 75,
          lifespan: 280,
        });
        blk.destroy();
      }
    }
    this.arenaSealBlocks = [];
  }

  private triggerHitStop(): void {
    if (this.hitStopActive) return;
    this.hitStopActive = true;
    this.physics.world.pause();
    this.time.delayedCall(PLAYER_CONFIG.hitStopMs, () => {
      this.hitStopActive = false;
      if (!this.isPausedByOverlay && this.scene.isActive()) {
        this.physics.world.resume();
      }
    });
  }

  private handlePlayerDeath(): void {
    const deaths = gameState.addDeath();
    if (deaths >= PLAYER_CONFIG.maxDeathsPerAttempt) {
      this.physics.world.pause();
      gameBus.emit(BUS_EVENTS.GAME_OVER, {
        levelId: this.levelDef.id,
        levelName: this.levelDef.name,
        deaths,
      });
      return;
    }

    this.cameras.main.fadeOut(180, 11, 13, 20);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.player.respawnAt(this.respawnPoint.x, this.respawnPoint.y);
      // Reset boss if in boss level and player hasn't beaten him
      if (this.boss && !this.boss.isDead && this.built.bossSpawn) {
        this.unsealBossArena();
        this.boss.resetBoss(this.built.bossSpawn.x, this.built.bossSpawn.y);
        for (const ms of this.summonedSlimes) {
          if (ms.scene) ms.destroy();
        }
        this.summonedSlimes = [];
      }
      this.cameras.main.fadeIn(200, 11, 13, 20);
    });
  }

  private completeLevel(): void {
    this.levelEnding = true;
    this.physics.world.pause();
    audioManager.playSfx('sfx_power_up', { volume: 0.9 });

    gameState.markExitReached();
    const snap = gameState.getSnapshot();
    const stars = gameState.getEarnedStars();
    saveManager.recordLevelComplete({
      levelId: this.levelDef.id,
      elapsedMs: snap.elapsedMs,
      coins: snap.coins,
      fruits: snap.fruits,
      secretsFound: snap.secretsFound,
      deaths: snap.deaths,
      stars,
    });

    const isFinal = this.levelDef.id === LEVELS.length;
    if (isFinal) {
      gameBus.emit(BUS_EVENTS.VICTORY, {
        levelStats: snap,
        totals: saveManager.getCampaignTotals(),
      });
    } else {
      gameBus.emit(BUS_EVENTS.LEVEL_COMPLETE, {
        levelId: this.levelDef.id,
        levelName: this.levelDef.name,
        elapsedMs: snap.elapsedMs,
        coins: snap.coins,
        fruits: snap.fruits,
        score: snap.score,
        bestCombo: snap.bestCombo,
        secretsFound: snap.secretsFound,
        totalSecrets: snap.totalSecrets,
        deaths: snap.deaths,
        tasks: snap.tasks,
        stars,
        isFinalLevel: false,
      });
    }
  }

  pauseGameplay(): void {
    if (this.isPausedByOverlay || this.levelEnding) return;
    this.isPausedByOverlay = true;
    this.physics.world.pause();
    this.tweens.pauseAll();
    audioManager.setPausedDuck(true);
  }

  resumeGameplay(): void {
    if (!this.isPausedByOverlay) return;
    this.isPausedByOverlay = false;
    if (!this.hitStopActive && !this.levelEnding) {
      this.physics.world.resume();
    }
    this.tweens.resumeAll();
    audioManager.setPausedDuck(false);
  }

  update(_time: number, delta: number): void {
    if (this.isPausedByOverlay || this.levelEnding) return;

    const { pausePressed } = this.player.updatePlayer(delta);
    if (pausePressed) {
      this.pauseGameplay();
      gameBus.emit(BUS_EVENTS.PAUSE_REQUEST);
      return;
    }

    if (!this.player.isDead) {
      gameState.addElapsedMs(delta);
      gameState.tickCombo(delta);
      // Throttle HUD timer emission slightly via direct call every ~120ms or on changes
      if (Math.floor((gameState.getSnapshot().elapsedMs - delta) / 200) !== Math.floor(gameState.getSnapshot().elapsedMs / 200)) {
        gameState.emit();
      }
    }

    // Sync moving platforms and carry standing Knight cleanly with zero jitter
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    for (const mp of this.built.movingPlatforms) {
      mp.syncMotion();
      if (
        !this.player.isDead &&
        (pBody.blocked.down || pBody.touching.down) &&
        Math.abs(pBody.bottom - mp.getBounds().top) <= 5 &&
        pBody.right > mp.getBounds().left &&
        pBody.left < mp.getBounds().right
      ) {
        this.player.x += mp.deltaX;
        this.player.y += mp.deltaY;
      }
    }

    // Update slimes AI
    for (const slime of this.built.slimes) {
      slime.updateAI(delta, this.player, this.built.solidLayer);
    }
    for (const sSlime of this.summonedSlimes) {
      if (sSlime.active) sSlime.updateAI(delta, this.player, this.built.solidLayer);
    }

    // Update Boss AI & seal arena once fight begins
    if (this.boss && !this.boss.isDead) {
      this.boss.updateAI(delta, this.player);
      if (this.boss.activated && !this.arenaSealed && this.player.x > this.boss.x - 165) {
        this.sealBossArena();
      }
    }

    // Pit / liquid hazard death check (row >= 14 liquid or falling below world)
    if (!this.player.isDead) {
      const col = Math.floor(this.player.x / TILE_SIZE);
      const row = Math.floor((pBody.bottom - 2) / TILE_SIZE);
      const tileChar = this.levelDef.rows[row]?.[col];
      if (
        tileChar === '~' ||
        tileChar === 'W' ||
        this.player.y > this.built.worldHeight + 16
      ) {
        this.player.triggerDeath(() => this.handlePlayerDeath());
      }
    }

    // Tutorial Signpost proximity check
    let nearestSign = '';
    for (const s of this.built.signs) {
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, s.x, s.y) < 28) {
        nearestSign = s.text;
        break;
      }
    }
    if (nearestSign !== this.activeSignText) {
      this.activeSignText = nearestSign;
      gameBus.emit(BUS_EVENTS.SIGN_HINT, nearestSign);
    }

    // Ambient floating pixel leaves/embers
    this.ambientTimer += delta;
    if (this.ambientTimer >= 450) {
      this.ambientTimer = 0;
      const rx = this.cameras.main.scrollX + Phaser.Math.Between(10, GAME_WIDTH - 10);
      const ry = Phaser.Math.Between(12, 80);
      spawnPixelBurst(this, rx, ry, {
        count: 1,
        color: this.built.theme.particleColor,
        speedMin: 6,
        speedMax: 16,
        gravityY: 18,
        lifespan: 1800,
        angleDeg: 110,
        spreadDeg: 35,
        depth: 8,
      });
    }

    // Level 4 Darkness Vignette centered on Knight
    if (this.darknessMaskTex && this.lightStamp) {
      this.darknessMaskTex.clear();
      this.darknessMaskTex.fill(0x05070c, 0.84);
      const screenX = Math.round(this.player.x - this.cameras.main.scrollX);
      const screenY = Math.round(this.player.y - this.cameras.main.scrollY);
      this.darknessMaskTex.erase(this.lightStamp, screenX, screenY);
    }
  }
}
