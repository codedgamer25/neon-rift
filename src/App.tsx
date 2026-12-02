import React, { useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { StatusModal } from './components/StatusModal';
import { TitleOverlay } from './components/TitleOverlay';
import { NeonRiftEngine } from './game/NeonRiftEngine';
import type { EndRunSnapshot, HudSnapshot, OperativeSkinId, SectorId } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  gameState: 'title',
  sectorId: 'neon_city',
  skinId: 'raikiri',
  hp: 120,
  maxHp: 120,
  energy: 35,
  maxEnergy: 100,
  wave: 1,
  totalWaves: 3,
  enemiesRemaining: 0,
  score: 0,
  bestScore: 0,
  comboCount: 0,
  maxCombo: 0,
  lastMoveName: '',
  lastMoveJp: '',
  parryCount: 0,
  kills: 0,
  elapsedSec: 0,
  isGuarding: false,
  isParryFlash: false,
  isDojo: false,
  isDuel: false,
  dojoDps: 0,
  boss: null,
  announcement: null,
  muted: false,
  loadingProgress: 0,
  loadingLabel: 'Loading 3D GLB models…',
  modelsReady: false,
  skinLoading: false,
  animeFlash: 0,
  animeFlashColor: '#c254ff',
  signalOrbs: [],
  dodgeGauge: 100,
  maxDodgeGauge: 100,
  matrixActive: false,
  matrixTimer: 0,
  matrixDuration: 3.5,
  matrixCooldown: 0,
  matrixPingAvailable: false,
  coreStep: 0,
  swordWaves: 0,
  maxSwordWaves: 4,
  blueBuffActive: false,
  qteRedReady: false,
  qteRedTimer: 0,
  qteYellowReady: false,
  qteYellowTimer: 0,
  combatStyle: 'hand_to_hand',
  wallBounceCount: 0,
  dashCancelCount: 0,
  counterWindowActive: false,
};

export function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<NeonRiftEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [endRun, setEndRun] = useState<EndRunSnapshot | null>(null);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new NeonRiftEngine(mount, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onEndRun: (summary) => setEndRun(summary),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleSelectSector = (sectorId: SectorId) => {
    engineRef.current?.setSectorPreview(sectorId);
  };

  const handleSelectSkin = (skinId: OperativeSkinId) => {
    engineRef.current?.setOperativeSkin(skinId);
  };

  const handleStart = () => {
    setEndRun(null);
    engineRef.current?.startSector();
  };

  const handleNextSector = (next: SectorId) => {
    setEndRun(null);
    engineRef.current?.startSector(next);
  };

  const handleOpenDojo = () => {
    setEndRun(null);
    engineRef.current?.startSector('dojo');
  };

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#070612]">
      {/* Isolated WebGL canvas mount — never re-rendered by HUD state changes */}
      <div ref={canvasMountRef} className="fixed inset-0 h-full w-full" />

      {hud.gameState === 'title' && (
        <TitleOverlay
          hud={hud}
          onSelectSector={handleSelectSector}
          onSelectSkin={handleSelectSkin}
          onSelectDifficulty={(diff) => engineRef.current?.setAiDifficulty(diff)}
          onStart={handleStart}
        />
      )}

      {hud.gameState !== 'title' && (
        <GameHud
          hud={hud}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onPause={() => engineRef.current?.pauseGame()}
          onRestart={handleStart}
          onToggleCombatStyle={() => engineRef.current?.toggleCombatStyle()}
          onCycleAiDifficulty={() => engineRef.current?.cycleAiDifficulty()}
        />
      )}

      <StatusModal
        gameState={hud.gameState}
        sectorId={hud.sectorId}
        endRun={endRun}
        onResume={() => engineRef.current?.resumeGame()}
        onRestart={handleStart}
        onNextSector={handleNextSector}
        onOpenDojo={handleOpenDojo}
        onTitle={() => {
          setEndRun(null);
          engineRef.current?.returnToTitle();
        }}
      />
    </main>
  );
}

export default App;
