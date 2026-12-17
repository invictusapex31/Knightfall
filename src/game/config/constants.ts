export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 270;
export const TILE_SIZE = 16;

export const PHYSICS_GRAVITY = 900;

export const PLAYER_CONFIG = {
  maxHealth: 5,
  maxSpeedX: 124,
  groundAccel: 1120,
  groundDrag: 1050,
  airAccel: 760,
  airDrag: 260,
  jumpVelocity: -340,
  jumpCutMultiplier: 0.48,
  coyoteTimeMs: 120,
  jumpBufferMs: 115,
  rollSpeed: 195,
  rollDurationMs: 240,
  rollCooldownMs: 480,
  attackDurationMs: 130,
  attackCooldownMs: 340,
  attackLungeSpeed: 55,
  attackHitboxW: 24,
  attackHitboxH: 20,
  invulnMs: 1200,
  hitStopMs: 55,
  maxDeathsPerAttempt: 5,
  springBounceVelocity: -430,
  stompBounceVelocity: -245,
} as const;

export const ENEMY_CONFIG = {
  greenSlime: {
    hp: 2,
    speed: 26,
    chaseSpeed: 44,
    detectRange: 84,
    lungeRange: 44,
    lungeCooldownMs: 1400,
    damage: 1,
    score: 25,
  },
  purpleSlime: {
    hp: 3,
    speed: 38,
    chaseSpeed: 64,
    detectRange: 112,
    lungeRange: 58,
    lungeCooldownMs: 1100,
    damage: 1,
    level5Damage: 2,
    score: 50,
  },
  boss: {
    maxHp: 20,
    phase2Hp: 13,
    phase3Hp: 6,
    score: 500,
  },
} as const;

export const SAVE_VERSION = 1;
export const SAVE_STORAGE_KEY = 'knightfall_lost_kingdom_save_v1';
