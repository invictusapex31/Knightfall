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
      className="pixel-img shrink-0 drop-shadow-[0_1px_0_#07090f]"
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
  const comboPct =
    hud.comboMaxTimerMs > 0
      ? Math.max(0, Math.min(100, (hud.comboTimerMs / hud.comboMaxTimerMs) * 100))
      : 0;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-3.5">
      {/* Top Bar (Zero background boxes — pure outlined pixel text & high-contrast hearts) */}
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          {/* Left: Hearts + Coins + Fruits + Score */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3.5 pointer-events-auto">
            <div className="flex items-center gap-1" aria-label={`Health ${hud.health} of ${hud.maxHealth}`}>
              {Array.from({ length: hud.maxHealth }).map((_, i) => (
                <PixelHeart key={i} filled={i < hud.health} />
              ))}
            </div>

            <div className="flex items-center gap-1 text-xs text-amber-300 tabular-nums hud-text-shadow pixel-font">
              <CoinSpriteIcon />
              <span className="font-bold">{hud.coins}</span>
            </div>

            <div className="flex items-center gap-1 text-xs text-emerald-300 tabular-nums hud-text-shadow pixel-font">
              <FruitSpriteIcon />
              <span className="font-bold">{hud.fruits}</span>
            </div>

            <div className="text-[11px] sm:text-xs text-white tabular-nums hud-text-shadow pixel-font">
              SCORE {hud.score}
            </div>
          </div>

          {/* Center: Level Title & Goal */}
          <div className="text-center hidden md:block hud-text-shadow">
            <div className="text-[10px] sm:text-[11px] text-amber-300 pixel-font-bold leading-tight">
              {hud.levelId}. {hud.levelName}
            </div>
            <div
              className={`text-[11px] mt-0.5 leading-tight pixel-font ${
                hud.gateUnlocked ? 'text-sky-300' : 'text-slate-100'
              }`}
            >
              {hud.goalText}
            </div>
          </div>

          {/* Right: Timer + Deaths + Pause */}
          <div className="flex items-center gap-2.5 pointer-events-auto hud-text-shadow">
            <div className="flex items-center gap-2 text-[11px] sm:text-xs tabular-nums pixel-font">
              <span className="text-white">{formatTimeMs(hud.elapsedMs)}</span>
              <span className="text-slate-300">/</span>
              <span className="text-rose-300">DEATHS {hud.deaths}/5</span>
            </div>
            <button
              type="button"
              onClick={() => {
                audioManager.playUiTap();
                onPause();
              }}
              className="text-[11px] text-amber-200 hover:text-white pixel-font-bold cursor-pointer whitespace-nowrap shrink-0 hud-text-shadow px-1.5 py-0.5"
              aria-label="Pause game"
            >
              [PAUSE]
            </button>
          </div>
        </div>

        {/* Second row: Tasks (left) + Active Combo Multiplier (right) */}
        <div className="flex items-start justify-between gap-4">
          {hud.tasks.length > 0 ? (
            <div className="text-[11px] space-y-0.5 max-w-[250px] hud-text-shadow pixel-font">
              <div className="text-[10px] text-amber-300 pixel-font-bold">TASKS</div>
              {hud.tasks.map((task) => {
                const progressText =
                  task.metric === 'exit' || task.metric === 'boss'
                    ? task.completed
                      ? 'DONE'
                      : '0/1'
                    : `${task.current}/${task.target}`;
                return (
                  <div
                    key={task.id}
                    className={`flex items-center justify-between gap-3 tabular-nums ${
                      task.completed ? 'text-emerald-300' : 'text-slate-100'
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
          ) : (
            <div />
          )}

          {hud.comboCount > 0 && (
            <div className="text-right hud-text-shadow tabular-nums">
              <div
                className={`text-xs sm:text-sm pixel-font-bold leading-none ${
                  hud.comboMultiplier >= 4
                    ? 'text-orange-400'
                    : hud.comboMultiplier >= 3
                      ? 'text-amber-300'
                      : hud.comboMultiplier >= 2
                        ? 'text-sky-300'
                        : 'text-white'
                }`}
              >
                {hud.comboMultiplier}X COMBO ({hud.comboCount})
              </div>
              <div className="w-28 h-2 ml-auto mt-1 border-2 border-[#07090f] bg-black/45">
                <div
                  className={`h-full transition-all duration-75 ${
                    hud.comboMultiplier >= 3 ? 'bg-amber-400' : 'bg-sky-400'
                  }`}
                  style={{ width: `${comboPct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Boss Health Bar (no dark box background, crisp outlined text + stepped health bar) */}
      {hud.bossActive && (
        <div className="mx-auto w-full max-w-md px-2 mt-1">
          <div className="flex items-center justify-between text-[11px] mb-1 hud-text-shadow">
            <span className="text-fuchsia-300 pixel-font-bold">{hud.bossName}</span>
            <span className="text-white tabular-nums pixel-font">
              PHASE {hud.bossPhase} · {hud.bossHp}/{hud.bossMaxHp}
            </span>
          </div>
          <div className="w-full h-3.5 border-2 border-[#07090f] bg-black/50 p-0.5">
            <div
              className="h-full bg-fuchsia-500 transition-all duration-100 shadow-[inset_0_2px_0_0_#f5d0fe]"
              style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Center Level Intro Banner */}
      {introCard && (
        <div className="mx-auto my-auto text-center max-w-md hud-text-shadow px-4">
          <div className="text-[11px] text-amber-300 pixel-font-bold">REGION {introCard.levelId}</div>
          <h2 className="text-lg sm:text-2xl text-white pixel-font-bold mt-2 title-pixel-shadow">
            {introCard.name}
          </h2>
          <p className="text-xs text-slate-100 mt-2 pixel-font">{introCard.subtitle}</p>
        </div>
      )}

      {/* Bottom: Toasts & Signpost Hints */}
      <div className="flex flex-col items-center gap-1.5 mb-12 sm:mb-1">
        {toast && (
          <div className="text-xs sm:text-sm text-amber-300 pixel-font-bold hud-text-shadow text-center">
            {toast}
          </div>
        )}
        {signHint && (
          <div className="text-[11px] sm:text-xs text-white max-w-lg text-center hud-text-shadow pixel-font">
            {signHint}
          </div>
        )}
      </div>
    </div>
  );
}
