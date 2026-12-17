import { HudSnapshot } from '../game/systems/GameEvents';
import { audioManager } from '../game/systems/AudioManager';
import { CoinSpriteIcon, FruitSpriteIcon, PixelHeart } from './PixelIcons';

export function formatTimeMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function PixelStar({ filled }: { filled: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 7 7"
      shapeRendering="crispEdges"
      className="pixel-img shrink-0"
      aria-hidden="true"
    >
      <path
        d="M3 0h1v2h2v1H5v1h1v2H4V5H3v1H1V4h1V3H1V2h2V0z"
        fill={filled ? '#fbbf24' : '#334155'}
      />
      {filled && <rect x="3" y="2" width="1" height="2" fill="#fef08a" />}
    </svg>
  );
}

interface HUDProps {
  hud: HudSnapshot;
  signHint: string;
  toast: string;
  introCard: { levelId: number; name: string; subtitle: string } | null;
  onPause: () => void;
}

export function HUD({ hud, signHint, toast, introCard, onPause }: HUDProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2 sm:p-3">
      {/* Top Bar */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          {/* Left: Hearts + Collectibles */}
          <div className="pixel-panel-dark px-2.5 py-1.5 flex items-center gap-3 pointer-events-auto">
            <div className="flex items-center gap-1" aria-label={`Health ${hud.health} of ${hud.maxHealth}`}>
              {Array.from({ length: hud.maxHealth }).map((_, i) => (
                <PixelHeart key={i} filled={i < hud.health} />
              ))}
            </div>

            <div className="h-4 w-px bg-slate-700" aria-hidden="true" />

            <div className="flex items-center gap-1.5 text-xs text-amber-300 tabular-nums">
              <CoinSpriteIcon />
              <span>{hud.coins}</span>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-emerald-300 tabular-nums">
              <FruitSpriteIcon />
              <span>{hud.fruits}</span>
            </div>
          </div>

          {/* Center: Level Title & Goal */}
          <div className="pixel-panel-dark px-3 py-1.5 text-center hidden md:block">
            <div className="text-[11px] text-amber-300 pixel-font-bold leading-tight">
              {hud.levelId}. {hud.levelName}
            </div>
            <div className={`text-[10px] mt-0.5 leading-tight ${hud.gateUnlocked ? 'text-sky-300' : 'text-slate-300'}`}>
              {hud.goalText}
            </div>
          </div>

          {/* Right: Timer + Deaths + Pause */}
          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="pixel-panel-dark px-2.5 py-1.5 flex items-center gap-3 text-[11px] tabular-nums">
              <span className="text-slate-200">{formatTimeMs(hud.elapsedMs)}</span>
              <span className="text-slate-500">·</span>
              <span className="text-rose-300">Deaths {hud.deaths}/5</span>
            </div>
            <button
              type="button"
              onClick={() => {
                audioManager.playUiTap();
                onPause();
              }}
              className="pixel-btn bg-slate-700 text-white px-3 py-1.5 text-xs cursor-pointer whitespace-nowrap"
            >
              Pause
            </button>
          </div>
        </div>

        {/* Live Tasks Panel (compact top-left under Hearts) */}
        {hud.tasks.length > 0 && (
          <div className="self-start pixel-panel-dark px-2.5 py-1.5 text-[10px] space-y-0.5 max-w-[230px]">
            <div className="text-amber-300 pixel-font-bold">TASKS</div>
            {hud.tasks.map((task) => {
              const progressText =
                task.metric === 'exit' || task.metric === 'boss'
                  ? task.completed
                    ? 'Done'
                    : '0/1'
                  : task.metric === 'low_deaths'
                    ? `${task.current}/${task.target}`
                    : `${task.current}/${task.target}`;
              return (
                <div
                  key={task.id}
                  className={`flex items-center justify-between gap-3 tabular-nums ${
                    task.completed ? 'text-emerald-300' : 'text-slate-200'
                  }`}
                >
                  <span className="truncate">
                    {task.completed ? '[x]' : '[ ]'} {task.label}
                  </span>
                  <span className={task.completed ? 'text-emerald-300' : 'text-amber-200'}>
                    {progressText}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Boss Health Bar */}
      {hud.bossActive && (
        <div className="mx-auto w-full max-w-md px-2 mt-1">
          <div className="pixel-panel-dark p-2">
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-fuchsia-300 pixel-font-bold">{hud.bossName}</span>
              <span className="text-slate-300 tabular-nums">
                Phase {hud.bossPhase} · {hud.bossHp}/{hud.bossMaxHp}
              </span>
            </div>
            <div className="w-full h-3 bg-slate-900 border border-slate-700">
              <div
                className="h-full bg-fuchsia-500 transition-all duration-100"
                style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Center Level Intro Card */}
      {introCard && (
        <div className="mx-auto my-auto pixel-panel-dark px-6 py-4 text-center max-w-md">
          <div className="text-xs text-amber-400">Region {introCard.levelId}</div>
          <h2 className="text-lg sm:text-xl text-white pixel-font-bold mt-1">{introCard.name}</h2>
          <p className="text-xs text-slate-300 mt-1.5">{introCard.subtitle}</p>
        </div>
      )}

      {/* Bottom: Toasts & Signpost Hints */}
      <div className="flex flex-col items-center gap-2 mb-12 sm:mb-2">
        {toast && (
          <div className="pixel-panel-dark px-4 py-1.5 text-xs text-amber-300 pixel-font-bold border-amber-400">
            {toast}
          </div>
        )}
        {signHint && (
          <div className="pixel-panel-dark px-4 py-2 text-xs text-slate-100 max-w-lg text-center">
            {signHint}
          </div>
        )}
      </div>
    </div>
  );
}
