import React, { useState } from 'react';
import {
  Play,
  Bot,
  Users,
  Wrench,
  Trophy,
  User,
  Settings,
  Zap,
  Globe,
  Timer,
  Radio,
  Medal,
  ChevronDown,
  ChevronUp,
  Sparkles,
  X,
  Crown,
  Palette,
  Film,
  Compass,
  Music,
  ShieldAlert,
  ShieldCheck,
  ArrowUpRight,
  Layers,
  Crosshair,
  Gauge,
  Waves,
} from 'lucide-react';
import { sound } from '../game/audio';
import { getShipConfig } from '../game/ships';
import { ShowcaseBento } from './ShowcaseBento';
import { AvatarBadge } from './profile/profileHelpers';

interface MainMenuProps {
  playerName: string;
  onUpdatePlayerName: (name: string) => void;
  onQuickMatch: () => void;
  onOpenCreateRoom: () => void;
  onOpenJoinRoom: () => void;
  onOpenMultiplayer?: () => void;
  onOpenAIRace: () => void;
  onOpenGameModes: () => void;
  onOpenGarage: () => void;
  onOpenMissions: () => void;
  onOpenLeaderboards: () => void;
  onOpenProfile: () => void;
  onOpenAccount?: () => void;
  accountIsGuest?: boolean;
  userAvatarUrl?: string;
  playerUid?: string;
  isOnline?: boolean;
  showOnlineStatus?: boolean;
  onOpenSettings: () => void;
  onOpenSpaceHub?: () => void;
  onOpenStory?: () => void;
  onOpenIntoUnknown?: () => void;
  onOpenChampionship?: () => void;
  onOpenTrackBuilder?: () => void;
  onOpenSkillTree?: () => void;
  onOpenReplay?: () => void;
  onOpenLivery?: () => void;
  onStartHyperspaceGauntlet?: () => void;
  onOpenSynthStudio?: () => void;
  onStartJuggernaut?: () => void;
  onOpenJuggernautCombat?: () => void;
  onOpenConvoyGuardian?: () => void;
  credits: number;
  playerLevel: number;
  xp?: number;
  ping: number;
  isConnected: boolean;
  currentShipId?: string;
  onStartGameMode?: (mode: 'TIME_TRIAL' | 'SURVIVAL') => void;
  onPlayNormalRace?: () => void;
}

type DeckTab = 'ops' | 'racing' | 'frontiers' | 'workshop';

