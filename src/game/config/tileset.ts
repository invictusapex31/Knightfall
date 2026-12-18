/**
 * Verified tile index map for world_tileset.png (256x256, 16x16 grid, index = row * 16 + col).
 */
export const TILES = {
  // Row 0: Surface grass/stone tops & bridge
  GRASS_GREEN_TOP: 0,
  DIRT_PEBBLE: 1,
  SAND_TOP: 2,
  SAND_PEBBLE: 3,
  GOLD_GRASS_TOP: 4,
  RED_EARTH_PEBBLE: 5,
  TEAL_GRASS_TOP: 6,
  ICE_TOP: 7,
  SLATE_STONE: 8,
  BRIDGE_WOOD_L: 9,
  BRIDGE_WOOD_M: 10,
  BRIDGE_WOOD_R: 11,

  // Row 1: Sub-surface & bricks
  DIRT_SOLID: 16,
  DIRT_ALT: 17,
  SAND_BRICK: 18,
  SAND_ALT: 19,
  RED_BRICK: 20,
  RED_ALT: 21,
  SLATE_BRICK: 22,
  SNOW_SLATE_TOP: 23,
  SLATE_PEBBLE: 24,
  BRIDGE_SAND_L: 25,
  BRIDGE_SAND_M: 26,
  BRIDGE_SAND_R: 27,

  // Row 2: ?-blocks, !-blocks, diamond, bricks
  Q_BLOCK_BROWN: 32,
  EXCL_BLOCK_BROWN: 33,
  SAND_MOSS_TOP: 34,
  Q_BLOCK_SAND: 35,
  Q_BLOCK_RED: 36,
  EXCL_BLOCK_RED: 37,
  DIAMOND_BLOCK: 38,
  Q_BLOCK_SLATE: 39,
  EXCL_BLOCK_SLATE: 40,
  BRIDGE_RED_L: 41,
  BRIDGE_RED_M: 42,
  BRIDGE_RED_R: 43,

  // Row 3: Trees, crates, signposts, fences
  TREE_GREEN_TOP: 48,
  BUSH_GREEN_TOP: 49,
  EXCL_BLOCK_SAND: 50,
  TREE_GOLD_TOP: 53,
  TREE_TEAL_TOP: 54,
  CRATE_BROWN: 55,
  SIGNPOST: 56,
  FENCE: 57,

  // Row 4: Tree trunks/mid & alt props
  TREE_GREEN_MID: 64,
  BUSH_GREEN_SMALL: 65,
  TREE_GOLD_MID: 69,
  TREE_TEAL_MID: 70,
  CRATE_RED: 71,
  SIGNPOST_DARK: 72,
  FENCE_DARK: 73,

  // Row 5: Tree bases, palm canopy, red mushrooms
  TREE_GREEN_BASE: 80,
  BUSH_GREEN_TINY: 81,
  PALM_TOP_L: 82,
  PALM_TOP_M: 83,
  PALM_TOP_R: 84,
  TREE_GOLD_BASE: 85,
  TREE_TEAL_BASE: 86,
  MUSHROOM_RED_BIG: 87,
  MUSHROOM_RED_SMALL: 88,

  // Row 6: Bushes & orange mushrooms
  BUSH_FLOWER: 97,
  PALM_TRUNK_TOP: 99,
  BUSH_GOLD_BIG: 101,
  BUSH_TEAL_BIG: 102,
  MUSHROOM_ORANGE_BIG: 103,
  MUSHROOM_ORANGE_SMALL: 104,

  // Row 7: Bottles & purple mushrooms
  POTION_GREEN: 112,
  POTION_GOLD: 113,
  PALM_TRUNK_MID: 115,
  BUSH_GOLD_SMALL: 117,
  BUSH_TEAL_SMALL: 118,
  MUSHROOM_PURPLE_BIG: 119,
  MUSHROOM_PURPLE_SMALL: 120,

  // Row 8: Bottles, pumpkin, teal mushrooms
  POTION_BLUE: 128,
  POTION_PURPLE: 129,
  WOOD_POST: 130,
  PALM_TRUNK_BASE: 131,
  PUMPKIN: 132,
  BUSH_GOLD_TINY: 133,
  BUSH_TEAL_TINY: 134,
  MUSHROOM_TEAL_BIG: 135,
  MUSHROOM_TEAL_SMALL: 136,

  // Rows 9..15: Original Sky & Water/Lava tileset backdrop columns
  SKY_BLUE_LIGHT: 176,
  SKY_BLUE_WAVE: 192,
  SKY_BLUE_DEEP: 208,
  SKY_BLUE_ABYSS_WAVE: 224,
  SKY_BLUE_ABYSS: 240,

  SKY_PEACH_LIGHT: 177,
  SKY_PEACH_WAVE: 193,
  SKY_GOLD_DEEP: 209,
  SKY_GOLD_ABYSS_WAVE: 225,
  SKY_GOLD_ABYSS: 241,

  SKY_PLUM_LIGHT: 178,
  SKY_PLUM_WAVE: 194,
  SKY_PLUM_DEEP: 210,
  SKY_PLUM_ABYSS_WAVE: 226,
  SKY_PLUM_ABYSS: 242,

  SKY_SLATE_LIGHT: 179,
  SKY_SLATE_WAVE: 195,
  SKY_SLATE_DEEP: 211,
  SKY_SLATE_ABYSS_WAVE: 227,
  SKY_SLATE_ABYSS: 243,

  WATER_BLUE_WAVE: 160,
  WATER_BLUE_FILL: 176,
  WATER_TEAL_WAVE: 148,
  WATER_TEAL_FILL: 164,
  WATER_PURPLE_WAVE: 180,
  WATER_PURPLE_FILL: 196,
  LAVA_ORANGE_WAVE: 212,
  LAVA_ORANGE_FILL: 228,
} as const;

