import { PLAYER_CONFIG } from '../config/constants';
import { LevelTaskDef } from '../levels/types';
import { audioManager } from './AudioManager';
import { BUS_EVENTS, gameBus, HudSnapshot, TaskProgress } from './GameEvents';

const COMBO_WINDOW_MS = 3200;

function computeMultiplier(combo: number): number {
  if (combo >= 10) return 4;
  if (combo >= 6) return 3;
  if (combo >= 3) return 2;
  return 1;
}

class GameStateManager {
  private state: HudSnapshot = {
    levelId: 1,
    levelName: 'The Forgotten Forest',
    levelSubtitle: 'The slime blight begins at the edge of Eldermere.',
    health: PLAYER_CONFIG.maxHealth,
    maxHealth: PLAYER_CONFIG.maxHealth,
    coins: 0,
    fruits: 0,
    score: 0,
    comboCount: 0,
    comboMultiplier: 1,
    comboTimerMs: 0,
    comboMaxTimerMs: COMBO_WINDOW_MS,
    bestCombo: 0,
    secretsFound: 0,
    totalSecrets: 2,
    slimesDefeated: 0,
    deaths: 0,
    elapsedMs: 0,
    goalText: 'Reach the Exit Gate',
    gateUnlocked: true,
    tasks: [],
    bossActive: false,
    bossName: 'The Slime King',
    bossHp: 0,
    bossMaxHp: 20,
    bossPhase: 1,
  };

  private keysCollected = 0;
  private bossDefeated = false;
  private exitReached = false;

  resetForLevel(params: {
    levelId: number;
    levelName: string;
    levelSubtitle: string;
    totalSecrets: number;
    goalText: string;
    gateUnlocked: boolean;
    tasks: LevelTaskDef[];
    coins?: number;
    fruits?: number;
    secretsFound?: number;
    bossName?: string;
    bossMaxHp?: number;
  }): void {
    this.keysCollected = 0;
    this.bossDefeated = false;
    this.exitReached = false;

    const tasks: TaskProgress[] = params.tasks.map((t) => ({
      ...t,
      current: 0,
      completed: false,
    }));

    this.state = {
      levelId: params.levelId,
      levelName: params.levelName,
      levelSubtitle: params.levelSubtitle,
      health: PLAYER_CONFIG.maxHealth,
      maxHealth: PLAYER_CONFIG.maxHealth,
      coins: params.coins ?? 0,
      fruits: params.fruits ?? 0,
      score: 0,
      comboCount: 0,
      comboMultiplier: 1,
      comboTimerMs: 0,
      comboMaxTimerMs: COMBO_WINDOW_MS,
      bestCombo: 0,
      secretsFound: params.secretsFound ?? 0,
      totalSecrets: params.totalSecrets,
      slimesDefeated: 0,
      deaths: 0,
      elapsedMs: 0,
      goalText: params.goalText,
      gateUnlocked: params.gateUnlocked,
      tasks,
      bossActive: false,
      bossName: params.bossName ?? 'The Slime King',
      bossHp: 0,
      bossMaxHp: params.bossMaxHp ?? 20,
      bossPhase: 1,
    };

    this.evaluateTasks(true);
    this.emit();
  }

  getSnapshot(): HudSnapshot {
    return {
      ...this.state,
      tasks: this.state.tasks.map((t) => ({ ...t })),
    };
  }

  setHealth(hp: number): void {
    this.state.health = Math.max(0, Math.min(this.state.maxHealth, hp));
    this.emit();
  }

  registerCombo(kind: 'strike' | 'coin'): { combo: number; multiplier: number; tieredUp: boolean } {
    const prevMult = this.state.comboMultiplier;
    this.state.comboCount += 1;
    this.state.comboTimerMs = COMBO_WINDOW_MS;
    this.state.comboMultiplier = computeMultiplier(this.state.comboCount);
    if (this.state.comboCount > this.state.bestCombo) {
      this.state.bestCombo = this.state.comboCount;
    }

    const basePts = kind === 'strike' ? 25 : 10;
    this.state.score += basePts * this.state.comboMultiplier;

    const tieredUp = this.state.comboMultiplier > prevMult;
    this.emit();
    return {
      combo: this.state.comboCount,
      multiplier: this.state.comboMultiplier,
      tieredUp,
    };
  }

