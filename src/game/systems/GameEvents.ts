import Phaser from 'phaser';
import { TaskMetric } from '../levels/types';

export type ScreenMode =
  | 'LOADING'
  | 'MENU'
  | 'LEVEL_SELECT'
  | 'SETTINGS'
  | 'CREDITS'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER'
  | 'VICTORY'
  | 'ERROR';

export interface TaskProgress {
  id: string;
  label: string;
  metric: TaskMetric;
  current: number;
  target: number;
  completed: boolean;
  isPrimary: boolean;
  bonusCoins: number;
}

export interface HudSnapshot {
  levelId: number;
  levelName: string;
  levelSubtitle: string;
  health: number;
  maxHealth: number;
  coins: number;
  fruits: number;
  score: number;
  comboCount: number;
  comboMultiplier: number;
  comboTimerMs: number;
  comboMaxTimerMs: number;
  bestCombo: number;
  secretsFound: number;
  totalSecrets: number;
  slimesDefeated: number;
  deaths: number;
  elapsedMs: number;
  goalText: string;
  gateUnlocked: boolean;
  tasks: TaskProgress[];
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
}

export interface LevelCompletePayload {
  levelId: number;
  levelName: string;
  elapsedMs: number;
  coins: number;
  fruits: number;
  score: number;
  bestCombo: number;
  secretsFound: number;
  totalSecrets: number;
  deaths: number;
  tasks: TaskProgress[];
  stars: number;
  isFinalLevel: boolean;
}

export interface CampaignTotalsPayload {
  totalTimeMs: number;
  totalCoins: number;
  totalFruits: number;
  totalSecrets: number;
  totalDeaths: number;
  totalStars: number;
}

export const gameBus = new Phaser.Events.EventEmitter();

export const BUS_EVENTS = {
  LOAD_PROGRESS: 'load:progress',
  LOAD_COMPLETE: 'load:complete',
  ASSET_ERROR: 'load:error',
  HUD_UPDATE: 'hud:update',
  SIGN_HINT: 'world:sign',
  TOAST: 'world:toast',
  LEVEL_INTRO: 'level:intro',
  LEVEL_COMPLETE: 'level:complete',
  GAME_OVER: 'game:over',
  VICTORY: 'game:victory',
  PAUSE_REQUEST: 'game:pause_request',
  RESUME_REQUEST: 'game:resume_request',
  AUDIO_UNLOCKED: 'audio:unlocked',
} as const;
