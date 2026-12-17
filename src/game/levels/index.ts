import { level1 } from './level1';
import { level2 } from './level2';
import { level3 } from './level3';
import { level4 } from './level4';
import { level5 } from './level5';
import { LevelDefinition } from './types';

export const LEVELS: LevelDefinition[] = [level1, level2, level3, level4, level5];

export function getLevelById(id: number): LevelDefinition {
  return LEVELS.find((l) => l.id === id) ?? level1;
}
