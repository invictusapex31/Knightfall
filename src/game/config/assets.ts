export interface SpriteSheetManifestItem {
  key: string;
  url: string;
  frameWidth: number;
  frameHeight: number;
  width: number;
  height: number;
  description: string;
}

export interface ImageManifestItem {
  key: string;
  url: string;
  width: number;
  height: number;
  description: string;
}

export interface AudioManifestItem {
  key: string;
  url: string;
  isMusic?: boolean;
}

export const SPRITESHEET_ASSETS: SpriteSheetManifestItem[] = [
  {
    key: 'knight',
    url: '/assets/sprites/knight.png',
    frameWidth: 32,
    frameHeight: 32,
    width: 256,
    height: 256,
    description: 'Knight character sheet (8x8 grid of 32x32 cells; includes label cells)',
  },
  {
    key: 'coin',
    url: '/assets/sprites/coin.png',
    frameWidth: 16,
    frameHeight: 16,
    width: 192,
    height: 16,
    description: 'Spinning gold coin (12 frames of 16x16)',
  },
  {
    key: 'fruit',
    url: '/assets/sprites/fruit.png',
    frameWidth: 16,
    frameHeight: 16,
    width: 64,
    height: 64,
    description: 'Fruit pickups (4x4 grid of 16x16, columns 0..2 populated)',
  },
  {
    key: 'slime_green',
    url: '/assets/sprites/slime_green.png',
    frameWidth: 24,
    frameHeight: 24,
    width: 96,
    height: 72,
    description: 'Green slime (4x3 grid of 24x24)',
  },
  {
    key: 'slime_purple',
    url: '/assets/sprites/slime_purple.png',
    frameWidth: 24,
    frameHeight: 24,
    width: 96,
    height: 72,
    description: 'Purple slime (4x3 grid of 24x24)',
  },
  {
    key: 'platforms',
    url: '/assets/sprites/platforms.png',
    frameWidth: 16,
    frameHeight: 16,
    width: 64,
    height: 64,
    description: 'Moving platform bars (4 seasonal rows; 16x9 and 32x9 pieces)',
  },
  {
    key: 'world_tileset_sheet',
    url: '/assets/sprites/world_tileset.png',
    frameWidth: 16,
    frameHeight: 16,
    width: 256,
    height: 256,
    description: 'World tileset (16x16 grid of 16x16 tiles)',
  },
];

export const IMAGE_ASSETS: ImageManifestItem[] = [
  {
    key: 'world_tileset',
    url: '/assets/sprites/world_tileset.png',
    width: 256,
    height: 256,
    description: 'World tileset image for Phaser Tilemap',
  },
];

export const AUDIO_ASSETS: AudioManifestItem[] = [
  { key: 'bgm_adventure', url: '/assets/audio/time_for_adventure.mp3', isMusic: true },
  { key: 'sfx_coin', url: '/assets/audio/coin.wav' },
  { key: 'sfx_explosion', url: '/assets/audio/explosion.wav' },
  { key: 'sfx_hurt', url: '/assets/audio/hurt.wav' },
  { key: 'sfx_jump', url: '/assets/audio/jump.wav' },
  { key: 'sfx_power_up', url: '/assets/audio/power_up.wav' },
  { key: 'sfx_tap', url: '/assets/audio/tap.wav' },
];

export const ALL_REQUIRED_ASSET_URLS: string[] = [
  ...SPRITESHEET_ASSETS.map((a) => a.url),
  ...AUDIO_ASSETS.map((a) => a.url),
];