export const MainMenu: React.FC<MainMenuProps> = ({
  playerName,
  onQuickMatch,
  onOpenCreateRoom,
  onOpenJoinRoom,
  onOpenMultiplayer,
  onOpenAIRace,
  onOpenGameModes,
  onOpenGarage,
  onOpenMissions,
  onOpenLeaderboards,
  onOpenProfile,
  onOpenAccount,
  accountIsGuest = false,
  userAvatarUrl,
  playerUid,
  isOnline = true,
  showOnlineStatus = true,
  onOpenSettings,
  onOpenSpaceHub,
  onOpenStory,
  onOpenIntoUnknown,
  onOpenChampionship,
  onOpenTrackBuilder,
  onOpenSkillTree,
  onOpenReplay,
  onOpenLivery,
  onStartHyperspaceGauntlet,
  onOpenSynthStudio,
  onStartJuggernaut,
  onOpenJuggernautCombat,
  onOpenConvoyGuardian,
  credits,
  playerLevel,
  xp = 0,
  currentShipId = 'vortex_nemesis',
  onStartGameMode,
  onPlayNormalRace,
}) => {
  const [activeTab, setActiveTab] = useState<DeckTab>('ops');
  const [showBriefing, setShowBriefing] = useState<boolean>(false);
  const [showMultiplayerModal, setShowMultiplayerModal] = useState<boolean>(false);

  const shipConfig = getShipConfig(currentShipId);
  const currentShipName = shipConfig?.name || 'Vortex Nemesis';
  const topSpeedStat = Math.min(100, Math.round(((shipConfig?.topSpeed || 320) / 480) * 100));
  const handlingStat = Math.min(100, Math.round(((shipConfig?.handling || 85) / 130) * 100));
  const boostStat = Math.min(100, Math.round(((shipConfig?.boostPower || 90) / 145) * 100));

  const triggerPlay = () => {
    sound.playMenuClick();
    if (onPlayNormalRace) {
      onPlayNormalRace();
    } else {
      onQuickMatch();
    }
  };

  const triggerMultiplayer = () => {
    sound.playMenuClick();
    if (onOpenMultiplayer) {
      onOpenMultiplayer();
    } else {
      setShowMultiplayerModal(true);
    }
  };

  const triggerJuggernaut = () => {
    sound.playMenuClick();
    if (onOpenJuggernautCombat) {
      onOpenJuggernautCombat();
    } else {
      onStartJuggernaut?.();
    }
  };

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between select-none overflow-y-auto vr-scroll pointer-events-none safe-pad">
      {/* Lush Atmospheric Depth Backdrop — Eliminates Wash-Out While Preserving Live 3D World */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(85% 60% at 15% 15%, rgba(56, 189, 248, 0.18) 0%, transparent 65%), radial-gradient(70% 55% at 88% 82%, rgba(99, 102, 241, 0.22) 0%, transparent 68%), linear-gradient(180deg, rgba(4, 7, 19, 0.84) 0%, rgba(6, 10, 26, 0.48) 38%, rgba(5, 8, 22, 0.64) 70%, rgba(4, 7, 18, 0.92) 100%)',
        }}
      />

      <div className="relative z-10 w-full max-w-[1400px] mx-auto min-h-full flex flex-col justify-between px-3.5 py-3.5 sm:px-6 sm:py-5 gap-4">
        {/* TOP HEADER */}
        <header className="w-full flex flex-col gap-2 pointer-events-auto shrink-0">
          <div className="w-full flex items-center justify-between gap-3">
            {/* Brand Signature */}
            <div className="flex items-center gap-4 min-w-0">
              <div className="flex items-center gap-2.5 shrink-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 via-sky-500 to-indigo-600 p-[1px] shadow-[0_8px_22px_-6px_rgba(56,189,248,0.65)]">
                  <div className="w-full h-full rounded-[11px] bg-[#060b1c] flex items-center justify-center">
                    <svg className="w-4.5 h-4.5 text-cyan-300" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M12 2L20 19L12 15.5L4 19L12 2Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
                      <circle cx="12" cy="11.5" r="1.8" fill="#38bdf8" />
                    </svg>
                  </div>
                </div>
                <span className="font-ui font-black tracking-[0.14em] text-base sm:text-lg text-white whitespace-nowrap">
                  VOID-RIDER 3D
                </span>
              </div>

              {/* Clean Unboxed Studio Signature (Desktop) */}
              <div className="hidden lg:flex items-center gap-2.5 text-xs pl-3 border-l border-white/15">
                <svg className="w-4 h-3 rounded-[2px] border border-white/25 shrink-0" viewBox="0 0 24 16" fill="none" aria-label="Indian National Flag">
                  <rect width="24" height="5.33" fill="#FF9933" />
                  <rect y="5.33" width="24" height="5.33" fill="#FFFFFF" />
                  <rect y="10.67" width="24" height="5.33" fill="#138808" />
                  <circle cx="12" cy="8" r="2.1" stroke="#000080" strokeWidth="0.6" fill="none" />
                  <circle cx="12" cy="8" r="0.55" fill="#000080" />
                </svg>
                <span className="font-ui font-semibold tracking-[0.12em] bg-gradient-to-r from-orange-200 via-white to-emerald-200 bg-clip-text text-transparent whitespace-nowrap">
                  MADE IN INDIA
                </span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="inline-flex items-center gap-1.5 font-sans font-semibold text-amber-200 whitespace-nowrap">
                  <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>OWNER: ADITYA</span>
                </span>
              </div>
            </div>

            {/* Pilot Info + Account Security + Settings */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden md:flex items-center gap-2.5 text-xs font-mono tabular-nums text-slate-300 mr-1">
                <span className="text-cyan-300 font-semibold whitespace-nowrap">
                  Level {playerLevel} <span className="text-slate-400">({xp.toLocaleString()} XP)</span>
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-amber-300 font-semibold whitespace-nowrap">{credits.toLocaleString()} CR</span>
              </div>

              <button
                onClick={() => {
                  sound.playMenuClick();
                  onOpenProfile();
                }}
                className="vr-glass-tile rounded-xl min-h-[40px] pl-1.5 pr-3 py-1 flex items-center gap-2 text-left transition-all duration-150 hover:border-cyan-400/55 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                title={playerUid ? `Open Pilot Profile (${playerUid})` : 'Open Pilot Profile'}
                aria-label="Open Pilot Profile"
              >
                <AvatarBadge
                  avatarUrl={userAvatarUrl}
                  username={playerName}
                  size="xs"
                  isOnline={isOnline}
                  showOnlineDot={!accountIsGuest && showOnlineStatus}
                />
                <div className="min-w-0 leading-tight">
                  <div className="text-xs font-sans font-semibold text-white whitespace-nowrap max-w-[100px] sm:max-w-[140px] truncate">
                    {playerName}
                  </div>
                  {playerUid && (
                    <div className="text-[10px] font-mono text-cyan-300/90 whitespace-nowrap leading-none mt-0.5">
                      {accountIsGuest ? 'Guest ID' : playerUid}
                    </div>
                  )}
                </div>
              </button>

              {onOpenAccount && (
                <button
                  onClick={() => {
                    sound.playMenuClick();
                    onOpenAccount();
                  }}
                  className="vr-glass-tile rounded-xl min-h-[40px] px-3 py-1.5 flex items-center gap-1.5 text-xs font-sans font-semibold text-emerald-200 hover:text-white transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  title="User Account, 256-Digit Key & Session Security"
                  aria-label="Open Account and Session Security"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span className="hidden sm:inline whitespace-nowrap">
                    {accountIsGuest ? 'Guest Key' : 'Account'}
                  </span>
                </button>
              )}

              <button
                onClick={() => {
                  sound.playMenuClick();
                  onOpenSettings();
                }}
                className="vr-glass-tile rounded-xl min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-200 hover:text-white transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                title="Settings"
                aria-label="Open Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Balanced Mobile Creator Line */}
          <div className="flex lg:hidden items-center justify-between gap-2 text-[11px] px-0.5 text-slate-300">
            <div className="flex items-center gap-2 min-w-0">
              <svg className="w-4 h-2.5 rounded-[1px] border border-white/25 shrink-0" viewBox="0 0 24 16" fill="none" aria-label="Indian National Flag">
                <rect width="24" height="5.33" fill="#FF9933" />
                <rect y="5.33" width="24" height="5.33" fill="#FFFFFF" />
                <rect y="10.67" width="24" height="5.33" fill="#138808" />
                <circle cx="12" cy="8" r="2.1" stroke="#000080" strokeWidth="0.6" fill="none" />
                <circle cx="12" cy="8" r="0.55" fill="#000080" />
              </svg>
              <span className="font-sans font-semibold tracking-wider bg-gradient-to-r from-orange-200 via-white to-emerald-200 bg-clip-text text-transparent whitespace-nowrap">
                MADE IN INDIA
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="inline-flex items-center gap-1 font-sans font-semibold text-amber-200 truncate">
                <Crown className="w-3 h-3 text-amber-400 shrink-0" />
                <span>OWNER: ADITYA</span>
              </span>
            </div>
            <span className="font-mono font-semibold text-amber-300 tabular-nums shrink-0 whitespace-nowrap">
              Lv.{playerLevel} · {credits.toLocaleString()} CR
            </span>
          </div>
        </header>

        {/* MAIN SHOWCASE LAYOUT */}
        <div className="w-full lg:my-auto grid grid-cols-1 lg:grid-cols-[460px_1fr_360px] gap-4 sm:gap-5 items-start lg:items-center">
          {/* LEFT STAGE: HERO LAUNCH & MODE EXPLORER */}
          <section
            aria-label="Flight Operations Console"
            className="vr-glass-card rounded-3xl p-5 sm:p-6 space-y-5 pointer-events-auto w-full relative overflow-hidden"
          >
            {/* Soft Ambient Specular Glow Inside Hero Card */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 w-56 h-56 rounded-full opacity-35 blur-3xl bg-cyan-400/40"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-24 w-52 h-52 rounded-full opacity-25 blur-3xl bg-indigo-500/40"
            />

            {/* Hero Lockup */}
            <div className="relative space-y-2">
              <div className="flex items-center gap-2 text-xs font-sans font-medium text-sky-300">
                <Zap className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span>Orbital Hyper-Circuit</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-slate-300">21 Game Modes</span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-ui font-black tracking-tight bg-gradient-to-r from-white via-sky-100 to-cyan-200 bg-clip-text text-transparent leading-[1.12] [text-wrap:balance]">
                Race Beyond Limits
              </h1>

              <p className="text-sm text-slate-300/95 leading-relaxed max-w-md">
                Pilot anti-gravity interceptors across black-hole rifts, escort fleets, and 8-player galactic circuits.
              </p>
            </div>

            {/* Primary Call-To-Action Row */}
            <div className="relative grid grid-cols-[1fr_auto] gap-2.5">
              <button
                onClick={triggerPlay}
                className="vr-cta-primary rounded-2xl min-h-[52px] px-6 py-3 text-[#030712] font-ui font-black text-sm sm:text-base tracking-wide flex items-center justify-center gap-2.5 transition-all duration-150 hover:brightness-110 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-[#030712] shrink-0" />
                <span>Launch Race</span>
              </button>

              <button
                onClick={() => {
                  sound.playMenuClick();
                  onOpenGameModes();
                }}
                className="vr-glass-tile rounded-2xl min-h-[52px] px-4 py-3 text-slate-100 hover:text-white font-sans font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Layers className="w-4 h-4 text-sky-300 shrink-0" />
                <span>21 Modes</span>
              </button>
            </div>

            {/* Sleek Segmented Category Selector */}
            <div
              role="tablist"
              aria-label="Game Categories"
              className="relative grid grid-cols-4 gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10"
            >
              {(
                [
                  { id: 'ops', label: 'Combat' },
                  { id: 'racing', label: 'Racing' },
                  { id: 'frontiers', label: 'Frontiers' },
                  { id: 'workshop', label: 'Hangar' },
                ] as { id: DeckTab; label: string }[]
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      sound.playMenuClick();
                      setActiveTab(tab.id);
                    }}
                    className={`min-h-[38px] px-2 py-1.5 text-xs font-sans font-semibold rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      isActive
                        ? 'bg-gradient-to-b from-sky-400/25 to-cyan-500/15 text-white border border-sky-300/40 shadow-sm'
                        : 'text-slate-400 hover:text-slate-100 border border-transparent'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Attractive Mode Grid */}
            <div className="relative grid grid-cols-2 gap-2.5">
              {activeTab === 'ops' && (
                <>
                  <button
                    onClick={triggerMultiplayer}
                    className="group vr-glass-tile rounded-2xl min-h-[60px] p-3 flex items-center gap-3 text-left transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.985] cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4 text-sky-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-[13px] font-sans font-bold text-white truncate group-hover:text-sky-200 transition-colors">
                        Multiplayer
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">Up to 8 pilots</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenAIRace();
                    }}
                    className="group vr-glass-tile rounded-2xl min-h-[60px] p-3 flex items-center gap-3 text-left transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.985] cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4 text-indigo-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-[13px] font-sans font-bold text-white truncate group-hover:text-indigo-200 transition-colors">
                        AI Race
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">Tactical rivals</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenConvoyGuardian?.();
                    }}
                    className="group vr-glass-tile rounded-2xl min-h-[60px] p-3 flex items-center gap-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-teal-400/45 active:scale-[0.985] cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl bg-teal-500/15 border border-teal-400/35 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4 text-teal-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-[13px] font-sans font-bold text-white truncate group-hover:text-teal-200 transition-colors">
                        Convoy Guardian
                      </div>
                      <div className="text-[11px] text-teal-300/85 truncate">Escort fleet</div>
                    </div>
                  </button>

                  <button
                    onClick={triggerJuggernaut}
                    className="group vr-glass-tile rounded-2xl min-h-[60px] p-3 flex items-center gap-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-rose-400/45 active:scale-[0.985] cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center shrink-0">
                      <ShieldAlert className="w-4 h-4 text-rose-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-[13px] font-sans font-bold text-white truncate group-hover:text-rose-200 transition-colors">
                        Juggernaut Combat
                      </div>
                      <div className="text-[11px] text-rose-300/85 truncate">8-ship assault</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      if (onStartGameMode) onStartGameMode('TIME_TRIAL');
                      else onOpenGameModes();
                    }}
                    className="group vr-glass-tile rounded-xl min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.985] cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Timer className="w-4 h-4 text-cyan-300 shrink-0" />
                      <span className="text-xs font-sans font-semibold text-slate-100 truncate">Time Trial</span>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-300 shrink-0 transition-colors" />
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      if (onStartGameMode) onStartGameMode('SURVIVAL');
                      else onOpenGameModes();
                    }}
                    className="group vr-glass-tile rounded-xl min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.985] cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Radio className="w-4 h-4 text-rose-300 shrink-0" />
                      <span className="text-xs font-sans font-semibold text-slate-100 truncate">Survival</span>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-rose-300 shrink-0 transition-colors" />
                  </button>
                </>
              )}

              {activeTab === 'racing' && (
                <>
                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenGameModes();
                    }}
                    className="group vr-glass-tile rounded-2xl min-h-[60px] p-3 flex items-center gap-3 text-left transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.985] cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center shrink-0">
                      <Layers className="w-4 h-4 text-cyan-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-[13px] font-sans font-bold text-white truncate">All 21 Modes</div>
                      <div className="text-[11px] text-slate-400 truncate">Black Hole &amp; more</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onStartHyperspaceGauntlet?.();
                    }}
                    className="group vr-glass-tile rounded-2xl min-h-[60px] p-3 flex items-center gap-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-amber-400/45 active:scale-[0.985] cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                      <Compass className="w-4 h-4 text-amber-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-[13px] font-sans font-bold text-white truncate">Hyperspace</div>
                      <div className="text-[11px] text-amber-300/85 truncate">Endless gauntlet</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenChampionship?.();
                    }}
                    className="group vr-glass-tile rounded-2xl min-h-[60px] p-3 flex items-center gap-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-amber-400/45 active:scale-[0.985] cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                      <Trophy className="w-4 h-4 text-amber-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-[13px] font-sans font-bold text-white truncate">Championship</div>
                      <div className="text-[11px] text-slate-400 truncate">Circuit cups</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenAIRace();
                    }}
                    className="group vr-glass-tile rounded-2xl min-h-[60px] p-3 flex items-center gap-3 text-left transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.985] cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4 text-indigo-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-[13px] font-sans font-bold text-white truncate">AI Race</div>
                      <div className="text-[11px] text-slate-400 truncate">Custom difficulty</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      if (onStartGameMode) onStartGameMode('TIME_TRIAL');
                      else onOpenGameModes();
                    }}
                    className="group vr-glass-tile rounded-xl min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.985] cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Timer className="w-4 h-4 text-cyan-300 shrink-0" />
                      <span className="text-xs font-sans font-semibold text-slate-100 truncate">Time Trial</span>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-300 shrink-0" />
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      if (onStartGameMode) onStartGameMode('SURVIVAL');
                      else onOpenGameModes();
                    }}
                    className="group vr-glass-tile rounded-xl min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.985] cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Radio className="w-4 h-4 text-rose-300 shrink-0" />
                      <span className="text-xs font-sans font-semibold text-slate-100 truncate">Survival</span>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-rose-300 shrink-0" />
                  </button>
                </>
              )}

              {activeTab === 'frontiers' && (
                <>
                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenIntoUnknown?.();
                    }}
                    className="col-span-2 group vr-glass-tile rounded-2xl min-h-[62px] p-3.5 flex items-center justify-between gap-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-violet-400/45 active:scale-[0.985] cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-violet-500/20 border border-violet-400/35 flex items-center justify-center shrink-0">
                        <Sparkles className="w-4.5 h-4.5 text-violet-300" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-[13px] font-sans font-bold text-white truncate">
                          Into Unknown · 7 Frontiers
                        </div>
                        <div className="text-[11px] text-violet-200/80 truncate">
                          Deep-space expeditions &amp; anomalies
                        </div>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-violet-300 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenStory?.();
                    }}
                    className="group vr-glass-tile rounded-2xl min-h-[58px] p-3 flex items-center gap-3 text-left transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.985] cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl bg-pink-500/15 border border-pink-400/30 flex items-center justify-center shrink-0">
                      <Globe className="w-4 h-4 text-pink-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-sans font-bold text-white truncate">Story</div>
                      <div className="text-[11px] text-slate-400 truncate">Sector campaign</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenSpaceHub?.();
                    }}
                    className="group vr-glass-tile rounded-2xl min-h-[58px] p-3 flex items-center gap-3 text-left transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.985] cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl bg-teal-500/15 border border-teal-400/30 flex items-center justify-center shrink-0">
                      <Radio className="w-4 h-4 text-teal-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-sans font-bold text-white truncate">Space Hub</div>
                      <div className="text-[11px] text-teal-200/80 truncate">Orbital station</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenConvoyGuardian?.();
                    }}
                    className="vr-glass-tile rounded-xl min-h-[46px] px-3.5 py-2 flex items-center gap-2.5 text-left transition-all duration-150 hover:border-teal-400/45 active:scale-[0.985] cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-teal-300 shrink-0" />
                    <span className="text-xs font-sans font-semibold text-slate-100 truncate">Convoy Guardian</span>
                  </button>

                  <button
                    onClick={triggerJuggernaut}
                    className="vr-glass-tile rounded-xl min-h-[46px] px-3.5 py-2 flex items-center gap-2.5 text-left transition-all duration-150 hover:border-rose-400/45 active:scale-[0.985] cursor-pointer"
                  >
                    <ShieldAlert className="w-4 h-4 text-rose-300 shrink-0" />
                    <span className="text-xs font-sans font-semibold text-slate-100 truncate">Juggernaut</span>
                  </button>
                </>
              )}

              {activeTab === 'workshop' && (
                <>
                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenGarage();
                    }}
                    className="vr-glass-tile rounded-xl min-h-[46px] px-3.5 py-2 flex items-center gap-2.5 text-left transition-all duration-150 active:scale-[0.985] cursor-pointer"
                  >
                    <Wrench className="w-4 h-4 text-cyan-300 shrink-0" />
                    <span className="text-xs font-sans font-semibold text-white truncate">Garage</span>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenLivery?.();
                    }}
                    className="vr-glass-tile rounded-xl min-h-[46px] px-3.5 py-2 flex items-center gap-2.5 text-left transition-all duration-150 active:scale-[0.985] cursor-pointer"
                  >
                    <Palette className="w-4 h-4 text-fuchsia-300 shrink-0" />
                    <span className="text-xs font-sans font-semibold text-white truncate">Livery Studio</span>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenMissions();
                    }}
                    className="vr-glass-tile rounded-xl min-h-[46px] px-3.5 py-2 flex items-center gap-2.5 text-left transition-all duration-150 active:scale-[0.985] cursor-pointer"
                  >
                    <Trophy className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span className="text-xs font-sans font-semibold text-white truncate">Missions</span>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenLeaderboards();
                    }}
                    className="vr-glass-tile rounded-xl min-h-[46px] px-3.5 py-2 flex items-center gap-2.5 text-left transition-all duration-150 active:scale-[0.985] cursor-pointer"
                  >
                    <Medal className="w-4 h-4 text-amber-300 shrink-0" />
                    <span className="text-xs font-sans font-semibold text-white truncate">Leaderboards</span>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenSkillTree?.();
                    }}
                    className="vr-glass-tile rounded-xl min-h-[46px] px-3.5 py-2 flex items-center gap-2.5 text-left transition-all duration-150 active:scale-[0.985] cursor-pointer"
                  >
                    <Zap className="w-4 h-4 text-teal-300 shrink-0" />
                    <span className="text-xs font-sans font-semibold text-white truncate">Pilot Skills</span>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenTrackBuilder?.();
                    }}
                    className="vr-glass-tile rounded-xl min-h-[46px] px-3.5 py-2 flex items-center gap-2.5 text-left transition-all duration-150 active:scale-[0.985] cursor-pointer"
                  >
                    <Crosshair className="w-4 h-4 text-sky-300 shrink-0" />
                    <span className="text-xs font-sans font-semibold text-white truncate">Track Builder</span>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenReplay?.();
                    }}
                    className="vr-glass-tile rounded-xl min-h-[46px] px-3.5 py-2 flex items-center gap-2.5 text-left transition-all duration-150 active:scale-[0.985] cursor-pointer"
                  >
                    <Film className="w-4 h-4 text-purple-300 shrink-0" />
                    <span className="text-xs font-sans font-semibold text-white truncate">Replay Theater</span>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenSynthStudio?.();
                    }}
                    className="vr-glass-tile rounded-xl min-h-[46px] px-3.5 py-2 flex items-center gap-2.5 text-left transition-all duration-150 active:scale-[0.985] cursor-pointer"
                  >
                    <Music className="w-4 h-4 text-cyan-300 shrink-0" />
                    <span className="text-xs font-sans font-semibold text-white truncate">Synth Studio</span>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenProfile();
                    }}
                    className="vr-glass-tile rounded-xl min-h-[46px] px-3.5 py-2 flex items-center gap-2.5 text-left transition-all duration-150 active:scale-[0.985] cursor-pointer"
                  >
                    <User className="w-4 h-4 text-indigo-300 shrink-0" />
                    <span className="text-xs font-sans font-semibold text-white truncate">Profile</span>
                  </button>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onOpenSettings();
                    }}
                    className="vr-glass-tile rounded-xl min-h-[46px] px-3.5 py-2 flex items-center gap-2.5 text-left transition-all duration-150 active:scale-[0.985] cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-slate-300 shrink-0" />
                    <span className="text-xs font-sans font-semibold text-white truncate">Settings</span>
                  </button>
                </>
              )}
            </div>
          </section>

          {/* Center Breathing Space for Live 3D World (Desktop) */}
          <div className="hidden lg:flex flex-col items-center justify-end h-full min-h-[240px] pointer-events-none" aria-hidden="true" />

          {/* RIGHT COLUMN: ACTIVE INTERCEPTOR + MORE LIKE THIS */}
          <aside className="flex flex-col gap-3.5 pointer-events-auto w-full">
            {/* Active Spacecraft Showcase Card */}
            <div className="vr-glass-card rounded-3xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-sans font-medium text-sky-300/90">
                    Active Interceptor
                  </div>
                  <div className="text-base sm:text-lg font-ui font-bold text-white tracking-tight truncate mt-0.5">
                    {currentShipName}
                  </div>
                </div>

                <button
                  onClick={() => {
                    sound.playMenuClick();
                    onOpenGarage();
                  }}
                  className="vr-glass-tile rounded-xl min-h-[38px] px-3.5 py-1.5 text-xs font-sans font-semibold text-sky-200 hover:text-white transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Shipyard &rarr;
                </button>
              </div>

              {/* Clean Sleek Stat Meters */}
              <div className="grid grid-cols-3 gap-3 text-xs font-sans tabular-nums">
                <div>
                  <div className="flex justify-between text-slate-400 mb-1.5 text-[11px]">
                    <span>Speed</span>
                    <span className="font-mono text-sky-300 font-semibold">{topSpeedStat}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-300 transition-all duration-500"
                      style={{ width: `${topSpeedStat}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-400 mb-1.5 text-[11px]">
                    <span>Agility</span>
                    <span className="font-mono text-emerald-300 font-semibold">{handlingStat}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-300 transition-all duration-500"
                      style={{ width: `${handlingStat}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-400 mb-1.5 text-[11px]">
                    <span>Boost</span>
                    <span className="font-mono text-amber-300 font-semibold">{boostStat}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-300 transition-all duration-500"
                      style={{ width: `${boostStat}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <button
                  onClick={() => {
                    sound.playMenuClick();
                    setShowBriefing((prev) => !prev);
                  }}
                  className="min-h-[36px] flex items-center gap-1.5 text-xs font-sans font-semibold text-sky-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Gauge className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>5-Feature Briefing</span>
                  {showBriefing ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                <button
                  onClick={() => {
                    sound.playMenuClick();
                    onOpenLivery?.();
                  }}
                  className="min-h-[36px] text-xs font-sans font-medium text-slate-300 hover:text-fuchsia-300 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Livery &amp; Decals
                </button>
              </div>
            </div>

            {/* MORE LIKE THIS — Studio Showcase */}
            <section
              aria-label="More games from Aditya Studio"
              className="vr-glass-card rounded-3xl p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-baseline justify-between px-0.5">
                <h2 className="text-xs font-ui font-bold tracking-[0.12em] text-white uppercase">
                  More Like This
                </h2>
                <span className="text-[11px] font-sans text-slate-400">
                  Aditya Studio <span aria-hidden="true" className="mx-1 text-slate-600">·</span> 3 Worlds
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                <a
                  href="https://playduochess.ai.studio"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => sound.playMenuClick()}
                  className="group relative flex w-full items-center justify-between gap-3 rounded-2xl vr-glass-tile p-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-amber-400/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  aria-label="Play Duo Chess — Strategy & AI Chess"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 text-amber-300"
                      aria-hidden="true"
                    >
                      <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 20h14" />
                        <path d="M6.5 16.5h11l-1-6.5-4.5-4-4.5 4-1 6.5Z" />
                        <path d="M12 6V3" />
                        <path d="M10.5 4.5h3" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-[13px] font-sans font-bold text-slate-100 group-hover:text-amber-200 transition-colors truncate">
                        Play Duo Chess
                      </div>
                      <div className="text-[11px] font-sans text-slate-400 truncate">
                        <span className="text-amber-300 font-medium">Strategy &amp; AI</span>
                        <span aria-hidden="true" className="mx-1 text-slate-600">·</span>
                        <span className="font-mono text-[10px]">playduochess.ai.studio</span>
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-amber-300 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>

                <a
                  href="https://last-sanctuary-ultimate-survival-world.ai.studio"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => sound.playMenuClick()}
                  className="group relative flex w-full items-center justify-between gap-3 rounded-2xl vr-glass-tile p-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-400/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  aria-label="Last Sanctuary: Ultimate Survival World — Open-World Survival"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300"
                      aria-hidden="true"
                    >
                      <ShieldCheck className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-[13px] font-sans font-bold text-slate-100 group-hover:text-emerald-200 transition-colors truncate">
                        Last Sanctuary: Ultimate Survival World
                      </div>
                      <div className="text-[11px] font-sans text-slate-400 truncate">
                        <span className="text-emerald-300 font-medium">Survival World</span>
                        <span aria-hidden="true" className="mx-1 text-slate-600">·</span>
                        <span className="font-mono text-[10px]">last-sanctuary-ultimate-survival-world.ai.studio</span>
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-300 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>

                <a
                  href="https://dam-disaster-2.ai.studio"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => sound.playMenuClick()}
                  className="group relative flex w-full items-center justify-between gap-3 rounded-2xl vr-glass-tile p-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-sky-400/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  aria-label="Dam Disaster 2 — Disaster Simulation"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/15 text-sky-300"
                      aria-hidden="true"
                    >
                      <Waves className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-[13px] font-sans font-bold text-slate-100 group-hover:text-sky-200 transition-colors truncate">
                        Dam Disaster 2
                      </div>
                      <div className="text-[11px] font-sans text-slate-400 truncate">
                        <span className="text-sky-300 font-medium">Disaster Simulation</span>
                        <span aria-hidden="true" className="mx-1 text-slate-600">·</span>
                        <span className="font-mono text-[10px]">dam-disaster-2.ai.studio</span>
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-sky-300 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </div>
            </section>
          </aside>
        </div>

        {/* SUBTLE BOTTOM CONTROLS & CREDITS BAR */}
        <footer className="w-full flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-sans text-slate-400 pointer-events-auto shrink-0">
          <div className="flex flex-wrap items-center gap-3">
            <span><strong className="font-mono text-sky-300">W A S D</strong> Steer</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span><strong className="font-mono text-amber-300">Space</strong> Boost</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span><strong className="font-mono text-indigo-300">Shift</strong> Drift</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span><strong className="font-mono text-emerald-300">E</strong> Plasma Beam</span>
          </div>

          <div className="hidden sm:flex items-center gap-2">
            <span className="text-amber-300 font-semibold">OWNER: ADITYA</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="bg-gradient-to-r from-orange-200 via-white to-emerald-200 bg-clip-text text-transparent font-semibold">
              MADE IN INDIA
            </span>
          </div>
        </footer>
      </div>

      {/* Expandable 5-Feature Briefing Overlay */}
      {showBriefing && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md pointer-events-auto">
          <div className="w-full max-w-6xl vr-glass-card rounded-3xl p-5 sm:p-7 max-h-[88dvh] overflow-y-auto vr-scroll animate-fadeIn">
            <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-white/10">
              <div>
                <h2 className="text-base sm:text-lg font-ui font-bold text-white tracking-wide">
                  Void-Rider 3D Systems Briefing
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Core racing physics, hazards, controls, and cross-platform optimization
                </p>
              </div>
              <button
                onClick={() => {
                  sound.playMenuClick();
                  setShowBriefing(false);
                }}
                className="vr-glass-tile rounded-xl min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
                aria-label="Close Briefing"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ShowcaseBento />
          </div>
        </div>
      )}

      {/* Multiplayer Sector Matchmaking Dialog */}
      {showMultiplayerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm pointer-events-auto">
          <div className="w-full max-w-md vr-glass-card rounded-3xl p-6 text-left relative animate-fadeIn">
            <button
              onClick={() => setShowMultiplayerModal(false)}
              className="vr-glass-tile rounded-xl absolute top-4 right-4 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
              aria-label="Close Multiplayer Dialog"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-2">
              <Users className="w-5 h-5 text-sky-300" />
              <h2 className="text-base sm:text-lg font-ui font-bold text-white">
                Multiplayer Hyper-Circuit
              </h2>
            </div>
            <p className="text-xs text-slate-300 mb-5 leading-relaxed">
              Engage pilots across the galaxy or create a dedicated private sector code.
            </p>

            <div className="space-y-2.5">
              <button
                onClick={() => {
                  setShowMultiplayerModal(false);
                  onQuickMatch();
                }}
                className="w-full min-h-[48px] py-2.5 px-4 rounded-xl vr-cta-primary text-[#030712] font-ui font-bold text-xs flex items-center justify-between hover:brightness-110 cursor-pointer"
              >
                <span>Quick Match</span>
                <Play className="w-4 h-4 fill-[#030712]" />
              </button>

              <button
                onClick={() => {
                  setShowMultiplayerModal(false);
                  onOpenCreateRoom();
                }}
                className="w-full min-h-[46px] py-2.5 px-4 vr-glass-tile rounded-xl text-sky-200 font-sans font-semibold text-xs flex items-center justify-between cursor-pointer"
              >
                <span>Create Private Sector</span>
                <Zap className="w-4 h-4 text-sky-300" />
              </button>

              <button
                onClick={() => {
                  setShowMultiplayerModal(false);
                  onOpenJoinRoom();
                }}
                className="w-full min-h-[46px] py-2.5 px-4 vr-glass-tile rounded-xl text-indigo-200 font-sans font-semibold text-xs flex items-center justify-between cursor-pointer"
              >
                <span>Join Sector Code</span>
                <Globe className="w-4 h-4 text-indigo-300" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
