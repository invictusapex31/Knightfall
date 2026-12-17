/**
 * Verified pixel-level spritesheet layouts (inspected directly from uploaded PNGs).
 *
 * knight.png (256x256, 8x8 cells of 32x32):
 *   Row 0: 0..3 = IDLE (4 frames), 4..5 = "IDLE" text label (EXCLUDED), 6..7 = empty
 *   Row 1: 8..9 = "RUN" text label (EXCLUDED), 10..15 = empty
 *   Row 2: 16..23 = RUN part 1 (8 frames)
 *   Row 3: 24..31 = RUN part 2 (8 frames)
 *   Row 4: 32..33 = "ROLL" text label (EXCLUDED), 34..39 = empty
 *   Row 5: 40..47 = ROLL (8 frames)
 *   Row 6: 48..51 = HIT (4 frames; frame 50 is red flash), 52..53 = "HIT" label (EXCLUDED)
 *   Row 7: 56..59 = DEATH (4 frames), 60..62 = "DEATH" label (EXCLUDED)
 *   Visible knight bounding box inside 32x32 cell: x=9..21 (13px), y=9..27 (19px, feet at y=27).
 *   Physics body: width=10, height=16, offsetX=11, offsetY=12 -> bottom flush at y=28.
 */
export const KNIGHT_SPRITE_DATA = {
  frameWidth: 32,
  frameHeight: 32,
  totalCols: 8,
  totalRows: 8,
  body: {
    width: 10,
    height: 16,
    offsetX: 11,
    offsetY: 12,
  },
  rollBody: {
    width: 10,
    height: 12,
    offsetX: 11,
    offsetY: 16,
  },
  animations: {
    idle: { frames: [0, 1, 2, 3], frameRate: 8, repeat: -1 },
    run: {
      frames: [16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31],
      frameRate: 14,
      repeat: -1,
    },
    jump: { frames: [18], frameRate: 1, repeat: 0 },
    fall: { frames: [22], frameRate: 1, repeat: 0 },
    roll: { frames: [40, 41, 42, 43, 44, 45, 46, 47], frameRate: 18, repeat: 0 },
    hit: { frames: [50, 49, 50, 51], frameRate: 14, repeat: 0 },
    death: { frames: [56, 57, 58, 59], frameRate: 8, repeat: 0 },
  },
  excludedLabelFrames: [4, 5, 8, 9, 32, 33, 52, 53, 60, 61, 62],
  emptyFrames: [6, 7, 10, 11, 12, 13, 14, 15, 34, 35, 36, 37, 38, 39, 54, 55, 63],
} as const;

/**
 * coin.png (192x16, 12x1 cells of 16x16):
 *   All 12 frames (0..11) are valid spinning coin frames.
 */
export const COIN_SPRITE_DATA = {
  frameWidth: 16,
  frameHeight: 16,
  frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  frameRate: 12,
  body: { width: 10, height: 10, offsetX: 3, offsetY: 3 },
} as const;

/**
 * fruit.png (64x64, 4x4 cells of 16x16):
 *   Column 3 (indices 3, 7, 11, 15) is EMPTY!
 *   Populated columns 0..2:
 *     Row 0 (green):  0 = green apple,  1 = green pear,  2 = green grapes
 *     Row 1 (orange): 4 = orange/peach, 5 = gold pear,   6 = gold grapes
 *     Row 2 (pink):   8 = pink berry,   9 = pink pear,  10 = purple grapes
 *     Row 3 (red):   12 = red apple,   13 = strawberry, 14 = red berries
 */
export const FRUIT_SPRITE_DATA = {
  frameWidth: 16,
  frameHeight: 16,
  validFrames: [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14],
  emptyFrames: [3, 7, 11, 15],
  healingFrames: [0, 1, 4, 8, 12, 13], // Restores +1 heart
  bonusFrames: [2, 5, 6, 9, 10, 14],   // Rare fruit: +5 coins & +1 heart if hurt
  royalKeyFrame: 6, // Golden grapes used as Royal Key Fruit in Level 3
  body: { width: 12, height: 12, offsetX: 2, offsetY: 2 },
} as const;

/**
 * slime_green.png & slime_purple.png (96x72, 4x3 cells of 24x24):
 *   Row 0: 0..3 = emerge / squash (0 flat puddle -> 3 full height)
 *   Row 1: 4..7 = full slime patrol/bob (6 is peak hop)
 *   Row 2: 8 = tall hop/lunge, 9 = squash, 10 = RED HIT FLASH, 11 = recoil
 *   Visible body: x=5..18 (14px), y=11..23 (13px).
 */
export const SLIME_SPRITE_DATA = {
  frameWidth: 24,
  frameHeight: 24,
  body: {
    width: 14,
    height: 12,
    offsetX: 5,
    offsetY: 12,
  },
  animations: {
    idle: { frames: [4, 5, 6, 7], frameRate: 7, repeat: -1 },
    move: { frames: [4, 5, 6, 7], frameRate: 9, repeat: -1 },
    lunge: { frames: [5, 6, 8, 7], frameRate: 11, repeat: 0 },
    hurt: { frames: [10, 11, 10, 9], frameRate: 16, repeat: 0 },
    death: { frames: [9, 3, 2, 1, 0], frameRate: 12, repeat: 0 },
    emerge: { frames: [0, 1, 2, 3, 4], frameRate: 10, repeat: 0 },
  },
} as const;

/**
 * platforms.png (64x64):
 *   Four horizontal rows at y = 0 (green), 16 (brown), 32 (gold/tan), 48 (cyan/ice).
 *   Each row contains:
 *     - Small 16x9 platform at x=0..16
 *     - Wide 32x9 platform at x=16..48
 *   Pixels at x=48..64 and y+9..y+16 are transparent.
 */
export const PLATFORM_SPRITE_DATA = {
  variants: {
    green: { row: 0, smallRect: { x: 0, y: 0, w: 16, h: 9 }, wideRect: { x: 16, y: 0, w: 32, h: 9 } },
    brown: { row: 1, smallRect: { x: 0, y: 16, w: 16, h: 9 }, wideRect: { x: 16, y: 16, w: 32, h: 9 } },
    gold: { row: 2, smallRect: { x: 0, y: 32, w: 16, h: 9 }, wideRect: { x: 16, y: 32, w: 32, h: 9 } },
    ice: { row: 3, smallRect: { x: 0, y: 48, w: 16, h: 9 }, wideRect: { x: 16, y: 48, w: 32, h: 9 } },
  },
} as const;
