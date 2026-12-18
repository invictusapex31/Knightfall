import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, TILE_SIZE } from '../config/constants';
import { LEVEL_THEMES, TILES } from '../config/tileset';
import { ensurePlatformTextures } from '../entities/WorldObjects';

interface SkyMote {
  rect: Phaser.GameObjects.Rectangle;
  speedX: number;
  baseY: number;
  phase: number;
}

export class MenuScene extends Phaser.Scene {
  private greenSlime!: Phaser.GameObjects.Sprite;
  private purpleSlime!: Phaser.GameObjects.Sprite;
  private greenDir = 1;
  private purpleDir = -1;
  private motes: SkyMote[] = [];

  constructor() {
    super('MenuScene');
  }

  create(): void {
    ensurePlatformTextures(this);
    const theme = LEVEL_THEMES.forest;
    const cols = Math.ceil(GAME_WIDTH / TILE_SIZE); // 30 cols
    const rows = Math.ceil(GAME_HEIGHT / TILE_SIZE); // 17 rows

    // 100% original world_tileset.png sky & scalloped cloud-wave backdrop
    for (let r = 0; r < rows; r++) {
      let tileIdx: number = theme.bgMidTile;
      if (r <= 1) tileIdx = theme.bgTopTile;
      else if (r === 2) tileIdx = theme.bgTopWaveTile;
      else if (r === rows - 2) tileIdx = theme.bgBotWaveTile;
      else if (r >= rows - 1) tileIdx = theme.bgBotDeepTile;

      for (let c = 0; c < cols; c++) {
        this.add
          .image(c * TILE_SIZE + 8, r * TILE_SIZE + 8, 'world_tileset_sheet', tileIdx)
          .setDepth(-10);
      }
    }

    const groundY = GAME_HEIGHT - TILE_SIZE * 2;

    // Left forest cliff (cols 0..8) with stepped ledge & ice-rim outpost
    for (let col = 0; col < 9; col++) {
      const topTile = col >= 6 ? TILES.ICE_TOP : TILES.GRASS_GREEN_TOP;
      const subTile = col >= 6 ? TILES.SLATE_BRICK : TILES.DIRT_SOLID;
      this.add.image(col * TILE_SIZE + 8, groundY + 8, 'world_tileset_sheet', topTile).setDepth(2);
      this.add.image(col * TILE_SIZE + 8, groundY + 24, 'world_tileset_sheet', subTile).setDepth(2);
    }

    // Small raised dirt/grass hill on far left (cols 0..2)
    for (let col = 0; col < 3; col++) {
      this.add.image(col * TILE_SIZE + 8, groundY - 8, 'world_tileset_sheet', TILES.GRASS_GREEN_TOP).setDepth(2);
    }

    // Hanging rope bridge across water channel (cols 9..12)
    this.add.image(9 * TILE_SIZE + 8, groundY + 8, 'world_tileset_sheet', TILES.BRIDGE_WOOD_L).setDepth(2);
    this.add.image(10 * TILE_SIZE + 8, groundY + 8, 'world_tileset_sheet', TILES.BRIDGE_WOOD_M).setDepth(2);
    this.add.image(11 * TILE_SIZE + 8, groundY + 8, 'world_tileset_sheet', TILES.BRIDGE_WOOD_M).setDepth(2);
    this.add.image(12 * TILE_SIZE + 8, groundY + 8, 'world_tileset_sheet', TILES.BRIDGE_WOOD_R).setDepth(2);

    // Right meadow & sandstone ruins island (cols 13..29)
    for (let col = 13; col < cols; col++) {
      const topTile = col >= 22 ? TILES.SAND_TOP : TILES.GRASS_GREEN_TOP;
      const subTile = col >= 22 ? TILES.SAND_BRICK : TILES.DIRT_SOLID;
      this.add.image(col * TILE_SIZE + 8, groundY + 8, 'world_tileset_sheet', topTile).setDepth(2);
      this.add.image(col * TILE_SIZE + 8, groundY + 24, 'world_tileset_sheet', subTile).setDepth(2);
    }

    // Raised stone ruins step on far right (cols 27..29)
    for (let col = 27; col < cols; col++) {
      this.add.image(col * TILE_SIZE + 8, groundY - 8, 'world_tileset_sheet', TILES.SLATE_BRICK).setDepth(2);
    }

    // Floating platforms.png ledges in mid-air flanking the menu dock
    this.add.image(5 * TILE_SIZE + 8, groundY - 50, 'plat_wide_green').setDepth(2);
    this.add.image(23 * TILE_SIZE + 8, groundY - 52, 'plat_wide_gold').setDepth(2);

    // Original tree, autumn shrub, sign, potion, bush & palm tree
    const treeX = 1 * TILE_SIZE + 8;
    this.add.image(treeX, groundY - 56, 'world_tileset_sheet', TILES.TREE_GREEN_TOP).setDepth(3);
    this.add.image(treeX, groundY - 40, 'world_tileset_sheet', TILES.TREE_GREEN_MID).setDepth(3);
    this.add.image(treeX, groundY - 24, 'world_tileset_sheet', TILES.TREE_GREEN_BASE).setDepth(3);

    const palmX = 25 * TILE_SIZE + 8;
    this.add.image(palmX, groundY - 8, 'world_tileset_sheet', TILES.PALM_TRUNK_BASE).setDepth(3);
    this.add.image(palmX, groundY - 24, 'world_tileset_sheet', TILES.PALM_TRUNK_MID).setDepth(3);
    this.add.image(palmX, groundY - 40, 'world_tileset_sheet', TILES.PALM_TRUNK_TOP).setDepth(3);
    this.add.image(palmX - 16, groundY - 56, 'world_tileset_sheet', TILES.PALM_TOP_L).setDepth(3);
    this.add.image(palmX, groundY - 56, 'world_tileset_sheet', TILES.PALM_TOP_M).setDepth(3);
    this.add.image(palmX + 16, groundY - 56, 'world_tileset_sheet', TILES.PALM_TOP_R).setDepth(3);

    this.add.image(4 * TILE_SIZE + 8, groundY - 8, 'world_tileset_sheet', TILES.SIGNPOST).setDepth(3);
    this.add.image(7 * TILE_SIZE + 8, groundY - 8, 'world_tileset_sheet', TILES.POTION_BLUE).setDepth(3);
    this.add.image(14 * TILE_SIZE + 8, groundY - 8, 'world_tileset_sheet', TILES.BUSH_FLOWER).setDepth(3);
    this.add.image(28 * TILE_SIZE + 8, groundY - 24, 'world_tileset_sheet', TILES.POTION_GREEN).setDepth(3);

    // Animated Knight standing heroically on the left
    const knight = this.add.sprite(5 * TILE_SIZE + 8, groundY - 12, 'knight').setDepth(5);
    knight.play('knight_idle');

    // Patrolling Slimes on the right meadow
    this.greenSlime = this.add.sprite(17 * TILE_SIZE, groundY - 12, 'slime_green').setDepth(5);
    this.greenSlime.play('slime_green_move');

    this.purpleSlime = this.add.sprite(23 * TILE_SIZE, groundY - 12, 'slime_purple').setDepth(5);
    this.purpleSlime.play('slime_purple_move');
    this.purpleSlime.setFlipX(true);

    // Spinning coins & fruit pickups perched on the floating platforms
    for (let i = 0; i < 2; i++) {
      const c = this.add.sprite(4 * TILE_SIZE + 16 + i * 16, groundY - 64, 'coin').setDepth(5);
      c.play('coin_spin');
    }
    this.add.image(23 * TILE_SIZE + 8, groundY - 66, 'fruit', 12).setDepth(5);
    const rightCoinL = this.add.sprite(22 * TILE_SIZE + 12, groundY - 66, 'coin').setDepth(5);
    rightCoinL.play('coin_spin');

    // Gentle crisp 1x1 pixel sky dust motes
    this.motes = [];
    for (let i = 0; i < 14; i++) {
      const x = ((i * 73) % (GAME_WIDTH - 20)) + 10;
      const y = 24 + ((i * 37) % (GROUND_SAFE_Y - 30));
      const rect = this.add.rectangle(x, y, 1, 1, i % 2 === 0 ? 0xfef08a : 0xe0f2fe, 0.7).setDepth(-2);
      this.motes.push({
        rect,
        speedX: 4 + (i % 4) * 2,
        baseY: y,
        phase: i * 0.9,
      });
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.motes = [];
    });
  }

  update(time: number, delta: number): void {
    const dt = delta / 1000;

    if (this.greenSlime) {
      this.greenSlime.x += this.greenDir * 20 * dt;
      if (this.greenSlime.x > 316) {
        this.greenDir = -1;
        this.greenSlime.setFlipX(true);
      } else if (this.greenSlime.x < 236) {
        this.greenDir = 1;
        this.greenSlime.setFlipX(false);
      }
    }

    if (this.purpleSlime) {
      this.purpleSlime.x += this.purpleDir * 26 * dt;
      if (this.purpleSlime.x > 406) {
        this.purpleDir = -1;
        this.purpleSlime.setFlipX(true);
      } else if (this.purpleSlime.x < 326) {
        this.purpleDir = 1;
        this.purpleSlime.setFlipX(false);
      }
    }

    for (const m of this.motes) {
      m.rect.x += m.speedX * dt;
      m.rect.y = Math.round(m.baseY + Math.sin(time * 0.002 + m.phase) * 2);
      if (m.rect.x > GAME_WIDTH + 4) {
        m.rect.x = -4;
      }
    }
  }
}

const GROUND_SAFE_Y = GAME_HEIGHT - TILE_SIZE * 4;
