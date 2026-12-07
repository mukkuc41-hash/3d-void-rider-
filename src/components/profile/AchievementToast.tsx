import React from 'react';
import { Award, X } from 'lucide-react';
import { AchievementItem } from '../../types';

interface AchievementToastProps {
  achievements: AchievementItem[];
  onDismiss: (id: string) => void;
}

export const AchievementToast: React.FC<AchievementToastProps> = ({ achievements, onDismiss }) => {
  if (!achievements || achievements.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-4 right-4 z-[90] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {achievements.slice(0, 3).map(ach => (
        <div
          key={ach.id}
          className="pointer-events-auto vr-glass-card rounded-2xl p-3.5 border border-cyan-400/50 shadow-[0_14px_40px_rgba(6,182,212,0.28)] flex items-start gap-3 animate-fadeIn"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400/25 to-purple-500/25 border border-cyan-300/45 flex items-center justify-center text-cyan-300 shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                Achievement Unlocked
              </span>
              {ach.rewardCredits > 0 && (
                <span className="text-[11px] font-mono font-bold text-amber-300 tabular-nums">
                  +{ach.rewardCredits.toLocaleString()} CR
                </span>
              )}
            </div>
            <div className="text-sm font-ui font-bold text-white truncate mt-0.5">
              {ach.title}
            </div>
            <p className="text-[11px] text-slate-300 line-clamp-2 mt-0.5">
              {ach.description}
            </p>
          </div>
          <button
            onClick={() => onDismiss(ach.id)}
            className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer shrink-0"
            aria-label="Dismiss achievement notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
