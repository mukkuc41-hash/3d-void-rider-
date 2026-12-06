import React, { useState } from 'react';
import { Bot, Play, X, Zap, Shield, Flame, Gauge, Sparkles } from 'lucide-react';
import { AIDifficulty, AIRaceConfig, TrackId } from '../types';
import { TRACK_CONFIGS } from '../game/trackData';

interface AIRaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartAIRace: (config: AIRaceConfig) => void;
}

export const AIRaceModal: React.FC<AIRaceModalProps> = ({ isOpen, onClose, onStartAIRace }) => {
  const [difficulty, setDifficulty] = useState<AIDifficulty>('NORMAL');
  const [trackId, setTrackId] = useState<TrackId>('circuit_alpha');
  const [botCount, setBotCount] = useState<number>(4);
  const [laps, setLaps] = useState<number>(2);

  if (!isOpen) return null;

  const handleLaunch = () => {
    onStartAIRace({
      difficulty,
      trackId,
      botCount,
      laps,
    });
  };

  const difficultyList: {
    id: AIDifficulty;
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
    bonus: string;
  }[] = [
    {
      id: 'EASY',
      label: '1. EASY',
      desc: 'Slow reaction, gentle steering, rare overtaking, avoids collisions.',
      icon: Shield,
      bonus: '+0% XP',
    },
    {
      id: 'NORMAL',
      label: '2. NORMAL',
      desc: 'Balanced racing, moderate overtakes, reacts to hazards.',
      icon: Gauge,
      bonus: '+25% XP',
    },
    {
      id: 'HARD',
      label: '3. HARD',
      desc: 'Fast reactions, aggressive acceleration & drift, line blocking.',
      icon: Zap,
      bonus: '+50% XP',
    },
    {
      id: 'EXPERT',
      label: '4. EXPERT',
      desc: 'Predictive movement, shortcuts, tactical ramming & missile timing.',
      icon: Flame,
      bonus: '+75% XP',
    },
    {
      id: 'MASTER',
      label: '5. MASTER',
      desc: 'Elite racing intelligence, counter-overtakes, advanced path blocking.',
      icon: Sparkles,
      bonus: '+100% XP',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020611]/86 backdrop-blur-md animate-fadeIn select-none">
      <div className="vr-bevel-frame vr-cut-lg w-full max-w-2xl max-h-[90vh] shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
        <div className="vr-bevel-inner vr-cut-lg vr-grid-backdrop p-5 sm:p-7 flex flex-col max-h-[90vh] overflow-y-auto vr-scroll">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-cyan-500/20">
            <div className="flex items-center gap-3">
              <div className="p-2.5 vr-cut-sm bg-cyan-500/15 border border-cyan-400/50 text-cyan-300">
                <Bot className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-ui font-black uppercase tracking-wider text-white">
                  SOLO AI BATTLE MODE
                </h2>
                <p className="text-xs text-slate-400 font-mono">
                  Compete against procedural neural-network AI pilots offline
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] p-2 vr-cut-sm vr-panel text-slate-300 hover:text-white transition-all cursor-pointer flex items-center justify-center"
              aria-label="Close AI Race Setup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-5 space-y-5">
            {/* Difficulty Tier */}
            <div>
              <label className="text-xs font-mono uppercase tracking-widest text-cyan-400 block mb-2">
                AI DIFFICULTY PROTOCOL
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {difficultyList.map(item => {
                  const isSel = difficulty === item.id;
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setDifficulty(item.id)}
                      className={`p-3.5 vr-cut-sm border text-left transition-all flex flex-col justify-between cursor-pointer ${
                        isSel
                          ? 'border-cyan-400 bg-cyan-950/50 shadow-[0_0_18px_rgba(0,240,255,0.22)]'
                          : 'border-slate-800 bg-[#040a18]/80 hover:border-slate-600 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <div className="flex items-center gap-2">
                          <Icon className={`w-4 h-4 shrink-0 ${isSel ? 'text-cyan-300' : 'text-slate-400'}`} />
                          <span className="font-ui font-black tracking-wider text-sm text-white">
                            {item.label}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono px-2 py-0.5 vr-cut-sm bg-slate-900 border border-slate-700 text-cyan-300 tabular-nums">
                          {item.bonus}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed mt-1">{item.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Track Selection */}
            <div>
              <label className="text-xs font-mono uppercase tracking-widest text-cyan-400 block mb-2">
                COSMIC TRACK
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {Object.entries(TRACK_CONFIGS).map(([id, tConfig]) => {
                  const isSel = trackId === id;
                  return (
                    <button
                      key={id}
                      onClick={() => setTrackId(id as TrackId)}
                      className={`p-3 vr-cut-sm border text-left transition-all cursor-pointer ${
                        isSel
                          ? 'border-cyan-400 bg-cyan-950/50 shadow-[0_0_18px_rgba(0,240,255,0.22)]'
                          : 'border-slate-800 bg-[#040a18]/80 hover:border-slate-600 text-slate-300'
                      }`}
                    >
                      <div className="text-xs font-ui font-black uppercase tracking-wider text-white">
                        {tConfig.name}
                      </div>
                      <div className="text-[10px] font-mono text-cyan-300 mt-0.5 tabular-nums">
                        {tConfig.length}m // {tConfig.laps} LAPS
                      </div>
                      <div className="text-[11px] text-slate-300 mt-1 line-clamp-1">
                        {tConfig.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="p-3.5 vr-cut-sm vr-panel">
                <div className="flex justify-between items-center text-xs font-mono mb-2 tabular-nums">
                  <span className="text-slate-300">TOTAL RACERS</span>
                  <span className="text-cyan-300 font-bold">
                    {botCount + 1} (1 + {botCount} AI)
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={4}
                  value={botCount}
                  onChange={e => setBotCount(parseInt(e.target.value, 10))}
                  className="w-full vr-range cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1.5">
                  <span>1v1 Duel</span>
                  <span>5 Racers</span>
                </div>
              </div>

              <div className="p-3.5 vr-cut-sm vr-panel">
                <div className="flex justify-between items-center text-xs font-mono mb-2 tabular-nums">
                  <span className="text-slate-300">LAP LENGTH</span>
                  <span className="text-cyan-300 font-bold">{laps} LAPS</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={laps}
                  onChange={e => setLaps(parseInt(e.target.value, 10))}
                  className="w-full vr-range cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1.5">
                  <span>1 Sprint</span>
                  <span>5 Endurance</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="mt-6 pt-4 border-t border-cyan-500/20 flex flex-col sm:flex-row items-center justify-end gap-3">
            <button
              onClick={onClose}
              className="w-full sm:w-auto min-h-[42px] px-6 py-2 vr-cut-sm vr-panel text-slate-300 hover:text-white font-mono text-xs transition-all cursor-pointer whitespace-nowrap"
            >
              CANCEL
            </button>
            <button
              onClick={handleLaunch}
              className="w-full sm:w-auto min-h-[44px] px-8 py-2.5 vr-cut-sm bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-cyan-300 hover:to-sky-400 text-[#020611] font-ui font-black text-xs sm:text-sm uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-[#020611] shrink-0" />
              <span>ENGAGE AI RACE</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
