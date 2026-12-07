import React, { useState } from 'react';
import { Award, CheckCircle2, Lock, Coins } from 'lucide-react';
import { AchievementItem, AchievementRarity } from '../../types';
import { formatDateShort } from './profileHelpers';

interface ProfileAchievementsTabProps {
  achievements: AchievementItem[];
}

const RARITY_STYLES: Record<AchievementRarity, { label: string; color: string; border: string; bg: string }> = {
  COMMON: { label: 'Common', color: 'text-slate-300', border: 'border-slate-500/40', bg: 'bg-slate-800/60' },
  RARE: { label: 'Rare', color: 'text-cyan-300', border: 'border-cyan-400/45', bg: 'bg-cyan-950/60' },
  EPIC: { label: 'Epic', color: 'text-purple-300', border: 'border-purple-400/50', bg: 'bg-purple-950/60' },
  LEGENDARY: { label: 'Legendary', color: 'text-amber-300', border: 'border-amber-400/55', bg: 'bg-amber-950/60' },
};

export const ProfileAchievementsTab: React.FC<ProfileAchievementsTabProps> = ({ achievements }) => {
  const [filter, setFilter] = useState<'ALL' | 'UNLOCKED' | 'LOCKED'>('ALL');

  const unlockedCount = achievements.filter(a => a.unlocked).length;
  const totalCount = achievements.length;
  const completionPct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

  const list = achievements.filter(a => {
    if (filter === 'UNLOCKED') return a.unlocked;
    if (filter === 'LOCKED') return !a.unlocked;
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Completion Banner */}
      <div className="vr-glass-card rounded-2xl p-4 sm:p-5 border border-purple-500/25">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-400/40 flex items-center justify-center text-purple-300 shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-ui font-bold text-white">
                Pilot Achievements
              </h3>
              <p className="text-xs font-mono text-slate-400 tabular-nums">
                {unlockedCount} of {totalCount} unlocked ({completionPct}%)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {(['ALL', 'UNLOCKED', 'LOCKED'] as const).map(f => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                  filter === f
                    ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 font-bold'
                    : 'bg-white/[0.04] border border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="h-2 rounded-full bg-[#030712] border border-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-purple-500 transition-all duration-500"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      {/* Achievement Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {list.map(ach => {
          const rarity = RARITY_STYLES[ach.rarity || 'COMMON'];
          const pct = ach.target > 0 ? Math.min(100, Math.round((ach.progress / ach.target) * 100)) : 0;

          return (
            <div
              key={ach.id}
              className={`rounded-2xl p-4 border transition-all ${
                ach.unlocked
                  ? 'vr-glass-card border-cyan-400/40'
                  : 'vr-glass-tile border-white/10 opacity-85'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                      ach.unlocked
                        ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                        : 'bg-slate-900/80 border-white/10 text-slate-500'
                    }`}
                  >
                    {ach.unlocked ? <CheckCircle2 className="w-4.5 h-4.5" /> : <Lock className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-ui font-bold text-white">
                        {ach.title}
                      </h4>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[9px] font-mono font-bold uppercase ${rarity.color} ${rarity.border} ${rarity.bg}`}
                      >
                        {rarity.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      {ach.description}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 text-[11px] font-mono text-amber-300 flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  <span>+{ach.rewardCredits.toLocaleString()}</span>
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-white/10">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1.5 tabular-nums">
                  <span>
                    {ach.unlocked
                      ? `Unlocked ${ach.unlockedAt ? formatDateShort(ach.unlockedAt) : ''}`
                      : `Progress: ${ach.progress} / ${ach.target}`}
                  </span>
                  <span className={ach.unlocked ? 'text-emerald-300 font-bold' : 'text-cyan-300'}>
                    {ach.unlocked ? 'COMPLETED' : `${pct}%`}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      ach.unlocked
                        ? 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                        : 'bg-gradient-to-r from-cyan-500 to-sky-400'
                    }`}
                    style={{ width: `${ach.unlocked ? 100 : pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
