import React, { useState } from 'react';
import {
  Trophy,
  Crosshair,
  Gauge,
  Clock,
  ShieldCheck,
  ShieldAlert,
  Flame,
  Coins,
  Layers,
} from 'lucide-react';
import { PlayerProgression } from '../../types';
import { getLevelProgress } from '../../game/progression';
import {
  ALL_GAME_MODES_CATALOG,
  formatPlayTime,
  formatRaceTime,
  formatDateShort,
} from './profileHelpers';

interface ProfileStatsTabProps {
  progression: PlayerProgression;
}

export const ProfileStatsTab: React.FC<ProfileStatsTabProps> = ({ progression }) => {
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const stats = progression.stats;
  const lvlInfo = getLevelProgress(progression.level, progression.xp);
  const played = stats.racesCompleted || 0;
  const won = stats.racesWon || 0;
  const lost = stats.matchesLost || 0;
  const winRate = played > 0 ? Math.round((won / played) * 100) : 0;
  const modeStats = progression.modeStats || {};

  const filteredModes = ALL_GAME_MODES_CATALOG.filter(
    m => categoryFilter === 'ALL' || m.category === categoryFilter
  );

  return (
    <div className="space-y-6 tabular-nums">
      {/* Progression & Racing Metrics */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-ui font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-cyan-300" />
            <span>Career Progression &amp; Racing</span>
          </h3>
          <span className="text-xs font-mono text-slate-400">
            Level {lvlInfo.level} · {lvlInfo.currentXp}/{lvlInfo.requiredXp} XP
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          <StatTile icon={<Coins className="w-4 h-4 text-amber-400" />} label="Total Credits" value={`${progression.credits.toLocaleString()} CR`} />
          <StatTile icon={<Layers className="w-4 h-4 text-cyan-400" />} label="Matches Played" value={String(played)} />
          <StatTile icon={<Trophy className="w-4 h-4 text-emerald-400" />} label="Matches Won" value={String(won)} />
          <StatTile icon={<ShieldAlert className="w-4 h-4 text-rose-400" />} label="Matches Lost" value={String(lost)} />
          <StatTile icon={<Gauge className="w-4 h-4 text-sky-400" />} label="Win Rate" value={`${winRate}%`} />
          <StatTile icon={<Clock className="w-4 h-4 text-purple-400" />} label="Total Playtime" value={formatPlayTime(stats.playTimeSeconds)} />
          <StatTile icon={<Flame className="w-4 h-4 text-amber-300" />} label="Highest Score" value={(stats.highestScore || 0).toLocaleString()} />
          <StatTile icon={<Gauge className="w-4 h-4 text-emerald-300" />} label="Best Race Time" value={formatRaceTime(stats.bestRaceTimeMs)} />
        </div>
      </section>

      {/* Combat & Tactical Telemetry */}
      <section className="space-y-3">
        <h3 className="text-sm font-ui font-bold uppercase tracking-wider text-white flex items-center gap-2">
          <Crosshair className="w-4 h-4 text-purple-300" />
          <span>Combat &amp; Tactical Telemetry</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          <StatTile icon={<Crosshair className="w-4 h-4 text-rose-400" />} label="Eliminations" value={String(stats.eliminations || 0)} />
          <StatTile icon={<Flame className="w-4 h-4 text-orange-400" />} label="Damage Dealt" value={(stats.damageDealt || 0).toLocaleString()} />
          <StatTile icon={<ShieldCheck className="w-4 h-4 text-teal-400" />} label="Convoys Saved" value={String(stats.convoysSaved || 0)} />
          <StatTile icon={<ShieldAlert className="w-4 h-4 text-purple-400" />} label="Juggernaut Victories" value={String(stats.juggernautsDefeated || 0)} />
          <StatTile icon={<Gauge className="w-4 h-4 text-cyan-300" />} label="Peak Speed" value={`${stats.topSpeedReached || 0} km/h`} />
          <StatTile icon={<Flame className="w-4 h-4 text-sky-300" />} label="Asteroids Destroyed" value={String(stats.asteroidsDestroyed || 0)} />
          <StatTile icon={<Trophy className="w-4 h-4 text-amber-300" />} label="Max Shatter Combo" value={`${stats.maxAsteroidCombo || 0}x`} />
          <StatTile icon={<Clock className="w-4 h-4 text-indigo-300" />} label="Total Drift Time" value={`${Math.round(stats.totalDriftSeconds || 0)}s`} />
        </div>
      </section>

      {/* All 21 Game Modes Breakdown */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-sm font-ui font-bold uppercase tracking-wider text-white">
            All 21 Game Modes &amp; Arena Telemetry
          </h3>
          <div className="flex flex-wrap gap-1">
            {['ALL', 'SINGULARITY', 'CIRCUIT', 'SURVIVAL', 'ANOMALY', 'SPECIAL'].map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 font-bold'
                    : 'bg-white/[0.04] border border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {filteredModes.map(mode => {
            const rec = modeStats[mode.id];
            const mPlayed = rec?.played || 0;
            const mWon = rec?.won || 0;
            const mWinRate = mPlayed > 0 ? Math.round((mWon / mPlayed) * 100) : 0;

            return (
              <div
                key={mode.id}
                className="vr-glass-tile rounded-xl p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-cyan-300 font-bold">
                      #{mode.num}
                    </span>
                    <span className="text-xs sm:text-sm font-ui font-bold text-white truncate">
                      {mode.title}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                    {mPlayed > 0 ? (
                      <>
                        Best Score: <span className="text-slate-200">{rec.bestScore.toLocaleString()}</span> · Best Time:{' '}
                        <span className="text-emerald-300">{formatRaceTime(rec.bestTimeMs)}</span>
                      </>
                    ) : (
                      <span>No sorties recorded yet</span>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-xs font-mono font-bold text-white">
                    {mWon}W / {mPlayed}P
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    {mPlayed > 0 ? `${mWinRate}% WR · ${formatDateShort(rec.lastPlayedAt)}` : '—'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

const StatTile: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({
  icon,
  label,
  value,
}) => (
  <div className="vr-glass-tile rounded-xl p-3.5">
    <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 mb-1">
      {icon}
      <span className="truncate">{label}</span>
    </div>
    <div className="text-base sm:text-lg font-ui font-black text-white truncate">
      {value}
    </div>
  </div>
);
