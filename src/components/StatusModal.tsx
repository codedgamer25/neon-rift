import React from 'react';
import type { EndRunSnapshot, GameState, SectorId } from '../game/types';

interface StatusModalProps {
  gameState: GameState;
  sectorId: SectorId;
  endRun: EndRunSnapshot | null;
  onResume: () => void;
  onRestart: () => void;
  onNextSector: (next: SectorId) => void;
  onOpenDojo: () => void;
  onTitle: () => void;
}

const NEXT_SECTOR_MAP: Partial<Record<SectorId, SectorId>> = {
  neon_city: 'reactor',
  reactor: 'sky_tower',
};

export const StatusModal: React.FC<StatusModalProps> = ({
  gameState,
  sectorId,
  endRun,
  onResume,
  onRestart,
  onNextSector,
  onOpenDojo,
  onTitle,
}) => {
  if (gameState !== 'paused' && gameState !== 'gameover') {
    return null;
  }

  const nextSector = NEXT_SECTOR_MAP[sectorId];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#04050e]/82 p-4">
      {gameState === 'paused' ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Game Paused"
          className="cyber-cut w-full max-w-[380px] border border-cyan-400/70 bg-[#0b1022] p-6"
        >
          <div className="text-[11px] font-bold tracking-[0.24em] text-cyan-300 uppercase">
            SYSTEM PAUSED
          </div>
          <h2 className="mt-1 text-2xl font-bold tracking-[0.14em] text-white uppercase">
            COMBAT STANDBY
          </h2>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="cyber-cut-sm cursor-pointer border-2 border-cyan-300 bg-[#0d2f47] px-4 py-2.5 text-sm font-bold tracking-[0.2em] text-white uppercase transition-colors hover:bg-[#144363]"
            >
              RESUME
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="cyber-cut-sm cursor-pointer border border-slate-600 bg-[#12172b] px-4 py-2.5 text-sm font-bold tracking-[0.18em] text-slate-200 uppercase transition-colors hover:border-slate-400 hover:text-white"
            >
              {sectorId === 'duel_1v1' ? 'REMATCH 1V1' : 'RESTART SECTOR'}
            </button>
            {sectorId !== 'dojo' && (
              <button
                type="button"
                onClick={onOpenDojo}
                className="cyber-cut-sm cursor-pointer border border-emerald-500/60 bg-[#0c2426] px-4 py-2.5 text-sm font-bold tracking-[0.18em] text-emerald-200 uppercase transition-colors hover:border-emerald-300"
              >
                TRAINING DOJO
              </button>
            )}
            <button
              type="button"
              onClick={onTitle}
              className="cyber-cut-sm cursor-pointer border border-slate-700 bg-[#0c0f1d] px-4 py-2.5 text-sm font-bold tracking-[0.18em] text-slate-400 uppercase transition-colors hover:border-slate-500 hover:text-slate-200"
            >
              RETURN TO TITLE
            </button>
          </div>
        </div>
      ) : (
        endRun && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={endRun.victory ? 'Sector Cleared' : 'Game Over'}
            className={`cyber-cut w-full max-w-[440px] border bg-[#0b1022] p-6 ${
              endRun.victory ? 'border-cyan-300' : 'border-rose-500/80'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div
                  className={`text-[11px] font-bold tracking-[0.24em] uppercase ${
                    endRun.victory ? 'text-cyan-300' : 'text-rose-400'
                  }`}
                >
                  {endRun.sectorName}
                </div>
                <h2 className="mt-1 text-2xl font-bold tracking-[0.14em] text-white uppercase">
                  {endRun.victory
                    ? sectorId === 'duel_1v1'
                      ? 'DUEL VICTORY'
                      : 'SECTOR SECURED'
                    : sectorId === 'duel_1v1'
                      ? 'DEFEATED'
                      : 'SIGNAL LOST'}
                </h2>
              </div>
              {endRun.victory && (
                <div className="flex h-12 w-12 items-center justify-center border-2 border-yellow-300 bg-[#241e09] font-mono-tech text-2xl font-bold text-yellow-200">
                  {endRun.rank}
                </div>
              )}
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <div className="border border-slate-700/80 bg-[#0e152b] p-3">
                <div className="text-[10px] font-bold tracking-[0.18em] text-slate-400 uppercase">
                  SCORE
                </div>
                <div className="mt-1 font-mono-tech text-lg font-bold text-white">
                  {endRun.score.toLocaleString()}
                </div>
                <div className="font-mono-tech text-[10px] text-cyan-300">
                  BEST {endRun.bestScore.toLocaleString()}
                </div>
              </div>

              <div className="border border-slate-700/80 bg-[#0e152b] p-3">
                <div className="text-[10px] font-bold tracking-[0.18em] text-slate-400 uppercase">
                  MAX COMBO
                </div>
                <div className="mt-1 font-mono-tech text-lg font-bold text-cyan-300">
                  {endRun.maxCombo}x
                </div>
                <div className="font-mono-tech text-[10px] text-slate-400">
                  PARRIES {endRun.parryCount}
                </div>
              </div>

              <div className="border border-slate-700/80 bg-[#0e152b] p-3">
                <div className="text-[10px] font-bold tracking-[0.18em] text-slate-400 uppercase">
                  {endRun.victory ? 'CLEAR TIME' : 'PROGRESS'}
                </div>
                <div className="mt-1 font-mono-tech text-lg font-bold text-white">
                  {endRun.victory
                    ? `${endRun.elapsedSec}s`
                    : `W${endRun.waveReached}/${endRun.totalWaves}`}
                </div>
                <div className="font-mono-tech text-[10px] text-slate-400">
                  {endRun.bossHpPercent !== null && !endRun.victory
                    ? `BOSS ${endRun.bossHpPercent}%`
                    : `KILLS ${endRun.kills}`}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              {endRun.victory && nextSector && (
                <button
                  type="button"
                  data-start="true"
                  onClick={() => onNextSector(nextSector)}
                  className="cyber-cut-sm cursor-pointer border-2 border-cyan-300 bg-[#0d2f47] px-4 py-3 text-sm font-bold tracking-[0.2em] text-white uppercase transition-colors hover:bg-[#144363]"
                >
                  NEXT SECTOR
                </button>
              )}
              <button
                type="button"
                data-start={!endRun.victory || !nextSector ? 'true' : undefined}
                onClick={onRestart}
                className="cyber-cut-sm cursor-pointer border border-cyan-400/70 bg-[#122038] px-4 py-2.5 text-sm font-bold tracking-[0.2em] text-white uppercase transition-colors hover:bg-[#182e4f]"
              >
                {sectorId === 'duel_1v1'
                  ? 'REMATCH 1V1'
                  : endRun.victory
                    ? 'PLAY AGAIN'
                    : 'TRY AGAIN'}
              </button>
              <button
                type="button"
                onClick={onTitle}
                className="cyber-cut-sm cursor-pointer border border-slate-700 bg-[#0c0f1d] px-4 py-2.5 text-sm font-bold tracking-[0.18em] text-slate-300 uppercase transition-colors hover:border-slate-500 hover:text-white"
              >
                TITLE SCREEN
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
};
