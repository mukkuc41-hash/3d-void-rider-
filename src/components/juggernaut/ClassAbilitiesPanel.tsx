/**
 * VOID-RIDER 3D — AUTOMATIC 5-ABILITY ROSTER PANEL
 *
 * Displays the active spaceship's EXACT 5-ability loadout:
 * - 3 Active Abilities (clickable / Keys 1–3)
 * - 1 Passive Ability (automatic, read-only status — NO button)
 * - 1 Ultimate Ability (charge-gated 0–100% / Key 4)
 * Works automatically for ALL 1,000 catalog spacecraft and ALL 10 combat frames.
 * Zero backdrop-filter over active WebGL.
 */
import React from 'react';
import { Crown, Sparkles, X, Zap } from 'lucide-react';
import {
  ClassAbilitySlotState,
  JuggernautCombatTelemetry,
} from '../../game/juggernaut/juggernautTypes';
import { getShipAbilityLoadout } from '../../game/juggernaut/juggernautAbilityGenerator';
import { JuggernautShipIcon } from './JuggernautShipIcon';

export interface ClassAbilitiesPanelProps {
  telemetry: JuggernautCombatTelemetry;
  renderIcon: (key: string, cls?: string) => React.ReactNode;
  onActivateSlot: (slot: ClassAbilitySlotState) => void;
  onClose: () => void;
}