  tickCombo(dt: number): void {
    if (this.state.comboCount <= 0) return;
    this.state.comboTimerMs = Math.max(0, this.state.comboTimerMs - dt);
    if (this.state.comboTimerMs === 0) {
      this.state.comboCount = 0;
      this.state.comboMultiplier = 1;
      this.emit();
    }
  }

  resetCombo(): void {
    if (this.state.comboCount === 0) return;
    this.state.comboCount = 0;
    this.state.comboMultiplier = 1;
    this.state.comboTimerMs = 0;
    this.emit();
  }

  addScore(points: number): void {
    this.state.score += points;
    this.emit();
  }

  addCoins(amount: number): void {
    this.state.coins += amount;
    this.evaluateTasks();
    this.emit();
  }

  addFruit(amount = 1): void {
    this.state.fruits += amount;
    this.state.score += 30 * this.state.comboMultiplier;
    this.evaluateTasks();
    this.emit();
  }

  addKey(): void {
    this.keysCollected += 1;
    this.state.score += 100;
    this.evaluateTasks();
    this.emit();
  }

  addSlimeDefeated(): void {
    this.state.slimesDefeated += 1;
    this.state.score += 50 * this.state.comboMultiplier;
    this.evaluateTasks();
    this.emit();
  }

  addSecret(): void {
    this.state.secretsFound = Math.min(this.state.totalSecrets, this.state.secretsFound + 1);
    this.state.score += 150;
    this.evaluateTasks();
    this.emit();
  }

  markBossDefeated(): void {
    this.bossDefeated = true;
    this.state.score += 500;
    this.evaluateTasks();
    this.emit();
  }

  markExitReached(): void {
    this.exitReached = true;
    this.evaluateTasks(true);
    this.emit();
  }

  addDeath(): number {
    this.state.deaths += 1;
    this.resetCombo();
    this.evaluateTasks(true);
    this.emit();
    return this.state.deaths;
  }

  addElapsedMs(dt: number): void {
    this.state.elapsedMs += dt;
  }

  setGoal(goalText: string, gateUnlocked: boolean): void {
    this.state.goalText = goalText;
    this.state.gateUnlocked = gateUnlocked;
    this.emit();
  }

  setBossState(active: boolean, hp: number, maxHp: number, phase: number): void {
    this.state.bossActive = active;
    this.state.bossHp = Math.max(0, hp);
    this.state.bossMaxHp = maxHp;
    this.state.bossPhase = phase;
    this.emit();
  }

  private evaluateTasks(silent = false): void {
    let newlyCompletedBonus = 0;
    let newlyCompletedLabel = '';

    for (const task of this.state.tasks) {
      let val = 0;
      switch (task.metric) {
        case 'coins':
          val = this.state.coins;
          break;
        case 'fruits':
          val = this.state.fruits;
          break;
        case 'slimes':
          val = this.state.slimesDefeated;
          break;
        case 'secrets':
          val = this.state.secretsFound;
          break;
        case 'keys':
          val = this.keysCollected;
          break;
        case 'boss':
          val = this.bossDefeated ? 1 : 0;
          break;
        case 'exit':
          val = this.exitReached ? 1 : 0;
          break;
        case 'low_deaths':
          val = this.exitReached && this.state.deaths <= task.target ? 1 : 0;
          break;
      }

      if (task.metric === 'low_deaths') {
        task.current = this.state.deaths;
        task.completed = this.exitReached && this.state.deaths <= task.target;
      } else {
        task.current = Math.min(task.target, val);
        const nowDone = val >= task.target;
        if (nowDone && !task.completed && !silent && !task.isPrimary) {
          newlyCompletedBonus += task.bonusCoins;
          newlyCompletedLabel = task.label;
        }
        task.completed = nowDone;
      }
    }

    if (newlyCompletedBonus > 0) {
      this.state.coins += newlyCompletedBonus;
      audioManager.playSfx('sfx_power_up', { volume: 0.75 });
      gameBus.emit(BUS_EVENTS.TOAST, `TASK COMPLETE: ${newlyCompletedLabel} (+${newlyCompletedBonus} COINS)`);
    }
  }

  getEarnedStars(): number {
    if (this.state.tasks.length === 0) return 1;
    const completedCount = this.state.tasks.filter((t) => t.completed).length;
    return Math.max(1, Math.min(3, completedCount));
  }

  emit(): void {
    gameBus.emit(BUS_EVENTS.HUD_UPDATE, this.getSnapshot());
  }
}

export const gameState = new GameStateManager();
