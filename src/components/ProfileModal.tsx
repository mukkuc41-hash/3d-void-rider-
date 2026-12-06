import React, { useState } from 'react';
import { User, X, Edit2, Check, Trophy, Zap, Gauge, Award } from 'lucide-react';
import { PlayerProgression } from '../types';
import { sound } from '../game/audio';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  progression: PlayerProgression;
  onUpdateName: (name: string) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  progression,
  onUpdateName,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [nameInput, setNameInput] = useState(progression.playerName);

  if (!isOpen) return null;

  const handleSave = () => {
    if (nameInput.trim()) {
      onUpdateName(nameInput.trim());
    }
    setIsEditing(false);
  };

  const currentLvlXp = progression.xp % 1000;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020611]/86 backdrop-blur-md animate-fadeIn select-none">
      <div className="vr-bevel-frame vr-cut-lg w-full max-w-lg max-h-[90vh] shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
        <div className="vr-bevel-inner vr-cut-lg vr-grid-backdrop p-6 sm:p-7 flex flex-col max-h-[90vh] overflow-y-auto vr-scroll">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-cyan-500/20">
            <div className="flex items-center gap-3">
              <div className="p-3 vr-cut-sm bg-cyan-500/15 border border-cyan-400/50 text-cyan-300">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-ui font-black uppercase tracking-wider text-white">
                  PILOT DOSSIER
                </h2>
                <p className="text-xs text-slate-400 font-mono">
                  Telemetry records, flight credentials, and license prestige
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                sound.playMenuClick();
                onClose();
              }}
              className="min-w-[40px] min-h-[40px] p-2 vr-cut-sm vr-panel text-slate-300 hover:text-white cursor-pointer flex items-center justify-center"
              aria-label="Close Dossier"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Identity & Rank */}
          <div className="my-5 p-4 vr-cut-md vr-panel flex items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest">
                CALLSIGN
              </span>
              {isEditing ? (
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="text"
                    maxLength={16}
                    value={nameInput}
                    onChange={e => setNameInput(e.target.value)}
                    className="min-h-[38px] px-3 py-1.5 vr-cut-sm bg-[#020611] border border-cyan-400 text-white font-ui font-black text-sm uppercase focus:outline-none"
                  />
                  <button
                    onClick={handleSave}
                    className="min-w-[38px] min-h-[38px] p-2 vr-cut-sm bg-cyan-400 text-[#020611] hover:bg-cyan-300 cursor-pointer flex items-center justify-center"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 mt-0.5">
                  <h3 className="text-xl font-ui font-black uppercase text-white">
                    {progression.playerName}
                  </h3>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="p-1.5 text-slate-400 hover:text-cyan-300 cursor-pointer"
                    aria-label="Edit Callsign"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-col items-end tabular-nums">
              <span className="text-[10px] font-mono text-slate-400">PILOT LICENSE</span>
              <span className="text-lg font-ui font-black text-cyan-300">
                TIER {progression.level}
              </span>
            </div>
          </div>

          {/* Level XP Bar */}
          <div className="p-4 vr-cut-md vr-panel mb-5">
            <div className="flex justify-between text-xs font-mono mb-2 tabular-nums">
              <span className="text-slate-400">EXPERIENCE PRESTIGE</span>
              <span className="text-cyan-300 font-bold">{currentLvlXp} / 1000 XP</span>
            </div>
            <div className="h-2 bg-slate-900 border border-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-sky-400 transition-all"
                style={{ width: `${(currentLvlXp / 1000) * 100}%` }}
              />
            </div>
          </div>

          {/* Career Stats Grid */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="p-3.5 vr-cut-sm vr-panel flex flex-col tabular-nums">
              <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1.5 mb-1">
                <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" /> RACES WON
              </span>
              <span className="text-xl font-ui font-black text-white">
                {progression.stats.racesWon} / {progression.stats.racesCompleted}
              </span>
            </div>

            <div className="p-3.5 vr-cut-sm vr-panel flex flex-col tabular-nums">
              <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1.5 mb-1">
                <Gauge className="w-3.5 h-3.5 text-cyan-400 shrink-0" /> TOP SPEED
              </span>
              <span className="text-xl font-ui font-black text-cyan-300">
                {progression.stats.topSpeedReached}{' '}
                <span className="text-xs font-mono text-slate-400">KM/H</span>
              </span>
            </div>

            <div className="p-3.5 vr-cut-sm vr-panel flex flex-col tabular-nums">
              <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1.5 mb-1">
                <Zap className="w-3.5 h-3.5 text-fuchsia-400 shrink-0" /> DRIFT TIME
              </span>
              <span className="text-xl font-ui font-black text-white">
                {Math.round(progression.stats.totalDriftSeconds)}{' '}
                <span className="text-xs font-mono text-slate-400">SEC</span>
              </span>
            </div>

            <div className="p-3.5 vr-cut-sm vr-panel flex flex-col tabular-nums">
              <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1.5 mb-1">
                <Award className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> HAZARDS EVADED
              </span>
              <span className="text-xl font-ui font-black text-emerald-300">
                {progression.stats.asteroidsAvoided}
              </span>
            </div>
          </div>

          {/* Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-cyan-500/20">
            <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400 tracking-wider">
              <span className="text-amber-400 font-bold">★ OWNER: ADITYA</span>
              <span className="text-cyan-500/40">//</span>
              <span className="bg-gradient-to-r from-orange-400 via-amber-200 to-emerald-400 bg-clip-text text-transparent font-bold">
                MADE IN INDIA
              </span>
            </div>
            <button
              onClick={() => {
                sound.playMenuClick();
                onClose();
              }}
              className="w-full sm:w-auto min-h-[42px] px-8 py-2 vr-cut-sm bg-cyan-400 hover:bg-cyan-300 text-[#020611] font-ui font-black text-xs uppercase tracking-widest transition-all cursor-pointer whitespace-nowrap"
            >
              DISMISS
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
