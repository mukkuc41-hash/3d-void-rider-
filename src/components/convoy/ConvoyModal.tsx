/**
 * VOID-RIDER 3D — CONVOY GUARDIAN BRIEFING & SELECTION MODAL
 * 
 * Master contract requirements:
 * - TWO DEDICATED PLAYABLE MODES:
 *   MODE A: 01 — SAVIOUR (50,000 km, 25 Regions × 2,000 km, 9 Ships, Parking Dome Finale)
 *   MODE B: 02 — HUNTERS (Dedicated Offensive Warfare, 10 Hunter Fighters, 1,000 HP Boss, 6 Defense Drones)
 * - Each ship displays: Name, Role, Description, Stats (Power, HP, Speed), and 5 Ability Slots with Cooldowns and Ultimate designation.
 * - Drones are AI-only and never selectable.
 * - Real persistence loading for checkpoints and dome arrival.
 */
import React, { useState } from 'react';
import { ConvoyVariant } from '../../game/convoy/convoyTypes';
import {
  SAVIOUR_SHIPS,
  HUNTER_SHIPS,
  ConvoyPlayableShipDef,
} from '../../game/convoy/convoyShipDatabase';
import {
  ShieldAlert,
  Radio,
  Play,
  X,
  Target,
  Zap,
  Gauge,
  Heart,
  Crosshair,
  Shield,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { sound } from '../../game/audio';
import { ConvoyPersistenceManager } from '../../game/convoy/convoyPersistence';

interface ConvoyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartMission: (variant: ConvoyVariant, selectedShipId: string, startRegionIndex?: number) => void;
  currentShipName: string;
}

