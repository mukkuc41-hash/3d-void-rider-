import React from 'react';
import { RotateCcw, Home, Trophy, Zap, Gauge, Clock, ShieldAlert } from 'lucide-react';
import { RunStats } from '../types';

interface GameOverModalProps {
  stats: RunStats | null;
  onRestart: () => void;
  onReturnToLobby: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  stats,
  onRestart,
  onReturnToLobby,
}) => {
  if (!stats) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020611]/90 backdrop-blur-lg animate-fadeIn select-none">
      <div className="relative w-full max-w-lg vr-panel-crimson vr-cut-lg p-6 sm:p-8 shadow-[0_24px_70px_rgba(239,68,68,0.28)] flex flex-col items-center text-center">
        {/* Alert Icon */}
        <div className="relative mb-4">
          <div className="vr-cut-md p-4 bg-rose-500/15 border border-rose-400/60 text-rose-300 shadow-[0_0_28px_rgba(239,68,68,0.35)]">
            <ShieldAlert className="w-9 h-9" />
          </div>
        </div>

        <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-rose-400">
          TELEMETRY TERMINATED
        </span>
        <h2 className="text-2xl sm:text-3xl font-ui font-black uppercase tracking-widest text-white mt-0.5">
          VESSEL DESTROYED
        </h2>
        <div className="mt-2 px-3.5 py-1 vr-cut-sm bg-rose-950/70 border border-rose-500/40 text-rose-200 font-mono text-xs tracking-wider uppercase">
          CAUSE: {stats.reason || 'CRITICAL HULL COMPROMISE'}
        </div>

        {/* Stats Grid */}
        <div className="w-full grid grid-cols-2 gap-3 my-6">
          <div className="p-3.5 vr-cut-sm vr-panel flex flex-col items-center">
            <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1.5 mb-1 uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5 text-cyan-400 shrink-0" /> DISTANCE
            </span>
            <span className="text-xl font-ui font-black text-cyan-300 tabular-nums">
              {stats.distance.toLocaleString()} <span className="text-xs font-mono text-slate-400">m</span>
            </span>
          </div>

          <div className="p-3.5 vr-cut-sm vr-panel flex flex-col items-center">
            <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1.5 mb-1 uppercase tracking-wider">
              <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" /> SALVAGE
            </span>
            <span className="text-xl font-ui font-black text-amber-300 tabular-nums">
              +{stats.creditsCollected.toLocaleString()}
            </span>
          </div>

          <div className="p-3.5 vr-cut-sm vr-panel flex flex-col items-center">
            <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1.5 mb-1 uppercase tracking-wider">
              <Gauge className="w-3.5 h-3.5 text-fuchsia-400 shrink-0" /> PEAK VELOCITY
            </span>
            <span className="text-xl font-ui font-black text-fuchsia-300 tabular-nums">
              {stats.topSpeed} <span className="text-xs font-mono text-slate-400">km/h</span>
            </span>
          </div>

          <div className="p-3.5 vr-cut-sm vr-panel flex flex-col items-center">
            <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1.5 mb-1 uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> SURVIVAL
            </span>
            <span className="text-xl font-ui font-black text-emerald-300 tabular-nums">
              {stats.survivalTime} <span className="text-xs font-mono text-slate-400">s</span>
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full flex flex-col sm:flex-row gap-3">
          <button
            onClick={onRestart}
            className="flex-1 min-h-[46px] py-3 px-6 vr-cut-sm bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-white font-ui font-black text-xs sm:text-sm uppercase tracking-widest shadow-[0_0_24px_rgba(244,63,94,0.35)] transition-all flex items-center justify-center gap-2 group cursor-pointer active:scale-[0.98] whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500 shrink-0" />
            <span>RE-ENGAGE RUN</span>
          </button>
          <button
            onClick={onReturnToLobby}
            className="flex-1 min-h-[46px] py-3 px-6 vr-cut-sm vr-panel hover:border-slate-500 text-slate-200 hover:text-white font-ui font-black text-xs sm:text-sm uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] whitespace-nowrap"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>COMMAND BRIDGE</span>
          </button>
        </div>

        {/* Attribution */}
        <div className="mt-5 pt-3 border-t border-rose-500/20 w-full flex items-center justify-between text-[10px] font-mono text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="text-amber-400">★</span> OWNER: <span className="text-white font-ui font-bold">ADITYA</span>
          </span>
          <span className="bg-gradient-to-r from-orange-400 via-amber-200 to-emerald-400 bg-clip-text text-transparent font-bold">
            MADE IN INDIA
          </span>
        </div>
      </div>
    </div>
  );
};
