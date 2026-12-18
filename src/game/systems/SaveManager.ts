import { SAVE_STORAGE_KEY, SAVE_VERSION } from '../config/constants';

export interface LevelBestStats {
  completed: boolean;
  bestTimeMs: number | null;
  bestCoins: number;
  bestFruits: number;
  bestSecrets: number;
  fewestDeaths: number | null;
  bestStars: number;
}

export interface AudioSettings {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
}

export interface CheckpointSnapshot {
  levelId: number;
  checkpointId: number;
  x: number;
  y: number;
  coins: number;
  fruits: number;
  secrets: number;
}

export interface SaveData {
  version: number;
  unlockedLevel: number;
  currentLevel: number;
  levels: Record<number, LevelBestStats>;
  settings: AudioSettings;
  checkpoint: CheckpointSnapshot | null;
}

function createEmptyLevelStats(): LevelBestStats {
  return {
    completed: false,
    bestTimeMs: null,
    bestCoins: 0,
    bestFruits: 0,
    bestSecrets: 0,
    fewestDeaths: null,
    bestStars: 0,
  };
}

const TOTAL_LEVELS = 8;

export function createDefaultSave(): SaveData {
  const levels: Record<number, LevelBestStats> = {};
  for (let id = 1; id <= TOTAL_LEVELS; id++) {
    levels[id] = createEmptyLevelStats();
  }
  return {
    version: SAVE_VERSION,
    unlockedLevel: 1,
    currentLevel: 1,
    levels,
    settings: {
      musicVolume: 0.55,
      sfxVolume: 0.75,
      muted: false,
    },
    checkpoint: null,
  };
}

function clamp01(val: unknown, fallback: number): number {
  if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
  return Math.max(0, Math.min(1, val));
}

function validateSave(raw: unknown): SaveData {
  const def = createDefaultSave();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Record<string, unknown>;
  if (obj.version !== SAVE_VERSION) return def;

  const unlockedLevel =
    typeof obj.unlockedLevel === 'number' && obj.unlockedLevel >= 1 && obj.unlockedLevel <= TOTAL_LEVELS
      ? Math.floor(obj.unlockedLevel)
      : 1;
  const currentLevel =
    typeof obj.currentLevel === 'number' && obj.currentLevel >= 1 && obj.currentLevel <= TOTAL_LEVELS
      ? Math.floor(obj.currentLevel)
      : unlockedLevel;

  const levels: Record<number, LevelBestStats> = { ...def.levels };
  if (obj.levels && typeof obj.levels === 'object') {
    const rawLevels = obj.levels as Record<string, unknown>;
    for (let id = 1; id <= TOTAL_LEVELS; id++) {
      const entry = rawLevels[String(id)];
      if (entry && typeof entry === 'object') {
        const e = entry as Record<string, unknown>;
        levels[id] = {
          completed: Boolean(e.completed),
          bestTimeMs: typeof e.bestTimeMs === 'number' && e.bestTimeMs > 0 ? e.bestTimeMs : null,
          bestCoins: typeof e.bestCoins === 'number' ? Math.max(0, Math.floor(e.bestCoins)) : 0,
          bestFruits: typeof e.bestFruits === 'number' ? Math.max(0, Math.floor(e.bestFruits)) : 0,
          bestSecrets: typeof e.bestSecrets === 'number' ? Math.max(0, Math.floor(e.bestSecrets)) : 0,
          fewestDeaths: typeof e.fewestDeaths === 'number' && e.fewestDeaths >= 0 ? Math.floor(e.fewestDeaths) : null,
          bestStars: typeof e.bestStars === 'number' ? Math.max(0, Math.min(3, Math.floor(e.bestStars))) : 0,
        };
      }
    }
  }

  const rawSettings = (obj.settings && typeof obj.settings === 'object' ? obj.settings : {}) as Record<string, unknown>;
  const settings: AudioSettings = {
    musicVolume: clamp01(rawSettings.musicVolume, def.settings.musicVolume),
    sfxVolume: clamp01(rawSettings.sfxVolume, def.settings.sfxVolume),
    muted: Boolean(rawSettings.muted),
  };

  let checkpoint: CheckpointSnapshot | null = null;
  if (obj.checkpoint && typeof obj.checkpoint === 'object') {
    const cp = obj.checkpoint as Record<string, unknown>;
    if (
      typeof cp.levelId === 'number' &&
      typeof cp.checkpointId === 'number' &&
      typeof cp.x === 'number' &&
      typeof cp.y === 'number'
    ) {
      checkpoint = {
        levelId: Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(cp.levelId))),
        checkpointId: Math.floor(cp.checkpointId),
        x: cp.x,
        y: cp.y,
        coins: typeof cp.coins === 'number' ? Math.max(0, Math.floor(cp.coins)) : 0,
        fruits: typeof cp.fruits === 'number' ? Math.max(0, Math.floor(cp.fruits)) : 0,
        secrets: typeof cp.secrets === 'number' ? Math.max(0, Math.floor(cp.secrets)) : 0,
      };
    }
  }

  return {
    version: SAVE_VERSION,
    unlockedLevel,
    currentLevel,
    levels,
    settings,
    checkpoint,
  };
}

