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
  Layers,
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
} from 'lucide-react';
import { sound } from '../game/audio';
import { getShipConfig } from '../game/ships';
import { ShowcaseBento } from './ShowcaseBento';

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
  ping: number;
  isConnected: boolean;
  currentShipId?: string;
  onStartGameMode?: (mode: 'TIME_TRIAL' | 'SURVIVAL') => void;
  onPlayNormalRace?: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  playerName,
  onUpdatePlayerName,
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
  ping,
  isConnected,
  currentShipId = 'vortex_nemesis',
  onStartGameMode,
  onPlayNormalRace,
}) => {
  const [showBriefing, setShowBriefing] = useState<boolean>(false);
  const [showMultiplayerModal, setShowMultiplayerModal] = useState<boolean>(false);

  const shipConfig = getShipConfig(currentShipId);
  const currentShipName = shipConfig?.name || 'Vortex Nemesis';

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between p-3 sm:p-5 select-none overflow-y-auto pointer-events-none">
      {/* Professional Aerospace Origin & Ownership Crest */}
      <div className="w-full flex items-center justify-center pointer-events-none -mt-1 mb-2 px-2">
        <div className="pointer-events-auto rounded-full p-[1px] bg-gradient-to-r from-orange-500/40 via-cyan-400/40 to-emerald-500/40 shadow-[0_0_25px_rgba(0,240,255,0.12),0_0_20px_rgba(255,140,30,0.10)] transition-all hover:shadow-[0_0_30px_rgba(0,240,255,0.22)]">
          <div className="flex items-center flex-wrap justify-center gap-2.5 sm:gap-4 px-4 sm:px-6 py-1.5 sm:py-2 rounded-full bg-[#050b16]/90 backdrop-blur-xl border border-white/5 group">
            {/* Origin Section: MADE IN INDIA */}
            <div className="flex items-center gap-2">
              <svg className="w-5 h-3.5 rounded-[2px] shadow-[0_0_8px_rgba(255,153,51,0.35)] border border-white/20" viewBox="0 0 24 16" fill="none" aria-label="Indian National Flag">
                <rect width="24" height="5.33" fill="#FF9933" />
                <rect y="5.33" width="24" height="5.33" fill="#FFFFFF" />
                <rect y="10.67" width="24" height="5.33" fill="#138808" />
                <circle cx="12" cy="8" r="2.2" stroke="#000080" strokeWidth="0.6" fill="none" />
                <circle cx="12" cy="8" r="0.6" fill="#000080" />
              </svg>
              <span className="font-ui font-black uppercase tracking-[0.2em] text-xs sm:text-sm bg-gradient-to-r from-orange-400 via-amber-200 to-emerald-400 bg-clip-text text-transparent drop-shadow-[0_0_10px_rgba(255,153,51,0.35)]">
                MADE IN INDIA
              </span>
            </div>

            {/* Cyber Divider */}
            <span className="hidden sm:inline-block h-3.5 w-[1px] bg-gradient-to-b from-transparent via-cyan-400/50 to-transparent" />

            {/* Owner Section: ADITYA */}
            <div className="flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 text-amber-400 fill-amber-400/30 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
              <span className="text-[10px] sm:text-xs font-mono tracking-[0.2em] text-amber-300/90 font-bold uppercase">
                OWNER:
              </span>
              <span className="font-ui font-black uppercase tracking-[0.16em] text-xs sm:text-sm text-white drop-shadow-[0_0_12px_rgba(255,255,255,0.7)] group-hover:text-amber-200 transition-colors">
                ADITYA
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse ml-1" title="Lead Architect Verified" />
            </div>
          </div>
        </div>
      </div>


      {/* Top Bar Navigation & Status */}
      <div className="flex items-center justify-between w-full max-w-6xl mx-auto pointer-events-auto">
        {/* Node Online Status */}
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#060e1c]/85 border border-cyan-500/40 shadow-[0_0_15px_rgba(0,240,255,0.18)] backdrop-blur-md">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#00f0ff] animate-pulse" />
          <span className="font-mono text-xs text-cyan-300 font-bold tracking-wider">
            NODE ONLINE // SYNCED
          </span>
        </div>

        {/* Pilot Profile & Settings Button */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenProfile();
            }}
            className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-[#060e1c]/85 border border-slate-700/80 hover:border-cyan-400/80 transition-all text-left group shadow-lg backdrop-blur-md"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shadow-[0_0_8px_#ff6600]" />
            <div className="flex flex-col">
              <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider leading-none">
                PILOT PROFILE
              </span>
              <span className="text-xs font-ui font-black uppercase text-white tracking-wider leading-tight mt-0.5">
                {playerName}
              </span>
            </div>
            <User className="w-4 h-4 text-cyan-400 ml-1 group-hover:scale-110 transition-transform" />
          </button>

          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenSettings();
            }}
            className="p-2 rounded-xl bg-[#060e1c]/85 border border-slate-700/80 hover:border-cyan-400 text-slate-300 hover:text-white transition-all shadow-lg backdrop-blur-md"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Central Interactive Menu Hub */}
      <div className="w-full max-w-[420px] mx-auto my-auto flex flex-col items-center text-center space-y-2.5 py-2 pointer-events-auto">
        {/* Hyper-Circuit Badge */}
        <div className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#050b14]/90 border border-cyan-500/50 shadow-[0_0_15px_rgba(0,240,255,0.25)] backdrop-blur-md">
          <Zap className="w-3.5 h-3.5 text-cyan-400 fill-cyan-400" />
          <span className="text-[10px] font-mono font-bold tracking-widest text-cyan-300 uppercase">
            MULTIPLAYER 3D HYPER-CIRCUIT
          </span>
        </div>

        {/* Title VOID-RIDER 3D */}
        <h1 className="text-4xl sm:text-5xl font-black italic tracking-widest text-cyan-400 uppercase drop-shadow-[0_0_22px_rgba(0,240,255,0.95)] font-ui">
          VOID-RIDER 3D
        </h1>

        {/* Subtitle RACE BEYOND LIMITS */}
        <div className="text-base sm:text-lg font-black italic tracking-widest text-fuchsia-400 uppercase drop-shadow-[0_0_15px_rgba(255,0,229,0.85)] font-ui -mt-2">
          RACE BEYOND LIMITS
        </div>

        {/* Description Paragraph */}
        <p className="text-xs text-slate-300 max-w-sm mx-auto leading-relaxed font-sans px-1">
          High-velocity cosmic hyper-racing. Pilot anti-gravity interceptors, hit warp boost pads, collect tactical power-ups, and race online with up to 8 players.
        </p>

        {/* Giant Primary PLAY Button */}
        <button
          onClick={() => {
            sound.playMenuClick();
            if (onPlayNormalRace) {
              onPlayNormalRace();
            } else {
              onQuickMatch();
            }
          }}
          className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-600 to-fuchsia-500 hover:opacity-95 active:scale-[0.98] transition-all text-white font-ui font-black text-lg tracking-widest uppercase flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(0,240,255,0.45)] mt-1 group"
        >
          <Play className="w-5 h-5 fill-white group-hover:scale-110 transition-transform" />
          <span>PLAY</span>
        </button>

        {/* 2-Column Action Grid (4 Rows) */}
        <div className="grid grid-cols-2 gap-2 w-full pt-0.5">
          {/* MULTIPLAYER */}
          <button
            onClick={() => {
              sound.playMenuClick();
              if (onOpenMultiplayer) {
                onOpenMultiplayer();
              } else {
                setShowMultiplayerModal(true);
              }
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#091222]/90 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_15px_rgba(0,240,255,0.3)] active:scale-[0.98] backdrop-blur-md"
          >
            <Users className="w-3.5 h-3.5 text-cyan-400" />
            <span>MULTIPLAYER</span>
          </button>

          {/* AI RACE */}
          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenAIRace();
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#140b1e]/90 border border-fuchsia-500/40 hover:border-fuchsia-400 text-fuchsia-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_15px_rgba(255,0,229,0.3)] active:scale-[0.98] backdrop-blur-md"
          >
            <Bot className="w-3.5 h-3.5 text-fuchsia-400" />
            <span>AI RACE</span>
          </button>

          {/* TIME TRIAL */}
          <button
            onClick={() => {
              sound.playMenuClick();
              if (onStartGameMode) {
                onStartGameMode('TIME_TRIAL');
              } else {
                onOpenGameModes();
              }
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#091222]/90 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_15px_rgba(0,240,255,0.3)] active:scale-[0.98] backdrop-blur-md"
          >
            <Timer className="w-3.5 h-3.5 text-cyan-400" />
            <span>TIME TRIAL</span>
          </button>

          {/* SURVIVAL */}
          <button
            onClick={() => {
              sound.playMenuClick();
              if (onStartGameMode) {
                onStartGameMode('SURVIVAL');
              } else {
                onOpenGameModes();
              }
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#1a0a14]/90 border border-rose-500/40 hover:border-rose-400 text-rose-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_15px_rgba(255,50,100,0.3)] active:scale-[0.98] backdrop-blur-md"
          >
            <Radio className="w-3.5 h-3.5 text-rose-400" />
            <span>SURVIVAL</span>
          </button>

          {/* GARAGE */}
          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenGarage();
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#091222]/90 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_15px_rgba(0,240,255,0.3)] active:scale-[0.98] backdrop-blur-md"
          >
            <Wrench className="w-3.5 h-3.5 text-cyan-400" />
            <span>GARAGE</span>
          </button>

          {/* MISSIONS */}
          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenMissions();
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#091816]/90 border border-emerald-500/40 hover:border-emerald-400 text-emerald-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_15px_rgba(0,255,150,0.3)] active:scale-[0.98] backdrop-blur-md"
          >
            <Trophy className="w-3.5 h-3.5 text-emerald-400" />
            <span>MISSIONS</span>
          </button>

          {/* LEADERBOARDS */}
          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenLeaderboards();
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#191408]/90 border border-amber-500/40 hover:border-amber-400 text-amber-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_15px_rgba(255,180,0,0.3)] active:scale-[0.98] backdrop-blur-md"
          >
            <Medal className="w-3.5 h-3.5 text-amber-400" />
            <span>LEADERBOARDS</span>
          </button>

          {/* SETTINGS */}
          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenSettings();
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#091222]/90 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_15px_rgba(0,240,255,0.3)] active:scale-[0.98] backdrop-blur-md"
          >
            <Settings className="w-3.5 h-3.5 text-cyan-400" />
            <span>SETTINGS</span>
          </button>

          {/* SPACE HUB */}
          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenSpaceHub?.();
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#061e26]/90 border border-teal-500/40 hover:border-teal-400 text-teal-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_15px_rgba(20,184,166,0.3)] active:scale-[0.98] backdrop-blur-md"
          >
            <Radio className="w-3.5 h-3.5 text-teal-400" />
            <span>SPACE HUB</span>
          </button>

          {/* CONVOY GUARDIAN — 7-Event Escort Mission */}
          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenConvoyGuardian?.();
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#041d1a]/95 via-[#062923]/95 to-[#041d1a]/95 border border-teal-500/50 hover:border-emerald-400 text-teal-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_18px_rgba(20,184,166,0.35)] active:scale-[0.98] backdrop-blur-md"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-teal-400 animate-pulse" />
            <span>CONVOY GUARDIAN</span>
          </button>

          {/* STORY CAMPAIGN */}
          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenStory?.();
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#1d0922]/90 border border-pink-500/40 hover:border-pink-400 text-pink-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_15px_rgba(236,72,153,0.3)] active:scale-[0.98] backdrop-blur-md"
          >
            <Globe className="w-3.5 h-3.5 text-pink-400" />
            <span>STORY</span>
          </button>

          {/* INTO UNKNOWN — additive seven-frontier entry; existing menu entries remain intact */}
          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenIntoUnknown?.();
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#071b2b]/95 via-[#16102d]/95 to-[#250b2a]/95 border border-cyan-400/60 hover:border-fuchsia-400 text-white hover:text-cyan-100 font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_18px_rgba(34,211,238,0.2)] active:scale-[0.98] backdrop-blur-md"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            <span>INTO UNKNOWN · 7 FRONTIERS</span>
          </button>

          {/* CHAMPIONSHIP CUPS */}
          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenChampionship?.();
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#1f1205]/90 border border-amber-500/50 hover:border-amber-400 text-amber-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_15px_rgba(251,191,36,0.4)] active:scale-[0.98] backdrop-blur-md"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>CHAMPIONSHIP</span>
          </button>

          {/* TRACK BUILDER */}
          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenTrackBuilder?.();
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#031d28]/90 border border-cyan-500/50 hover:border-cyan-400 text-cyan-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] active:scale-[0.98] backdrop-blur-md"
          >
            <Wrench className="w-3.5 h-3.5 text-cyan-400" />
            <span>TRACK BUILDER</span>
          </button>

          {/* PILOT CYBERNETIC SKILLS */}
          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenSkillTree?.();
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#081826]/90 border border-teal-500/50 hover:border-teal-400 text-teal-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_15px_rgba(20,184,166,0.4)] active:scale-[0.98] backdrop-blur-md"
          >
            <Zap className="w-3.5 h-3.5 text-teal-400" />
            <span>PILOT SKILLS</span>
          </button>

          {/* REPLAY THEATER */}
          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenReplay?.();
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#1a0c24]/90 border border-purple-500/50 hover:border-purple-400 text-purple-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_15px_rgba(168,85,247,0.4)] active:scale-[0.98] backdrop-blur-md"
          >
            <Film className="w-3.5 h-3.5 text-purple-400" />
            <span>REPLAY THEATER</span>
          </button>

          {/* LIVERY & DECALS */}
          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenLivery?.();
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#20081d]/90 border border-fuchsia-500/50 hover:border-fuchsia-400 text-fuchsia-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_15px_rgba(217,70,239,0.4)] active:scale-[0.98] backdrop-blur-md"
          >
            <Palette className="w-3.5 h-3.5 text-fuchsia-400" />
            <span>LIVERY STUDIO</span>
          </button>

          {/* ENDLESS HYPERSPACE GAUNTLET */}
          <button
            onClick={() => {
              sound.playMenuClick();
              onStartHyperspaceGauntlet?.();
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#190c00] to-[#241100] border border-amber-500/60 hover:border-amber-400 text-amber-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_18px_rgba(245,158,11,0.4)] active:scale-[0.98] backdrop-blur-md"
          >
            <Compass className="w-3.5 h-3.5 text-amber-400 animate-spin-slow" />
            <span>HYPERSPACE GAUNTLET</span>
          </button>

          {/* SYNTHWAVE SEQUENCER STUDIO */}
          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenSynthStudio?.();
            }}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#091a26]/90 border border-cyan-500/50 hover:border-cyan-400 text-cyan-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] active:scale-[0.98] backdrop-blur-md"
          >
            <Music className="w-3.5 h-3.5 text-cyan-400" />
            <span>SYNTH STUDIO</span>
          </button>

          {/* JUGGERNAUT SPACE COMBAT (8-SHIP COMBAT MODES) */}
          <button
            onClick={() => {
              sound.playMenuClick();
              if (onOpenJuggernautCombat) {
                onOpenJuggernautCombat();
              } else {
                onStartJuggernaut?.();
              }
            }}
            className="col-span-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#221200]/95 via-[#2b080c]/95 to-[#1c0006]/95 border border-red-500/70 hover:border-amber-400 text-amber-300 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all hover:shadow-[0_0_22px_rgba(239,68,68,0.5)] active:scale-[0.98] backdrop-blur-md"
          >
            <ShieldAlert className="w-4 h-4 text-red-400 animate-pulse" />
            <span>JUGGERNAUT SPACE COMBAT</span>
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-red-600/30 text-red-300 font-mono border border-red-500/40">
              8-SHIPS
            </span>
          </button>
        </div>

        {/* Full-Width PROFILE Button */}
        <button
          onClick={() => {
            sound.playMenuClick();
            onOpenProfile();
          }}
          className="w-full py-2.5 px-4 rounded-xl bg-[#120b22]/90 border border-purple-500/40 hover:border-purple-400 text-purple-200 hover:text-white text-xs font-ui font-black uppercase tracking-wider flex items-center justify-center gap-2 hover:shadow-[0_0_15px_rgba(168,85,247,0.3)] transition-all active:scale-[0.98] backdrop-blur-md"
        >
          <User className="w-3.5 h-3.5 text-purple-400" />
          <span>PROFILE</span>
        </button>

        {/* Current Interceptor Bar */}
        <div className="w-full p-2.5 px-3.5 rounded-xl bg-[#070e1b]/90 border border-slate-800 flex items-center justify-between backdrop-blur-md shadow-md">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shadow-[0_0_8px_#ff6600]" />
            <div className="flex flex-col text-left">
              <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider leading-none">
                CURRENT INTERCEPTOR
              </span>
              <span className="text-xs font-ui font-black uppercase tracking-wider text-white leading-tight mt-0.5">
                {currentShipName}
              </span>
            </div>
          </div>

          <button
            onClick={() => {
              sound.playMenuClick();
              onOpenGarage();
            }}
            className="text-[11px] font-ui font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 tracking-wider uppercase group"
          >
            <span>SHIPYARD</span>
            <span className="group-hover:translate-x-0.5 transition-transform">&rarr;</span>
          </button>
        </div>

        {/* Collapsible 5-Feature Briefing Toggle Button */}
        <button
          onClick={() => {
            sound.playMenuClick();
            setShowBriefing(!showBriefing);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#070e1b]/90 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 text-[10.5px] font-ui font-black uppercase tracking-widest shadow-lg transition-all backdrop-blur-md cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 text-cyan-400" />
          <span>VIEW 5-FEATURE BRIEFING</span>
          {showBriefing ? <ChevronUp className="w-3.5 h-3.5 ml-0.5" /> : <ChevronDown className="w-3.5 h-3.5 ml-0.5" />}
        </button>

        {/* 5-Feature Briefing Accordion Expansion */}
        {showBriefing && (
          <div className="w-full mt-3 transition-all animate-fadeIn">
            <ShowcaseBento />
          </div>
        )}

        {/* More Like This — Cross-Title Studio Showcase */}
        <section
          aria-label="More games from Aditya Studio"
          className="w-full pt-3 mt-1.5 border-t border-white/10"
        >
          <div className="flex items-baseline justify-between px-1 mb-2.5">
            <h2 className="text-[11px] font-ui font-bold tracking-[0.16em] text-slate-200 uppercase">
              More Like This
            </h2>
            <span className="text-[10px] font-sans text-slate-400 tracking-wide">
              Aditya Studio <span aria-hidden="true" className="mx-1 text-slate-600">·</span> 2 Worlds
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {/* Play Duo Chess */}
            <a
              href="https://playduochess.ai.studio"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => sound.playMenuClick()}
              className="group relative overflow-hidden flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#070e1b]/90 p-2.5 text-left backdrop-blur-md transition-[transform,border-color,background-color,box-shadow] duration-150 hover:border-amber-400/50 hover:bg-[#0b1322]/95 hover:shadow-[0_8px_24px_-6px_rgba(245,158,11,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 active:scale-[0.99]"
              aria-label="Play Duo Chess — Strategy & AI Chess"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/45 to-transparent opacity-60 transition-opacity duration-150 group-hover:opacity-100"
              />
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-400/25 bg-gradient-to-br from-amber-500/15 to-amber-900/10 text-amber-300 transition-transform duration-150 group-hover:scale-105"
                  aria-hidden="true"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 20h14" />
                    <path d="M6.5 16.5h11l-1-6.5-4.5-4-4.5 4-1 6.5Z" />
                    <path d="M12 6V3" />
                    <path d="M10.5 4.5h3" />
                    <circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-ui font-bold tracking-wide text-slate-100 group-hover:text-amber-200 transition-colors truncate">
                    Play Duo Chess
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-sans text-slate-400 truncate mt-0.5">
                    <span className="text-amber-300/90 font-medium shrink-0">Strategy &amp; AI</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="font-mono text-[9.5px] text-slate-400 truncate">playduochess.ai.studio</span>
                  </div>
                </div>
              </div>
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 transition-all duration-150 group-hover:bg-amber-400/10 group-hover:text-amber-300"
              >
                <ArrowUpRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </a>

            {/* Last Sanctuary: Ultimate Survival World */}
            <a
              href="https://last-sanctuary-ultimate-survival-world.ai.studio"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => sound.playMenuClick()}
              className="group relative overflow-hidden flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#070e1b]/90 p-2.5 text-left backdrop-blur-md transition-[transform,border-color,background-color,box-shadow] duration-150 hover:border-emerald-400/50 hover:bg-[#091520]/95 hover:shadow-[0_8px_24px_-6px_rgba(16,185,129,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 active:scale-[0.99]"
              aria-label="Last Sanctuary: Ultimate Survival World — Open-World Survival"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/45 to-transparent opacity-60 transition-opacity duration-150 group-hover:opacity-100"
              />
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-emerald-400/25 bg-gradient-to-br from-emerald-500/15 to-teal-900/10 text-emerald-300 transition-transform duration-150 group-hover:scale-105"
                  aria-hidden="true"
                >
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-ui font-bold tracking-wide text-slate-100 group-hover:text-emerald-200 transition-colors truncate">
                    Last Sanctuary: Ultimate Survival World
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-sans text-slate-400 truncate mt-0.5">
                    <span className="text-emerald-300/90 font-medium shrink-0">Survival World</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="font-mono text-[9.5px] text-slate-400 truncate">last-sanctuary-ultimate-survival-world.ai.studio</span>
                  </div>
                </div>
              </div>
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 transition-all duration-150 group-hover:bg-emerald-400/10 group-hover:text-emerald-300"
              >
                <ArrowUpRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </a>
          </div>
        </section>
      </div>

      {/* Bottom Bar: Sync, Control Guidelines & Studio Signature */}
      <div className="flex items-end justify-between w-full max-w-6xl mx-auto pointer-events-none">
        <div className="text-left font-mono pointer-events-auto">
          <div className="flex items-center gap-1.5 text-cyan-400 text-xs font-bold tracking-wider">
            <Globe className="w-3.5 h-3.5 text-cyan-400" />
            <span>AUTHORITATIVE 25HZ SYNC</span>
          </div>
          <div className="text-[10px] text-cyan-300/75 tracking-wider mt-0.5">
            [WASD] DRIVE &middot; [SPACE] BOOST &middot; [SHIFT] DRIFT
          </div>
        </div>

        {/* Studio Signature Right Wing */}
        <div className="text-right font-mono pointer-events-auto hidden sm:block">
          <div className="flex items-center justify-end gap-2 text-xs tracking-wider">
            <span className="flex items-center gap-1.5 text-slate-300 font-bold">
              <span className="text-amber-400 text-[11px]">★</span>
              <span className="text-slate-400 text-[10px]">OWNER:</span>
              <span className="text-white font-ui font-black tracking-wider text-[11px]">ADITYA</span>
            </span>
            <span className="text-cyan-500/40">|</span>
            <span className="bg-gradient-to-r from-orange-400 via-amber-200 to-emerald-400 bg-clip-text text-transparent font-bold tracking-widest text-[11px]">
              MADE IN INDIA 🇮🇳
            </span>
          </div>
          <div className="text-[9px] text-slate-500 tracking-wider mt-0.5">
            SECTOR-IND // ORBITAL RACING PROTOCOL
          </div>
        </div>
      </div>

      {/* Multiplayer Sector Matchmaking Dialog */}
      {showMultiplayerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm pointer-events-auto">
          <div className="w-full max-w-md bg-slate-950 border border-cyan-500/40 rounded-2xl p-5 shadow-[0_0_30px_rgba(0,240,255,0.25)] text-left relative">
            <button
              onClick={() => setShowMultiplayerModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-3">
              <Users className="w-5 h-5 text-cyan-400" />
              <h2 className="text-lg font-ui font-black uppercase text-white tracking-wider">
                Multiplayer Hyper-Circuit
              </h2>
            </div>
            <p className="text-xs text-slate-300 mb-4">
              Engage with pilots across the galaxy or create a dedicated private sector code.
            </p>

            <div className="space-y-2.5">
              <button
                onClick={() => {
                  setShowMultiplayerModal(false);
                  onQuickMatch();
                }}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-ui font-black uppercase text-xs tracking-wider flex items-center justify-between hover:opacity-95 shadow-md"
              >
                <span>QUICK MATCH (AUTOMATIC FINDER)</span>
                <Play className="w-4 h-4 fill-slate-950" />
              </button>

              <button
                onClick={() => {
                  setShowMultiplayerModal(false);
                  onOpenCreateRoom();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 font-ui font-black uppercase text-xs tracking-wider flex items-center justify-between hover:bg-cyan-950/40"
              >
                <span>CREATE PRIVATE SECTOR</span>
                <Zap className="w-4 h-4 text-cyan-400" />
              </button>

              <button
                onClick={() => {
                  setShowMultiplayerModal(false);
                  onOpenJoinRoom();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 border border-fuchsia-500/40 hover:border-fuchsia-400 text-fuchsia-300 font-ui font-black uppercase text-xs tracking-wider flex items-center justify-between hover:bg-fuchsia-950/40"
              >
                <span>JOIN SECTOR CODE</span>
                <Globe className="w-4 h-4 text-fuchsia-400" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
