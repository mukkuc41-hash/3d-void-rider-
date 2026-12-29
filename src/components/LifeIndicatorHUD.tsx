import React, { useEffect, useState } from 'react';
import { Heart, AlertTriangle, RotateCcw, ShieldOff } from 'lucide-react';
import type { LifeTelemetry } from '../game/lifeSystem';

interface LifeIndicatorHUDProps {
  telemetry?: LifeTelemetry | null;
  variant?: 'RACING' | 'JUGGERNAUT' | 'CONVOY';
  compact?: boolean;
  className?: string;
}

/**
 * Universal Limited Life HUD Widget
 *
 * Designed to integrate unobtrusively inside Racing (all 21 modes + 10 Black Hole
 * submodes + Time Trial + Hyperspace + Boss), Juggernaut Combat, and Convoy Guardian
 * while strictly matching VOID-RIDER 3D's sapphire frosted-glass design language.
 */
export const LifeIndicatorHUD: React.FC<LifeIndicatorHUDProps> = ({
  telemetry,
  variant = 'RACING',
  compact = false,
  className = '',
}) => {
  const [visibleLossId, setVisibleLossId] = useState<string | null>(null);

  useEffect(() => {
    const lossId = telemetry?.lastLossEvent?.id || null;
    if (!lossId || !telemetry?.isActive) {
      return;
    }
    setVisibleLossId(lossId);
    const timer = window.setTimeout(() => {
      setVisibleLossId((prev) => (prev === lossId ? null : prev));
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [telemetry?.lastLossEvent?.id, telemetry?.isActive]);

  if (!telemetry || !telemetry.isActive) return null;

  const {
    remainingLives,
    maximumLives,
    experienceName,
    submodeName,
    isCritical,
    isEliminated,
    isRespawning,
    respawnRemainingSec,
    lastLossEvent,
  } = telemetry;

  const showLossToast = Boolean(lastLossEvent && visibleLossId === lastLossEvent.id);
  const useNumericOnly = maximumLives > 6 || compact;

  const panelTone = isEliminated || isCritical
    ? 'vr-panel-crimson border-rose-500/80'
    : variant === 'CONVOY'
    ? 'vr-panel-teal border-teal-400/50'
    : variant === 'JUGGERNAUT'
    ? 'vr-panel-amber border-amber-400/50'
    : 'vr-panel border-cyan-400/40';

  const modeLabel = submodeName ? `${experienceName} · ${submodeName}` : experienceName;

  return (
    <div className={`pointer-events-none select-none flex flex-col items-start gap-1 ${className}`}>
      {/* Primary Life Counter Chip */}
      <div
        className={`${panelTone} vr-cut-sm border px-2 sm:px-2.5 py-1 flex items-center gap-1.5 sm:gap-2 transition-colors ${
          isCritical ? 'animate-pulse shadow-[0_0_16px_rgba(244,63,94,0.45)]' : ''
        }`}
        aria-label={`Lives remaining: ${remainingLives} of ${maximumLives}`}
      >
        <div className="flex items-center gap-1 shrink-0">
          {isEliminated ? (
            <ShieldOff className="w-3.5 h-3.5 text-rose-400" />
          ) : (
            <Heart
              className={`w-3.5 h-3.5 ${
                isCritical
                  ? 'text-rose-400 fill-rose-500/70'
                  : variant === 'CONVOY'
                  ? 'text-teal-300 fill-teal-400/50'
                  : variant === 'JUGGERNAUT'
                  ? 'text-amber-300 fill-amber-400/50'
                  : 'text-cyan-300 fill-cyan-400/50'
              }`}
            />
          )}
          <span className="text-[9px] sm:text-[10px] font-mono font-bold tracking-wider uppercase text-slate-300">
            Lives
          </span>
        </div>

        {/* Life Pips for small counts (<= 6 on standard screens) */}
        {!useNumericOnly && (
          <div className="flex items-center gap-1" aria-hidden="true">
            {Array.from({ length: maximumLives }).map((_, idx) => {
              const alive = idx < remainingLives;
              return (
                <span
                  key={idx}
                  className={`w-2.5 h-2.5 sm:w-3 sm:h-3 transition-all duration-200 rotate-45 border ${
                    alive
                      ? isCritical
                        ? 'bg-rose-400 border-rose-200 shadow-[0_0_8px_rgba(244,63,94,0.85)]'
                        : variant === 'CONVOY'
                        ? 'bg-teal-300 border-teal-100 shadow-[0_0_6px_rgba(45,212,191,0.75)]'
                        : variant === 'JUGGERNAUT'
                        ? 'bg-amber-300 border-amber-100 shadow-[0_0_6px_rgba(251,191,36,0.75)]'
                        : 'bg-cyan-300 border-white shadow-[0_0_6px_rgba(0,240,255,0.75)]'
                      : 'bg-slate-950/70 border-slate-700/80 opacity-45'
                  }`}
                />
              );
            })}
          </div>
        )}

        {/* Always-clear tabular count */}
        <span
          className={`font-mono text-xs sm:text-[13px] font-black tabular-nums leading-none ${
            isEliminated || isCritical ? 'text-rose-300' : 'text-white'
          }`}
        >
          {remainingLives}
          <span className="text-slate-400 font-semibold">/{maximumLives}</span>
        </span>

        {/* Compact Experience Label (Desktop / Wide) */}
        {!compact && (
          <span className="hidden lg:inline text-[9px] font-mono text-slate-400 border-l border-white/10 pl-2 truncate max-w-[160px]">
            {modeLabel}
          </span>
        )}
      </div>

      {/* Critical Last-Life Warning */}
      {isCritical && !isRespawning && !isEliminated && (
        <div className="vr-panel-crimson vr-cut-sm border border-rose-400/70 px-2 py-0.5 flex items-center gap-1.5 text-[9.5px] font-mono font-bold text-rose-200 animate-pulse">
          <AlertTriangle className="w-3 h-3 text-rose-400 shrink-0" />
          <span>FINAL LIFE — NEXT DESTRUCTION ELIMINATES</span>
        </div>
      )}

      {/* Respawn Recovery Timer */}
      {isRespawning && !isEliminated && respawnRemainingSec > 0 && (
        <div className="vr-panel-amber vr-cut-sm border border-amber-400/60 px-2 py-0.5 flex items-center gap-1.5 text-[9.5px] font-mono font-bold text-amber-200 tabular-nums">
          <RotateCcw className="w-3 h-3 text-amber-300 animate-spin shrink-0" />
          <span>REDEPLOYING · {respawnRemainingSec.toFixed(1)}s</span>
        </div>
      )}

      {/* Transient Life-Loss Notification */}
      {showLossToast && lastLossEvent && !isEliminated && (
        <div className="vr-panel-crimson vr-cut-sm border border-rose-500/80 px-2.5 py-1 flex items-center gap-1.5 text-[9.5px] font-mono font-bold text-rose-100 animate-fadeIn max-w-[260px]">
          <Heart className="w-3 h-3 text-rose-400 shrink-0" />
          <span className="truncate">
            -1 LIFE · {lastLossEvent.reason}
          </span>
        </div>
      )}
    </div>
  );
};
