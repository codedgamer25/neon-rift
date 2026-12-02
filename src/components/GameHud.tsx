import React from 'react';
import { AI_DIFFICULTY_PROFILES, OPERATIVE_SKINS, SECTORS } from '../game/combatLogic';
import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onToggleCombatStyle: () => void;
  onCycleAiDifficulty: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  onToggleMute,
  onPause,
  onRestart,
  onToggleCombatStyle,
  onCycleAiDifficulty,
}) => {
  const sector = SECTORS[hud.sectorId];
  const skin = OPERATIVE_SKINS[hud.skinId];
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const energyPct = Math.max(0, Math.min(100, (hud.energy / Math.max(1, hud.maxEnergy)) * 100));
  const guardPct = Math.max(
    0,
    Math.min(100, ((hud.guardMeter ?? 100) / Math.max(1, hud.maxGuardMeter ?? 100)) * 100),
  );
  const playerDazePct = Math.max(
    0,
    Math.min(100, ((hud.playerDaze ?? 0) / Math.max(1, hud.playerMaxDaze ?? 100)) * 100),
  );
  const energyReady = hud.energy >= hud.maxEnergy;
  const aiDiffKey = hud.aiDifficulty ?? 'combat_god';
  const aiProfile = AI_DIFFICULTY_PROFILES[aiDiffKey];
  const playerArmed = hud.playerArmed ?? true;
  const rivalArmed = hud.rivalArmed ?? true;

  const activeTarget = hud.boss
    ? {
        name: hud.boss.name,
        hp: hud.boss.hp,
        maxHp: hud.boss.maxHp,
        telegraphLabel: hud.boss.telegraphLabel,
      }
    : hud.lockedTarget
      ? {
          name: hud.lockedTarget.name,
          hp: hud.lockedTarget.hp,
          maxHp: hud.lockedTarget.maxHp,
          telegraphLabel: null,
        }
      : null;

  const targetHpPct = activeTarget
    ? Math.max(0, Math.min(100, (activeTarget.hp / Math.max(1, activeTarget.maxHp)) * 100))
    : 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 md:p-6">
      {/* Top Row: Minimal Player Vitals | Clean Target HP | Score & Controls */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Player Vitals */}
        <div className="flex w-64 flex-col gap-1.5 border border-white/10 bg-[#070b14]/82 px-3.5 py-2.5 md:w-72">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold tracking-[0.14em] text-white uppercase">
              {skin.name}
            </span>
            <span className="font-mono-tech text-xs font-medium text-slate-200">
              {hud.hp} / {hud.maxHp}
            </span>
          </div>

          {/* Player HP Track */}
          <div className="h-2 w-full overflow-hidden bg-slate-800/90">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${hpPct}%`,
                backgroundColor: hpPct > 30 ? '#38bdf8' : '#ef4444',
              }}
            />
          </div>

          {/* Combat Meter Track (35% Flurry [1] · 50% Shockwave [2] · 65% Pierce [3] · 100% Barrage [Q]) */}
          <div className="mt-0.5 flex items-center justify-between text-[10px] tracking-[0.12em] text-slate-400 uppercase">
            <span>
              {energyReady
                ? '[Q] BARRAGE · [1/2/3] SPECIALS'
                : energyPct >= 65
                  ? '[1] FLURRY · [2] BLAST · [3] PIERCE'
                  : energyPct >= 50
                    ? '[1] FLURRY · [2] SHOCKWAVE'
                    : energyPct >= 35
                      ? '[1] FLURRY READY'
                      : 'COMBAT METER'}
            </span>
            <span className="font-mono-tech text-slate-300">{Math.round(energyPct)}%</span>
          </div>
          <div className="relative h-1.5 w-full overflow-hidden bg-slate-800/90">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${energyPct}%`,
                backgroundColor: energyReady
                  ? '#f59e0b'
                  : energyPct >= 35
                    ? '#38bdf8'
                    : '#94a3b8',
              }}
            />
          </div>

          {/* Guard Integrity Track */}
          <div className="mt-0.5 flex items-center justify-between text-[10px] tracking-[0.14em] text-slate-400 uppercase">
            <span className={hud.guardBroken ? 'font-semibold text-rose-400' : undefined}>
              {hud.guardBroken ? 'GUARD BROKEN' : 'GUARD'}
            </span>
            <span className="font-mono-tech text-slate-300">{Math.round(guardPct)}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden bg-slate-800/90">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${guardPct}%`,
                backgroundColor: hud.guardBroken
                  ? '#f43f5e'
                  : guardPct <= 35
                    ? '#f59e0b'
                    : '#e2e8f0',
              }}
            />
          </div>

          {/* Player Daze / Stagger Track */}
          <div className="mt-0.5 flex items-center justify-between text-[10px] tracking-[0.14em] text-slate-400 uppercase">
            <span className={hud.playerStaggered ? 'font-semibold text-rose-400' : undefined}>
              {hud.playerStaggered
                ? `STAGGERED · ${(hud.playerStaggerTimer ?? 0).toFixed(1)}s`
                : 'DAZE'}
            </span>
            <span className="font-mono-tech text-slate-300">{Math.round(playerDazePct)}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden bg-slate-800/90">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${playerDazePct}%`,
                backgroundColor: hud.playerStaggered
                  ? '#f43f5e'
                  : playerDazePct >= 65
                    ? '#f59e0b'
                    : '#fbbf24',
              }}
            />
          </div>

          {/* Stance Switch (Swordplay vs Bare-Handed / Disarmed Recovery) & AI Difficulty */}
          <div className="mt-1 flex items-center justify-between gap-1.5 text-[10px] tracking-[0.11em] text-slate-300 uppercase">
            <button
              type="button"
              onClick={onToggleCombatStyle}
              className={`pointer-events-auto cursor-pointer border px-2 py-0.5 text-[10px] font-semibold tracking-[0.11em] uppercase transition-colors ${
                !playerArmed
                  ? 'border-amber-400/60 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                  : hud.combatStyle === 'weapon'
                    ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25'
                    : 'border-white/15 bg-white/5 text-slate-100 hover:bg-white/15'
              }`}
              title="Toggle Swordplay / Bare-Handed or Recover Fallen Blade (C)"
            >
              [C]{' '}
              {!playerArmed
                ? 'DISARMED · RE-EQUIP'
                : hud.combatStyle === 'weapon'
                  ? 'SWORDPLAY'
                  : 'BARE-HANDED'}
            </button>

            <button
              type="button"
              onClick={onCycleAiDifficulty}
              className="pointer-events-auto cursor-pointer border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-semibold tracking-[0.11em] text-slate-200 uppercase transition-colors hover:bg-white/15"
              title="Cycle Opponent AI Difficulty (Y)"
            >
              [Y] AI: {aiProfile.label}
            </button>
          </div>

          {(hud.guardBroken ||
            hud.counterWindowActive ||
            hud.isParryFlash ||
            hud.perfectSlipFlash ||
            hud.isWeaving ||
            hud.isAirborne ||
            hud.isGuarding) && (
            <div
              className={`pt-0.5 font-mono-tech text-[10px] font-semibold tracking-[0.14em] uppercase ${
                hud.guardBroken
                  ? 'text-rose-400'
                  : hud.perfectSlipFlash || hud.isWeaving || hud.isAirborne
                    ? 'text-sky-300'
                    : 'text-amber-300'
              }`}
            >
              {hud.guardBroken
                ? 'GUARD BROKEN · STAGGERED'
                : hud.counterWindowActive
                  ? `COUNTER CHAIN ${Math.min(3, (hud.counterChainStep ?? 0) + 1)}/3 [J]`
                  : hud.isParryFlash
                    ? 'PERFECT PARRY'
                    : hud.perfectSlipFlash
                      ? 'PERFECT SLIP'
                      : hud.isWeaving
                        ? 'MICRO-WEAVE'
                        : hud.isAirborne
                          ? `AIRBORNE · [J] JUGGLE · [K] SLAM · DASH ${hud.airDashesLeft ?? 1}`
                          : 'GUARDING'}
            </div>
          )}
        </div>

        {/* Top-Center: Clean Opponent HP Bar */}
        <div className="flex flex-1 flex-col items-center gap-2 pt-0.5">
          {activeTarget && (
            <div className="w-full max-w-[360px] border border-white/10 bg-[#070b14]/82 px-3.5 py-2">
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-center gap-2 truncate">
                  <span className="truncate text-xs font-semibold tracking-[0.14em] text-white uppercase">
                    {activeTarget.name}
                  </span>
                  {hud.isDuel && (
                    <span
                      className={`font-mono-tech text-[9px] font-semibold tracking-[0.12em] uppercase ${
                        rivalArmed ? 'text-rose-300' : 'text-amber-300'
                      }`}
                    >
                      {rivalArmed ? 'ARMED' : 'DISARMED'}
                    </span>
                  )}
                </div>
                <span className="font-mono-tech text-xs text-slate-200">
                  {activeTarget.hp} / {activeTarget.maxHp}
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden bg-slate-800/90">
                <div
                  className="h-full bg-rose-500 transition-all duration-100"
                  style={{ width: `${targetHpPct}%` }}
                />
              </div>
            </div>
          )}

          {hud.announcement && (
            <div className="border border-white/10 bg-[#070b14]/88 px-3.5 py-1 text-center text-xs font-semibold tracking-[0.16em] text-slate-100 uppercase">
              {hud.announcement}
            </div>
          )}
        </div>

        {/* Top-Right: Score / DPS & Minimal Controls */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5">
            <div className="border border-white/10 bg-[#070b14]/82 px-3 py-1.5 text-right">
              <div className="text-[10px] tracking-[0.16em] text-slate-400 uppercase">
                {hud.isDojo ? 'DPS' : 'SCORE'}
              </div>
              <div className="font-mono-tech text-sm font-semibold text-white">
                {hud.isDojo ? hud.dojoDps.toLocaleString() : hud.score.toLocaleString()}
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              className="pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center border border-white/10 bg-[#070b14]/82 text-slate-200 transition-colors hover:bg-white/15 hover:text-white"
            >
              {hud.muted ? (
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                  <path d="m22 9-6 6M16 9l6 6" />
                </svg>
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                  <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                </svg>
              )}
            </button>

            <button
              type="button"
              onClick={onRestart}
              aria-label="Restart match"
              className="pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center border border-white/10 bg-[#070b14]/82 text-slate-200 transition-colors hover:bg-white/15 hover:text-white"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
            </button>

            <button
              type="button"
              onClick={onPause}
              aria-label="Pause game"
              className="pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center border border-white/10 bg-[#070b14]/82 text-slate-200 transition-colors hover:bg-white/15 hover:text-white"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="6" y="4" width="4" height="16" />
                <rect x="14" y="4" width="4" height="16" />
              </svg>
            </button>
          </div>

          <div className="text-[10px] tracking-[0.14em] text-slate-400 uppercase">
            {sector.name}
          </div>
        </div>
      </div>

      {/* Bottom Row: Clean Combo Readout & Quiet Controls Line */}
      <div className="flex items-end justify-between gap-4">
        <div className="flex min-h-[44px] flex-col justify-end">
          {hud.comboCount > 0 && (
            <div className="border border-white/10 bg-[#070b14]/82 px-3.5 py-2">
              <div className="flex items-baseline gap-2">
                <span className="font-mono-tech text-2xl font-bold text-white">
                  {hud.comboCount}
                </span>
                <span className="text-xs font-semibold tracking-[0.16em] text-slate-300 uppercase">
                  {hud.comboCount === 1 ? 'HIT' : 'HITS'}
                </span>
              </div>
              {hud.lastMoveName && (
                <div className="mt-0.5 text-[11px] font-medium tracking-[0.12em] text-slate-300 uppercase">
                  {hud.lastMoveName}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="hidden whitespace-nowrap text-[10px] font-medium tracking-[0.12em] text-slate-400 uppercase md:block">
          WASD Move · Space Jump · Shift Dash · E Slip · L Parry · J Combo · K Heavy/Slam · R Launch · 1/2/3 Special · C Style · Y AI
        </div>
      </div>
    </div>
  );
};

