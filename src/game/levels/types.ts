import { LevelThemeId } from '../config/tileset';

export type LevelGoalType = 'reach_exit' | 'collect_keys' | 'defeat_slimes' | 'defeat_boss';

export type TaskMetric =
  | 'exit'
  | 'coins'
  | 'fruits'
  | 'slimes'
  | 'secrets'
  | 'keys'
  | 'boss'
  | 'low_deaths';

export interface LevelTaskDef {
  id: string;
  label: string;
  metric: TaskMetric;
  target: number;
  isPrimary: boolean;
  bonusCoins: number;
}

export interface WorldTextLabel {
  col: number;
  row: number;
  text: string;
}

export interface LevelDefinition {
  id: number;
  name: string;
  subtitle: string;
  theme: LevelThemeId;
  goalType: LevelGoalType;
  goalDescription: string;
  requiredCount?: number;
  darknessMask?: boolean;
  tasks: LevelTaskDef[];
  worldTexts: WorldTextLabel[];
  signHints: string[];
  rows: string[];
}
