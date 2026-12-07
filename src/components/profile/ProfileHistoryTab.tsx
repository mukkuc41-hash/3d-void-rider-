import React from 'react';
import { History, Trophy, XCircle, Flag, Coins, Sparkles, Clock } from 'lucide-react';
import { MatchHistoryEntry } from '../../types';
import {
  formatModeLabel,
  formatTrackLabel,
  resolveShipName,
  formatPlayTime,
  formatRaceTime,
  formatDateShort,
} from './profileHelpers';

interface ProfileHistoryTabProps {
  matchHistory: MatchHistoryEntry[];
}

export const ProfileHistoryTab: React.FC<ProfileHistoryTabProps> = ({ matchHistory }) => {
  if (!matchHistory || matchHistory.length === 0) {
    return (
      <div className="vr-glass-card rounded-2xl p-8 text-center space-y-3 border border-white/10">
        <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-400/30 flex items-center justify-center text-cyan-300 mx-auto">
          <History className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-ui font-bold text-white">No Match History Recorded</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
          Your completed races, Black Hole sorties, Convoy Guardian missions, and Juggernaut battles will appear here chronologically with real telemetry.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-ui font-bold uppercase tracking-wider text-white flex items-center gap-2">
          <History className="w-4 h-4 text-cyan-300" />
          <span>Recent Matches ({matchHistory.length})</span>
        </h3>
        <span className="text-xs font-mono text-slate-400">Most recent first</span>
      </div>

      <div className="space-y-2.5">
        {matchHistory.map(entry => {
          const isWin = entry.result === 'WIN';
          const isLoss = entry.result === 'LOSS';

          return (
            <div
              key={entry.id}
              className="vr-glass-tile rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 tabular-nums"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                    isWin
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                      : isLoss
                        ? 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                        : 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300'
                  }`}
                >
                  {isWin ? (
                    <Trophy className="w-4 h-4" />
                  ) : isLoss ? (
                    <XCircle className="w-4 h-4" />
                  ) : (
                    <Flag className="w-4 h-4" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-ui font-bold text-white truncate">
                      {formatModeLabel(entry.mode)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${
                        isWin
                          ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                          : isLoss
                            ? 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                            : 'bg-sky-500/15 border-sky-400/40 text-sky-300'
                      }`}
                    >
                      {entry.result}
                      {entry.rank ? ` #${entry.rank}/${entry.totalRacers}` : ''}
                    </span>
                  </div>

                  <div className="text-xs font-mono text-slate-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-slate-300">{resolveShipName(entry.shipId)}</span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span>{formatTrackLabel(entry.trackId)}</span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span>{formatDateShort(entry.timestamp)}</span>
                  </div>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10 text-xs font-mono">
                <div className="flex items-center gap-3">
                  {entry.finishTimeMs ? (
                    <span className="text-cyan-300 font-bold">
                      {formatRaceTime(entry.finishTimeMs)}
                    </span>
                  ) : (
                    <span className="text-slate-300 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {formatPlayTime(entry.durationSec)}
                    </span>
                  )}
                  <span className="text-white font-bold">
                    {entry.score.toLocaleString()} PTS
                  </span>
                </div>

                <div className="flex items-center gap-2.5 text-[11px]">
                  {entry.creditsEarned > 0 && (
                    <span className="text-amber-300 inline-flex items-center gap-1">
                      <Coins className="w-3 h-3" />+{entry.creditsEarned} CR
                    </span>
                  )}
                  {entry.xpEarned > 0 && (
                    <span className="text-purple-300 inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />+{entry.xpEarned} XP
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
