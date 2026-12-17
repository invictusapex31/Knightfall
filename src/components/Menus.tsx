import { useState } from 'react';
import { LEVELS } from '../game/levels';
import { audioManager } from '../game/systems/AudioManager';
import { CampaignTotalsPayload, LevelCompletePayload } from '../game/systems/GameEvents';
import { AudioSettings, saveManager } from '../game/systems/SaveManager';
import { formatTimeMs, PixelStar } from './HUD';
import { CoinSpriteIcon, FruitSpriteIcon } from './PixelIcons';

export function MainMenu({
  hasContinue,
  onNewGame,
  onContinue,
  onLevelSelect,
  onSettings,
  onCredits,
  onInspectAssets,
}: {
  hasContinue: boolean;
  onNewGame: () => void;
  onContinue: () => void;
  onLevelSelect: () => void;
  onSettings: () => void;
  onCredits: () => void;
  onInspectAssets?: () => void;
}) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/35">
      <div className="pixel-panel-dark w-full max-w-md p-6 flex flex-col items-center text-center gap-4">
        <div>
          <p className="text-[11px] text-amber-300">Eldermere Chronicles</p>
          <h1 className="text-2xl sm:text-3xl text-white pixel-font-bold mt-1 leading-tight">
            KNIGHTFALL
          </h1>
          <p className="text-xs sm:text-sm text-amber-400 pixel-font-bold mt-0.5">
            THE LOST KINGDOM
          </p>
          <p className="text-xs text-slate-300 mt-2 max-w-sm">
            Cross five blighted regions, reclaim the lost fruit and gold, and dethrone the Slime King.
          </p>
        </div>

        <div className="w-full flex flex-col gap-2.5 mt-1">
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onNewGame();
            }}
            className="pixel-btn bg-amber-500 text-slate-950 pixel-font-bold py-2.5 px-4 text-sm cursor-pointer"
          >
            Play New Game
          </button>

          <button
            type="button"
            disabled={!hasContinue}
            onClick={() => {
              audioManager.playUiTap();
              onContinue();
            }}
            className="pixel-btn bg-emerald-600 text-white pixel-font-bold py-2.5 px-4 text-sm cursor-pointer"
          >
            Continue
          </button>

          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onLevelSelect();
            }}
            className="pixel-btn bg-slate-700 text-white py-2 px-4 text-xs cursor-pointer"
          >
            Level Select
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                audioManager.playUiTap();
                onSettings();
              }}
              className="pixel-btn bg-slate-800 text-slate-100 py-2 px-3 text-xs cursor-pointer"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={() => {
                audioManager.playUiTap();
                onCredits();
              }}
              className="pixel-btn bg-slate-800 text-slate-100 py-2 px-3 text-xs cursor-pointer"
            >
              Credits
            </button>
          </div>

          {onInspectAssets && (
            <button
              type="button"
              onClick={() => {
                audioManager.playUiTap();
                onInspectAssets();
              }}
              className="text-[11px] text-slate-400 hover:text-amber-300 mt-1 underline cursor-pointer"
            >
              Debug Asset Inspector
            </button>
          )}
        </div>

        <div className="text-[10px] text-slate-400 pt-2 border-t border-slate-800 w-full">
          Move: A/D or Arrows · Jump: Space/W · Sword: J/X · Roll: Shift/K
        </div>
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
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/75 overflow-y-auto">
      <div className="pixel-panel-dark w-full max-w-3xl p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="text-lg text-amber-300 pixel-font-bold">Select Region</h2>
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onBack();
            }}
            className="pixel-btn bg-slate-700 text-white px-4 py-1.5 text-xs cursor-pointer"
          >
            Back
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {LEVELS.map((lvl) => {
            const unlocked = lvl.id <= save.unlockedLevel;
            const stats = save.levels[lvl.id];
            return (
              <div
                key={lvl.id}
                className={`pixel-panel p-3.5 flex flex-col justify-between gap-3 ${
                  unlocked ? 'opacity-100' : 'opacity-50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-amber-400 pixel-font-bold">Region {lvl.id}</span>
                    <span className="text-slate-400">
                      {stats?.completed ? 'Cleared' : unlocked ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>
                  <div className="text-sm text-white pixel-font-bold mt-1">{lvl.name}</div>
                  <p className="text-[11px] text-slate-300 mt-1">{lvl.goalDescription}</p>

                  {stats?.completed && (
                    <div className="text-[10px] text-slate-400 mt-2 space-y-1 tabular-nums">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3].map((s) => (
                          <PixelStar key={s} filled={s <= (stats.bestStars ?? 1)} />
                        ))}
                      </div>
                      <div>Best Time: {stats.bestTimeMs ? formatTimeMs(stats.bestTimeMs) : '--:--'}</div>
                      <div>
                        Coins: {stats.bestCoins} · Fruits: {stats.bestFruits} · Secrets: {stats.bestSecrets}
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
                  className="pixel-btn bg-emerald-600 text-white py-2 px-3 text-xs pixel-font-bold cursor-pointer"
                >
                  {unlocked ? 'Enter Region' : 'Locked'}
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
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/80">
      <div className="pixel-panel-dark w-full max-w-md p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="text-lg text-amber-300 pixel-font-bold">Settings</h2>
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onBack();
            }}
            className="pixel-btn bg-slate-700 text-white px-4 py-1.5 text-xs cursor-pointer"
          >
            Back
          </button>
        </div>

        <label className="flex flex-col gap-1.5 text-xs">
          <div className="flex justify-between">
            <span>Music Volume</span>
            <span className="text-amber-300 tabular-nums">{Math.round(settings.musicVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(settings.musicVolume * 100)}
            onChange={(e) => update({ musicVolume: Number(e.target.value) / 100 })}
            className="accent-amber-400 cursor-pointer"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs">
          <div className="flex justify-between">
            <span>SFX Volume</span>
            <span className="text-amber-300 tabular-nums">{Math.round(settings.sfxVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(settings.sfxVolume * 100)}
            onChange={(e) => update({ sfxVolume: Number(e.target.value) / 100 })}
            onMouseUp={() => audioManager.playUiTap()}
            className="accent-amber-400 cursor-pointer"
          />
        </label>

        <div className="flex items-center justify-between text-xs pt-1">
          <span>Mute All Audio</span>
          <button
            type="button"
            onClick={() => {
              update({ muted: !settings.muted });
              audioManager.playUiTap();
            }}
            className={`pixel-btn px-4 py-1.5 text-xs cursor-pointer ${
              settings.muted ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
            }`}
          >
            {settings.muted ? 'Muted' : 'Audio On'}
          </button>
        </div>

        <div className="border-t border-slate-800 pt-3 flex flex-col gap-2">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => {
                audioManager.playUiTap();
                setConfirmReset(true);
              }}
              className="pixel-btn bg-rose-800 text-white py-2 px-3 text-xs cursor-pointer"
            >
              Reset Save Progress
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-rose-300">Erase all progress?</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    saveManager.resetSave();
                    audioManager.playUiTap();
                    setConfirmReset(false);
                    if (onResetSave) onResetSave();
                  }}
                  className="pixel-btn bg-rose-600 text-white px-3 py-1.5 text-xs cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playUiTap();
                    setConfirmReset(false);
                  }}
                  className="pixel-btn bg-slate-700 text-white px-3 py-1.5 text-xs cursor-pointer"
                >
                  Cancel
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
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/80">
      <div className="pixel-panel-dark w-full max-w-lg p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="text-lg text-amber-300 pixel-font-bold">Credits</h2>
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onBack();
            }}
            className="pixel-btn bg-slate-700 text-white px-4 py-1.5 text-xs cursor-pointer"
          >
            Back
          </button>
        </div>

        <div className="text-xs text-slate-200 space-y-2.5 leading-relaxed">
          <p className="text-amber-300 pixel-font-bold">
            All assets repackaged and modified by Brackeys. License: Creative Commons Zero (CC0).
          </p>
          <p>
            Sprites by analogStudios_: knight (analogstudios.itch.io/camelot), slime (analogstudios.itch.io/dungeonsprites), platforms and coin (analogstudios.itch.io/four-seasons-platformer-sprites).
          </p>
          <p>
            Sprites by RottingPixels: world tileset and fruit (rottingpixels.itch.io/four-seasons-platformer-tileset-16x16free).
          </p>
          <p>Sounds by Brackeys and Asbjørn Thirslund.</p>
          <p>Music by Brackeys and Sofia Thirslund.</p>
          <p>Font by Jayvee Enaguas (HarvettFox96), Pixel Operator.</p>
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
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/70">
      <div className="pixel-panel-dark w-full max-w-xs p-5 flex flex-col gap-3 text-center">
        <h2 className="text-lg text-amber-300 pixel-font-bold">Game Paused</h2>
        <button
          type="button"
          onClick={() => {
            audioManager.playUiTap();
            onResume();
          }}
          className="pixel-btn bg-emerald-600 text-white py-2.5 px-4 text-xs pixel-font-bold cursor-pointer"
        >
          Resume
        </button>
        <button
          type="button"
          onClick={() => {
            audioManager.playUiTap();
            onRestart();
          }}
          className="pixel-btn bg-amber-500 text-slate-950 py-2 px-4 text-xs pixel-font-bold cursor-pointer"
        >
          Restart Level
        </button>
        <button
          type="button"
          onClick={() => {
            audioManager.playUiTap();
            onSettings();
          }}
          className="pixel-btn bg-slate-700 text-white py-2 px-4 text-xs cursor-pointer"
        >
          Settings
        </button>
        <button
          type="button"
          onClick={() => {
            audioManager.playUiTap();
            onMainMenu();
          }}
          className="pixel-btn bg-slate-800 text-slate-200 py-2 px-4 text-xs cursor-pointer"
        >
          Main Menu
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
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/80">
      <div className="pixel-panel-dark w-full max-w-sm p-6 flex flex-col gap-4 text-center">
        <div>
          <p className="text-xs text-emerald-400">Region Cleared</p>
          <h2 className="text-xl text-white pixel-font-bold mt-1">{payload.levelName}</h2>
          <div className="flex items-center justify-center gap-1.5 mt-2">
            {[1, 2, 3].map((s) => (
              <PixelStar key={s} filled={s <= payload.stars} />
            ))}
          </div>
        </div>

        <div className="pixel-panel p-3 text-xs space-y-1.5 text-left">
          <div className="text-[10px] text-amber-300 pixel-font-bold">TASKS COMPLETED</div>
          {payload.tasks.map((t) => (
            <div
              key={t.id}
              className={`flex justify-between text-[11px] ${
                t.completed ? 'text-emerald-300' : 'text-slate-400'
              }`}
            >
              <span>
                {t.completed ? '[x]' : '[ ]'} {t.label}
              </span>
              <span>{t.completed ? 'Done' : 'Missed'}</span>
            </div>
          ))}
        </div>

        <div className="pixel-panel p-3 text-xs space-y-2 tabular-nums">
          <div className="flex justify-between">
            <span className="text-slate-400">Time</span>
            <span className="text-white">{formatTimeMs(payload.elapsedMs)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400 flex items-center gap-1.5">
              <CoinSpriteIcon /> Coins
            </span>
            <span className="text-amber-300">{payload.coins}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400 flex items-center gap-1.5">
              <FruitSpriteIcon /> Fruits
            </span>
            <span className="text-emerald-300">{payload.fruits}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Secrets Found</span>
            <span className="text-sky-300">
              {payload.secretsFound}/{payload.totalSecrets}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Deaths</span>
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
            Next Region
          </button>
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onMainMenu();
            }}
            className="pixel-btn bg-slate-700 text-white py-2 px-4 text-xs cursor-pointer"
          >
            Main Menu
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
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/85">
      <div className="pixel-panel-dark w-full max-w-sm p-6 flex flex-col gap-4 text-center">
        <div>
          <h2 className="text-2xl text-rose-500 pixel-font-bold">KNIGHT FALLEN</h2>
          <p className="text-xs text-slate-300 mt-2">
            The slime blight overwhelmed you in {levelName}. Rise again and reclaim Eldermere.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onRestart();
            }}
            className="pixel-btn bg-amber-500 text-slate-950 py-2.5 px-4 text-xs pixel-font-bold cursor-pointer"
          >
            Restart Level
          </button>
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onMainMenu();
            }}
            className="pixel-btn bg-slate-700 text-white py-2 px-4 text-xs cursor-pointer"
          >
            Main Menu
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
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/85">
      <div className="pixel-panel-dark w-full max-w-md p-6 flex flex-col gap-4 text-center">
        <div>
          <p className="text-xs text-amber-400">Victory</p>
          <h2 className="text-2xl text-white pixel-font-bold mt-1">THE KINGDOM RESTORED</h2>
          <p className="text-xs text-slate-300 mt-2">
            The Slime King is defeated and Eldermere blooms once more beneath the sun.
          </p>
        </div>

        <div className="pixel-panel p-4 text-xs space-y-2 tabular-nums">
          <div className="flex justify-between">
            <span className="text-slate-400">Total Best Time</span>
            <span className="text-white">{formatTimeMs(totals.totalTimeMs)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Best Coins</span>
            <span className="text-amber-300">{totals.totalCoins}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Best Fruits</span>
            <span className="text-emerald-300">{totals.totalFruits}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Best Secrets</span>
            <span className="text-sky-300">{totals.totalSecrets}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Total Stars</span>
            <span className="text-amber-300">{totals.totalStars}/15</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Total Fewest Deaths</span>
            <span className="text-rose-300">{totals.totalDeaths}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onPlayAgain();
            }}
            className="pixel-btn bg-amber-500 text-slate-950 py-2.5 px-4 text-xs pixel-font-bold cursor-pointer"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={() => {
              audioManager.playUiTap();
              onMainMenu();
            }}
            className="pixel-btn bg-slate-700 text-white py-2 px-4 text-xs cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