export const ClassAbilitiesPanel: React.FC<ClassAbilitiesPanelProps> = ({
  telemetry,
  renderIcon,
  onActivateSlot,
  onClose,
}) => {
  const shipKey = telemetry.playerShipDefId || telemetry.playerClassId;
  const loadout = getShipAbilityLoadout(shipKey);
  const slots = telemetry.classAbilities || [];
  const actives = slots.filter((s) => !s.isUltimate).slice(0, 3);
  const ultimate = slots.find((s) => s.isUltimate);
  const passive = telemetry.passiveAbility || {
    id: loadout.passive.id,
    name: loadout.passive.name,
    description: loadout.passive.description,
    triggerCondition: loadout.passive.triggerCondition,
    iconKey: loadout.passive.iconKey,
    active: true,
  };

  const energy = Math.round(telemetry.playerReactor.energy);
  const maxEnergy = Math.max(1, Math.round(telemetry.playerReactor.maxEnergy));
  const energyPct = Math.min(100, Math.round((energy / maxEnergy) * 100));
  const ultPct = Math.max(0, Math.min(100, Math.round(telemetry.ultimateCharge ?? 0)));

  const getStatusBadge = (ab: ClassAbilitySlotState) => {
    if (ab.activeRemaining > 0) {
      return {
        text: `ACTIVE ${ab.activeRemaining.toFixed(1)}s`,
        cls: 'bg-cyan-500/25 text-cyan-200 border-cyan-400/60',
      };
    }
    if (ab.isUltimate) {
      return ab.ready
        ? { text: 'READY', cls: 'bg-amber-500/25 text-amber-200 border-amber-400/70' }
        : { text: `${ultPct}%`, cls: 'bg-slate-900 text-slate-300 border-slate-700' };
    }
    if (ab.currentCooldown > 0) {
      return {
        text: `CD ${ab.currentCooldown.toFixed(1)}s`,
        cls: 'bg-slate-900 text-slate-300 border-slate-700',
      };
    }
    if (telemetry.playerReactor.overheated) {
      return { text: 'OVERHEAT', cls: 'bg-red-950/85 text-red-200 border-red-500/60' };
    }
    if (telemetry.playerReactor.energy < ab.energyCost) {
      return { text: 'LOW EN', cls: 'bg-amber-950/85 text-amber-200 border-amber-500/60' };
    }
    return { text: 'READY', cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/60' };
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-label="Ship Ability Kit"
    >
      <div className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-cyan-400/45 bg-[#050f20] p-4 text-xs text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-cyan-400/25 pb-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <JuggernautShipIcon classId={telemetry.playerClassId} className="h-10 w-14 shrink-0" />
            <div className="min-w-0">
              <div className="truncate font-['Orbitron',sans-serif] text-sm font-black tracking-wide text-white">
                {telemetry.playerShipName || loadout.shipName}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px]">
                <span className="font-semibold text-cyan-300">
                  {telemetry.playerShipClassLabel || loadout.shipClassLabel}
                </span>
                <span className="flex items-center gap-1 font-mono font-bold text-slate-200 tabular-nums">
                  <Zap className="h-3 w-3 text-cyan-300" /> {energy}/{maxEnergy} EN ({energyPct}%)
                </span>
                {telemetry.playerReactor.overheated && (
                  <span className="rounded border border-red-400/60 bg-red-950/85 px-1.5 py-0.5 text-[8px] font-black text-red-200">
                    REACTOR OVERHEAT
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Abilities Panel"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Exact 3 Active Abilities */}
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-black tracking-wider text-cyan-300">
            <span>ACTIVE ABILITIES (3)</span>
            <span className="text-[9px] font-semibold text-slate-400">Keys 1–3 · Tap to trigger</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {actives.map((ab, idx) => {
              const badge = getStatusBadge(ab);
              const isUnavailable = !ab.ready && ab.activeRemaining <= 0;
              return (
                <button
                  key={ab.id}
                  type="button"
                  onClick={() => onActivateSlot(ab)}
                  className={`flex flex-col gap-1.5 rounded-xl border p-2.5 text-left transition ${
                    ab.activeRemaining > 0
                      ? 'border-cyan-300 bg-[#0b2747]'
                      : ab.ready
                        ? 'border-cyan-400/50 bg-[#081a33] hover:border-cyan-300 hover:bg-[#0c2647]'
                        : 'border-slate-800 bg-[#071326] text-slate-300 opacity-85'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-400/35 bg-slate-950/80 text-cyan-300">
                      {renderIcon(ab.iconKey, 'h-4 w-4')}
                    </div>
                    <span
                      className={`shrink-0 rounded border px-1.5 py-0.5 text-[8px] font-black tabular-nums ${badge.cls}`}
                    >
                      {badge.text}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-[9px] font-black text-cyan-300">[{idx + 1}]</span>
                      <span className="truncate text-[11px] font-black text-white">{ab.name}</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[9px] text-slate-400 tabular-nums">
                      {ab.energyCost} EN · {ab.cooldownSeconds}s CD
                      {ab.heatCost ? ` · +${ab.heatCost} HEAT` : ''}
                    </div>
                  </div>
                  <div className="text-[10px] leading-snug text-slate-300">{ab.description}</div>
                  {isUnavailable && ab.currentCooldown > 0 && (
                    <div className="mt-auto h-1 w-full overflow-hidden rounded-full bg-slate-900">
                      <div
                        className="h-full bg-cyan-400/70"
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(
                              100,
                              ((ab.cooldownSeconds - ab.currentCooldown) /
                                Math.max(0.1, ab.cooldownSeconds)) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Exact 1 Passive Ability (Read-Only Automatic System — NO Button) */}
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-black tracking-wider text-emerald-300">
            <span className="flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5" /> PASSIVE SYSTEM (1 · AUTOMATIC)
            </span>
            <span className="text-[9px] font-semibold text-emerald-400">
              {passive.active ? 'ENGAGED' : 'STANDBY'}
            </span>
          </div>
          <div
            className="flex items-start gap-2.5 rounded-xl border border-emerald-400/35 bg-[#061820] p-2.5"
            aria-label={`Passive Ability: ${passive.name}`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-400/40 bg-emerald-950/60 text-emerald-300">
              {renderIcon(passive.iconKey || 'shield', 'h-4 w-4')}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-black text-white">{passive.name}</div>
                <span className="rounded border border-emerald-400/35 bg-emerald-950/80 px-1.5 py-0.5 text-[8px] font-black tracking-wide text-emerald-200">
                  AUTO · NO BUTTON
                </span>
              </div>
              <div className="mt-0.5 text-[10px] leading-snug text-slate-300">
                {passive.description}
              </div>
              {passive.triggerCondition && (
                <div className="mt-1 font-mono text-[9px] text-emerald-300/85">
                  Condition: {passive.triggerCondition}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Exact 1 Ultimate Ability */}
        {ultimate && (
          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between text-[10px] font-black tracking-wider text-amber-300">
              <span className="flex items-center gap-1">
                <Crown className="h-3.5 w-3.5" /> ULTIMATE ABILITY (1 · KEY 4)
              </span>
              <span className="font-mono tabular-nums">{ultPct}%</span>
            </div>
            <button
              type="button"
              onClick={() => onActivateSlot(ultimate)}
              className={`w-full rounded-xl border p-3 text-left transition ${
                ultimate.activeRemaining > 0
                  ? 'border-amber-300 bg-[#23170b]'
                  : ultimate.ready
                    ? 'border-amber-400 bg-gradient-to-r from-amber-500/20 via-[#151833] to-[#081a33] hover:border-amber-300'
                    : 'border-amber-500/30 bg-[#0d1226] text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/55 bg-amber-500/15 text-amber-300">
                    {renderIcon(ultimate.iconKey, 'h-5 w-5')}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-['Orbitron',sans-serif] text-xs font-black tracking-wide text-amber-100">
                      {ultimate.name}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-300">{ultimate.description}</div>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded border px-2 py-0.5 text-[9px] font-black tabular-nums ${
                    getStatusBadge(ultimate).cls
                  }`}
                >
                  {getStatusBadge(ultimate).text}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full border border-cyan-400/25 bg-slate-900">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 via-blue-400 to-amber-300 transition-[width] duration-150"
                  style={{ width: `${ultPct}%` }}
                />
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
