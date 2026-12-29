import React, { useState } from 'react';
import {
  RotateCcw,
  Home,
  Skull,
  BarChart3,
  HeartCrack,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Clock,
  Route,
  Gauge,
  Trophy,
  Crosshair,
  Award,
  AlertTriangle,
} from 'lucide-react';
import { LosingMenuStats, RunStats } from '../types';

interface GameOverModalProps {
  stats: RunStats | null;
  losingStats?: LosingMenuStats | null;
  onRestart: () => void;
  onReturnToLobby: () => void;
}

function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  stats,
  losingStats,
  onRestart,
  onReturnToLobby,
}) => {
  const [showDetailedStats, setShowDetailedStats] = useState(false);

  if (!stats && !losingStats) return null;

  const experienceName = losingStats?.experienceName || stats?.experienceName || 'Void-Rider 3D';
  const submodeName = losingStats?.submodeName || stats?.submodeName;
  const difficulty = losingStats?.difficulty || stats?.difficulty;
  const reason = losingStats?.reason || stats?.reason || 'ALL LIVES EXHAUSTED';
  const objectiveFailed = Boolean(losingStats?.objectiveFailed ?? stats?.objectiveFailed);

  const startingLives = losingStats?.startingLives ?? stats?.startingLives;
  const maxLives = losingStats?.maxLives ?? stats?.maxLives ?? startingLives;
  const livesConsumed = losingStats?.livesConsumed ?? stats?.livesConsumed ?? 0;
  const remainingLives = losingStats?.remainingLives ?? stats?.remainingLives ?? 0;

  const durationSec = losingStats?.sessionDurationSec ?? stats?.survivalTime ?? 0;
  const distance = losingStats?.distance ?? stats?.distance;
  const highestSpeed = losingStats?.highestSpeed ?? (stats?.topSpeed !== undefined ? Math.round(stats.topSpeed) : undefined);
  const finalScore = losingStats?.finalScore ?? stats?.finalScore;
  const finalRank = losingStats?.finalRank ?? stats?.finalRank;
  const totalRacers = losingStats?.totalRacers ?? stats?.totalRacers;
  const progressPercent = losingStats?.progressPercent ?? stats?.progressPercent;
  const eliminations = losingStats?.eliminations;
  const damageDealt = losingStats?.damageDealt;
  const creditsEarned = losingStats?.creditsEarned ?? stats?.creditsCollected;
  const xpEarned = losingStats?.xpEarned;
  const obstaclesAvoided = losingStats?.obstaclesAvoided ?? stats?.obstaclesAvoided;
  const lossHistory = losingStats?.lossHistory ?? stats?.lossHistory ?? [];

  const headlineTitle = objectiveFailed ? 'Mission Failed' : 'Eliminated';
  const headlineSub = objectiveFailed
    ? 'Objective Lost — Pilot Vessel Survived'
    : 'All Configured Lives Consumed';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-5 overflow-y-auto">
      <div className="relative vr-panel-crimson vr-cut-lg w-full max-w-lg max-h-[92dvh] overflow-y-auto vr-scroll p-5 sm:p-6 shadow-[0_0_50px_rgba(244,63,94,0.28)] border border-rose-500/60 my-auto">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-8 h-[2px] bg-gradient-to-r from-transparent via-rose-400 to-transparent"
        />

        {/* Header */}
        <div className="flex flex-col items-center text-center mb-4">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-rose-500/15 border border-rose-400/60 flex items-center justify-center mb-2.5 shadow-[0_0_24px_rgba(244,63,94,0.35)]">
            {objectiveFailed ? (
              <ShieldAlert className="w-7 h-7 text-amber-300" />
            ) : (
              <Skull className="w-7 h-7 text-rose-400" />
            )}
          </div>

          <div className="text-[10px] font-mono font-bold tracking-[0.22em] uppercase text-rose-300 mb-0.5">
            {headlineSub}
          </div>
          <h2 className="text-2xl sm:text-3xl font-ui font-black text-white uppercase tracking-wider">
            {headlineTitle}
          </h2>
          <p className="text-xs font-mono text-rose-200/90 mt-1.5 px-3 py-1 bg-rose-950/50 border border-rose-500/30 vr-cut-sm max-w-full">
            {reason}
          </p>
        </div>

        {/* Experience Identity & Life Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3 text-left">
          <div className="vr-panel vr-cut-sm p-2.5 col-span-2">
            <div className="text-[9px] font-mono uppercase tracking-wider text-slate-400">Experience</div>
            <div className="text-xs sm:text-sm font-ui font-bold text-white truncate">{experienceName}</div>
            {submodeName && (
              <div className="text-[10px] font-mono text-cyan-300 truncate">{submodeName}</div>
            )}
          </div>

          <div className="vr-panel vr-cut-sm p-2.5">
            <div className="text-[9px] font-mono uppercase tracking-wider text-slate-400">Difficulty</div>
            <div className="text-xs font-mono font-bold text-amber-300 uppercase">
              {difficulty || 'STANDARD'}
            </div>
          </div>

          <div className="vr-panel vr-cut-sm p-2.5">
            <div className="text-[9px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <HeartCrack className="w-3 h-3 text-rose-400" />
              Lives
            </div>
            <div className="text-xs font-mono font-bold text-rose-300 tabular-nums">
              {startingLives !== undefined ? `${remainingLives}/${maxLives ?? startingLives}` : '0/0'}
              <span className="block text-[9px] text-slate-400">
                Used: {livesConsumed}
              </span>
            </div>
          </div>
        </div>

        {/* Relevant Performance Metrics (ONLY shown when applicable to the experience) */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          {finalScore !== undefined && (
            <div className="vr-panel vr-cut-sm p-2.5 flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-cyan-400" />
                Score
              </span>
              <span className="text-sm sm:text-base font-mono font-black text-cyan-300 tabular-nums">
                {finalScore.toLocaleString()}
              </span>
            </div>
          )}

          <div className="vr-panel vr-cut-sm p-2.5 flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              Duration
            </span>
            <span className="text-sm sm:text-base font-mono font-black text-white tabular-nums">
              {formatDuration(durationSec)}
            </span>
          </div>

          {typeof distance === 'number' && distance > 0 && (
            <div className="vr-panel vr-cut-sm p-2.5 flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1.5">
                <Route className="w-3.5 h-3.5 text-teal-400" />
                Distance
              </span>
              <span className="text-sm sm:text-base font-mono font-black text-teal-300 tabular-nums">
                {distance >= 1000 ? `${(distance / 1000).toFixed(2)} km` : `${distance} m`}
              </span>
            </div>
          )}

          {typeof highestSpeed === 'number' && highestSpeed > 0 && (
            <div className="vr-panel vr-cut-sm p-2.5 flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-sky-400" />
                Top Speed
              </span>
              <span className="text-sm sm:text-base font-mono font-black text-sky-300 tabular-nums">
                {highestSpeed} km/h
              </span>
            </div>
          )}

          {typeof finalRank === 'number' && finalRank > 0 && (
            <div className="vr-panel vr-cut-sm p-2.5 flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                Position
              </span>
              <span className="text-sm sm:text-base font-mono font-black text-amber-300 tabular-nums">
                #{finalRank}{totalRacers ? ` / ${totalRacers}` : ''}
              </span>
            </div>
          )}

          {typeof progressPercent === 'number' && (
            <div className="vr-panel vr-cut-sm p-2.5 flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase text-slate-400">Progress</span>
              <span className="text-sm sm:text-base font-mono font-black text-fuchsia-300 tabular-nums">
                {progressPercent}%
              </span>
            </div>
          )}

          {typeof eliminations === 'number' && (
            <div className="vr-panel vr-cut-sm p-2.5 flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5 text-rose-400" />
                Eliminations
              </span>
              <span className="text-sm sm:text-base font-mono font-black text-rose-300 tabular-nums">
                {eliminations}
              </span>
            </div>
          )}

          {typeof damageDealt === 'number' && (
            <div className="vr-panel vr-cut-sm p-2.5 flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase text-slate-400">Damage Dealt</span>
              <span className="text-sm sm:text-base font-mono font-black text-orange-300 tabular-nums">
                {Math.round(damageDealt).toLocaleString()}
              </span>
            </div>
          )}
        </div>

        {/* Expandable Statistics Breakdown */}
        {showDetailedStats && (
          <div className="vr-panel vr-cut-sm p-3 mb-4 border border-cyan-500/30 space-y-2.5 animate-fadeIn">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300 flex items-center justify-between">
              <span>Session Telemetry Breakdown</span>
              <span className="text-slate-400">{experienceName}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[10px] font-mono">
              {startingLives !== undefined && (
                <div className="bg-slate-950/60 p-2 border border-white/10">
                  <span className="text-slate-400 block">Starting Lives</span>
                  <strong className="text-white tabular-nums">{startingLives}</strong>
                </div>
              )}
              <div className="bg-slate-950/60 p-2 border border-white/10">
                <span className="text-slate-400 block">Lives Consumed</span>
                <strong className="text-rose-300 tabular-nums">{livesConsumed}</strong>
              </div>
              {typeof creditsEarned === 'number' && (
                <div className="bg-slate-950/60 p-2 border border-white/10">
                  <span className="text-slate-400 block">Credits Earned</span>
                  <strong className="text-amber-300 tabular-nums">{creditsEarned.toLocaleString()} CR</strong>
                </div>
              )}
              {typeof xpEarned === 'number' && (
                <div className="bg-slate-950/60 p-2 border border-white/10">
                  <span className="text-slate-400 block">XP Gained</span>
                  <strong className="text-cyan-300 tabular-nums">+{xpEarned.toLocaleString()}</strong>
                </div>
              )}
              {typeof obstaclesAvoided === 'number' && obstaclesAvoided > 0 && (
                <div className="bg-slate-950/60 p-2 border border-white/10">
                  <span className="text-slate-400 block">Hazards Evaded</span>
                  <strong className="text-emerald-300 tabular-nums">{obstaclesAvoided}</strong>
                </div>
              )}
              <div className="bg-slate-950/60 p-2 border border-white/10">
                <span className="text-slate-400 block">Outcome Type</span>
                <strong className={objectiveFailed ? 'text-amber-300' : 'text-rose-300'}>
                  {objectiveFailed ? 'Objective Lost' : 'Eliminated'}
                </strong>
              </div>
            </div>

            {lossHistory.length > 0 && (
              <div className="space-y-1">
                <div className="text-[9px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 text-rose-400" />
                  Life-Loss Timeline ({lossHistory.length})
                </div>
                <div className="max-h-28 overflow-y-auto vr-scroll space-y-1 pr-1">
                  {lossHistory.map((ev, idx) => (
                    <div
                      key={ev.id || idx}
                      className="flex items-center justify-between gap-2 text-[9.5px] font-mono bg-rose-950/35 border border-rose-500/20 px-2 py-1"
                    >
                      <span className="text-rose-200 truncate">
                        #{idx + 1} · {ev.reason}
                      </span>
                      <span className="text-slate-300 shrink-0 tabular-nums">
                        {ev.livesRemaining} left
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={onRestart}
            className="flex-1 vr-cut-sm py-3 px-4 bg-gradient-to-r from-cyan-400 to-sky-500 text-[#020611] font-ui font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 hover:from-cyan-300 hover:to-sky-400 transition-all cursor-pointer active:scale-[0.98]"
          >
            <RotateCcw className="w-4 h-4" />
            Retry
          </button>

          <button
            type="button"
            onClick={() => setShowDetailedStats((prev) => !prev)}
            className="flex-1 vr-panel vr-cut-sm py-3 px-4 border border-cyan-400/40 text-cyan-200 hover:text-white hover:border-cyan-300 font-ui font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.98]"
          >
            <BarChart3 className="w-4 h-4" />
            <span>{showDetailedStats ? 'Hide Stats' : 'View Statistics'}</span>
            {showDetailedStats ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        <button
          type="button"
          onClick={onReturnToLobby}
          className="w-full mt-2 vr-panel vr-cut-sm py-2.5 px-4 border border-white/15 text-slate-200 hover:text-white hover:border-white/35 font-ui font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
        >
          <Home className="w-4 h-4" />
          Return to Main Menu
        </button>
      </div>
    </div>
  );
};
