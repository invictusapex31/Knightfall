import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, TILE_SIZE } from '../config/constants';
import { LEVEL_THEMES, TILES } from '../config/tileset';
import { ensurePlatformTextures } from '../entities/WorldObjects';

export class MenuScene extends Phaser.Scene {
  private coins: Phaser.GameObjects.Sprite[] = [];
  private slime!: Phaser.GameObjects.Sprite;
  private slimeDir = 1;

  constructor() {
    super('MenuScene');
  }

  create(): void {
    ensurePlatformTextures(this);
    const theme = LEVEL_THEMES.forest;
    const cols = Math.ceil(GAME_WIDTH / TILE_SIZE); // 30 cols
    const rows = Math.ceil(GAME_HEIGHT / TILE_SIZE); // 17 rows

    // 100% original world_tileset.png sky & scalloped cloud-wave backdrop (NO solid rectangles!)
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

    // Multi-biome ground island + rope bridge + floating platform just like the screenshots
    const groundY = GAME_HEIGHT - TILE_SIZE * 2;
    for (let col = 0; col < 10; col++) {
      const topTile = col >= 7 ? TILES.ICE_TOP : TILES.GRASS_GREEN_TOP;
      const subTile = col >= 7 ? TILES.SLATE_BRICK : TILES.DIRT_SOLID;
      this.add.image(col * TILE_SIZE + 8, groundY + 8, 'world_tileset_sheet', topTile);
      this.add.image(col * TILE_SIZE + 8, groundY + 24, 'world_tileset_sheet', subTile);
    }

    // Hanging rope bridge across cols 10..12
    this.add.image(10 * TILE_SIZE + 8, groundY + 8, 'world_tileset_sheet', TILES.BRIDGE_WOOD_L);
    this.add.image(11 * TILE_SIZE + 8, groundY + 8, 'world_tileset_sheet', TILES.BRIDGE_WOOD_M);
    this.add.image(12 * TILE_SIZE + 8, groundY + 8, 'world_tileset_sheet', TILES.BRIDGE_WOOD_R);

    // Sandstone & grass island on the right
    for (let col = 13; col < cols; col++) {
      const topTile = col >= 22 ? TILES.SAND_TOP : TILES.GRASS_GREEN_TOP;
      const subTile = col >= 22 ? TILES.SAND_BRICK : TILES.DIRT_SOLID;
      this.add.image(col * TILE_SIZE + 8, groundY + 8, 'world_tileset_sheet', topTile);
      this.add.image(col * TILE_SIZE + 8, groundY + 24, 'world_tileset_sheet', subTile);
    }

    // Floating platforms.png bar
    this.add.image(11 * TILE_SIZE + 16, groundY - 42, 'plat_wide_green').setDepth(2);

    // Trees, palm tree & bushes from world_tileset.png
    const treeX = 3 * TILE_SIZE + 8;
    this.add.image(treeX, groundY - 40, 'world_tileset_sheet', TILES.TREE_GREEN_TOP);
    this.add.image(treeX, groundY - 24, 'world_tileset_sheet', TILES.TREE_GREEN_MID);
    this.add.image(treeX, groundY - 8, 'world_tileset_sheet', TILES.TREE_GREEN_BASE);

    const palmX = 25 * TILE_SIZE + 8;
    this.add.image(palmX, groundY - 8, 'world_tileset_sheet', TILES.PALM_TRUNK_BASE);
    this.add.image(palmX, groundY - 24, 'world_tileset_sheet', TILES.PALM_TRUNK_MID);
    this.add.image(palmX, groundY - 40, 'world_tileset_sheet', TILES.PALM_TRUNK_TOP);
    this.add.image(palmX - 16, groundY - 56, 'world_tileset_sheet', TILES.PALM_TOP_L);
    this.add.image(palmX, groundY - 56, 'world_tileset_sheet', TILES.PALM_TOP_M);
    this.add.image(palmX + 16, groundY - 56, 'world_tileset_sheet', TILES.PALM_TOP_R);

    this.add.image(8 * TILE_SIZE + 8, groundY - 8, 'world_tileset_sheet', TILES.POTION_BLUE);
    this.add.image(15 * TILE_SIZE + 8, groundY - 8, 'world_tileset_sheet', TILES.BUSH_FLOWER);

    // Animated Knight on the left
    const knight = this.add.sprite(84, groundY - 12, 'knight').setDepth(5);
    knight.play('knight_idle');

    // Patrolling Slime on the right
    this.slime = this.add.sprite(340, groundY - 12, 'slime_green').setDepth(5);
    this.slime.play('slime_green_move');

    // Spinning coins
    this.coins = [];
    for (let i = 0; i < 4; i++) {
      const c = this.add.sprite(160 + i * 24, groundY - 56, 'coin').setDepth(5);
      c.play('coin_spin');
      this.coins.push(c);
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.coins = [];
    });
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    if (this.slime) {
      this.slime.x += this.slimeDir * 24 * dt;
      if (this.slime.x > 410) {
        this.slimeDir = -1;
        this.slime.setFlipX(true);
      } else if (this.slime.x < 290) {
        this.slimeDir = 1;
        this.slime.setFlipX(false);
      }
    }
  }
}