export type LevelThemeId = 'forest' | 'valley' | 'ruins' | 'dungeon' | 'castle' | 'frost' | 'sanctum';

export interface LevelThemePalette {
  id: LevelThemeId;
  // Original tileset background strips (NO solid colored rectangles!)
  bgTopTile: number;
  bgTopWaveTile: number;
  bgMidTile: number;
  bgBotWaveTile: number;
  bgBotDeepTile: number;
  bgTint: number;

  groundTop: number;
  groundFill: number;
  groundAlt: number;
  oneWayTile: number;
  bridgeTiles: [number, number, number];
  qBlockTile: number;
  usedBlockTile: number;
  fakeWallTile: number;
  fallingTile: number;
  liquidWaveTile: number;
  liquidFillTile: number;
  liquidTint: number;
  platformVariant: 'green' | 'brown' | 'gold' | 'ice';
  treeTiles: [number, number, number];
  bushTile: number;
  ambientTint: number;
  particleColor: number;
  worldTextColor: string;
}

export const LEVEL_THEMES: Record<LevelThemeId, LevelThemePalette> = {
  forest: {
    id: 'forest',
    bgTopTile: TILES.SKY_BLUE_LIGHT,
    bgTopWaveTile: TILES.SKY_BLUE_WAVE,
    bgMidTile: TILES.SKY_BLUE_DEEP,
    bgBotWaveTile: TILES.SKY_BLUE_ABYSS_WAVE,
    bgBotDeepTile: TILES.SKY_BLUE_ABYSS,
    bgTint: 0xffffff,
    groundTop: TILES.GRASS_GREEN_TOP,
    groundFill: TILES.DIRT_SOLID,
    groundAlt: TILES.DIRT_PEBBLE,
    oneWayTile: TILES.BRIDGE_WOOD_M,
    bridgeTiles: [TILES.BRIDGE_WOOD_L, TILES.BRIDGE_WOOD_M, TILES.BRIDGE_WOOD_R],
    qBlockTile: TILES.Q_BLOCK_BROWN,
    usedBlockTile: TILES.EXCL_BLOCK_BROWN,
    fakeWallTile: TILES.DIRT_ALT,
    fallingTile: TILES.CRATE_BROWN,
    liquidWaveTile: TILES.SKY_BLUE_ABYSS_WAVE,
    liquidFillTile: TILES.SKY_BLUE_ABYSS,
    liquidTint: 0xffffff,
    platformVariant: 'green',
    treeTiles: [TILES.TREE_GREEN_TOP, TILES.TREE_GREEN_MID, TILES.TREE_GREEN_BASE],
    bushTile: TILES.BUSH_FLOWER,
    ambientTint: 0xffffff,
    particleColor: 0x8ad158,
    worldTextColor: '#091e42',
  },
  valley: {
    id: 'valley',
    bgTopTile: TILES.SKY_BLUE_LIGHT,
    bgTopWaveTile: TILES.SKY_BLUE_WAVE,
    bgMidTile: TILES.SKY_BLUE_DEEP,
    bgBotWaveTile: TILES.SKY_BLUE_ABYSS_WAVE,
    bgBotDeepTile: TILES.SKY_BLUE_ABYSS,
    bgTint: 0xd8c4e8,
    groundTop: TILES.GOLD_GRASS_TOP,
    groundFill: TILES.RED_EARTH_PEBBLE,
    groundAlt: TILES.RED_BRICK,
    oneWayTile: TILES.BRIDGE_SAND_M,
    bridgeTiles: [TILES.BRIDGE_SAND_L, TILES.BRIDGE_SAND_M, TILES.BRIDGE_SAND_R],
    qBlockTile: TILES.Q_BLOCK_SAND,
    usedBlockTile: TILES.EXCL_BLOCK_SAND,
    fakeWallTile: TILES.RED_BRICK,
    fallingTile: TILES.CRATE_BROWN,
    liquidWaveTile: TILES.WATER_PURPLE_WAVE,
    liquidFillTile: TILES.WATER_PURPLE_FILL,
    liquidTint: 0xffffff,
    platformVariant: 'brown',
    treeTiles: [TILES.TREE_GOLD_TOP, TILES.TREE_GOLD_MID, TILES.TREE_GOLD_BASE],
    bushTile: TILES.MUSHROOM_ORANGE_SMALL,
    ambientTint: 0xffffff,
    particleColor: 0xf4a261,
    worldTextColor: '#1e1b4b',
  },
  ruins: {
    id: 'ruins',
    bgTopTile: TILES.SKY_PLUM_LIGHT,
    bgTopWaveTile: TILES.SKY_PLUM_WAVE,
    bgMidTile: TILES.SKY_PLUM_DEEP,
    bgBotWaveTile: TILES.SKY_PLUM_ABYSS_WAVE,
    bgBotDeepTile: TILES.SKY_PLUM_ABYSS,
    bgTint: 0xc2a8c8,
    groundTop: TILES.SAND_TOP,
    groundFill: TILES.SAND_BRICK,
    groundAlt: TILES.SAND_PEBBLE,
    oneWayTile: TILES.BRIDGE_SAND_M,
    bridgeTiles: [TILES.BRIDGE_SAND_L, TILES.BRIDGE_SAND_M, TILES.BRIDGE_SAND_R],
    qBlockTile: TILES.Q_BLOCK_SAND,
    usedBlockTile: TILES.EXCL_BLOCK_SAND,
    fakeWallTile: TILES.SAND_ALT,
    fallingTile: TILES.SAND_MOSS_TOP,
    liquidWaveTile: TILES.WATER_TEAL_WAVE,
    liquidFillTile: TILES.WATER_TEAL_FILL,
    liquidTint: 0xffffff,
    platformVariant: 'gold',
    treeTiles: [TILES.PALM_TRUNK_TOP, TILES.PALM_TRUNK_MID, TILES.PALM_TRUNK_BASE],
    bushTile: TILES.PUMPKIN,
    ambientTint: 0xfff5e4,
    particleColor: 0xe9c46a,
    worldTextColor: '#fef3c7',
  },
  dungeon: {
    id: 'dungeon',
    bgTopTile: TILES.SKY_SLATE_LIGHT,
    bgTopWaveTile: TILES.SKY_SLATE_WAVE,
    bgMidTile: TILES.SKY_SLATE_DEEP,
    bgBotWaveTile: TILES.SKY_SLATE_ABYSS_WAVE,
    bgBotDeepTile: TILES.SKY_SLATE_ABYSS,
    bgTint: 0x4b556e,
    groundTop: TILES.SLATE_STONE,
    groundFill: TILES.SLATE_BRICK,
    groundAlt: TILES.SLATE_PEBBLE,
    oneWayTile: TILES.BRIDGE_RED_M,
    bridgeTiles: [TILES.BRIDGE_RED_L, TILES.BRIDGE_RED_M, TILES.BRIDGE_RED_R],
    qBlockTile: TILES.Q_BLOCK_SLATE,
    usedBlockTile: TILES.EXCL_BLOCK_SLATE,
    fakeWallTile: TILES.SLATE_PEBBLE,
    fallingTile: TILES.CRATE_RED,
    liquidWaveTile: TILES.WATER_PURPLE_WAVE,
    liquidFillTile: TILES.WATER_PURPLE_FILL,
    liquidTint: 0xd946ef,
    platformVariant: 'brown',
    treeTiles: [TILES.TREE_TEAL_TOP, TILES.TREE_TEAL_MID, TILES.TREE_TEAL_BASE],
    bushTile: TILES.MUSHROOM_PURPLE_SMALL,
    ambientTint: 0xaab4d4,
    particleColor: 0xa855f7,
    worldTextColor: '#cbd5e1',
  },
  castle: {
    id: 'castle',
    bgTopTile: TILES.SKY_PLUM_LIGHT,
    bgTopWaveTile: TILES.SKY_PLUM_WAVE,
    bgMidTile: TILES.SKY_PLUM_DEEP,
    bgBotWaveTile: TILES.SKY_PLUM_ABYSS_WAVE,
    bgBotDeepTile: TILES.SKY_PLUM_ABYSS,
    bgTint: 0x7a2e3e,
    groundTop: TILES.SNOW_SLATE_TOP,
    groundFill: TILES.SLATE_BRICK,
    groundAlt: TILES.DIAMOND_BLOCK,
    oneWayTile: TILES.BRIDGE_RED_M,
    bridgeTiles: [TILES.BRIDGE_RED_L, TILES.BRIDGE_RED_M, TILES.BRIDGE_RED_R],
    qBlockTile: TILES.Q_BLOCK_RED,
    usedBlockTile: TILES.EXCL_BLOCK_RED,
    fakeWallTile: TILES.SLATE_STONE,
    fallingTile: TILES.CRATE_RED,
    liquidWaveTile: TILES.LAVA_ORANGE_WAVE,
    liquidFillTile: TILES.LAVA_ORANGE_FILL,
    liquidTint: 0xff5a36,
    platformVariant: 'ice',
    treeTiles: [TILES.TREE_TEAL_TOP, TILES.TREE_TEAL_MID, TILES.TREE_TEAL_BASE],
    bushTile: TILES.MUSHROOM_RED_SMALL,
    ambientTint: 0xffd8d8,
    particleColor: 0xff6b4a,
    worldTextColor: '#fecaca',
  },
  frost: {
    id: 'frost',
    bgTopTile: TILES.SKY_BLUE_LIGHT,
    bgTopWaveTile: TILES.SKY_BLUE_WAVE,
    bgMidTile: TILES.SKY_BLUE_DEEP,
    bgBotWaveTile: TILES.SKY_BLUE_ABYSS_WAVE,
    bgBotDeepTile: TILES.SKY_BLUE_ABYSS,
    bgTint: 0xbbe6ff,
    groundTop: TILES.ICE_TOP,
    groundFill: TILES.SLATE_BRICK,
    groundAlt: TILES.SLATE_PEBBLE,
    oneWayTile: TILES.BRIDGE_RED_M,
    bridgeTiles: [TILES.BRIDGE_RED_L, TILES.BRIDGE_RED_M, TILES.BRIDGE_RED_R],
    qBlockTile: TILES.Q_BLOCK_SLATE,
    usedBlockTile: TILES.EXCL_BLOCK_SLATE,
    fakeWallTile: TILES.SNOW_SLATE_TOP,
    fallingTile: TILES.CRATE_BROWN,
    liquidWaveTile: TILES.WATER_TEAL_WAVE,
    liquidFillTile: TILES.WATER_TEAL_FILL,
    liquidTint: 0xcffafe,
    platformVariant: 'ice',
    treeTiles: [TILES.TREE_TEAL_TOP, TILES.TREE_TEAL_MID, TILES.TREE_TEAL_BASE],
    bushTile: TILES.MUSHROOM_TEAL_SMALL,
    ambientTint: 0xeff8ff,
    particleColor: 0xe0f2fe,
    worldTextColor: '#0c4a6e',
  },
  sanctum: {
    id: 'sanctum',
    bgTopTile: TILES.SKY_SLATE_LIGHT,
    bgTopWaveTile: TILES.SKY_SLATE_WAVE,
    bgMidTile: TILES.SKY_SLATE_DEEP,
    bgBotWaveTile: TILES.SKY_SLATE_ABYSS_WAVE,
    bgBotDeepTile: TILES.SKY_SLATE_ABYSS,
    bgTint: 0x6fd1c6,
    groundTop: TILES.TEAL_GRASS_TOP,
    groundFill: TILES.SLATE_BRICK,
    groundAlt: TILES.DIAMOND_BLOCK,
    oneWayTile: TILES.BRIDGE_SAND_M,
    bridgeTiles: [TILES.BRIDGE_SAND_L, TILES.BRIDGE_SAND_M, TILES.BRIDGE_SAND_R],
    qBlockTile: TILES.Q_BLOCK_SAND,
    usedBlockTile: TILES.EXCL_BLOCK_SAND,
    fakeWallTile: TILES.SLATE_PEBBLE,
    fallingTile: TILES.SAND_MOSS_TOP,
    liquidWaveTile: TILES.WATER_TEAL_WAVE,
    liquidFillTile: TILES.WATER_TEAL_FILL,
    liquidTint: 0x99f6e4,
    platformVariant: 'gold',
    treeTiles: [TILES.TREE_TEAL_TOP, TILES.TREE_TEAL_MID, TILES.TREE_TEAL_BASE],
    bushTile: TILES.BUSH_TEAL_SMALL,
    ambientTint: 0xe6fffb,
    particleColor: 0x5eead4,
    worldTextColor: '#ecfeff',
  },
};

