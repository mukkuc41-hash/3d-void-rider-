/**
 * VOID-RIDER 3D — UPGRADED POST-MATCH ANALYTICS & REPLAY MODAL
 */
import React from 'react';
import { Trophy, RotateCcw, Home, Film } from 'lucide-react';
import { JuggernautMatchStats } from '../../game/juggernaut/juggernautTypes';
import { loadJuggernautProfile } from '../../game/juggernaut/juggernautProgression';

interface JuggernautVictoryModalProps {
  stats: JuggernautMatchStats;
  onReplay: () => void;
  onMenu: () => void;
  onWatchReplay?: (replayId: string) => void;
}

export const JuggernautVictoryModal: React.FC<JuggernautVictoryModalProps> = ({
  stats,
  onReplay,
  onMenu,
  onWatchReplay,
}) => {
  const profile = loadJuggernautProfile();
  const hasSavedReplay = Boolean(
    stats.replayId && profile.savedReplays.some((r) => r.id === stats.replayId)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#020612]/90 p-3 sm:p-6">
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-sky-400/30 bg-[#081226] text-white shadow-2xl">
        <div
          className={`border-b px-6 py-5 text-center ${
            stats.victory
              ? 'border-emerald-400/30 bg-gradient-to-b from-emerald-500/20 to-transparent'
              : 'border-red-400/30 bg-gradient-to-b from-red-500/20 to-transparent'
          }`}
        >
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-black/30">
            <Trophy className={`h-6 w-6 ${stats.victory ? 'text-amber-300' : 'text-red-400'}`} />
          </div>
          <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-sky-300">
            {stats.variantId || stats.mode} · {stats.arenaId || 'ARENA'}
          </div>
          <h2 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
            {stats.victory ? 'VICTORY ACHIEVED' : 'MISSION DEFEAT'}
          </h2>
          <p className="mt-1 text-xs text-slate-300">{stats.reason}</p>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <div className="grid grid-cols-2 gap-2.5 text-center sm:grid-cols-4">
            {[
              ['Damage Dealt', stats.totalDamageDealt.toLocaleString(), 'text-sky-300'],
              ['Damage Taken', stats.totalDamageTaken.toLocaleString(), 'text-orange-300'],
              ['Eliminations', `${stats.shipsEliminated}`, 'text-emerald-300'],
              ['Accuracy', `${stats.accuracyPercent}%`, 'text-cyan-300'],
              ['Component Hits', `${stats.componentHits ?? 0}`, 'text-amber-300'],
              ['Transforms', `${stats.transformationsUsed ?? 0}`, 'text-purple-300'],
              ['Match Time', `${stats.matchTimeSeconds}s`, 'text-white'],
              ['Lives Left', `${stats.remainingLives ?? 0}`, 'text-emerald-300'],
            ].map(([lbl, val, cls]) => (
              <div key={lbl} className="rounded-xl border border-slate-800 bg-[#0b1730] p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">{lbl}</div>
                <div className={`mt-0.5 text-base font-black ${cls}`}>{val}</div>
              </div>
            ))}
          </div>

          {stats.factionSummary && stats.factionSummary.length > 0 && (
            <div className="rounded-2xl border border-slate-800 bg-[#060f22] p-3 text-xs">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Faction Breakdown
              </div>
              <div className="space-y-1">
                {stats.factionSummary.map((f) => (
                  <div key={f.faction} className="flex items-center justify-between rounded bg-[#0b1730] px-2.5 py-1.5">
                    <span className="font-bold text-white">{f.faction}</span>
                    <span className="text-slate-300">
                      Kills {f.kills} · DMG {f.damage.toLocaleString()} · Alive {f.alive}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-400/20 bg-[#0b1730] px-4 py-3 text-xs">
            <span className="font-bold text-amber-300">+{stats.creditsEarned} CR</span>
            <span className="font-bold text-sky-300">+{stats.xpEarned} XP</span>
            {stats.ranked && (
              <span className={`font-black ${(stats.eloDelta ?? 0) >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
                {(stats.eloDelta ?? 0) >= 0 ? `+${stats.eloDelta}` : stats.eloDelta} MMR ({stats.newElo})
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={onReplay}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-500 py-2.5 text-xs font-black uppercase tracking-wider text-slate-950 hover:brightness-110"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Play Again
            </button>
            {hasSavedReplay && stats.replayId && onWatchReplay && (
              <button
                onClick={() => onWatchReplay(stats.replayId!)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-purple-400/45 bg-purple-500/20 px-4 py-2.5 text-xs font-bold text-purple-200"
              >
                <Film className="h-3.5 w-3.5" /> Replay
              </button>
            )}
            <button
              onClick={onMenu}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-200 hover:text-white"
            >
              <Home className="h-3.5 w-3.5" /> Main Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
