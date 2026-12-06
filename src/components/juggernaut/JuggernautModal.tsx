/**
 * VOID-RIDER 3D — JUGGERNAUT SPACE COMBAT MODAL
 * Mode selection and ship/role assignment workflow:
 * 1. Select Mode: APEX PREDATOR or SWARM HUNT
 * 2. Role & Ship Assignment: Briefing, abilities, arena preview
 * 3. Start Match button
 */
import React, { useState } from 'react';
import {
  ShieldAlert,
  Skull,
  Swords,
  ChevronRight,
  ArrowLeft,
  Zap,
  Timer,
  Play,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  JuggernautCombatMode,
  JuggernautRole,
  JuggernautMatchConfig,
} from '../../game/juggernaut/juggernautTypes';
import { sound } from '../../game/audio';

interface JuggernautModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartMatch: (config: JuggernautMatchConfig) => void;
  currentShipId: string;
}

export const JuggernautModal: React.FC<JuggernautModalProps> = ({
  isOpen,
  onClose,
  onStartMatch,
  currentShipId,
}) => {
  const [step, setStep] = useState<'MODE_SELECT' | 'ROLE_ASSIGN' | 'BRIEFING'>('MODE_SELECT');
  const [selectedMode, setSelectedMode] = useState<JuggernautCombatMode>('APEX_PREDATOR');
  const [selectedRole, setSelectedRole] = useState<JuggernautRole>('JUGGERNAUT');
  const [difficulty, setDifficulty] = useState<'STANDARD' | 'VETERAN' | 'ELITE'>('STANDARD');
  const [shrinkingBoundary, setShrinkingBoundary] = useState<boolean>(true);

  if (!isOpen) return null;

  const handleSelectMode = (mode: JuggernautCombatMode) => {
    sound.playMenuClick();
    setSelectedMode(mode);
    if (mode === 'APEX_PREDATOR') {
      setSelectedRole('JUGGERNAUT');
    } else {
      setSelectedRole('SURVIVOR');
    }
    setStep('ROLE_ASSIGN');
  };

  const handleLaunch = () => {
    sound.playRouteSelected();
    onStartMatch({
      mode: selectedMode,
      playerRole: selectedRole,
      playerShipId: currentShipId || 'VR-0777',
      difficulty,
      matchDurationSeconds: 180,
      shrinkingBoundary: selectedMode === 'SWARM_HUNT' ? shrinkingBoundary : false,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#020611]/88 backdrop-blur-xl animate-fadeIn font-ui select-none">
      <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto vr-scroll vr-panel-crimson vr-cut-lg shadow-[0_24px_70px_rgba(239,68,68,0.24)] flex flex-col text-slate-100">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-rose-500/25 bg-[#12060b]/95 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <div className="p-2.5 vr-cut-sm bg-rose-500/15 border border-rose-400/50 text-rose-300">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-mono font-black uppercase tracking-[0.22em] text-rose-400">
                  TACTICAL COMBAT SECTOR
                </span>
                <span className="text-[10px] px-2 py-0.5 vr-cut-sm bg-rose-500/20 text-rose-200 font-mono border border-rose-500/35">
                  8-SHIP ENGAGEMENT
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black italic tracking-wider text-white mt-0.5">
                JUGGERNAUT SPACE COMBAT
              </h2>
            </div>
          </div>

          <button
            onClick={() => {
              sound.playMenuClick();
              onClose();
            }}
            className="min-h-[38px] px-3.5 py-1.5 vr-cut-sm vr-panel text-xs font-mono font-bold text-slate-300 hover:text-white transition-all cursor-pointer whitespace-nowrap"
          >
            ESC / CLOSE
          </button>
        </div>

        <div className="p-5 sm:p-6 flex-1">
          {/* STEP 1: MODE SELECTION */}
          {step === 'MODE_SELECT' && (
            <div className="space-y-6">
              <div className="text-center max-w-xl mx-auto space-y-1.5">
                <h3 className="text-lg font-black uppercase tracking-wider text-white">
                  SELECT COMBAT ENGAGEMENT
                </h3>
                <p className="text-xs text-slate-400 font-sans">
                  High-stakes 3D arena warfare. Command the armored Titan against a coordinated swarm, or survive against the ultimate predator.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div
                  onClick={() => handleSelectMode('APEX_PREDATOR')}
                  className="group relative cursor-pointer p-5 vr-cut-md vr-panel-crimson hover:border-rose-400 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 vr-cut-sm bg-rose-500/20 text-rose-300 text-[10px] font-mono font-black uppercase tracking-wider border border-rose-500/35">
                        MODE A
                      </span>
                      <div className="flex items-center gap-1.5 text-xs text-amber-300 font-mono tabular-nums">
                        <Timer className="w-3.5 h-3.5 shrink-0" />
                        <span>180 SECONDS</span>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-2xl font-black italic text-white group-hover:text-rose-300 transition-colors">
                        APEX PREDATOR
                      </h4>
                      <p className="text-xs font-mono font-bold tracking-widest text-rose-400 uppercase mt-0.5">
                        ONE TITAN. SEVEN HUNTERS.
                      </p>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed font-sans">
                      One heavily armored Titan Juggernaut faces an aggressive wolfpack of seven agile Hunter fighters using kinetic cannons and radial shockwaves.
                    </p>

                    <div className="p-3 vr-cut-sm bg-[#040a18]/80 border border-white/10 space-y-2 text-xs font-mono tabular-nums">
                      <div className="flex items-center justify-between">
                        <span className="text-rose-300 font-bold flex items-center gap-1.5">
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0" /> 1x Juggernaut
                        </span>
                        <span className="text-slate-300">700 HP + 200 SHD</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-cyan-300 font-bold flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 shrink-0" /> 7x Hunters
                        </span>
                        <span className="text-slate-300">100 HP + 50 SHD EACH</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between pt-4 border-t border-white/10">
                    <span className="text-xs text-slate-400 font-mono">Play as Titan or Hunter</span>
                    <button className="min-h-[38px] flex items-center gap-1.5 px-4 py-2 vr-cut-sm bg-rose-500 group-hover:bg-rose-400 text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap">
                      <span>CHOOSE</span>
                      <ChevronRight className="w-4 h-4 shrink-0" />
                    </button>
                  </div>
                </div>

                <div
                  onClick={() => handleSelectMode('SWARM_HUNT')}
                  className="group relative cursor-pointer p-5 vr-cut-md vr-panel-teal hover:border-emerald-400 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 vr-cut-sm bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-black uppercase tracking-wider border border-emerald-500/35">
                        MODE B
                      </span>
                      <div className="flex items-center gap-1.5 text-xs text-emerald-300 font-mono tabular-nums">
                        <Timer className="w-3.5 h-3.5 shrink-0" />
                        <span>180 SECONDS</span>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-2xl font-black italic text-white group-hover:text-emerald-300 transition-colors">
                        SWARM HUNT
                      </h4>
                      <p className="text-xs font-mono font-bold tracking-widest text-emerald-400 uppercase mt-0.5">
                        SEVEN SURVIVORS. ONE BOSS.
                      </p>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed font-sans">
                      Seven survivor vessels withstand a deadly Boss Hunter using energy cloaks, proximity plasma traps, and field-revive mechanics.
                    </p>

                    <div className="p-3 vr-cut-sm bg-[#040a18]/80 border border-white/10 space-y-2 text-xs font-mono tabular-nums">
                      <div className="flex items-center justify-between">
                        <span className="text-rose-300 font-bold flex items-center gap-1.5">
                          <Skull className="w-3.5 h-3.5 shrink-0" /> 1x Boss Hunter
                        </span>
                        <span className="text-slate-300">1,000 HP + 300 SHD</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-emerald-300 font-bold flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" /> 7x Survivors
                        </span>
                        <span className="text-slate-300">80 HP + 40 SHD</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between pt-4 border-t border-white/10">
                    <span className="text-xs text-slate-400 font-mono">Play as Boss or Survivor</span>
                    <button className="min-h-[38px] flex items-center gap-1.5 px-4 py-2 vr-cut-sm bg-emerald-500 group-hover:bg-emerald-400 text-[#020611] font-black text-xs uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap">
                      <span>CHOOSE</span>
                      <ChevronRight className="w-4 h-4 shrink-0" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: ROLE ASSIGNMENT & BRIEFING */}
          {step === 'ROLE_ASSIGN' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => {
                    sound.playMenuClick();
                    setStep('MODE_SELECT');
                  }}
                  className="min-h-[38px] px-3 py-1.5 vr-cut-sm vr-panel flex items-center gap-1.5 text-xs font-mono text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                  <span>BACK TO MODES</span>
                </button>
                <div className="text-xs font-mono text-slate-400">
                  SECTOR: <span className="text-amber-300 font-bold">ORBITAL ARENA EPSILON-7</span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-mono font-black uppercase tracking-wider text-slate-300 mb-3">
                  CHOOSE YOUR ROLE & SHIP ASSIGNMENT
                </h3>

                {selectedMode === 'APEX_PREDATOR' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                      onClick={() => {
                        sound.playMenuClick();
                        setSelectedRole('JUGGERNAUT');
                      }}
                      className={`p-4 vr-cut-md border text-left transition-all cursor-pointer ${
                        selectedRole === 'JUGGERNAUT'
                          ? 'bg-rose-950/60 border-rose-400 shadow-[0_0_20px_rgba(239,68,68,0.28)]'
                          : 'bg-[#040a18]/75 border-slate-800 hover:border-slate-600 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-black uppercase text-rose-300 flex items-center gap-1.5">
                          <ShieldAlert className="w-4 h-4 shrink-0" /> TITAN JUGGERNAUT
                        </span>
                        {selectedRole === 'JUGGERNAUT' && (
                          <span className="text-[10px] px-2 py-0.5 vr-cut-sm bg-rose-500 text-white font-mono font-bold">
                            SELECTED
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        Command the armored colossus. Heavy 45 DMG cannon, radial shockwave pushback, and Bulwark shield overcharge.
                      </p>
                    </button>

                    <button
                      onClick={() => {
                        sound.playMenuClick();
                        setSelectedRole('HUNTER');
                      }}
                      className={`p-4 vr-cut-md border text-left transition-all cursor-pointer ${
                        selectedRole === 'HUNTER'
                          ? 'bg-cyan-950/60 border-cyan-400 shadow-[0_0_20px_rgba(0,240,255,0.25)]'
                          : 'bg-[#040a18]/75 border-slate-800 hover:border-slate-600 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-black uppercase text-cyan-300 flex items-center gap-1.5">
                          <Users className="w-4 h-4 shrink-0" /> SWARM HUNTER
                        </span>
                        {selectedRole === 'HUNTER' && (
                          <span className="text-[10px] px-2 py-0.5 vr-cut-sm bg-cyan-400 text-[#020611] font-mono font-bold">
                            SELECTED
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        Fly as 1 of 7 agile fighters. Coordinate with 6 AI wingmen, use warp boost evasions, and chip down the Titan.
                      </p>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                      onClick={() => {
                        sound.playMenuClick();
                        setSelectedRole('SURVIVOR');
                      }}
                      className={`p-4 vr-cut-md border text-left transition-all cursor-pointer ${
                        selectedRole === 'SURVIVOR'
                          ? 'bg-emerald-950/60 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.25)]'
                          : 'bg-[#040a18]/75 border-slate-800 hover:border-slate-600 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-black uppercase text-emerald-300 flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 shrink-0" /> SURVIVOR FIGHTER
                        </span>
                        {selectedRole === 'SURVIVOR' && (
                          <span className="text-[10px] px-2 py-0.5 vr-cut-sm bg-emerald-400 text-[#020611] font-mono font-bold">
                            SELECTED
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        Agile survival ship. Deploy holographic decoys, plant plasma slowdown traps, and revive disabled squadmates.
                      </p>
                    </button>

                    <button
                      onClick={() => {
                        sound.playMenuClick();
                        setSelectedRole('BOSS');
                      }}
                      className={`p-4 vr-cut-md border text-left transition-all cursor-pointer ${
                        selectedRole === 'BOSS'
                          ? 'bg-rose-950/60 border-rose-400 shadow-[0_0_20px_rgba(239,68,68,0.28)]'
                          : 'bg-[#040a18]/75 border-slate-800 hover:border-slate-600 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-black uppercase text-rose-300 flex items-center gap-1.5">
                          <Skull className="w-4 h-4 shrink-0" /> BOSS HUNTER
                        </span>
                        {selectedRole === 'BOSS' && (
                          <span className="text-[10px] px-2 py-0.5 vr-cut-sm bg-rose-500 text-white font-mono font-bold">
                            SELECTED
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        Unleash devastation with 1,000 HP. Rocket lunge at isolated prey and trigger Nova Annihilation area blasts.
                      </p>
                    </button>
                  </div>
                )}
              </div>

              {/* Combat Briefing */}
              <div className="p-4 vr-cut-md vr-panel space-y-3">
                <h4 className="text-xs font-mono font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 shrink-0" /> ROLE WEAPONRY & ABILITIES BRIEFING
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {selectedRole === 'JUGGERNAUT' && (
                    <>
                      <div className="p-3 vr-cut-sm bg-[#040a18]/80 border border-white/10">
                        <span className="font-bold text-rose-300 font-mono">[E] RADIAL SHOCKWAVE</span>
                        <p className="text-slate-300 text-[11px] mt-1 font-sans">
                          Pushes away all enemy vessels in 180m radius, dealing 75 kinetic damage. (14s Cooldown)
                        </p>
                      </div>
                      <div className="p-3 vr-cut-sm bg-[#040a18]/80 border border-white/10">
                        <span className="font-bold text-amber-300 font-mono">[Q] TITAN BULWARK SHIELD</span>
                        <p className="text-slate-300 text-[11px] mt-1 font-sans">
                          Overcharges shields by +180 and boosts cannon fire rate by +35% for 7 seconds. (20s Cooldown)
                        </p>
                      </div>
                    </>
                  )}

                  {selectedRole === 'HUNTER' && (
                    <>
                      <div className="p-3 vr-cut-sm bg-[#040a18]/80 border border-white/10">
                        <span className="font-bold text-cyan-300 font-mono">[SHIFT] WARP BOOST DASH</span>
                        <p className="text-slate-300 text-[11px] mt-1 font-sans">
                          Instant kinetic velocity surge to evade Titan cannons and flank rear engines. (8s Cooldown)
                        </p>
                      </div>
                      <div className="p-3 vr-cut-sm bg-[#040a18]/80 border border-white/10">
                        <span className="font-bold text-slate-200 font-mono">[SPACE / F] DUAL PLASMA REPEATERS</span>
                        <p className="text-slate-300 text-[11px] mt-1 font-sans">
                          Rapid-fire 12 DMG lasers. Focus fire with AI allies for maximum attrition.
                        </p>
                      </div>
                    </>
                  )}

                  {selectedRole === 'SURVIVOR' && (
                    <>
                      <div className="p-3 vr-cut-sm bg-[#040a18]/80 border border-white/10">
                        <span className="font-bold text-emerald-300 font-mono">[Q] ENERGY CLOAK & DECOY</span>
                        <p className="text-slate-300 text-[11px] mt-1 font-sans">
                          Drops hologram decoy and cloaks ship for 4 seconds, shaking off Boss pursuit. (15s Cooldown)
                        </p>
                      </div>
                      <div className="p-3 vr-cut-sm bg-[#040a18]/80 border border-white/10">
                        <span className="font-bold text-emerald-300 font-mono">[E] PLASMA PROXIMITY MINE</span>
                        <p className="text-slate-300 text-[11px] mt-1 font-sans">
                          Plants glowing mine that detonates for 130 DMG and slows Boss speed by 45%. (16s Cooldown)
                        </p>
                      </div>
                      <div className="p-3 vr-cut-sm bg-[#040a18]/80 border border-white/10 md:col-span-2">
                        <span className="font-bold text-emerald-300 font-mono">FIELD REVIVE MECHANIC</span>
                        <p className="text-slate-300 text-[11px] mt-1 font-sans">
                          Disabled teammates enter a drifting beacon state. Fly within 30m for 3 seconds to restore them!
                        </p>
                      </div>
                    </>
                  )}

                  {selectedRole === 'BOSS' && (
                    <>
                      <div className="p-3 vr-cut-sm bg-[#040a18]/80 border border-white/10">
                        <span className="font-bold text-rose-300 font-mono">[SHIFT] PREDATOR LUNGE</span>
                        <p className="text-slate-300 text-[11px] mt-1 font-sans">
                          Massive forward rocket burst to close distance on escaping survivors. (10s Cooldown)
                        </p>
                      </div>
                      <div className="p-3 vr-cut-sm bg-[#040a18]/80 border border-white/10">
                        <span className="font-bold text-rose-400 font-mono">[E] NOVA ANNIHILATION</span>
                        <p className="text-slate-300 text-[11px] mt-1 font-sans">
                          360-degree expanding red sphere dealing 90 area damage to all nearby ships. (18s Cooldown)
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 vr-cut-md vr-panel text-xs">
                <div className="space-y-1">
                  <span className="font-mono font-black text-cyan-300 uppercase tracking-wider block">
                    SOLID CIRCULAR ARENA PLATFORM
                  </span>
                  <p className="text-[11px] text-slate-300 leading-relaxed font-sans">
                    1,450m radius heavy titanium combat disk (65m thickness). Full 3D dogfighting above the deck with real surface collision.
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="font-mono font-black text-amber-300 uppercase tracking-wider block">
                    FLIGHT CONTROLLER & JOYSTICK
                  </span>
                  <p className="text-[11px] text-slate-300 leading-relaxed font-sans">
                    Drag the on-screen <strong className="text-cyan-300">Vector Flight Stick</strong> (bottom-left) or use{' '}
                    <strong className="text-white">WASD / Arrows</strong>. Fire with [Space] and Boost with [Shift].
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 p-4 vr-cut-sm bg-[#040a18]/80 border border-white/10 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-400 font-mono font-bold uppercase mr-1">AI DIFFICULTY:</span>
                  {(['STANDARD', 'VETERAN', 'ELITE'] as const).map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setDifficulty(diff)}
                      className={`min-h-[36px] px-3 py-1 vr-cut-sm font-mono font-black transition-all cursor-pointer whitespace-nowrap ${
                        difficulty === diff
                          ? 'bg-amber-400 text-[#020611]'
                          : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>

                {selectedMode === 'SWARM_HUNT' && (
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300 font-mono">
                    <input
                      type="checkbox"
                      checked={shrinkingBoundary}
                      onChange={(e) => setShrinkingBoundary(e.target.checked)}
                      className="accent-emerald-400 w-4 h-4"
                    />
                    <span>SHRINKING BOUNDARY IN FINAL 60S</span>
                  </label>
                )}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-white/10">
                <button
                  onClick={() => {
                    sound.playMenuClick();
                    onClose();
                  }}
                  className="min-h-[42px] px-5 py-2.5 vr-cut-sm vr-panel text-slate-300 hover:text-white font-bold text-xs uppercase transition-all cursor-pointer whitespace-nowrap"
                >
                  CANCEL
                </button>

                <button
                  onClick={handleLaunch}
                  className="min-h-[44px] flex items-center gap-2 px-8 py-2.5 vr-cut-sm bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-white font-black text-sm uppercase tracking-wider active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-white shrink-0" />
                  <span>START MATCH</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
