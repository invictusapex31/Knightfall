import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, TILE_SIZE } from '../config/constants';
import { FRUIT_SPRITE_DATA } from '../config/spriteData';
import { LEVEL_LEGEND_INFO, LEVEL_THEMES, LevelThemePalette, TILES } from '../config/tileset';
import { LevelDefinition } from '../levels/types';
import { Slime } from '../entities/Slime';
import {
  Checkpoint,
  Collectible,
  ExitGate,
  FakeWall,
  FallingBlock,
  MovingPlatform,
  QuestionBlock,
  SpringMushroom,
  StaticPlatform,
} from '../entities/WorldObjects';

export interface SignTrigger {
  x: number;
  y: number;
  text: string;
}

export interface SecretCluster {
  id: number;
  walls: FakeWall[];
  revealed: boolean;
}

export interface BuiltLevel {
  map: Phaser.Tilemaps.Tilemap;
  solidLayer: Phaser.Tilemaps.TilemapLayer;
  oneWayLayer: Phaser.Tilemaps.TilemapLayer;
  liquidSprites: Phaser.GameObjects.Sprite[];
  playerSpawn: { x: number; y: number };
  bossSpawn: { x: number; y: number } | null;
  exitGate: ExitGate;
  slimes: Slime[];
  coins: Collectible[];
  fruits: Collectible[];
  checkpoints: Checkpoint[];
  staticPlatforms: StaticPlatform[];
  movingPlatforms: MovingPlatform[];
  questionBlocks: QuestionBlock[];
  fallingBlocks: FallingBlock[];
  fakeWalls: FakeWall[];
  secretClusters: SecretCluster[];
  springs: SpringMushroom[];
  spikes: Phaser.Physics.Arcade.Sprite[];
  signs: SignTrigger[];
  worldWidth: number;
  worldHeight: number;
  theme: LevelThemePalette;
  totalRoyalKeys: number;
}

const SPIKE_TEX_KEY = 'pixel_spikes_tile';

function ensureSpikeTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(SPIKE_TEX_KEY)) return;
  const g = scene.make.graphics({ x: 0, y: 0 });
  // Crisp 16x16 pixel spike cluster with 1px dark pixel outline matching world_tileset.png
  for (let i = 0; i < 3; i++) {
    const bx = 1 + i * 5;
    g.fillStyle(0x090b10, 1);
    g.fillRect(bx, 10, 5, 6);
    g.fillRect(bx + 1, 7, 3, 4);
    g.fillRect(bx + 2, 5, 1, 2);
    g.fillStyle(0x64748b, 1);
    g.fillRect(bx + 1, 11, 3, 4);
    g.fillStyle(0xcbd5e1, 1);
    g.fillRect(bx + 1, 10, 2, 4);
    g.fillRect(bx + 2, 7, 1, 4);
    g.fillStyle(0xf8fafc, 1);
    g.fillRect(bx + 2, 6, 1, 2);
  }
  g.generateTexture(SPIKE_TEX_KEY, 16, 16);
  g.destroy();
}

function isSolidTerrainChar(ch: string): boolean {
  return ch === '#' || ch === 'I' || ch === 'G' || ch === 'N' || ch === 'B';
}

