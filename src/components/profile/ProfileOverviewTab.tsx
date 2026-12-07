import React, { useState } from 'react';
import {
  Copy,
  Check,
  ShieldCheck,
  Trophy,
  Clock,
  Zap,
  Gauge,
  Award,
  Coins,
  Calendar,
  Rocket,
  ArrowUpRight,
  UserCheck,
} from 'lucide-react';
import { PlayerProgression } from '../../types';
import { AuthUserPublic } from '../../services/authClient';
import { getLevelProgress } from '../../game/progression';
import { getShipDefinition } from '../../game/shipCatalog';
import { GarageSaveData } from '../../game/garagePersistence';
import {
  AvatarBadge,
  formatDateShort,
  formatPlayTime,
  formatRaceTime,
} from './profileHelpers';

interface ProfileOverviewTabProps {
  user: AuthUserPublic | null;
  progression: PlayerProgression;
  garageData: GarageSaveData;
  onNavigateTab: (tab: 'STATS' | 'SHIPS' | 'ACHIEVEMENTS' | 'HISTORY' | 'FRIENDS' | 'SETTINGS') => void;
}

export const ProfileOverviewTab: React.FC<ProfileOverviewTabProps> = ({
  user,
  progression,
  garageData,
  onNavigateTab,
}) => {
  const [copiedId, setCopiedId] = useState(false);

  const playerUid = user?.playerUid || 'GUEST-TEMP';
  const username = user?.username || progression.playerName;
  const isGuest = user?.isGuest ?? true;
  const lvlInfo = getLevelProgress(progression.level, progression.xp);

  const played = progression.stats.racesCompleted || 0;
  const won = progression.stats.racesWon || 0;
  const lost = progression.stats.matchesLost || 0;
  const winRate = played > 0 ? Math.round((won / played) * 100) : 0;

  const activeShipId = garageData.equippedShipId || progression.selectedShipId;
  const shipDef = getShipDefinition(activeShipId);
  const shipUpgradeTotal =
    (garageData.upgrades.engine || 0) +
    (garageData.upgrades.handling || 0) +
    (garageData.upgrades.boost || 0) +
    (garageData.upgrades.chassis || 0);
  const shipLevel = 1 + shipUpgradeTotal;

  const unlockedAchs = progression.achievements.filter(a => a.unlocked);

  const handleCopyUid = () => {
    if (!user?.playerUid) return;
    navigator.clipboard?.writeText(user.playerUid).catch(() => {});
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Player Identity Hero Card */}
      <div className="vr-glass-card rounded-2xl p-5 border border-cyan-500/25 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-56 h-56 rounded-full bg-cyan-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-16 w-48 h-48 rounded-full bg-purple-500/15 blur-3xl"
        />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <AvatarBadge
              avatarUrl={user?.avatarUrl}
              username={username}
              size="xl"
              isOnline={user?.isOnline ?? true}
              showOnlineDot={user?.showOnlineStatus ?? true}
            />

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl sm:text-2xl font-ui font-black text-white tracking-tight truncate">
                  {username}
                </h3>
                {user?.isVerified ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[10px] font-mono font-bold uppercase">
                    <ShieldCheck className="w-3 h-3" /> Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[10px] font-mono font-bold uppercase">
                    Guest Session
                  </span>
                )}
              </div>

              {/* Player ID & Status metadata line */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-slate-300">
                <button
                  type="button"
                  onClick={handleCopyUid}
                  className="inline-flex items-center gap-1.5 text-cyan-300 hover:text-cyan-200 cursor-pointer"
                  title="Copy unique Player ID"
                >
                  <span>ID: {playerUid}</span>
                  {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3 h-3 opacity-80" />}
                </button>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  Joined {formatDateShort(user?.createdAt)}
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className={user?.isOnline ? 'text-emerald-300' : 'text-slate-400'}>
                  {user?.showOnlineStatus === false ? 'Status Hidden' : user?.isOnline ? 'Online' : 'Offline'}
                </span>
              </div>

              <p className="text-xs text-slate-300/90 max-w-xl leading-relaxed">
                {user?.bio?.trim()
                  ? user.bio
                  : isGuest
                    ? 'Temporary guest profile. Register a permanent account in Settings to save your progress.'
                    : 'No pilot bio set yet. Customize your callsign bio and visibility in Account Settings.'}
              </p>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
            <div className="text-left sm:text-right">
              <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                Credits Balance
              </div>
              <div className="text-lg sm:text-xl font-ui font-black text-amber-300 tabular-nums flex items-center sm:justify-end gap-1.5">
                <Coins className="w-4 h-4 text-amber-400" />
                <span>{progression.credits.toLocaleString()} CR</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('SETTINGS')}
              className="vr-glass-tile rounded-xl min-h-[36px] px-3.5 py-1.5 text-xs font-sans font-semibold text-cyan-200 hover:text-white cursor-pointer whitespace-nowrap"
            >
              Edit Profile
            </button>
          </div>
        </div>

        {/* XP Progress Bar */}
        <div className="relative mt-5 pt-4 border-t border-white/10">
          <div className="flex items-center justify-between text-xs font-mono mb-2 tabular-nums">
            <span className="text-white font-bold">
              Level {lvlInfo.level}
            </span>
            <span className="text-cyan-300">
              {lvlInfo.currentXp.toLocaleString()} / {lvlInfo.requiredXp.toLocaleString()} XP ({lvlInfo.percent}%)
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[#030712] border border-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-purple-500 transition-all duration-500"
              style={{ width: `${lvlInfo.percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Key Career Telemetry Grid (strictly real saved data) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
        <div className="vr-glass-tile rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 mb-1">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>Matches Won</span>
          </div>
          <div className="text-xl font-ui font-black text-white">
            {won} <span className="text-xs font-mono text-slate-400">/ {played}</span>
          </div>
          <div className="text-[11px] font-mono text-slate-400 mt-0.5">
            Win Rate: <span className="text-cyan-300">{winRate}%</span> · Lost: {lost}
          </div>
        </div>

        <div className="vr-glass-tile rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 mb-1">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span>Total Playtime</span>
          </div>
          <div className="text-xl font-ui font-black text-white">
            {formatPlayTime(progression.stats.playTimeSeconds)}
          </div>
          <div className="text-[11px] font-mono text-slate-400 mt-0.5">
            Drift: {Math.round(progression.stats.totalDriftSeconds || 0)}s
          </div>
        </div>

        <div className="vr-glass-tile rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 mb-1">
            <Zap className="w-3.5 h-3.5 text-purple-400" />
            <span>Highest Score</span>
          </div>
          <div className="text-xl font-ui font-black text-white">
            {(progression.stats.highestScore || 0).toLocaleString()}
          </div>
          <div className="text-[11px] font-mono text-slate-400 mt-0.5">
            Top Speed: {progression.stats.topSpeedReached || 0} km/h
          </div>
        </div>

        <div className="vr-glass-tile rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 mb-1">
            <Gauge className="w-3.5 h-3.5 text-emerald-400" />
            <span>Best Race Time</span>
          </div>
          <div className="text-xl font-ui font-black text-emerald-300">
            {formatRaceTime(progression.stats.bestRaceTimeMs)}
          </div>
          <div className="text-[11px] font-mono text-slate-400 mt-0.5">
            Eliminations: {progression.stats.eliminations || 0}
          </div>
        </div>
      </div>

      {/* Active Spaceship & Achievements Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Equipped Ship Card */}
        <div className="vr-glass-tile rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-300">
                Active Spacecraft · Tier {shipLevel}
              </div>
              <div className="text-lg font-ui font-black text-white mt-0.5">
                {shipDef.name}
              </div>
              <div className="text-xs font-mono text-slate-400">
                {shipDef.class} · {garageData.ownedShipIds.length} Owned
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('SHIPS')}
              className="vr-glass-tile rounded-xl min-h-[34px] px-3 py-1 text-xs font-sans font-semibold text-cyan-200 hover:text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Rocket className="w-3.5 h-3.5 text-cyan-300" />
              <span>3D Hangar</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs font-mono tabular-nums pt-2 border-t border-white/10">
            <div>
              <div className="text-slate-400 text-[10px]">SPEED</div>
              <div className="text-cyan-300 font-bold">
                {shipDef.baseStats.maxSpeed + (garageData.upgrades.engine || 0) * 12} km/h
              </div>
            </div>
            <div>
              <div className="text-slate-400 text-[10px]">AGILITY</div>
              <div className="text-emerald-300 font-bold">
                {shipDef.baseStats.handling + (garageData.upgrades.handling || 0) * 5}
              </div>
            </div>
            <div>
              <div className="text-slate-400 text-[10px]">BOOST</div>
              <div className="text-amber-300 font-bold">
                {shipDef.baseStats.boost + (garageData.upgrades.boost || 0) * 8}
              </div>
            </div>
          </div>
        </div>

        {/* Achievements Preview */}
        <div className="vr-glass-tile rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-purple-300">
                Achievements Progress
              </div>
              <div className="text-lg font-ui font-black text-white mt-0.5 tabular-nums">
                {unlockedAchs.length} / {progression.achievements.length} Unlocked
              </div>
              <div className="text-xs font-mono text-slate-400">
                {progression.achievements.length > 0
                  ? Math.round((unlockedAchs.length / progression.achievements.length) * 100)
                  : 0}% Career Completion
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('ACHIEVEMENTS')}
              className="vr-glass-tile rounded-xl min-h-[34px] px-3 py-1 text-xs font-sans font-semibold text-purple-200 hover:text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Award className="w-3.5 h-3.5 text-purple-300" />
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {unlockedAchs.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
              {unlockedAchs.slice(0, 3).map(a => (
                <div
                  key={a.id}
                  className="px-2.5 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-400/30 text-xs font-sans text-cyan-200 flex items-center gap-1.5"
                >
                  <UserCheck className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                  <span className="truncate max-w-[150px]">{a.title}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs font-mono text-slate-400 pt-2 border-t border-white/10">
              Complete races, Convoy Guardian, or Black Hole sorties to unlock achievements.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
