import React from 'react';
import { Play, RotateCcw, Home, Settings, Shield, Layout } from 'lucide-react';
import { sound } from '../game/audio';

interface PauseModalProps {
  isOpen: boolean;
  onResume: () => void;
  onRestart: () => void;
  onReturnToLobby: () => void;
  onOpenSettings: (tab?: 'COSMIC_TELEMETRY' | 'AV_HUD') => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  isOpen,
  onResume,
  onRestart,
  onReturnToLobby,
  onOpenSettings,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020611]/85 backdrop-blur-md animate-fadeIn select-none">
      <div className="vr-bevel-frame vr-cut-lg w-full max-w-sm shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
        <div className="vr-bevel-inner vr-cut-lg vr-grid-backdrop p-6 sm:p-7 flex flex-col items-center text-center">
          {/* Header Emblem */}
          <div className="vr-cut-md bg-cyan-500/12 border border-cyan-400/40 text-cyan-300 p-3.5 mb-3.5 shadow-[0_0_24px_rgba(0,240,255,0.2)]">
            <Shield className="w-7 h-7" />
          </div>

          <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-cyan-400">
            SUB-SPACE STASIS
          </span>
          <h2 className="text-2xl font-ui font-black uppercase tracking-widest text-white mt-0.5">
            WARP SUSPENDED
          </h2>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Systems idling in orbital lock
          </p>

          {/* Action Menu */}
          <div className="w-full space-y-2.5 mt-6">
            <button
              onClick={() => {
                sound.playMenuClick();
                onResume();
              }}
              className="w-full min-h-[46px] py-3 px-5 vr-cut-sm bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-cyan-300 hover:to-sky-400 text-[#020611] font-ui font-black text-xs sm:text-sm uppercase tracking-widest shadow-[0_0_24px_rgba(0,240,255,0.35)] transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-[#020611] shrink-0" />
              <span>RESUME FLIGHT</span>
            </button>

            <button
              onClick={() => {
                sound.playMenuClick();
                onRestart();
              }}
              className="w-full min-h-[42px] py-2.5 px-5 vr-cut-sm vr-panel hover:border-cyan-400/50 text-slate-200 hover:text-white font-ui font-bold text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>RESTART RUN</span>
            </button>

            <button
              onClick={() => {
                sound.playMenuClick();
                onOpenSettings('COSMIC_TELEMETRY');
              }}
              className="w-full min-h-[42px] py-2.5 px-5 vr-cut-sm vr-panel hover:border-cyan-400/50 text-slate-200 hover:text-white font-ui font-bold text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] whitespace-nowrap"
            >
              <Settings className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>AV & TELEMETRY</span>
            </button>

            <button
              onClick={() => {
                sound.playMenuClick();
                onOpenSettings('AV_HUD');
              }}
              className="w-full min-h-[42px] py-2.5 px-5 vr-cut-sm bg-cyan-950/50 border border-cyan-400/40 hover:border-cyan-300 text-cyan-200 hover:text-white font-ui font-bold text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] whitespace-nowrap"
            >
              <Layout className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>EDIT HUD LAYOUT</span>
            </button>

            <button
              onClick={() => {
                sound.playMenuClick();
                onReturnToLobby();
              }}
              className="w-full min-h-[42px] py-2.5 px-5 vr-cut-sm vr-panel-crimson hover:border-rose-400/60 text-rose-200 hover:text-white font-ui font-bold text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] whitespace-nowrap"
            >
              <Home className="w-4 h-4 text-rose-400 shrink-0" />
              <span>ABORT TO BRIDGE</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
