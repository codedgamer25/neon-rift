import React from 'react';
import { AI_DIFFICULTY_PROFILES, OPERATIVE_SKINS, SECTORS } from '../game/combatLogic';
import type { AiDifficulty, HudSnapshot, OperativeSkinId, SectorId } from '../game/types';

interface TitleOverlayProps {
  hud: HudSnapshot;
  onSelectSector: (sectorId: SectorId) => void;
  onSelectSkin: (skinId: OperativeSkinId) => void;
  onSelectDifficulty: (difficulty: AiDifficulty) => void;
  onStart: () => void;
}

type ModeTab = 'campaign' | 'duel_1v1' | 'dojo';

const CAMPAIGN_SECTORS: SectorId[] = ['neon_city', 'reactor', 'sky_tower'];
const AI_DIFFICULTIES: AiDifficulty[] = ['rookie', 'challenger', 'master', 'combat_god'];
const SKIN_ORDER: OperativeSkinId[] = [
  'vita',
  'shibu',
  'fumiriya',
  'raikiri',
  'vanguard',
  'automaton',
];

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  hud,
  onSelectSector,
  onSelectSkin,
  onSelectDifficulty,
  onStart,
}) => {
  const activeSector = SECTORS[hud.sectorId];
  const activeSkin = OPERATIVE_SKINS[hud.skinId];
  const activeDiff = hud.aiDifficulty ?? 'combat_god';
  const activeTab: ModeTab =
    hud.sectorId === 'duel_1v1'
      ? 'duel_1v1'
      : hud.sectorId === 'dojo'
        ? 'dojo'
        : 'campaign';

  const handleSelectTab = (tab: ModeTab) => {
    if (tab === 'duel_1v1') {
      onSelectSector('duel_1v1');
    } else if (tab === 'dojo') {
      onSelectSector('dojo');
    } else if (activeTab !== 'campaign') {
      onSelectSector('neon_city');
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10">
      {/* Subtle left & bottom scrims for crisp typography contrast over the 3D scene */}
      <div
        className="pointer-events-none fixed inset-y-0 left-0 w-full md:w-[540px]"
        style={{
          background:
            'linear-gradient(90deg, rgba(6,6,18,0.92) 0%, rgba(6,6,18,0.72) 66%, rgba(6,6,18,0) 100%)',
        }}
      />
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 h-24"
        style={{
          background: 'linear-gradient(0deg, rgba(6,6,18,0.88) 0%, rgba(6,6,18,0) 100%)',
        }}
      />

      {/* Top-left Bespoke Inline SVG Title Emblem */}
      <div className="relative z-10 flex max-w-[440px] flex-col gap-3.5 pt-1">
        <svg
          viewBox="0 0 420 112"
          className="h-auto w-[290px] md:w-[360px]"
          role="img"
          aria-label="Neon Rift 3D"
        >
          <defs>
            <filter id="nr-shadow" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="3" stdDeviation="2" floodColor="#02030a" floodOpacity="0.95" />
            </filter>
          </defs>
          {/* Slashed cyber crest bar */}
          <polygon points="4,12 152,12 140,22 4,22" fill={activeSector.accentHex} />
          <polygon points="158,12 192,12 180,22 146,22" fill={activeSector.secondaryHex} />
          <text
            x="6"
            y="68"
            fill="#f4f8ff"
            fontFamily="Chakra Petch, sans-serif"
            fontWeight="700"
            fontSize="52"
            letterSpacing="4"
            filter="url(#nr-shadow)"
          >
            NEON RIFT
          </text>
          {/* Horizontal rift slash */}
          <polygon points="2,52 385,43 414,46 18,56" fill={activeSector.accentHex} opacity="0.9" />
          <text
            x="8"
            y="95"
            fill={activeSector.accentHex}
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
            fontSize="12"
            letterSpacing="2.1"
          >
            COMBAT GODS · SWORDPLAY &amp; MARTIAL ARTS
          </text>
        </svg>

        {/* Top-Level Mode Tabs: CAMPAIGN | 1V1 DUEL | DOJO */}
        <nav
          role="tablist"
          aria-label="Combat Modes"
          className="pointer-events-auto grid grid-cols-3 gap-1.5 border border-slate-700/80 bg-[#080c1a]/95 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'campaign'}
            data-tab="campaign"
            onClick={() => handleSelectTab('campaign')}
            className={`cursor-pointer px-2.5 py-2 text-xs font-bold tracking-[0.16em] uppercase transition-colors ${
              activeTab === 'campaign'
                ? 'border border-cyan-300 bg-[#122642] text-white'
                : 'border border-transparent text-slate-400 hover:bg-[#10162b] hover:text-white'
            }`}
          >
            CAMPAIGN
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'duel_1v1'}
            data-tab="duel_1v1"
            onClick={() => handleSelectTab('duel_1v1')}
            className={`cursor-pointer px-2.5 py-2 text-xs font-bold tracking-[0.16em] uppercase transition-colors ${
              activeTab === 'duel_1v1'
                ? 'border border-[#ff2f6d] bg-[#361022] text-[#ffe838]'
                : 'border border-transparent text-rose-300 hover:bg-[#22101d] hover:text-white'
            }`}
          >
            1V1 DUEL
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'dojo'}
            data-tab="dojo"
            onClick={() => handleSelectTab('dojo')}
            className={`cursor-pointer px-2.5 py-2 text-xs font-bold tracking-[0.16em] uppercase transition-colors ${
              activeTab === 'dojo'
                ? 'border border-emerald-300 bg-[#0e2d2c] text-emerald-200'
                : 'border border-transparent text-slate-400 hover:bg-[#10162b] hover:text-white'
            }`}
          >
            DOJO
          </button>
        </nav>

        {/* Active Tab Content */}
        {activeTab === 'duel_1v1' ? (
          <section
            aria-label="1v1 Martial Duel"
            className="pointer-events-auto cyber-cut-sm flex flex-col gap-2 border border-[#ff2f6d]/85 bg-[#120b18]/92 p-3.5"
          >
            <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.2em] uppercase">
              <span className="text-[#ff2f6d]">1V1 SWORD &amp; FIST DUEL · REAL-TIME CHOREOGRAPHY</span>
              <span className="font-mono-tech text-[#ffe838]">{activeSector.code}</span>
            </div>
            <div className="text-base font-bold tracking-[0.1em] text-white uppercase">
              {activeSector.bossName}
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              High-speed directional swordplay &amp; bare-handed martial arts duel: sparking blade
              clashes, tight 0.18s deflections, timing-based disarmament with 3D tumbling weapon
              physics, airborne launchers, and meter specials.
            </p>
            <div className="grid grid-cols-4 gap-1 pt-0.5">
              {AI_DIFFICULTIES.map((diffKey) => {
                const prof = AI_DIFFICULTY_PROFILES[diffKey];
                const selected = activeDiff === diffKey;
                return (
                  <button
                    key={diffKey}
                    type="button"
                    data-difficulty={diffKey}
                    onClick={() => onSelectDifficulty(diffKey)}
                    className={`cursor-pointer border px-1.5 py-1 text-center font-mono-tech text-[9px] font-bold tracking-wider uppercase transition-colors ${
                      selected
                        ? 'border-[#ffe838] bg-[#3a1226] text-[#ffe838]'
                        : 'border-slate-700/80 bg-[#0b0e1a] text-slate-300 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    {prof.label}
                  </button>
                );
              })}
            </div>
          </section>
        ) : activeTab === 'dojo' ? (
          <section
            aria-label="Training Dojo"
            className="pointer-events-auto cyber-cut-sm flex flex-col gap-1.5 border border-emerald-400/70 bg-[#0a1b20]/92 p-3.5"
          >
            <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.2em] uppercase">
              <span className="text-emerald-300">FREE PRACTICE · LIVE DPS</span>
              <span className="font-mono-tech text-cyan-300">{activeSector.code}</span>
            </div>
            <div className="text-base font-bold tracking-[0.1em] text-white uppercase">
              {activeSector.name}
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              Drill 6-hit martial chains, dash-cancel timing, parries, and directional wall-bounces
              against an indestructible calibration target.
            </p>
          </section>
        ) : (
          <section aria-label="Sector Selection" className="pointer-events-auto flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px] font-bold tracking-[0.2em] text-slate-300 uppercase">
              <span>SELECT SECTOR</span>
              <span className="font-mono-tech text-cyan-300">{activeSector.code}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {CAMPAIGN_SECTORS.map((sid) => {
                const s = SECTORS[sid];
                const selected = hud.sectorId === sid;
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => onSelectSector(sid)}
                    className={`cyber-cut-sm cursor-pointer border px-2.5 py-2 text-left transition-colors ${
                      selected
                        ? 'border-cyan-300 bg-[#121c33] text-white'
                        : 'border-slate-700/80 bg-[#0b0e1e]/90 text-slate-300 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold tracking-widest">
                      <span style={{ color: s.accentHex }}>{s.code}</span>
                    </div>
                    <div className="mt-0.5 text-xs font-bold tracking-wide">{s.name}</div>
                    <div className="mt-0.5 text-[10px] text-slate-400">
                      {s.waves.length} WAVES
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 5-Star Operative Selector */}
        <section aria-label="Operative 3D Rig" className="pointer-events-auto flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold tracking-[0.2em] text-slate-300 uppercase">
            <span>★5 OPERATIVE</span>
            <span className="font-mono-tech text-[11px]" style={{ color: activeSkin.accentHex }}>
              {activeSkin.role}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {SKIN_ORDER.map((skinKey) => {
              const sk = OPERATIVE_SKINS[skinKey];
              const selected = hud.skinId === skinKey;
              return (
                <button
                  key={skinKey}
                  type="button"
                  data-skin={skinKey}
                  onClick={() => onSelectSkin(skinKey)}
                  className={`cyber-cut-sm cursor-pointer border px-2 py-1.5 text-center transition-colors ${
                    selected
                      ? 'border-white bg-[#17223a] text-white'
                      : 'border-slate-700/80 bg-[#0b0e1e]/90 text-slate-300 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 text-[9px] leading-none tracking-[0.12em] text-amber-300">
                    <span>{sk.rarity}</span>
                    {sk.isVrm && (
                      <span className="font-mono-tech text-[8px] tracking-wider text-cyan-300">
                        VRM
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs font-bold tracking-wider">{sk.name}</div>
                  <div
                    className="mx-auto mt-1 h-1 w-8"
                    style={{ backgroundColor: sk.accentHex }}
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* Primary Launch CTA */}
        <div className="pointer-events-auto mt-0.5 flex flex-col gap-2">
          {!hud.modelsReady ? (
            <div className="cyber-cut border border-cyan-500/50 bg-[#0c1324] px-4 py-3">
              <div className="flex items-center justify-between text-xs font-bold tracking-wider text-cyan-300">
                <span>LOADING 3D GLB MODELS</span>
                <span className="font-mono-tech">{Math.round(hud.loadingProgress * 100)}%</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden bg-slate-800">
                <div
                  className="h-full bg-cyan-400 transition-all duration-150"
                  style={{ width: `${Math.round(hud.loadingProgress * 100)}%` }}
                />
              </div>
              <div className="mt-1.5 truncate font-mono-tech text-[11px] text-slate-400">
                {hud.loadingLabel}
              </div>
            </div>
          ) : (
            <button
              type="button"
              data-start="true"
              disabled={hud.skinLoading}
              onClick={onStart}
              className={`cyber-cut border-2 px-6 py-3.5 text-base font-bold tracking-[0.22em] text-white uppercase transition-colors ${
                hud.skinLoading
                  ? 'cursor-wait border-cyan-500/50 bg-[#0c1a2a] text-cyan-200'
                  : activeTab === 'duel_1v1'
                    ? 'cursor-pointer border-[#ff2f6d] bg-[#3b0f22] text-[#ffe838] hover:bg-[#521530] active:translate-y-px'
                    : 'cursor-pointer border-cyan-300 bg-[#082436] hover:bg-[#0e3954] active:translate-y-px'
              }`}
            >
              {hud.skinLoading
                ? 'SUMMONING OPERATIVE…'
                : activeTab === 'duel_1v1'
                  ? 'START 1V1 DUEL'
                  : activeSector.isPractice
                    ? 'ENTER TRAINING DOJO'
                    : `DEPLOY TO ${activeSector.name}`}
            </button>
          )}

          {/* Godot 4 WebAssembly Launch + Standalone Windows Desktop .EXE Download Bar */}
          <div className="flex flex-col gap-1.5 pt-0.5">
            <a
              href="/godot/index.html"
              className="cyber-cut-sm flex items-center justify-center gap-2 border border-purple-400/80 bg-[#1a0d2e]/95 px-3 py-2 text-center font-mono-tech text-[11px] font-bold tracking-[0.16em] text-purple-200 uppercase transition-colors hover:border-purple-300 hover:bg-[#2a1448] hover:text-white"
            >
              <span>▶ LAUNCH GODOT 4 ENGINE (WEB / VERCEL)</span>
            </a>
            <div className="grid grid-cols-2 gap-2">
              <a
                href="https://github.com/codedgamer25/neon-rift/releases/download/v2.1.0/NeonRift3D.exe"
                download="NeonRift3D.exe"
                className="cyber-cut-sm flex items-center justify-center gap-1.5 border border-emerald-400/75 bg-[#092222]/95 px-3 py-1.5 text-center font-mono-tech text-[10px] font-bold tracking-[0.13em] text-emerald-200 uppercase transition-colors hover:border-emerald-300 hover:bg-[#0f3535] hover:text-white"
              >
                <span>⬇ WINDOWS .EXE (112 MB)</span>
              </a>
              <a
                href="https://github.com/codedgamer25/neon-rift/releases/download/v2.1.0/NeonRift3D-Windows.zip"
                download="NeonRift3D-Windows.zip"
                className="cyber-cut-sm flex items-center justify-center gap-1.5 border border-slate-600/85 bg-[#0b1020]/95 px-3 py-1.5 text-center font-mono-tech text-[10px] font-bold tracking-[0.13em] text-slate-200 uppercase transition-colors hover:border-cyan-300 hover:text-white"
              >
                <span>⬇ .ZIP ARCHIVE (60 MB)</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Clean Borderless Control Hint Strip */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-2 text-[11px] font-medium tracking-[0.14em] text-slate-300/90 uppercase">
        <span>
          WASD Move · Space Jump · Shift Dash-Cancel · J / Click 6-Hit Combo · K / Right-Click
          Heavy · L Tight Parry · C Stance · Esc Pause
        </span>
        {hud.bestScore > 0 && (
          <span className="font-mono-tech text-cyan-300">
            BEST {hud.bestScore.toLocaleString()}
          </span>
        )}
      </div>
    </div>
  );
};