class SaveManagerClass {
  private data: SaveData;

  constructor() {
    this.data = this.load();
  }

  load(): SaveData {
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return createDefaultSave();
      return validateSave(JSON.parse(raw));
    } catch {
      return createDefaultSave();
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota or private mode failures
    }
  }

  getData(): SaveData {
    return this.data;
  }

  hasContinueSave(): boolean {
    return (
      this.data.unlockedLevel > 1 ||
      Boolean(this.data.levels[1]?.completed) ||
      this.data.checkpoint !== null
    );
  }

  getSettings(): AudioSettings {
    return { ...this.data.settings };
  }

  updateSettings(partial: Partial<AudioSettings>): AudioSettings {
    this.data.settings = {
      musicVolume:
        partial.musicVolume !== undefined
          ? clamp01(partial.musicVolume, this.data.settings.musicVolume)
          : this.data.settings.musicVolume,
      sfxVolume:
        partial.sfxVolume !== undefined
          ? clamp01(partial.sfxVolume, this.data.settings.sfxVolume)
          : this.data.settings.sfxVolume,
      muted: partial.muted !== undefined ? partial.muted : this.data.settings.muted,
    };
    this.persist();
    return this.getSettings();
  }

  setCurrentLevel(levelId: number): void {
    this.data.currentLevel = Math.max(1, Math.min(TOTAL_LEVELS, levelId));
    this.persist();
  }

  saveCheckpoint(cp: CheckpointSnapshot): void {
    this.data.checkpoint = cp;
    this.data.currentLevel = cp.levelId;
    this.persist();
  }

  clearCheckpoint(): void {
    this.data.checkpoint = null;
    this.persist();
  }

  recordLevelComplete(stats: {
    levelId: number;
    elapsedMs: number;
    coins: number;
    fruits: number;
    secretsFound: number;
    deaths: number;
    stars: number;
  }): void {
    const prev = this.data.levels[stats.levelId] ?? createEmptyLevelStats();
    this.data.levels[stats.levelId] = {
      completed: true,
      bestTimeMs:
        prev.bestTimeMs === null ? stats.elapsedMs : Math.min(prev.bestTimeMs, stats.elapsedMs),
      bestCoins: Math.max(prev.bestCoins, stats.coins),
      bestFruits: Math.max(prev.bestFruits, stats.fruits),
      bestSecrets: Math.max(prev.bestSecrets, stats.secretsFound),
      fewestDeaths:
        prev.fewestDeaths === null ? stats.deaths : Math.min(prev.fewestDeaths, stats.deaths),
      bestStars: Math.max(prev.bestStars ?? 0, stats.stars),
    };
    if (stats.levelId >= this.data.unlockedLevel && stats.levelId < TOTAL_LEVELS) {
      this.data.unlockedLevel = stats.levelId + 1;
    }
    this.data.currentLevel = Math.min(TOTAL_LEVELS, stats.levelId + 1);
    this.data.checkpoint = null;
    this.persist();
  }

  getCampaignTotals() {
    let totalTimeMs = 0;
    let totalCoins = 0;
    let totalFruits = 0;
    let totalSecrets = 0;
    let totalDeaths = 0;
    let totalStars = 0;
    for (let id = 1; id <= TOTAL_LEVELS; id++) {
      const s = this.data.levels[id];
      if (!s) continue;
      totalTimeMs += s.bestTimeMs ?? 0;
      totalCoins += s.bestCoins;
      totalFruits += s.bestFruits;
      totalSecrets += s.bestSecrets;
      totalDeaths += s.fewestDeaths ?? 0;
      totalStars += s.bestStars ?? 0;
    }
    return { totalTimeMs, totalCoins, totalFruits, totalSecrets, totalDeaths, totalStars };
  }

  resetSave(): void {
    const settings = this.getSettings();
    this.data = createDefaultSave();
    this.data.settings = settings;
    this.persist();
  }
}

export const saveManager = new SaveManagerClass();
