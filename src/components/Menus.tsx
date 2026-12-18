import { useEffect, useState } from 'react';
import { LEVELS } from '../game/levels';
import { audioManager } from '../game/systems/AudioManager';
import { CampaignTotalsPayload, LevelCompletePayload } from '../game/systems/GameEvents';
import { AudioSettings, saveManager } from '../game/systems/SaveManager';
import { formatTimeMs, PixelStar } from './HUD';
import {
  CoinSpriteIcon,
  FruitSpriteIcon,
  KnightSpriteIcon,
  SlimeSpriteIcon,
} from './PixelIcons';

const BIOME_ACCENTS: Record<string, string> = {
  forest: 'border-emerald-500/70 text-emerald-300',
  valley: 'border-amber-500/70 text-amber-300',
  ruins: 'border-yellow-500/70 text-yellow-200',
  dungeon: 'border-violet-500/70 text-violet-300',
  castle: 'border-rose-500/70 text-rose-300',
  frost: 'border-sky-400/70 text-sky-300',
  sanctum: 'border-teal-400/70 text-teal-300',
};

export function MainMenu({
  hasContinue,
  continueLevelId,
  onNewGame,
  onContinue,
  onLevelSelect,
  onSettings,
  onCredits,
}: {
  hasContinue: boolean;
  continueLevelId: number;
  onNewGame: () => void;
  onContinue: () => void;
  onLevelSelect: () => void;
  onSettings: () => void;
  onCredits: () => void;
}) {
  const save = saveManager.getData();
  const totalStars = Object.values(save.levels).reduce((acc, s) => acc + (s.bestStars || 0), 0);
  const maxStars = LEVELS.length * 3;
  const [activeIdx, setActiveIdx] = useState(0);

  const actions = hasContinue
    ? [
        { key: 'continue', label: `CONTINUE · REGION ${continueLevelId}`, run: onContinue },
        { key: 'new', label: 'NEW QUEST', run: onNewGame },
        { key: 'levels', label: 'REGIONS', run: onLevelSelect },
        { key: 'settings', label: 'SETTINGS', run: onSettings },
        { key: 'credits', label: 'CREDITS', run: onCredits },
      ]
    : [
        { key: 'new', label: 'START QUEST', run: onNewGame },
        { key: 'levels', label: 'REGIONS', run: onLevelSelect },
        { key: 'settings', label: 'SETTINGS', run: onSettings },
        { key: 'credits', label: 'CREDITS', run: onCredits },
      ];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        audioManager.playUiTap();
        setActiveIdx((prev) => (prev + 1) % actions.length);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        audioManager.playUiTap();
        setActiveIdx((prev) => (prev - 1 + actions.length) % actions.length);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        audioManager.playUiTap();
        actions[activeIdx]?.run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIdx, actions]);

  return (
    <div className="portrait:fixed portrait:inset-0 landscape:absolute landscape:inset-0 z-30 flex flex-col items-center justify-between px-4 py-3 sm:py-5 pointer-events-none">
      {/* Top Hero Crest floating cleanly over the open pixel sky */}
      <div className="flex flex-col items-center text-center mt-1 sm:mt-2 pointer-events-auto">
        <div className="flex items-center gap-2.5 hud-text-shadow">
          <CoinSpriteIcon scale={1} />
          <span className="text-[10px] sm:text-xs text-amber-300 pixel-font tracking-wider">
            KINGDOM OF ELDERMERE
          </span>
          <FruitSpriteIcon scale={1} frame={6} />
        </div>

        <h1 className="text-2xl sm:text-4xl lg:text-[42px] text-white pixel-font-bold title-pixel-shadow mt-2 leading-none">
          KNIGHTFALL
        </h1>

        <div className="flex items-center gap-2 mt-2">
          <span className="h-[2px] w-6 sm:w-10 bg-amber-400 shadow-[0_2px_0_#090b10]" />
          <p className="text-[10px] sm:text-xs text-amber-300 pixel-font-bold hud-text-shadow">
            THE LOST KINGDOM
          </p>
          <span className="h-[2px] w-6 sm:w-10 bg-amber-400 shadow-[0_2px_0_#090b10]" />
        </div>
      </div>

      {/* Compact 16-bit Pixel Command Dock leaving the Knight, Bridge, Coins & Slimes visible */}
      <div className="pixel-frame w-full max-w-[330px] sm:max-w-[360px] p-3 sm:p-4 flex flex-col gap-2 pointer-events-auto">
        {hasContinue ? (
          <button
            type="button"
            onMouseEnter={() => setActiveIdx(0)}
            onClick={() => {
              audioManager.playUiTap();
              onContinue();
            }}
            className={`pixel-btn bg-emerald-600 text-white py-2.5 px-3 text-[11px] sm:text-xs pixel-font-bold cursor-pointer whitespace-nowrap flex items-center justify-center gap-2 ${
              activeIdx === 0 ? 'ring-2 ring-amber-300' : ''
            }`}
          >
            {activeIdx === 0 && <span className="text-amber-300">&gt;</span>}
            <span>CONTINUE · REGION {continueLevelId}</span>
          </button>
        ) : (
          <button
            type="button"
            onMouseEnter={() => setActiveIdx(0)}
            onClick={() => {
              audioManager.playUiTap();
              onNewGame();
            }}
            className={`pixel-btn bg-amber-500 text-slate-950 py-2.5 px-3 text-xs sm:text-sm pixel-font-bold cursor-pointer whitespace-nowrap flex items-center justify-center gap-2 ${
              activeIdx === 0 ? 'ring-2 ring-white' : ''
            }`}
          >
            {activeIdx === 0 && <span>&gt;</span>}
            <span>START QUEST</span>
          </button>
        )}

        <div className="grid grid-cols-2 gap-2">
          {hasContinue && (
            <button
              type="button"
              onMouseEnter={() => setActiveIdx(1)}
              onClick={() => {
                audioManager.playUiTap();
                onNewGame();
              }}
              className={`pixel-btn bg-amber-500 text-slate-950 py-2 px-2 text-[10px] sm:text-[11px] pixel-font-bold cursor-pointer whitespace-nowrap ${
                activeIdx === 1 ? 'ring-2 ring-white' : ''
              }`}
            >
              {activeIdx === 1 ? '> ' : ''}NEW QUEST
            </button>
          )}

          <button
            type="button"
            onMouseEnter={() => setActiveIdx(hasContinue ? 2 : 1)}
            onClick={() => {
              audioManager.playUiTap();
              onLevelSelect();
            }}
            className={`pixel-btn bg-slate-700 text-white py-2 px-2 text-[10px] sm:text-[11px] pixel-font-bold cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
              !hasContinue ? 'col-span-2' : ''
            } ${activeIdx === (hasContinue ? 2 : 1) ? 'ring-2 ring-amber-300' : ''}`}
          >
            <span>
              {activeIdx === (hasContinue ? 2 : 1) ? '> ' : ''}REGIONS
            </span>
            {totalStars > 0 && (
              <span className="text-amber-300 pixel-font text-[10px]">
                ({totalStars}/{maxStars})
              </span>
            )}
          </button>

          <button
            type="button"
            onMouseEnter={() => setActiveIdx(hasContinue ? 3 : 2)}
            onClick={() => {
              audioManager.playUiTap();
              onSettings();
            }}
            className={`pixel-btn bg-slate-800 text-slate-100 py-2 px-2 text-[10px] sm:text-[11px] pixel-font cursor-pointer whitespace-nowrap ${
              activeIdx === (hasContinue ? 3 : 2) ? 'ring-2 ring-amber-300 text-amber-300' : ''
            }`}
          >
            {activeIdx === (hasContinue ? 3 : 2) ? '> ' : ''}SETTINGS
          </button>

          <button
            type="button"
            onMouseEnter={() => setActiveIdx(hasContinue ? 4 : 3)}
            onClick={() => {
              audioManager.playUiTap();
              onCredits();
            }}
            className={`pixel-btn bg-slate-800 text-slate-100 py-2 px-2 text-[10px] sm:text-[11px] pixel-font cursor-pointer whitespace-nowrap ${
              activeIdx === (hasContinue ? 4 : 3) ? 'ring-2 ring-amber-300 text-amber-300' : ''
            }`}
          >
            {activeIdx === (hasContinue ? 4 : 3) ? '> ' : ''}CREDITS
          </button>
        </div>
      </div>

      {/* Bottom Controls Strip floating over the ground tiles */}
      <div className="text-[9px] sm:text-[11px] text-slate-100 hud-text-shadow pixel-font text-center whitespace-nowrap">
        MOVE: A/D OR ARROWS · JUMP: SPACE · SWORD: J/X · ROLL: SHIFT/K
      </div>
    </div>
  );
}

