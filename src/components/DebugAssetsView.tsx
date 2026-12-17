import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { SPRITESHEET_ASSETS } from '../game/config/assets';
import {
  COIN_SPRITE_DATA,
  FRUIT_SPRITE_DATA,
  KNIGHT_SPRITE_DATA,
  PLATFORM_SPRITE_DATA,
  SLIME_SPRITE_DATA,
} from '../game/config/spriteData';
import { TILES } from '../game/config/tileset';

class AssetInspectorScene extends Phaser.Scene {
  constructor() {
    super('AssetInspectorScene');
  }

  preload(): void {
    for (const sheet of SPRITESHEET_ASSETS) {
      this.load.spritesheet(sheet.key, sheet.url, {
        frameWidth: sheet.frameWidth,
        frameHeight: sheet.frameHeight,
      });
    }
  }

  create(): void {
    this.add.rectangle(240, 135, 480, 270, 0x111827);
    this.add.text(10, 8, 'LIVE ANIMATION PREVIEW (480x270 PIXEL-PERFECT)', {
      fontFamily: 'monospace',
      fontSize: '8px',
      color: '#fbbf24',
    });

    // Register & play Knight anims
    const animDefs = [
      { key: 'insp_idle', sheet: 'knight', frames: [...KNIGHT_SPRITE_DATA.animations.idle.frames], fps: 8, x: 48, y: 70, label: 'IDLE' },
      { key: 'insp_run', sheet: 'knight', frames: [...KNIGHT_SPRITE_DATA.animations.run.frames], fps: 14, x: 112, y: 70, label: 'RUN' },
      { key: 'insp_roll', sheet: 'knight', frames: [...KNIGHT_SPRITE_DATA.animations.roll.frames], fps: 16, x: 176, y: 70, label: 'ROLL' },
      { key: 'insp_hit', sheet: 'knight', frames: [...KNIGHT_SPRITE_DATA.animations.hit.frames], fps: 10, x: 240, y: 70, label: 'HIT' },
      { key: 'insp_death', sheet: 'knight', frames: [...KNIGHT_SPRITE_DATA.animations.death.frames], fps: 6, x: 304, y: 70, label: 'DEATH' },
      { key: 'insp_coin', sheet: 'coin', frames: [...COIN_SPRITE_DATA.frames], fps: 12, x: 380, y: 70, label: 'COIN' },
    ];

    for (const def of animDefs) {
      this.anims.create({
        key: def.key,
        frames: this.anims.generateFrameNumbers(def.sheet, { frames: def.frames }),
        frameRate: def.fps,
        repeat: -1,
      });
      this.add.rectangle(def.x, def.y, 40, 40, 0x1e293b).setStrokeStyle(1, 0x475569);
      this.add.sprite(def.x, def.y, def.sheet).setScale(1).play(def.key);
      this.add.text(def.x, def.y + 28, def.label, { fontFamily: 'monospace', fontSize: '8px', color: '#cbd5e1' }).setOrigin(0.5);
    }

    // Slimes
    const slimeDefs = [
      { key: 'insp_sg_move', sheet: 'slime_green', frames: [...SLIME_SPRITE_DATA.animations.move.frames], fps: 8, x: 60, y: 160, label: 'G_MOVE' },
      { key: 'insp_sg_hurt', sheet: 'slime_green', frames: [...SLIME_SPRITE_DATA.animations.hurt.frames], fps: 8, x: 124, y: 160, label: 'G_HURT' },
      { key: 'insp_sp_move', sheet: 'slime_purple', frames: [...SLIME_SPRITE_DATA.animations.move.frames], fps: 8, x: 196, y: 160, label: 'P_MOVE' },
      { key: 'insp_sp_death', sheet: 'slime_purple', frames: [...SLIME_SPRITE_DATA.animations.death.frames], fps: 8, x: 260, y: 160, label: 'P_DEATH' },
    ];

    for (const def of slimeDefs) {
      this.anims.create({
        key: def.key,
        frames: this.anims.generateFrameNumbers(def.sheet, { frames: def.frames }),
        frameRate: def.fps,
        repeat: -1,
      });
      this.add.rectangle(def.x, def.y, 36, 36, 0x1e293b).setStrokeStyle(1, 0x475569);
      this.add.sprite(def.x, def.y, def.sheet).play(def.key);
      this.add.text(def.x, def.y + 26, def.label, { fontFamily: 'monospace', fontSize: '8px', color: '#cbd5e1' }).setOrigin(0.5);
    }

    // Fruits & Platforms sample
    FRUIT_SPRITE_DATA.validFrames.forEach((frame, idx) => {
      this.add.sprite(330 + (idx % 6) * 22, 148 + Math.floor(idx / 6) * 24, 'fruit', frame);
    });

    this.add.text(10, 212, 'PLATFORMS (16x9 + 32x9) & KEY WORLD TILES:', { fontFamily: 'monospace', fontSize: '8px', color: '#94a3b8' });
    this.add.image(36, 236, 'platforms', 0);
    this.add.image(84, 236, 'platforms', 4);
    this.add.image(132, 236, 'platforms', 8);
    this.add.image(180, 236, 'platforms', 12);

    const sampleTiles = [
      TILES.GRASS_GREEN_TOP,
      TILES.Q_BLOCK_BROWN,
      TILES.SIGNPOST,
      TILES.MUSHROOM_RED_BIG,
      TILES.POTION_BLUE,
      TILES.DIAMOND_BLOCK,
      TILES.LAVA_ORANGE_WAVE,
    ];
    sampleTiles.forEach((t, i) => {
      this.add.sprite(240 + i * 24, 236, 'world_tileset_sheet', t);
    });
  }
}