export function buildLevel(scene: Phaser.Scene, level: LevelDefinition): BuiltLevel {
  ensureSpikeTexture(scene);
  const theme = LEVEL_THEMES[level.theme];
  const rows = level.rows;
  const numRows = rows.length;
  const numCols = rows[0].length;
  const worldWidth = numCols * TILE_SIZE;
  const worldHeight = numRows * TILE_SIZE;

  // Build 100% original world_tileset.png background Tilemap (NO solid rectangle hills/clouds!)
  const bgCols = Math.ceil(GAME_WIDTH / TILE_SIZE) + 2;
  const bgData: number[][] = Array.from({ length: numRows }, (_, r) => {
    let tileIdx: number = theme.bgMidTile;
    if (r <= 1) tileIdx = theme.bgTopTile;
    else if (r === 2) tileIdx = theme.bgTopWaveTile;
    else if (r === numRows - 2) tileIdx = theme.bgBotWaveTile;
    else if (r >= numRows - 1) tileIdx = theme.bgBotDeepTile;
    return Array(bgCols).fill(tileIdx);
  });

  const bgMap = scene.make.tilemap({
    tileWidth: TILE_SIZE,
    tileHeight: TILE_SIZE,
    width: bgCols,
    height: numRows,
  });
  const bgTileset = bgMap.addTilesetImage('world_tileset', 'world_tileset', TILE_SIZE, TILE_SIZE, 0, 0)!;
  const bgLayer = bgMap.createBlankLayer('bg', bgTileset, 0, 0)!;
  bgLayer.putTilesAt(bgData, 0, 0);
  bgLayer.setScrollFactor(0);
  bgLayer.setDepth(-20);
  if (theme.bgTint !== 0xffffff) {
    bgLayer.setTint(theme.bgTint);
  }

  // Tilemap data arrays
  const solidData: number[][] = Array.from({ length: numRows }, () => Array(numCols).fill(-1));
  const oneWayData: number[][] = Array.from({ length: numRows }, () => Array(numCols).fill(-1));

  let playerSpawn = { x: 40, y: 12 * TILE_SIZE };
  let bossSpawn: { x: number; y: number } | null = null;
  let exitGate: ExitGate | null = null;

  const slimes: Slime[] = [];
  const coins: Collectible[] = [];
  const fruits: Collectible[] = [];
  const checkpoints: Checkpoint[] = [];
  const staticPlatforms: StaticPlatform[] = [];
  const movingPlatforms: MovingPlatform[] = [];
  const questionBlocks: QuestionBlock[] = [];
  const fallingBlocks: FallingBlock[] = [];
  const fakeWalls: FakeWall[] = [];
  const fakeWallGrid: Map<string, FakeWall> = new Map();
  const springs: SpringMushroom[] = [];
  const spikes: Phaser.Physics.Arcade.Sprite[] = [];
  const liquidSprites: Phaser.GameObjects.Sprite[] = [];
  const signs: SignTrigger[] = [];

  let signIndex = 0;
  let checkpointId = 1;
  let totalRoyalKeys = 0;

  for (let r = 0; r < numRows; r++) {
    const row = rows[r];
    for (let c = 0; c < numCols; c++) {
      const ch = row[c];
      const wx = c * TILE_SIZE + TILE_SIZE / 2;
      const wy = r * TILE_SIZE + TILE_SIZE / 2;
      const above = r > 0 ? rows[r - 1][c] : '.';
      const isTop = !isSolidTerrainChar(above);

      switch (ch) {
        case LEVEL_LEGEND_INFO.SOLID: {
          solidData[r][c] = isTop
            ? theme.groundTop
            : (c + r) % 4 === 0
              ? theme.groundAlt
              : theme.groundFill;
          break;
        }
        case LEVEL_LEGEND_INFO.ICE: {
          solidData[r][c] = isTop
            ? c % 3 === 1
              ? TILES.SNOW_SLATE_TOP
              : TILES.ICE_TOP
            : (c + r) % 3 === 0
              ? TILES.SLATE_PEBBLE
              : TILES.SLATE_BRICK;
          break;
        }
        case LEVEL_LEGEND_INFO.GOLD: {
          solidData[r][c] = isTop
            ? TILES.GOLD_GRASS_TOP
            : (c + r) % 3 === 0
              ? TILES.RED_EARTH_PEBBLE
              : TILES.RED_BRICK;
          break;
        }
        case LEVEL_LEGEND_INFO.SAND: {
          solidData[r][c] = isTop
            ? TILES.SAND_TOP
            : (c + r) % 3 === 0
              ? TILES.SAND_PEBBLE
              : TILES.SAND_BRICK;
          break;
        }
        case LEVEL_LEGEND_INFO.BRICK: {
          solidData[r][c] = theme.groundAlt;
          break;
        }
        case LEVEL_LEGEND_INFO.ONE_WAY: {
          oneWayData[r][c] = theme.oneWayTile;
          break;
        }
        case LEVEL_LEGEND_INFO.BRIDGE: {
          const leftCh = c > 0 ? row[c - 1] : '.';
          const rightCh = c < numCols - 1 ? row[c + 1] : '.';
          const [bL, bM, bR] = theme.bridgeTiles;
          if (leftCh !== '-') oneWayData[r][c] = bL;
          else if (rightCh !== '-') oneWayData[r][c] = bR;
          else oneWayData[r][c] = bM;
          break;
        }
        case LEVEL_LEGEND_INFO.STATIC_PLAT: {
          const prevCh = c > 0 ? row[c - 1] : '.';
          const nextCh = c < numCols - 1 ? row[c + 1] : '.';
          if (prevCh === 'm') {
            // Already consumed as right half of wide 32x9 platform
            break;
          }
          if (nextCh === 'm') {
            staticPlatforms.push(new StaticPlatform(scene, wx + 8, wy - 3, theme.platformVariant, true));
          } else {
            staticPlatforms.push(new StaticPlatform(scene, wx, wy - 3, theme.platformVariant, false));
          }
          break;
        }
        case LEVEL_LEGEND_INFO.PLAYER: {
          playerSpawn = { x: wx, y: wy - 4 };
          break;
        }
        case LEVEL_LEGEND_INFO.BOSS: {
          bossSpawn = { x: wx, y: wy - 16 };
          break;
        }
        case LEVEL_LEGEND_INFO.EXIT: {
          const unlockedInit = level.goalType === 'reach_exit';
          exitGate = new ExitGate(scene, wx, wy, unlockedInit);
          break;
        }
        case LEVEL_LEGEND_INFO.COIN: {
          coins.push(new Collectible(scene, wx, wy, 'coin'));
          break;
        }
        case LEVEL_LEGEND_INFO.FRUIT: {
          fruits.push(new Collectible(scene, wx, wy, 'fruit'));
          break;
        }
        case LEVEL_LEGEND_INFO.RARE_FRUIT: {
          totalRoyalKeys++;
          fruits.push(new Collectible(scene, wx, wy, 'rare_fruit', FRUIT_SPRITE_DATA.royalKeyFrame));
          break;
        }
        case LEVEL_LEGEND_INFO.SLIME_GREEN: {
          slimes.push(new Slime(scene, wx, wy - 2, 'green', level.id));
          break;
        }
        case LEVEL_LEGEND_INFO.SLIME_PURPLE: {
          slimes.push(new Slime(scene, wx, wy - 2, 'purple', level.id));
          break;
        }
        case LEVEL_LEGEND_INFO.CHECKPOINT: {
          checkpoints.push(new Checkpoint(scene, wx, wy, checkpointId++));
          break;
        }
        case LEVEL_LEGEND_INFO.MOVING_H: {
          movingPlatforms.push(new MovingPlatform(scene, wx, wy, theme.platformVariant, 'h', 48, 2100));
          break;
        }
        case LEVEL_LEGEND_INFO.MOVING_V: {
          movingPlatforms.push(new MovingPlatform(scene, wx, wy, theme.platformVariant, 'v', 48, 2000));
          break;
        }
        case LEVEL_LEGEND_INFO.Q_BLOCK: {
          const reward = c % 2 === 0 ? 'fruit' : 'coin';
          questionBlocks.push(new QuestionBlock(scene, wx, wy, theme.qBlockTile, theme.usedBlockTile, reward));
          break;
        }
        case LEVEL_LEGEND_INFO.FALL_BLOCK: {
          fallingBlocks.push(new FallingBlock(scene, wx, wy, theme.fallingTile));
          break;
        }
        case LEVEL_LEGEND_INFO.FAKE_WALL: {
          const fw = new FakeWall(scene, wx, wy, theme.fakeWallTile);
          fakeWalls.push(fw);
          fakeWallGrid.set(`${c},${r}`, fw);
          break;
        }
        case LEVEL_LEGEND_INFO.SPRING: {
          springs.push(new SpringMushroom(scene, wx, wy, TILES.MUSHROOM_RED_BIG));
          break;
        }
        case LEVEL_LEGEND_INFO.SPIKE: {
          const sp = scene.physics.add.sprite(wx, wy, SPIKE_TEX_KEY);
          (sp.body as Phaser.Physics.Arcade.Body).setImmovable(true).setAllowGravity(false);
          (sp.body as Phaser.Physics.Arcade.Body).setSize(12, 8).setOffset(2, 8);
          sp.setDepth(13);
          spikes.push(sp);
          break;
        }
        case LEVEL_LEGEND_INFO.LIQUID_TOP: {
          const liq = scene.add.sprite(wx, wy, 'world_tileset_sheet', theme.liquidWaveTile).setDepth(15);
          if (theme.liquidTint !== 0xffffff) liq.setTint(theme.liquidTint);
          scene.tweens.add({
            targets: liq,
            y: wy + 1.5,
            duration: 600 + (c % 3) * 120,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
          liquidSprites.push(liq);
          break;
        }
        case LEVEL_LEGEND_INFO.LIQUID_FILL: {
          const liq = scene.add.sprite(wx, wy, 'world_tileset_sheet', theme.liquidFillTile).setDepth(15);
          if (theme.liquidTint !== 0xffffff) liq.setTint(theme.liquidTint);
          liquidSprites.push(liq);
          break;
        }
        case LEVEL_LEGEND_INFO.SIGN: {
          scene.add.image(wx, wy, 'world_tileset_sheet', TILES.SIGNPOST).setDepth(10);
          const hint = level.signHints[signIndex] ?? level.goalDescription;
          signIndex++;
          signs.push({ x: wx, y: wy, text: hint });
          break;
        }
        case LEVEL_LEGEND_INFO.DECOR: {
          const [tTop, tMid, tBase] = theme.treeTiles;
          scene.add.image(wx, wy - 32, 'world_tileset_sheet', tTop).setDepth(6);
          scene.add.image(wx, wy - 16, 'world_tileset_sheet', tMid).setDepth(6);
          scene.add.image(wx, wy, 'world_tileset_sheet', tBase).setDepth(6);
          break;
        }
        case LEVEL_LEGEND_INFO.PALM: {
          scene.add.image(wx, wy, 'world_tileset_sheet', TILES.PALM_TRUNK_BASE).setDepth(6);
          scene.add.image(wx, wy - 16, 'world_tileset_sheet', TILES.PALM_TRUNK_MID).setDepth(6);
          scene.add.image(wx, wy - 32, 'world_tileset_sheet', TILES.PALM_TRUNK_TOP).setDepth(6);
          scene.add.image(wx - 16, wy - 48, 'world_tileset_sheet', TILES.PALM_TOP_L).setDepth(6);
          scene.add.image(wx, wy - 48, 'world_tileset_sheet', TILES.PALM_TOP_M).setDepth(6);
          scene.add.image(wx + 16, wy - 48, 'world_tileset_sheet', TILES.PALM_TOP_R).setDepth(6);
          break;
        }
        case LEVEL_LEGEND_INFO.BUSH: {
          scene.add.image(wx, wy, 'world_tileset_sheet', theme.bushTile).setDepth(6);
          break;
        }
      }
    }
  }

  // Render crisp in-world pixel labels ("Space to Jump", "Falling Hurts", etc.) like the screenshots
  for (const wt of level.worldTexts) {
    scene.add
      .text(wt.col * TILE_SIZE, wt.row * TILE_SIZE, wt.text, {
        fontFamily: '"PixelOperator8-Bold", "PixelOperator8", "Courier New", monospace',
        fontSize: '8px',
        color: theme.worldTextColor,
      })
      .setDepth(2);
  }

  // Group adjacent FakeWall tiles into connected secret clusters
  const visited = new Set<string>();
  const secretClusters: SecretCluster[] = [];
  let clusterId = 1;
  for (const [key, wall] of fakeWallGrid.entries()) {
    if (visited.has(key)) continue;
    const queue = [key];
    const clusterWalls: FakeWall[] = [];
    visited.add(key);
    while (queue.length > 0) {
      const curr = queue.shift()!;
      const fw = fakeWallGrid.get(curr);
      if (fw) clusterWalls.push(fw);
      const [cx, cy] = curr.split(',').map(Number);
      for (const [nx, ny] of [
        [cx + 1, cy],
        [cx - 1, cy],
        [cx, cy + 1],
        [cx, cy - 1],
      ]) {
        const nk = `${nx},${ny}`;
        if (fakeWallGrid.has(nk) && !visited.has(nk)) {
          visited.add(nk);
          queue.push(nk);
        }
      }
    }
    secretClusters.push({ id: clusterId++, walls: clusterWalls, revealed: false });
  }

  // Build Phaser Tilemap with solid + oneWay layers
  const map = scene.make.tilemap({
    tileWidth: TILE_SIZE,
    tileHeight: TILE_SIZE,
    width: numCols,
    height: numRows,
  });
  const tileset = map.addTilesetImage('world_tileset', 'world_tileset', TILE_SIZE, TILE_SIZE, 0, 0)!;

  const solidLayer = map.createBlankLayer('solid', tileset, 0, 0)!;
  solidLayer.putTilesAt(solidData, 0, 0);
  solidLayer.setCollisionBetween(0, 255);
  solidLayer.setDepth(10);

  const oneWayLayer = map.createBlankLayer('oneway', tileset, 0, 0)!;
  oneWayLayer.putTilesAt(oneWayData, 0, 0);
  oneWayLayer.forEachTile((tile) => {
    if (tile.index >= 0) {
      tile.setCollision(false, false, true, false);
    }
  });
  oneWayLayer.setDepth(10);

  if (theme.ambientTint !== 0xffffff) {
    solidLayer.setTint(theme.ambientTint);
    oneWayLayer.setTint(theme.ambientTint);
  }

  if (!exitGate) {
    exitGate = new ExitGate(scene, worldWidth - 48, 12 * TILE_SIZE, true);
  }

  return {
    map,
    solidLayer,
    oneWayLayer,
    liquidSprites,
    playerSpawn,
    bossSpawn,
    exitGate,
    slimes,
    coins,
    fruits,
    checkpoints,
    staticPlatforms,
    movingPlatforms,
    questionBlocks,
    fallingBlocks,
    fakeWalls,
    secretClusters,
    springs,
    spikes,
    signs,
    worldWidth,
    worldHeight,
    theme,
    totalRoyalKeys,
  };
}
