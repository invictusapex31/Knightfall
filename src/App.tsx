import { Component, ErrorInfo, ReactNode, useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { DebugAssetsView } from './components/DebugAssetsView';
import { HUD } from './components/HUD';
import {
  CreditsMenu,
  GameOverModal,
  LevelCompleteModal,
  LevelSelectMenu,
  MainMenu,
  PauseMenu,
  SettingsMenu,
  VictoryModal,
} from './components/Menus';
import { TouchControls } from './components/TouchControls';
import { createPhaserConfig } from './game/config/gameConfig';
import { BootScene, PreloadScene } from './game/scenes/BootPreloadScenes';
import { GameScene } from './game/scenes/GameScene';
import { MenuScene } from './game/scenes/MenuScene';
import { audioManager } from './game/systems/AudioManager';
import {
  BUS_EVENTS,
  CampaignTotalsPayload,
  gameBus,
  HudSnapshot,
  LevelCompletePayload,
  ScreenMode,
} from './game/systems/GameEvents';
import { gameState } from './game/systems/GameState';
import { saveManager } from './game/systems/SaveManager';

class GameErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(err: Error) {
    return { hasError: true, message: err.message };
  }

  componentDidCatch(error: Error, _info: ErrorInfo): void {
    console.error('Knightfall UI Error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 bg-[#0b0d14] text-slate-100 flex items-center justify-center p-6">
          <div className="pixel-panel-dark max-w-md w-full p-6 text-center space-y-3">
            <h2 className="text-lg text-rose-400 pixel-font-bold">Unexpected Error</h2>
            <p className="text-xs text-slate-300">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="pixel-btn bg-amber-500 text-slate-950 px-4 py-2 text-xs pixel-font-bold cursor-pointer"
            >
              Reload Game
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function KnightfallGame() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  const [debugAssets, setDebugAssets] = useState<boolean>(
    () => window.location.pathname === '/debug/assets'
  );
  const [screen, setScreen] = useState<ScreenMode>('LOADING');
  const [settingsReturnTo, setSettingsReturnTo] = useState<'MENU' | 'PAUSED'>('MENU');
  const [hud, setHud] = useState<HudSnapshot>(() => gameState.getSnapshot());
  const [signHint, setSignHint] = useState('');
  const [toast, setToast] = useState('');
  const [introCard, setIntroCard] = useState<{
    levelId: number;
    name: string;
    subtitle: string;
  } | null>(null);
  const [levelCompleteData, setLevelCompleteData] = useState<LevelCompletePayload | null>(null);
  const [gameOverData, setGameOverData] = useState<{ levelId: number; levelName: string } | null>(null);
  const [victoryTotals, setVictoryTotals] = useState<CampaignTotalsPayload | null>(null);
  const [failedAssets, setFailedAssets] = useState<string[]>([]);
  const [hasContinue, setHasContinue] = useState(() => saveManager.hasContinueSave());

  // Unlock browser Web Audio on first user gesture
  useEffect(() => {
    const unlock = () => audioManager.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Boot Phaser after fonts ready
  useEffect(() => {
    if (debugAssets || !containerRef.current) return;

    let cancelled = false;
    let game: Phaser.Game | null = null;

    const startPhaser = () => {
      if (cancelled || !containerRef.current) return;
      const config = createPhaserConfig(containerRef.current, [
        BootScene,
        PreloadScene,
        MenuScene,
        GameScene,
      ]);
      game = new Phaser.Game(config);
      gameRef.current = game;
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(startPhaser).catch(startPhaser);
    } else {
      startPhaser();
    }

    const handleResize = () => {
      gameRef.current?.scale.refresh();
    };
    const handleVisibility = () => {
      if (document.hidden && screen === 'PLAYING') {
        gameBus.emit(BUS_EVENTS.PAUSE_REQUEST);
        setScreen('PAUSED');
      }
    };

    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (game) {
        game.destroy(true);
        gameRef.current = null;
      }
    };
  }, [debugAssets]);

  // Keep visibility auto-pause synced with current screen
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && screen === 'PLAYING') {
        gameBus.emit(BUS_EVENTS.PAUSE_REQUEST);
        setScreen('PAUSED');
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [screen]);

  // Subscribe to Phaser-React event bus
  useEffect(() => {
    let toastTimer: number | undefined;
    let introTimer: number | undefined;

    const onLoadComplete = () => {
      setScreen('MENU');
      setHasContinue(saveManager.hasContinueSave());
    };
    const onAssetError = (files: string[]) => {
      setFailedAssets(files);
      setScreen('ERROR');
    };
    const onHud = (snap: HudSnapshot) => setHud(snap);
    const onSign = (txt: string) => setSignHint(txt);
    const onToast = (msg: string) => {
      setToast(msg);
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => setToast(''), 2200);
    };
    const onIntro = (card: { levelId: number; name: string; subtitle: string }) => {
      setIntroCard(card);
      window.clearTimeout(introTimer);
      introTimer = window.setTimeout(() => setIntroCard(null), 2300);
    };
    const onPauseReq = () => setScreen('PAUSED');
    const onLevelComplete = (payload: LevelCompletePayload) => {
      setLevelCompleteData(payload);
      setHasContinue(saveManager.hasContinueSave());
      setScreen('LEVEL_COMPLETE');
    };
    const onGameOver = (payload: { levelId: number; levelName: string }) => {
      setGameOverData(payload);
      setScreen('GAME_OVER');
    };
    const onVictory = (payload: { totals: CampaignTotalsPayload }) => {
      setVictoryTotals(payload.totals);
      setHasContinue(saveManager.hasContinueSave());
      setScreen('VICTORY');
    };

    gameBus.on(BUS_EVENTS.LOAD_COMPLETE, onLoadComplete);
    gameBus.on(BUS_EVENTS.ASSET_ERROR, onAssetError);
    gameBus.on(BUS_EVENTS.HUD_UPDATE, onHud);
    gameBus.on(BUS_EVENTS.SIGN_HINT, onSign);
    gameBus.on(BUS_EVENTS.TOAST, onToast);
    gameBus.on(BUS_EVENTS.LEVEL_INTRO, onIntro);
    gameBus.on(BUS_EVENTS.PAUSE_REQUEST, onPauseReq);
    gameBus.on(BUS_EVENTS.LEVEL_COMPLETE, onLevelComplete);
    gameBus.on(BUS_EVENTS.GAME_OVER, onGameOver);
    gameBus.on(BUS_EVENTS.VICTORY, onVictory);

    return () => {
      window.clearTimeout(toastTimer);
      window.clearTimeout(introTimer);
      gameBus.off(BUS_EVENTS.LOAD_COMPLETE, onLoadComplete);
      gameBus.off(BUS_EVENTS.ASSET_ERROR, onAssetError);
      gameBus.off(BUS_EVENTS.HUD_UPDATE, onHud);
      gameBus.off(BUS_EVENTS.SIGN_HINT, onSign);
      gameBus.off(BUS_EVENTS.TOAST, onToast);
      gameBus.off(BUS_EVENTS.LEVEL_INTRO, onIntro);
      gameBus.off(BUS_EVENTS.PAUSE_REQUEST, onPauseReq);
      gameBus.off(BUS_EVENTS.LEVEL_COMPLETE, onLevelComplete);
      gameBus.off(BUS_EVENTS.GAME_OVER, onGameOver);
      gameBus.off(BUS_EVENTS.VICTORY, onVictory);
    };
  }, []);

  const startLevel = (levelId: number, clearCheckpoint = false) => {
    const game = gameRef.current;
    if (!game) return;
    if (clearCheckpoint) {
      saveManager.clearCheckpoint();
    }
    saveManager.setCurrentLevel(levelId);
    audioManager.unlock();
    audioManager.startMusic();
    audioManager.setPausedDuck(false);
    setSignHint('');
    setToast('');
    setLevelCompleteData(null);
    setGameOverData(null);
    setVictoryTotals(null);
    game.scene.stop('MenuScene');
    game.scene.start('GameScene', { levelId });
    setScreen('PLAYING');
  };

  const returnToMenu = () => {
    const game = gameRef.current;
    if (!game) return;
    audioManager.setPausedDuck(false);
    game.scene.stop('GameScene');
    game.scene.start('MenuScene');
    setHasContinue(saveManager.hasContinueSave());
    setScreen('MENU');
  };

  if (debugAssets) {
    return (
      <DebugAssetsView
        onBack={() => {
          window.history.pushState({}, '', '/');
          setDebugAssets(false);
        }}
      />
    );
  }

  return (
    <div className="relative w-full h-full bg-[#0b0d14] overflow-hidden select-none">
      {/* Phaser Canvas Container */}
      <div ref={containerRef} className="w-full h-full flex items-center justify-center" />

      {/* Asset Validation Failure Panel */}
      {screen === 'ERROR' && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 flex items-center justify-center p-6">
          <div className="pixel-panel-dark max-w-md w-full p-6 space-y-3">
            <h2 className="text-lg text-rose-400 pixel-font-bold">Missing Game Assets</h2>
            <p className="text-xs text-slate-300">
              The following required files failed to load:
            </p>
            <ul className="text-[11px] text-rose-300 bg-slate-900 p-3 border border-slate-800 space-y-1">
              {failedAssets.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="pixel-btn bg-amber-500 text-slate-950 px-4 py-2 text-xs pixel-font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Main Menu */}
      {screen === 'MENU' && (
        <MainMenu
          hasContinue={hasContinue}
          onNewGame={() => {
            saveManager.clearCheckpoint();
            startLevel(1, true);
          }}
          onContinue={() => {
            const data = saveManager.getData();
            const target = data.checkpoint?.levelId ?? data.currentLevel ?? 1;
            startLevel(target, false);
          }}
          onLevelSelect={() => setScreen('LEVEL_SELECT')}
          onSettings={() => {
            setSettingsReturnTo('MENU');
            setScreen('SETTINGS');
          }}
          onCredits={() => setScreen('CREDITS')}
          onInspectAssets={() => {
            window.history.pushState({}, '', '/debug/assets');
            setDebugAssets(true);
          }}
        />
      )}

      {screen === 'LEVEL_SELECT' && (
        <LevelSelectMenu
          onSelectLevel={(id) => startLevel(id, true)}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'SETTINGS' && (
        <SettingsMenu
          onBack={() => setScreen(settingsReturnTo)}
          onResetSave={() => setHasContinue(saveManager.hasContinueSave())}
        />
      )}

      {screen === 'CREDITS' && <CreditsMenu onBack={() => setScreen('MENU')} />}

      {screen === 'PLAYING' && (
        <>
          <HUD
            hud={hud}
            signHint={signHint}
            toast={toast}
            introCard={introCard}
            onPause={() => {
              gameBus.emit(BUS_EVENTS.PAUSE_REQUEST);
              setScreen('PAUSED');
            }}
          />
          <TouchControls />
        </>
      )}

      {screen === 'PAUSED' && (
        <PauseMenu
          onResume={() => {
            gameBus.emit(BUS_EVENTS.RESUME_REQUEST);
            setScreen('PLAYING');
          }}
          onRestart={() => startLevel(hud.levelId, true)}
          onSettings={() => {
            setSettingsReturnTo('PAUSED');
            setScreen('SETTINGS');
          }}
          onMainMenu={returnToMenu}
        />
      )}

      {screen === 'LEVEL_COMPLETE' && levelCompleteData && (
        <LevelCompleteModal
          payload={levelCompleteData}
          onNextLevel={() => startLevel(Math.min(5, levelCompleteData.levelId + 1), true)}
          onMainMenu={returnToMenu}
        />
      )}

      {screen === 'GAME_OVER' && gameOverData && (
        <GameOverModal
          levelName={gameOverData.levelName}
          onRestart={() => startLevel(gameOverData.levelId, true)}
          onMainMenu={returnToMenu}
        />
      )}

      {screen === 'VICTORY' && victoryTotals && (
        <VictoryModal
          totals={victoryTotals}
          onPlayAgain={() => startLevel(1, true)}
          onMainMenu={returnToMenu}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <GameErrorBoundary>
      <KnightfallGame />
    </GameErrorBoundary>
  );
}