function SheetGrid({
  title,
  url,
  width,
  height,
  cellW,
  cellH,
  excluded = [],
  empty = [],
}: {
  title: string;
  url: string;
  width: number;
  height: number;
  cellW: number;
  cellH: number;
  excluded?: readonly number[];
  empty?: readonly number[];
}) {
  const cols = width / cellW;
  const rows = height / cellH;
  const scale = width <= 96 ? 3 : 2;
  const dispW = width * scale;
  const dispH = height * scale;

  return (
    <div className="pixel-panel p-4 flex flex-col gap-2">
      <div className="flex items-center justify-between text-xs text-amber-300">
        <span className="pixel-font-bold">{title}</span>
        <span className="text-slate-400">
          {width}x{height} · {cols}x{rows} ({cellW}x{cellH})
        </span>
      </div>
      <div className="relative overflow-auto bg-slate-950 border border-slate-700" style={{ width: dispW, height: dispH }}>
        <img
          src={url}
          alt={title}
          className="pixel-img block"
          style={{ width: dispW, height: dispH }}
        />
        <div
          className="absolute inset-0 grid pointer-events-none"
          style={{
            gridTemplateColumns: `repeat(${cols}, ${cellW * scale}px)`,
            gridTemplateRows: `repeat(${rows}, ${cellH * scale}px)`,
          }}
        >
          {Array.from({ length: cols * rows }).map((_, idx) => {
            const isExcl = excluded.includes(idx);
            const isEmpty = empty.includes(idx);
            return (
              <div
                key={idx}
                className={`border text-[9px] leading-none p-0.5 flex items-start justify-between ${
                  isExcl
                    ? 'border-rose-500/80 bg-rose-500/20 text-rose-200'
                    : isEmpty
                      ? 'border-slate-700/40 text-slate-600'
                      : 'border-emerald-400/40 text-emerald-200'
                }`}
              >
                <span className="bg-black/75 px-0.5">{idx}</span>
                {isExcl && <span className="bg-rose-900/90 px-0.5 text-[8px]">LBL</span>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function DebugAssetsView({ onBack }: { onBack: () => void }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [zoom] = useState(1);

  useEffect(() => {
    if (!containerRef.current) return;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: 480,
      height: 270,
      pixelArt: true,
      roundPixels: true,
      antialias: false,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [AssetInspectorScene],
    });
    return () => game.destroy(true);
  }, []);

  return (
    <div className="w-full h-full overflow-y-auto bg-[#0b0d14] text-slate-100 p-6">
      <div className="max-w-6xl mx-auto flex flex-col gap-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-xl text-amber-300 pixel-font-bold">Asset & Spritesheet Inspector</h1>
            <p className="text-xs text-slate-400 mt-1">
              Verified frame grids, excluded label cells, and live Phaser animations.
            </p>
          </div>
          <button
            onClick={onBack}
            className="pixel-btn bg-slate-700 text-white px-4 py-2 text-xs cursor-pointer"
          >
            Back to Game
          </button>
        </div>

        <div className="pixel-panel p-4">
          <div className="text-xs text-slate-300 mb-2">Live Phaser Animation Testbed (480x270)</div>
          <div
            ref={containerRef}
            className="w-full max-w-[720px] aspect-video bg-black border border-slate-700"
            style={{ transform: `scale(${zoom})` }}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SheetGrid
            title="knight.png (Body: 10x16 @ offset 11,12)"
            url="/assets/sprites/knight.png"
            width={256}
            height={256}
            cellW={32}
            cellH={32}
            excluded={KNIGHT_SPRITE_DATA.excludedLabelFrames}
            empty={KNIGHT_SPRITE_DATA.emptyFrames}
          />
          <SheetGrid
            title="world_tileset.png (16x16 tiles, 256 total)"
            url="/assets/sprites/world_tileset.png"
            width={256}
            height={256}
            cellW={16}
            cellH={16}
          />
          <SheetGrid
            title="slime_green.png (Body: 14x12 @ offset 5,12)"
            url="/assets/sprites/slime_green.png"
            width={96}
            height={72}
            cellW={24}
            cellH={24}
          />
          <SheetGrid
            title="slime_purple.png (Body: 14x12 @ offset 5,12)"
            url="/assets/sprites/slime_purple.png"
            width={96}
            height={72}
            cellW={24}
            cellH={24}
          />
          <SheetGrid
            title="fruit.png (Col 3 empty)"
            url="/assets/sprites/fruit.png"
            width={64}
            height={64}
            cellW={16}
            cellH={16}
            empty={FRUIT_SPRITE_DATA.emptyFrames}
          />
          <SheetGrid
            title="platforms.png (4 rows: 16x9 + 32x9)"
            url="/assets/sprites/platforms.png"
            width={64}
            height={64}
            cellW={16}
            cellH={16}
            empty={[3, 7, 11, 15]}
          />
          <SheetGrid
            title="coin.png (12 spinning frames)"
            url="/assets/sprites/coin.png"
            width={192}
            height={16}
            cellW={16}
            cellH={16}
          />
        </div>

        <div className="pixel-panel p-4 text-xs text-slate-300 space-y-1">
          <div className="text-amber-300 pixel-font-bold">Verified Notes</div>
          <p>
            knight.png: IDLE [0..3], RUN [16..31], ROLL [40..47], HIT [48..51], DEATH [56..59]. Label cells [4,5,8,9,32,33,52,53,60,61,62] excluded.
          </p>
          <p>
            platforms.png: Each 16px-tall row has a 16x9 small bar at x=0..16 and a 32x9 wide bar at x=16..48; rightmost 16px column is empty.
          </p>
          <p>
            Platform variants verified: {Object.keys(PLATFORM_SPRITE_DATA.variants).join(', ')}.
          </p>
        </div>
      </div>
    </div>
  );
}