export const ConvoyModal: React.FC<ConvoyModalProps> = ({
  isOpen,
  onClose,
  onStartMission,
}) => {
  const [variant, setVariant] = useState<ConvoyVariant>('SAVIOUR');
  const [selectedShipId, setSelectedShipId] = useState<string>('saviour_aegis');
  const [startRegionIndex, setStartRegionIndex] = useState<number>(0);
  const [isSimulationJump, setIsSimulationJump] = useState<boolean>(false);

  const savedSaviour = ConvoyPersistenceManager.loadCampaign('SAVIOUR');
  const savedHunters = ConvoyPersistenceManager.loadCampaign('HUNTERS');
  const currentSaved = variant === 'SAVIOUR' ? savedSaviour : savedHunters;

  if (!isOpen) return null;

  // Filter out non-fighter boss if desired or show 10 fighters
  const currentRoster: ConvoyPlayableShipDef[] =
    variant === 'SAVIOUR'
      ? SAVIOUR_SHIPS
      : HUNTER_SHIPS.filter((h) => h.id !== 'hunter_dreadnought_x');

  // Find currently selected ship or fallback to first
  const selectedShip =
    currentRoster.find((s) => s.id === selectedShipId) || currentRoster[0];

  const handleSelectRole = (newVariant: ConvoyVariant) => {
    sound.playMenuClick();
    setVariant(newVariant);
    setSelectedShipId(newVariant === 'SAVIOUR' ? 'saviour_aegis' : 'hunter_fang');
  };

  const handleSelectShip = (shipId: string) => {
    sound.playMenuClick();
    setSelectedShipId(shipId);
  };

  const isSaviour = variant === 'SAVIOUR';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#020611]/88 backdrop-blur-md font-ui select-none overflow-y-auto">
      <div
        className={`relative w-full max-w-5xl max-h-[95vh] overflow-y-auto vr-scroll vr-cut-lg flex flex-col text-slate-100 shadow-[0_24px_72px_rgba(0,0,0,0.88)] ${
          isSaviour ? 'vr-panel-teal' : 'vr-panel-crimson'
        }`}
      >
        {/* Header Bar */}
        <div
          className={`flex items-center justify-between px-5 sm:px-7 py-3.5 border-b sticky top-0 z-20 backdrop-blur-xl ${
            isSaviour
              ? 'border-teal-500/30 bg-[#041418]/95'
              : 'border-rose-500/30 bg-[#14050b]/95'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 vr-cut-sm border ${
                isSaviour
                  ? 'bg-teal-500/15 border-teal-400/50 text-teal-300'
                  : 'bg-rose-500/15 border-rose-400/50 text-rose-300'
              }`}
            >
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-[10px] font-mono font-black uppercase tracking-[0.22em] ${
                    isSaviour ? 'text-teal-300' : 'text-rose-300'
                  }`}
                >
                  TACTICAL MISSION COMMAND
                </span>
                <span className="text-[10px] px-2 py-0.5 vr-cut-sm bg-slate-900/90 text-slate-200 font-mono border border-white/15 tabular-nums">
                  {isSaviour ? '50,000 KM · 25 REGIONS' : '1,000 HP BOSS BATTLE'}
                </span>
                {currentSaved?.isParkedInDome ? (
                  <span className="text-[10px] px-2 py-0.5 vr-cut-sm bg-emerald-500/20 text-emerald-300 font-mono border border-emerald-500/35 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    PARKING DOME LOCKED (50,000 KM)
                  </span>
                ) : currentSaved ? (
                  <span className="text-[10px] px-2 py-0.5 vr-cut-sm bg-amber-500/20 text-amber-300 font-mono border border-amber-500/35 tabular-nums">
                    CHECKPOINT: {currentSaved.routeKm.toLocaleString()} KM
                  </span>
                ) : null}
              </div>
              <h2 className="text-lg sm:text-2xl font-black italic tracking-wider text-white mt-0.5">
                CONVOY GUARDIAN — MASTER BRIEFING
              </h2>
            </div>
          </div>

          <button
            onClick={() => {
              sound.playMenuClick();
              onClose();
            }}
            className="min-w-[40px] min-h-[40px] p-2 vr-cut-sm vr-panel text-slate-300 hover:text-white hover:border-cyan-400/60 transition-all cursor-pointer flex items-center justify-center shrink-0"
            aria-label="Close Briefing"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 space-y-5 flex-1">
          {/* STEP 1 */}
          <div>
            <div className="text-[10px] font-mono font-black uppercase tracking-widest text-slate-400 mb-2.5 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              STEP 1: SELECT OPERATION MODE (SAVIOUR vs HUNTERS)
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => handleSelectRole('SAVIOUR')}
                className={`vr-cut-md border p-4 text-left transition-all relative overflow-hidden cursor-pointer ${
                  isSaviour
                    ? 'border-teal-400 bg-teal-950/55 shadow-[0_0_24px_rgba(20,184,166,0.28)]'
                    : 'border-slate-800 bg-[#040a18]/75 hover:border-teal-500/40 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono font-black tracking-widest px-2.5 py-0.5 vr-cut-sm bg-teal-500/20 text-teal-300 border border-teal-500/35">
                    MODE A · ESCORT CAMPAIGN
                  </span>
                  <ShieldAlert className="w-5 h-5 text-teal-400" />
                </div>
                <strong className="block text-base sm:text-lg font-black text-white">
                  01 — SAVIOUR ESCORT (50,000 KM)
                </strong>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed font-sans">
                  Escort 9 allied ships (1 Lead, 2 Forward, 2 Mid, 3 Cargo, 1 Rear) across 25 distinct regions. Concludes in the physical Parking Dome with hydraulic clamp lockdown.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[10px] font-mono text-teal-300/90 pt-2 border-t border-teal-500/20">
                  <div>• 25 Unique Regions</div>
                  <div>• 9 Escort Roles</div>
                  <div>• 5 Formation Presets</div>
                  <div>• Final Docking Dome</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectRole('HUNTERS')}
                className={`vr-cut-md border p-4 text-left transition-all relative overflow-hidden cursor-pointer ${
                  !isSaviour
                    ? 'border-rose-400 bg-rose-950/50 shadow-[0_0_24px_rgba(239,68,68,0.28)]'
                    : 'border-slate-800 bg-[#040a18]/75 hover:border-rose-500/40 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono font-black tracking-widest px-2.5 py-0.5 vr-cut-sm bg-rose-500/20 text-rose-300 border border-rose-500/35">
                    MODE B · OFFENSIVE WARFARE
                  </span>
                  <Crosshair className="w-5 h-5 text-rose-400" />
                </div>
                <strong className="block text-base sm:text-lg font-black text-white">
                  02 — HUNTERS INVASION (1,000 HP BOSS)
                </strong>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed font-sans">
                  Dedicated strike battle: 10 Hunter assault fighters + 1 central Boss (Dreadnought X Core) starting at 1,000 HP across 5 phases, shielded by 6 defense drones.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[10px] font-mono text-rose-300/90 pt-2 border-t border-rose-500/20">
                  <div>• 1,000 HP Primary Boss</div>
                  <div>• 6 Defense Drones</div>
                  <div>• 10 Assault Fighters</div>
                  <div>• 5 Combat Phases</div>
                </div>
              </button>
            </div>
          </div>

          {/* STEP 2 */}
          <div>
            <div className="text-[10px] font-mono font-black uppercase tracking-widest text-slate-400 mb-2 flex items-center justify-between flex-wrap gap-2">
              <span className="flex items-center gap-1.5">
                <Shield className={`w-3.5 h-3.5 ${isSaviour ? 'text-teal-400' : 'text-rose-400'}`} />
                STEP 2: SELECT PILOTED VESSEL ({currentRoster.length} PLAYABLE CRAFT)
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                DRONES ARE AI-ONLY
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-2 mb-3">
              {currentRoster.map((ship) => {
                const isSelected = ship.id === selectedShip.id;
                return (
                  <button
                    key={ship.id}
                    type="button"
                    onClick={() => handleSelectShip(ship.id)}
                    className={`p-2 vr-cut-sm border text-left transition-all active:scale-95 flex flex-col justify-between min-h-[78px] cursor-pointer ${
                      isSelected
                        ? isSaviour
                          ? 'border-teal-300 bg-teal-500/25 shadow-[0_0_15px_rgba(20,184,166,0.3)]'
                          : 'border-rose-300 bg-rose-500/25 shadow-[0_0_15px_rgba(239,68,68,0.3)]'
                        : 'border-slate-800 bg-[#040a18]/80 hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <span
                        className={`text-[8px] font-mono block uppercase truncate ${
                          isSaviour ? 'text-teal-300' : 'text-rose-300'
                        }`}
                      >
                        {ship.formationRole.replace(/_/g, ' ')}
                      </span>
                      <strong className="text-[11px] font-black text-white truncate block">
                        {ship.name}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between text-[9px] font-mono text-slate-300 mt-1 tabular-nums">
                      <span>HP {ship.hp}</span>
                      <span className="text-amber-300 font-bold">{ship.speedRating}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Ship Full Inspection Card */}
            <div
              className={`p-4 vr-cut-md bg-[#040a18]/90 border space-y-3.5 ${
                isSaviour ? 'border-teal-500/40' : 'border-rose-500/40'
              }`}
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 vr-cut-sm border ${
                        isSaviour
                          ? 'bg-teal-500/20 text-teal-300 border-teal-500/40'
                          : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      }`}
                    >
                      ROLE: {selectedShip.roleTitle}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      FACTION: {selectedShip.faction}
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-white tracking-wide mt-1">
                    {selectedShip.name}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 vr-cut-sm bg-slate-900 border border-white/10">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>PWR <strong className="text-amber-300">{selectedShip.power}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 vr-cut-sm bg-slate-900 border border-white/10">
                    <Heart className="w-3.5 h-3.5 text-red-400" />
                    <span>HP <strong className="text-red-300">{selectedShip.hp}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 vr-cut-sm bg-slate-900 border border-white/10">
                    <Gauge className="w-3.5 h-3.5 text-cyan-400" />
                    <span>SPD <strong className="text-cyan-300">{selectedShip.speedRating}</strong></span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed font-sans">
                {selectedShip.description}
              </p>

              <div>
                <span
                  className={`text-[10px] font-mono font-black uppercase tracking-widest mb-2 block ${
                    isSaviour ? 'text-teal-400' : 'text-rose-400'
                  }`}
                >
                  SHIP ABILITIES (5 ACTIVE SLOTS — KEYS [1] TO [5])
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
                  {selectedShip.abilities.map((ab) => (
                    <div
                      key={ab.id}
                      className={`p-2.5 vr-cut-sm border flex flex-col justify-between text-left ${
                        ab.isUltimate
                          ? 'bg-amber-950/40 border-amber-500/60'
                          : 'bg-[#020611]/80 border-white/10'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between text-[10px] font-mono mb-1 tabular-nums">
                          <span
                            className={`font-black ${
                              ab.isUltimate
                                ? 'text-amber-400'
                                : isSaviour
                                  ? 'text-teal-300'
                                  : 'text-rose-300'
                            }`}
                          >
                            KEY [{ab.keyLabel}]
                          </span>
                          <span className="text-slate-400">{ab.cooldownSeconds}s</span>
                        </div>
                        <strong
                          className={`text-xs block leading-tight ${
                            ab.isUltimate ? 'text-amber-200 font-black' : 'text-white'
                          }`}
                        >
                          {ab.name}
                        </strong>
                        <p className="text-[10px] text-slate-300 mt-1 leading-snug font-sans">
                          {ab.description}
                        </p>
                      </div>
                      {ab.isUltimate && (
                        <span className="mt-2 text-[9px] font-mono font-black tracking-widest uppercase px-1.5 py-0.5 vr-cut-sm bg-amber-500/20 text-amber-300 border border-amber-500/35 w-fit">
                          ULTIMATE
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Controls Summary */}
          <div className="p-3.5 vr-cut-sm bg-[#040a18]/80 border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 font-sans">
              <span className={`font-ui font-black ${isSaviour ? 'text-teal-400' : 'text-rose-400'}`}>
                CONTROLS:
              </span>
              <span className="text-slate-300 text-[11px]">
                <strong>Pitch/Yaw [W,A,S,D]</strong> · <strong>Roll [Q,E]</strong> ·{' '}
                <strong>ENGINE [T]</strong> · <strong>Abilities [1-5]</strong> ·{' '}
                <strong>Hydraulic Clamps [L]</strong>
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-amber-300">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>STATION-KEEPING DAMPING ACTIVE</span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t bg-[#020611]/95 sticky bottom-0 z-20 ${
            isSaviour ? 'border-teal-500/30' : 'border-rose-500/30'
          }`}
        >
          <button
            onClick={() => {
              sound.playMenuClick();
              onClose();
            }}
            className="min-h-[42px] px-4 py-2 vr-cut-sm vr-panel text-slate-300 hover:text-white text-xs font-bold uppercase transition-all cursor-pointer whitespace-nowrap"
          >
            RETURN TO BRIDGE
          </button>

          <button
            onClick={() => {
              sound.playMenuClick();
              onStartMission(
                variant,
                selectedShip.id,
                isSaviour && isSimulationJump ? startRegionIndex : 0
              );
            }}
            className={`min-h-[44px] flex items-center gap-2 px-6 py-2.5 vr-cut-sm font-black text-xs sm:text-sm tracking-wider uppercase transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
              isSaviour
                ? 'bg-gradient-to-r from-teal-400 to-emerald-500 hover:from-teal-300 hover:to-emerald-400 text-[#020611]'
                : 'bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-white'
            }`}
          >
            <Play className={`w-4 h-4 shrink-0 ${isSaviour ? 'fill-[#020611]' : 'fill-white'}`} />
            <span>
              {isSaviour
                ? isSimulationJump
                  ? `LAUNCH JUMP (REGION ${startRegionIndex + 1} · ${(startRegionIndex * 2000).toLocaleString()} KM)`
                  : `LAUNCH SAVIOUR · ${selectedShip.name}`
                : `LAUNCH HUNTERS · ${selectedShip.name}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