/**
 * Single authoritative ASCII legend for all handcrafted level maps:
 *   '.' = Empty air
 *   '#' = Primary biome solid terrain (auto-tiling grass/dirt/stone)
 *   'I' = Ice/Snow-capped stone terrain (auto-tiling ice/snow/slate)
 *   'G' = Gold-grass & warm earth terrain
 *   'N' = Sandstone cliff terrain
 *   'B' = Solid decorative brick/alt block
 *   '=' = One-way stone/wood platform
 *   '-' = Hanging rope bridge (auto-tiles L/M/R one-way bridge)
 *   'm' = Static floating platforms.png ledge (32x9 crisp pixel platform)
 *   'M' = Moving platform (horizontal)
 *   'V' = Moving platform (vertical)
 *   '^' = Floor spikes (deals 1 damage + knockback)
 *   '~' = Deadly liquid surface (waves at pit bottom)
 *   'W' = Deep liquid fill
 *   'C' = Gold coin
 *   'F' = Healing fruit
 *   'R' = Rare bonus fruit (+5 coins) / Royal Key Fruit in Level 3
 *   '?' = ?-block (releases coin or fruit when hit from below or slashed)
 *   '!' = Breakable crate / falling block (collapses shortly after stepped on)
 *   'X' = Fake secret wall (looks solid, fades away when Knight touches it)
 *   'J' = Bouncy mushroom spring pad
 *   's' = Green Slime
 *   'S' = Purple Slime
 *   'K' = Checkpoint potion
 *   'P' = Player spawn point
 *   'E' = Exit gate
 *   'A' = Boss Arena Slime King spawn (Level 5)
 *   'T' = Tutorial signpost
 *   'D' = Tall biome tree
 *   'O' = Palm tree (3-tile frond canopy + trunk)
 *   'b' = Small bush / mushroom / pumpkin decoration
 */
export const LEVEL_LEGEND_INFO = {
  AIR: '.',
  SOLID: '#',
  ICE: 'I',
  GOLD: 'G',
  SAND: 'N',
  BRICK: 'B',
  ONE_WAY: '=',
  BRIDGE: '-',
  STATIC_PLAT: 'm',
  MOVING_H: 'M',
  MOVING_V: 'V',
  SPIKE: '^',
  LIQUID_TOP: '~',
  LIQUID_FILL: 'W',
  COIN: 'C',
  FRUIT: 'F',
  RARE_FRUIT: 'R',
  Q_BLOCK: '?',
  FALL_BLOCK: '!',
  FAKE_WALL: 'X',
  SPRING: 'J',
  SLIME_GREEN: 's',
  SLIME_PURPLE: 'S',
  CHECKPOINT: 'K',
  PLAYER: 'P',
  EXIT: 'E',
  BOSS: 'A',
  SIGN: 'T',
  DECOR: 'D',
  PALM: 'O',
  BUSH: 'b',
} as const;
