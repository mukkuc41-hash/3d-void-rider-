import React, { useEffect, useState } from 'react';
import {
  User,
  BarChart3,
  Rocket,
  Award,
  History,
  Users,
  Settings,
  X,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { CameraMode, GraphicsQuality, PlayerProgression } from '../types';
import { AuthUserPublic, UserProfileBundle } from '../services/authClient';
import { garagePersistence, GarageSaveData } from '../game/garagePersistence';
import { getLevelProgress } from '../game/progression';
import { sound } from '../game/audio';
import { AvatarBadge } from './profile/profileHelpers';
import { ProfileOverviewTab } from './profile/ProfileOverviewTab';
import { ProfileStatsTab } from './profile/ProfileStatsTab';
import { ProfileShipsTab } from './profile/ProfileShipsTab';
import { ProfileAchievementsTab } from './profile/ProfileAchievementsTab';
import { ProfileHistoryTab } from './profile/ProfileHistoryTab';
import { ProfileFriendsTab } from './profile/ProfileFriendsTab';
import { ProfileSettingsTab } from './profile/ProfileSettingsTab';

export type ProfileTabId =
  | 'OVERVIEW'
  | 'STATS'
  | 'SHIPS'
  | 'ACHIEVEMENTS'
  | 'HISTORY'
  | 'FRIENDS'
  | 'SETTINGS';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: AuthUserPublic | null;
  progression: PlayerProgression;
  initialTab?: ProfileTabId;
  onEquipShip: (shipId: string) => void;
  onOpenGarage: () => void;
  onUserIdentityUpdated: (user: AuthUserPublic, profileData?: UserProfileBundle) => void;
  onLoggedOut: () => void;
  onOpenSecurityVault?: () => void;
  cameraMode: CameraMode;
  onSelectCameraMode: (mode: CameraMode) => void;
  cameraShakeEnabled: boolean;
  onToggleCameraShake: (enabled: boolean) => void;
  graphicsQuality: GraphicsQuality;
  onSelectGraphicsQuality: (quality: GraphicsQuality) => void;
  onAudioSettingsChange: (audio: { sfxVolume: number; musicVolume: number; isMuted: boolean }) => void;
}