export function LevelSelectMenu({
  onSelectLevel,
  onBack,
}: {
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
}) {
  const save = saveManager.getData();

  return (
    <div className="portrait:fixed portrait:inset-0 landscape:absolute landscape:inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75">
      <div className="pixel-frame w-full h-full max-h-full flex flex-col gap-3 p-4 sm:p-5 overflow-hidden">
        <div className="flex items-center justify-between border-b-2 border-[#080a11] pb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <KnightSpriteIcon scale={1} />
            <div>
              <h2 className="text-sm sm:text-base text-amber-300 pixel-font-bold">SELECT REGION</h2>
              <p className="text-[10px] text-slate-300 pixel-font mt-0.5">
                {LEVELS.length} REALMS OF ELDERMERE
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onBack();
            }}
            className="pixel-btn bg-slate-700 text-white px-3.5 py-2 text-[11px] pixel-font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            BACK
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 overflow-y-auto pr-1 flex-1">
          {LEVELS.map((lvl) => {
            const unlocked = lvl.id <= save.unlockedLevel;
            const stats = save.levels[lvl.id];
            const accent = BIOME_ACCENTS[lvl.theme] ?? 'border-slate-500/70 text-amber-300';

            return (
              <div
                key={lvl.id}
                className={`pixel-panel p-3 flex flex-col justify-between gap-2.5 ${
                  unlocked ? 'opacity-100' : 'opacity-50'
                }`}
              >
                <div>
                  <div className={`flex items-center justify-between text-[10px] border-b pb-1 ${accent}`}>
                    <span className="pixel-font-bold">REGION {lvl.id}</span>
                    <span className="pixel-font text-slate-300">
                      {stats?.completed ? 'CLEARED' : unlocked ? 'OPEN' : 'LOCKED'}
                    </span>
                  </div>
                  <div className="text-xs text-white pixel-font-bold mt-2 leading-snug">{lvl.name}</div>
                  <p className="text-[10px] text-slate-300 pixel-font mt-1 leading-snug">
                    {lvl.goalDescription}
                  </p>

                  {stats?.completed && (
                    <div className="text-[10px] text-slate-300 mt-2 space-y-1 tabular-nums pixel-font">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3].map((s) => (
                          <PixelStar key={s} filled={s <= (stats.bestStars ?? 1)} />
                        ))}
                      </div>
                      <div>TIME {stats.bestTimeMs ? formatTimeMs(stats.bestTimeMs) : '--:--'}</div>
                      <div>
                        C:{stats.bestCoins} · F:{stats.bestFruits} · S:{stats.bestSecrets}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    audioManager.playUiTap();
                    onSelectLevel(lvl.id);
                  }}
                  className={`pixel-btn py-2 px-2.5 text-[10px] pixel-font-bold cursor-pointer whitespace-nowrap ${
                    unlocked ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {unlocked ? 'ENTER' : 'LOCKED'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SettingsMenu({
  onBack,
  onResetSave,
}: {
  onBack: () => void;
  onResetSave?: () => void;
}) {
  const [settings, setSettings] = useState<AudioSettings>(() => saveManager.getSettings());
  const [confirmReset, setConfirmReset] = useState(false);

  const update = (partial: Partial<AudioSettings>) => {
    const next = saveManager.updateSettings(partial);
    setSettings(next);
    audioManager.applyVolumes();
  };

  return (
    <div className="portrait:fixed portrait:inset-0 landscape:absolute landscape:inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/75">
      <div className="pixel-frame w-full max-w-md p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b-2 border-[#080a11] pb-3">
          <h2 className="text-sm sm:text-base text-amber-300 pixel-font-bold">SETTINGS</h2>
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onBack();
            }}
            className="pixel-btn bg-slate-700 text-white px-3.5 py-1.5 text-[11px] pixel-font-bold cursor-pointer whitespace-nowrap"
          >
            BACK
          </button>
        </div>

        <label className="flex flex-col gap-2 text-xs pixel-font">
          <div className="flex justify-between">
            <span className="text-slate-100">MUSIC VOLUME</span>
            <span className="text-amber-300 tabular-nums">{Math.round(settings.musicVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(settings.musicVolume * 100)}
            onChange={(e) => update({ musicVolume: Number(e.target.value) / 100 })}
            className="pixel-slider w-full cursor-pointer"
          />
        </label>

        <label className="flex flex-col gap-2 text-xs pixel-font">
          <div className="flex justify-between">
            <span className="text-slate-100">SFX VOLUME</span>
            <span className="text-amber-300 tabular-nums">{Math.round(settings.sfxVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(settings.sfxVolume * 100)}
            onChange={(e) => update({ sfxVolume: Number(e.target.value) / 100 })}
            onMouseUp={() => audioManager.playUiTap()}
            className="pixel-slider w-full cursor-pointer"
          />
        </label>

        <div className="flex items-center justify-between text-xs pt-1 pixel-font">
          <span className="text-slate-100">MASTER AUDIO</span>
          <button
            type="button"
            onClick={() => {
              update({ muted: !settings.muted });
              audioManager.playUiTap();
            }}
            className={`pixel-btn px-4 py-1.5 text-[11px] pixel-font-bold cursor-pointer whitespace-nowrap ${
              settings.muted ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
            }`}
          >
            {settings.muted ? 'MUTED' : 'AUDIO ON'}
          </button>
        </div>

        <div className="border-t-2 border-[#080a11] pt-3 flex flex-col gap-2">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => {
                audioManager.playUiTap();
                setConfirmReset(true);
              }}
              className="pixel-btn bg-rose-800 text-white py-2 px-3 text-[11px] pixel-font-bold cursor-pointer"
            >
              RESET SAVE DATA
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-rose-300 pixel-font">ERASE ALL PROGRESS?</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    saveManager.resetSave();
                    audioManager.playUiTap();
                    setConfirmReset(false);
                    if (onResetSave) onResetSave();
                  }}
                  className="pixel-btn bg-rose-600 text-white px-3 py-1.5 text-[10px] pixel-font-bold cursor-pointer"
                >
                  CONFIRM
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playUiTap();
                    setConfirmReset(false);
                  }}
                  className="pixel-btn bg-slate-700 text-white px-3 py-1.5 text-[10px] pixel-font-bold cursor-pointer"
                >
                  CANCEL
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function CreditsMenu({ onBack }: { onBack: () => void }) {
  return (
    <div className="portrait:fixed portrait:inset-0 landscape:absolute landscape:inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/75">
      <div className="pixel-frame w-full max-w-lg p-5 flex flex-col gap-4 max-h-full overflow-y-auto">
        <div className="flex items-center justify-between border-b-2 border-[#080a11] pb-3">
          <div className="flex items-center gap-2">
            <SlimeSpriteIcon variant="green" scale={1.1} />
            <h2 className="text-sm sm:text-base text-amber-300 pixel-font-bold">CREDITS</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onBack();
            }}
            className="pixel-btn bg-slate-700 text-white px-3.5 py-1.5 text-[11px] pixel-font-bold cursor-pointer whitespace-nowrap"
          >
            BACK
          </button>
        </div>

        <div className="text-[11px] text-slate-200 space-y-2.5 leading-relaxed pixel-font">
          <p className="text-amber-300">
            Assets repackaged and modified by Brackeys. License: Creative Commons Zero (CC0).
          </p>
          <p>
            Sprites by analogStudios_: knight (camelot), slime (dungeonsprites), platforms and coin (four-seasons-platformer-sprites).
          </p>
          <p>
            Sprites by RottingPixels: world tileset and fruit (four-seasons-platformer-tileset-16x16free).
          </p>
          <p>Sounds by Brackeys and Asbjørn Thirslund.</p>
          <p>Music by Brackeys and Sofia Thirslund.</p>
        </div>
      </div>
    </div>
  );
}

export function PauseMenu({
  onResume,
  onRestart,
  onSettings,
  onMainMenu,
}: {
  onResume: () => void;
  onRestart: () => void;
  onSettings: () => void;
  onMainMenu: () => void;
}) {
  return (
    <div className="portrait:fixed portrait:inset-0 landscape:absolute landscape:inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/70">
      <div className="pixel-frame w-full max-w-xs p-5 flex flex-col gap-2.5 text-center">
        <div className="flex items-center justify-center gap-2 mb-1">
          <KnightSpriteIcon scale={1} />
          <h2 className="text-base text-amber-300 pixel-font-bold">PAUSED</h2>
        </div>

        <button
          type="button"
          onClick={() => {
            audioManager.playUiTap();
            onResume();
          }}
          className="pixel-btn bg-emerald-600 text-white py-2.5 px-4 text-xs pixel-font-bold cursor-pointer"
        >
          RESUME
        </button>
        <button
          type="button"
          onClick={() => {
            audioManager.playUiTap();
            onRestart();
          }}
          className="pixel-btn bg-amber-500 text-slate-950 py-2 px-4 text-xs pixel-font-bold cursor-pointer"
        >
          RESTART LEVEL
        </button>
        <button
          type="button"
          onClick={() => {
            audioManager.playUiTap();
            onSettings();
          }}
          className="pixel-btn bg-slate-700 text-white py-2 px-4 text-[11px] pixel-font cursor-pointer"
        >
          SETTINGS
        </button>
        <button
          type="button"
          onClick={() => {
            audioManager.playUiTap();
            onMainMenu();
          }}
          className="pixel-btn bg-slate-800 text-slate-200 py-2 px-4 text-[11px] pixel-font cursor-pointer"
        >
          MAIN MENU
        </button>
      </div>
    </div>
  );
}

export function LevelCompleteModal({
  payload,
  onNextLevel,
  onMainMenu,
}: {
  payload: LevelCompletePayload;
  onNextLevel: () => void;
  onMainMenu: () => void;
}) {
  return (
    <div className="portrait:fixed portrait:inset-0 landscape:absolute landscape:inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 overflow-y-auto">
      <div className="pixel-frame w-full max-w-sm p-4 sm:p-5 flex flex-col gap-3 text-center">
        <div>
          <p className="text-[10px] text-emerald-400 pixel-font-bold">REGION CLEARED</p>
          <h2 className="text-base sm:text-lg text-white pixel-font-bold mt-1.5">{payload.levelName}</h2>
          <div className="flex items-center justify-center gap-2 mt-2">
            {[1, 2, 3].map((s) => (
              <PixelStar key={s} filled={s <= payload.stars} />
            ))}
          </div>
        </div>

        <div className="pixel-plaque p-2.5 text-[11px] space-y-1 text-left pixel-font">
          <div className="text-[10px] text-amber-300 pixel-font-bold mb-1">TASKS</div>
          {payload.tasks.map((t) => (
            <div
              key={t.id}
              className={`flex justify-between ${
                t.completed ? 'text-emerald-300' : 'text-slate-400'
              }`}
            >
              <span>
                {t.completed ? '[x]' : '[ ]'} {t.label}
              </span>
              <span>{t.completed ? 'DONE' : 'MISSED'}</span>
            </div>
          ))}
        </div>

        <div className="pixel-plaque p-2.5 text-[11px] space-y-1.5 tabular-nums pixel-font">
          <div className="flex justify-between">
            <span className="text-slate-400">SCORE</span>
            <span className="text-amber-300 pixel-font-bold">{payload.score}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">BEST COMBO</span>
            <span className="text-sky-300">{payload.bestCombo}X CHAIN</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">TIME</span>
            <span className="text-white">{formatTimeMs(payload.elapsedMs)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400 flex items-center gap-1.5">
              <CoinSpriteIcon /> COINS
            </span>
            <span className="text-amber-300">{payload.coins}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400 flex items-center gap-1.5">
              <FruitSpriteIcon /> FRUITS
            </span>
            <span className="text-emerald-300">{payload.fruits}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">SECRETS</span>
            <span className="text-sky-300">
              {payload.secretsFound}/{payload.totalSecrets}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">DEATHS</span>
            <span className="text-rose-300">{payload.deaths}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onNextLevel();
            }}
            className="pixel-btn bg-amber-500 text-slate-950 py-2.5 px-4 text-xs pixel-font-bold cursor-pointer"
          >
            NEXT REGION
          </button>
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onMainMenu();
            }}
            className="pixel-btn bg-slate-700 text-white py-2 px-4 text-[11px] pixel-font cursor-pointer"
          >
            MAIN MENU
          </button>
        </div>
      </div>
    </div>
  );
}

export function GameOverModal({
  levelName,
  onRestart,
  onMainMenu,
}: {
  levelName: string;
  onRestart: () => void;
  onMainMenu: () => void;
}) {
  return (
    <div className="portrait:fixed portrait:inset-0 landscape:absolute landscape:inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/80">
      <div className="pixel-frame w-full max-w-sm p-5 flex flex-col items-center gap-3.5 text-center">
        <KnightSpriteIcon scale={1.5} pose="fallen" />
        <div>
          <h2 className="text-lg sm:text-xl text-rose-400 pixel-font-bold">KNIGHT FALLEN</h2>
          <p className="text-xs text-slate-300 mt-2 pixel-font">
            The slime blight overwhelmed you in {levelName}. Rise again and reclaim Eldermere.
          </p>
        </div>

        <div className="w-full flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onRestart();
            }}
            className="pixel-btn bg-amber-500 text-slate-950 py-2.5 px-4 text-xs pixel-font-bold cursor-pointer"
          >
            RETRY REGION
          </button>
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onMainMenu();
            }}
            className="pixel-btn bg-slate-700 text-white py-2 px-4 text-[11px] pixel-font cursor-pointer"
          >
            MAIN MENU
          </button>
        </div>
      </div>
    </div>
  );
}

export function VictoryModal({
  totals,
  onPlayAgain,
  onMainMenu,
}: {
  totals: CampaignTotalsPayload;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}) {
  return (
    <div className="portrait:fixed portrait:inset-0 landscape:absolute landscape:inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/80 overflow-y-auto">
      <div className="pixel-frame w-full max-w-md p-5 flex flex-col items-center gap-3.5 text-center">
        <div className="flex items-center gap-3">
          <CoinSpriteIcon scale={1.25} />
          <KnightSpriteIcon scale={1.5} />
          <FruitSpriteIcon scale={1.25} frame={6} />
        </div>

        <div>
          <p className="text-[10px] text-amber-300 pixel-font-bold">CAMPAIGN VICTORY</p>
          <h2 className="text-lg sm:text-xl text-white pixel-font-bold mt-1.5">
            KINGDOM RESTORED
          </h2>
          <p className="text-xs text-slate-300 mt-2 pixel-font">
            The Slime Emperor is defeated and Eldermere blooms once more beneath the sun.
          </p>
        </div>

        <div className="pixel-plaque w-full p-3.5 text-[11px] space-y-2 tabular-nums pixel-font">
          <div className="flex justify-between">
            <span className="text-slate-400">TOTAL BEST TIME</span>
            <span className="text-white">{formatTimeMs(totals.totalTimeMs)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">BEST COINS</span>
            <span className="text-amber-300">{totals.totalCoins}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">BEST FRUITS</span>
            <span className="text-emerald-300">{totals.totalFruits}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">BEST SECRETS</span>
            <span className="text-sky-300">{totals.totalSecrets}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">TOTAL STARS</span>
            <span className="text-amber-300">
              {totals.totalStars}/{LEVELS.length * 3}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">FEWEST DEATHS</span>
            <span className="text-rose-300">{totals.totalDeaths}</span>
          </div>
        </div>

        <div className="w-full flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onPlayAgain();
            }}
            className="pixel-btn bg-amber-500 text-slate-950 py-2.5 px-4 text-xs pixel-font-bold cursor-pointer"
          >
            PLAY AGAIN
          </button>
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onMainMenu();
            }}
            className="pixel-btn bg-slate-700 text-white py-2 px-4 text-[11px] pixel-font cursor-pointer"
          >
            MAIN MENU
          </button>
        </div>
      </div>
    </div>
  );
}