const TABS: { id: ProfileTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'OVERVIEW', label: 'Overview', icon: User },
  { id: 'STATS', label: 'Statistics', icon: BarChart3 },
  { id: 'SHIPS', label: 'My Spaceships', icon: Rocket },
  { id: 'ACHIEVEMENTS', label: 'Achievements', icon: Award },
  { id: 'HISTORY', label: 'Match History', icon: History },
  { id: 'FRIENDS', label: 'Friends', icon: Users },
  { id: 'SETTINGS', label: 'Account Settings', icon: Settings },
];

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  user,
  progression,
  initialTab = 'OVERVIEW',
  onEquipShip,
  onOpenGarage,
  onUserIdentityUpdated,
  onLoggedOut,
  onOpenSecurityVault,
  cameraMode,
  onSelectCameraMode,
  cameraShakeEnabled,
  onToggleCameraShake,
  graphicsQuality,
  onSelectGraphicsQuality,
  onAudioSettingsChange,
}) => {
  const [activeTab, setActiveTab] = useState<ProfileTabId>(initialTab);
  const [garageData, setGarageData] = useState<GarageSaveData>(() => garagePersistence.getData());

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setGarageData({ ...garagePersistence.getData() });
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    return garagePersistence.subscribe(() => {
      setGarageData({ ...garagePersistence.getData() });
    });
  }, []);

  if (!isOpen) return null;

  const isGuest = user?.isGuest ?? true;
  const lvlInfo = getLevelProgress(progression.level, progression.xp);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-[#02050e]/88 backdrop-blur-xl animate-fadeIn select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Pilot Profile Dashboard"
    >
      <div className="vr-glass-card w-full max-w-6xl h-[92dvh] max-h-[820px] rounded-3xl border border-cyan-500/30 shadow-[0_24px_80px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#050a19]/90 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <AvatarBadge
              avatarUrl={user?.avatarUrl}
              username={user?.username || progression.playerName}
              size="sm"
              isOnline={user?.isOnline ?? true}
              showOnlineDot={user?.showOnlineStatus ?? true}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-ui font-black uppercase tracking-wider text-white truncate">
                  Pilot Profile
                </h2>
                <span className="hidden sm:inline text-xs font-mono text-cyan-300">
                  {user?.playerUid || 'GUEST-TEMP'}
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-400 truncate">
                {user?.username || progression.playerName} · Level {lvlInfo.level} · {progression.credits.toLocaleString()} CR
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenSecurityVault && (
              <button
                type="button"
                onClick={() => {
                  sound.playMenuClick();
                  onOpenSecurityVault();
                }}
                className="hidden sm:flex vr-glass-tile rounded-xl min-h-[38px] px-3 py-1.5 text-xs font-sans font-semibold text-emerald-200 hover:text-white items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-300" />
                <span>256-Key Security</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                sound.playMenuClick();
                onClose();
              }}
              className="vr-glass-tile rounded-xl min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
              aria-label="Close Pilot Profile"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
        </header>

        {/* Guest Non-Persistence Banner */}
        {isGuest && (
          <div className="px-4 sm:px-6 py-2.5 bg-amber-500/12 border-b border-amber-400/30 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex items-center gap-2 text-amber-200">
              <AlertCircle className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                Guest mode progress is temporary and is not saved permanently. Register or log in to keep your stats, ships, and achievements.
              </span>
            </div>
            {onOpenSecurityVault && (
              <button
                type="button"
                onClick={() => {
                  sound.playMenuClick();
                  onOpenSecurityVault();
                }}
                className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#030712] font-ui font-bold text-[11px] uppercase tracking-wider cursor-pointer whitespace-nowrap"
              >
                Register Account
              </button>
            )}
          </div>
        )}

        {/* Mobile Tab Strip */}
        <nav
          aria-label="Profile Sections"
          className="flex md:hidden items-center gap-1.5 px-3 py-2.5 border-b border-white/10 bg-[#040816]/90 overflow-x-auto vr-scroll shrink-0"
        >
          {TABS.map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  sound.playMenuClick();
                  setActiveTab(tab.id);
                }}
                className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-sans font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                  active
                    ? 'bg-cyan-500/20 border border-cyan-400/50 text-white'
                    : 'bg-white/[0.04] border border-white/10 text-slate-400'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-cyan-300' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Body Layout: Desktop Sidebar + Scrollable Content */}
        <div className="flex-1 min-h-0 flex">
          <aside className="hidden md:flex w-60 shrink-0 flex-col justify-between p-4 border-r border-white/10 bg-[#040917]/80">
            <nav aria-label="Profile Navigation" className="space-y-1.5">
              {TABS.map(tab => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      sound.playMenuClick();
                      setActiveTab(tab.id);
                    }}
                    className={`w-full min-h-[42px] px-3.5 py-2.5 rounded-xl text-xs font-sans font-semibold flex items-center gap-3 text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-cyan-500/25 to-purple-500/15 border border-cyan-400/45 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-300' : 'text-slate-400'}`} />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Bottom Level Widget + Studio Signature */}
            <div className="space-y-3 pt-4 border-t border-white/10">
              <div className="vr-glass-tile rounded-xl p-3 space-y-1.5 tabular-nums">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-white font-bold">Level {lvlInfo.level}</span>
                  <span className="text-cyan-300">{lvlInfo.percent}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#030712] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-purple-500"
                    style={{ width: `${lvlInfo.percent}%` }}
                  />
                </div>
                <div className="text-[10px] font-mono text-slate-400">
                  {lvlInfo.currentXp.toLocaleString()} / {lvlInfo.requiredXp.toLocaleString()} XP
                </div>
              </div>

              <div className="text-[10px] font-mono text-slate-400 px-1 flex items-center justify-between">
                <span className="text-amber-300 font-semibold">OWNER: ADITYA</span>
                <span>INDIA</span>
              </div>
            </div>
          </aside>

          {/* Main Tab Content */}
          <main className="flex-1 min-w-0 overflow-y-auto vr-scroll p-4 sm:p-6">
            {activeTab === 'OVERVIEW' && (
              <ProfileOverviewTab
                user={user}
                progression={progression}
                garageData={garageData}
                onNavigateTab={tab => setActiveTab(tab)}
              />
            )}

            {activeTab === 'STATS' && <ProfileStatsTab progression={progression} />}

            {activeTab === 'SHIPS' && (
              <ProfileShipsTab
                garageData={garageData}
                onEquipShip={onEquipShip}
                onOpenGarage={() => {
                  onClose();
                  onOpenGarage();
                }}
              />
            )}

            {activeTab === 'ACHIEVEMENTS' && (
              <ProfileAchievementsTab achievements={progression.achievements} />
            )}

            {activeTab === 'HISTORY' && (
              <ProfileHistoryTab matchHistory={progression.matchHistory || []} />
            )}

            {activeTab === 'FRIENDS' && (
              <ProfileFriendsTab
                user={user}
                onOpenSecurityVault={onOpenSecurityVault}
              />
            )}

            {activeTab === 'SETTINGS' && (
              <ProfileSettingsTab
                user={user}
                onUserIdentityUpdated={onUserIdentityUpdated}
                onLoggedOut={onLoggedOut}
                onOpenSecurityVault={onOpenSecurityVault}
                cameraMode={cameraMode}
                onSelectCameraMode={onSelectCameraMode}
                cameraShakeEnabled={cameraShakeEnabled}
                onToggleCameraShake={onToggleCameraShake}
                graphicsQuality={graphicsQuality}
                onSelectGraphicsQuality={onSelectGraphicsQuality}
                onAudioSettingsChange={onAudioSettingsChange}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
