import React, { useRef, useState, useEffect } from 'react';
import {
  Zap,
  Pause,
  Camera,
  AlertTriangle,
  RotateCcw,
  Wind,
  ChevronsUp,
  ChevronsDown,
  Radio,
  Flame,
  Eye,
  Crosshair,
  Rocket,
  ShieldCheck,
  Cpu,
  Map,
  Layers,
  ChevronDown,
  ChevronUp,
  Thermometer,
  HeartPulse,
  BookOpen,
} from 'lucide-react';
import {
  ActivePowerUp,
  BeamTelemetry,
  CameraMode,
  DynamicTrackEvent,
  PlayerInput,
  ShipDamageZones,
  MissileTelemetry,
  ActiveShieldTelemetry,
  MinimapTelemetry,
  GameMode,
  CosmicPairLiveTelemetry,
  QuantumCountdownTelemetry,
  CosmicBiomeDefinition,
  COSMIC_BIOMES,
  TacticalModuleTelemetry,
  RadioTelemetry,
  GhostTelemetry,
  CosmicWeatherTelemetry,
  RivalRadioChatter,
  BossDreadnoughtTelemetry,
  JuggernautModeTelemetry,
} from '../types';
import { CockpitOverlay } from './CockpitOverlay';
import { ActiveJunctionTelemetry, BranchRouteDirection } from '../game/junctionSystem';
import { COSMIC_40_EVENTS } from '../game/catastrophe/cosmicSystems';
import { getFinalCollapseEventByNumber } from '../game/finalCollapse/finalCollapse100EventsCatalog';
import { getMasterEventByElapsedSeconds } from '../game/finalCollapse/finalCollapseMaster100Timeline';
import { CompactEventAlertBar } from './QuantumEventAlertHUD';
import { JunctionHUD } from './JunctionHUD';
import { InteractiveMinimap } from './InteractiveMinimap';
import { ModeHUDTelemetry } from '../game/modeManager';
import { SingularityTelemetry } from '../game/blackHoleSystem';
import type { BlackHoleCinematicTelemetry } from '../game/blackHoleCinematicManager';
import { Submode10StagesModal } from './Submode10StagesModal';
import { sound } from '../game/audio';
import { loadScreenLayout, DEFAULT_AV_HUD_LAYOUT } from '../game/layout/layoutStorage';
import { useViewportFrame } from '../hooks/useViewportFrame';
import { LifeIndicatorHUD } from './LifeIndicatorHUD';
import type { LifeTelemetry } from '../game/lifeSystem';

interface RaceHUDProps {
  speed: number;
  boost: number;
  currentLap: number;
  totalLaps: number;
  rank: number;
  totalPlayers: number;
  checkpoint: number;
  totalCheckpoints: number;
  countdown: number | null;
  activeEvent: DynamicTrackEvent | null;
  hazardHitMessage: string | null;
  shortcutMessage: string | null;
  powerUps: ActivePowerUp[];
  hullHealth: number;
  sessionCredits: number;
  distanceMeters: number;
  milestoneMessage: string | null;
  isWrongWay: boolean;
  destroyedMessage: string | null;
  respawnTimeRemaining: number;
  currentLapMs: number;
  bestLapMs: number;
  cameraMode: CameraMode;
  gameMode?: GameMode;
  trackId?: string;
  damageZones?: ShipDamageZones;
  isSpectator?: boolean;
  spectatorTargetName?: string;
  onNextSpectatorTarget?: () => void;
  onTogglePause: () => void;
  onToggleCamera: () => void;
  onToggleWholeBlackHoleCamera?: () => void;
  onInputChange?: (input: Partial<PlayerInput>) => void;
  onRecover?: () => void;
  coreTemperature?: number;
  beamTelemetry?: BeamTelemetry | null;
  junctionTelemetry?: ActiveJunctionTelemetry | null;
  onSelectRoute?: (direction: BranchRouteDirection) => void;
  onCommitRoute?: () => void;
  modeTelemetry?: ModeHUDTelemetry | null;
  singularityTelemetry?: SingularityTelemetry | null;
  missileTelemetry?: MissileTelemetry | null;
  activeShieldTelemetry?: ActiveShieldTelemetry | null;
  minimapTelemetry?: MinimapTelemetry | null;
  onFireMissile?: () => void;
  onActivateShield?: () => void;
  onToggleMinimapMode?: () => void;
  onZoomInMinimap?: () => void;
  onZoomOutMinimap?: () => void;
  onResetMinimapZoom?: () => void;
  onToggleMinimapExpand?: () => void;
  isAIRaceActive?: boolean;
  isAIDebugOpen?: boolean;
  onToggleAIDebug?: () => void;
  isIntroActive?: boolean;
  cosmicPairTelemetry?: CosmicPairLiveTelemetry | null;
  quantumCountdownTelemetry?: QuantumCountdownTelemetry | null;
  activeCosmicBiome?: CosmicBiomeDefinition | null;
  activeRouteBranchName?: string;
  onSetCountdownDuration?: (seconds: number) => void;
  onCycleCosmicBiome?: () => void;
  onToggleCountdownMute?: () => void;
  isCountdownMuted?: boolean;
  blackHoleCinematicTelemetry?: BlackHoleCinematicTelemetry | null;
  onTriggerCollapse?: () => void;
  onJumpToEvent?: (eventIndex: number) => void;
  photoModeActive?: boolean;
  onOpenPhotoMode?: () => void;
  tacticalTelemetry?: TacticalModuleTelemetry | null;
  onActivateTacticalModule?: () => void;
  onCycleTacticalModule?: () => void;
  radioTelemetry?: RadioTelemetry | null;
  onNextRadioStation?: () => void;
  onToggleRadioPlay?: () => void;
  ghostTelemetry?: GhostTelemetry | null;
  cosmicWeatherTelemetry?: CosmicWeatherTelemetry | null;
  rivalChatter?: RivalRadioChatter | null;
  bossTelemetry?: BossDreadnoughtTelemetry | null;
  juggernautTelemetry?: JuggernautModeTelemetry | null;
  lifeTelemetry?: LifeTelemetry | null;
}

const SECTOR_NAMES: Record<string, string> = {
  circuit_alpha: 'SECTOR ALPHA',
  neon_orbit: 'NEON ORBIT',
  void_rift: 'VOID RIFT',
  asteroid_run: 'ASTEROID RUN',
  cosmic_ring: 'COSMIC RING',
  quantum_highway: 'QUANTUM HWY',
  nebula_rift: 'NEBULA RIFT',
};

interface CircularCountdownIndicatorProps {
  remainingMs: number;
  initialMs?: number;
  isCollapseActive: boolean;
  eventIndex: number;
  currentEventTitle?: string;
  currentEventWarning?: string;
  nextEventTime?: string;
  nextEventTitle?: string;
  currentEventDef?: (typeof COSMIC_40_EVENTS)[0] | null;
  nextEventDef?: (typeof COSMIC_40_EVENTS)[0] | null;
  destructionDist?: number | null;
  gravityStress: number;
  eventHorizonDist: number;
  onTriggerCollapse?: () => void;
  onOpenStages?: () => void;
  showDetails?: boolean;
  onToggleDetails?: () => void;
}

const CircularCountdownIndicator: React.FC<CircularCountdownIndicatorProps> = ({
  remainingMs,
  initialMs = 900000,
  isCollapseActive,
  eventIndex,
  currentEventTitle,
  currentEventWarning,
  nextEventTime,
  nextEventTitle,
  currentEventDef,
  nextEventDef,
  destructionDist,
  onTriggerCollapse,
  onOpenStages,
  showDetails,
  onToggleDetails,
}) => {
  const safeInitialMs = Math.max(1000, initialMs);
  const safeRemainingMs = Math.max(0, Math.min(safeInitialMs, remainingMs));
  const remainingFraction = isCollapseActive ? 0 : safeRemainingMs / safeInitialMs;

  const totalSec = Math.floor(safeRemainingMs / 1000);
  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec % 60;
  const hundredths = Math.floor((safeRemainingMs % 1000) / 10);
  const displayMinSec = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  const displayHundredths = `.${String(hundredths).padStart(2, '0')}`;

  const radius = 37;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - remainingFraction);

  const isZeroHour = isCollapseActive || safeRemainingMs <= 0;
  const isImminent = !isZeroHour && (totalSec <= 30 || remainingFraction <= 0.08);
  const isCritical = !isZeroHour && !isImminent && (totalSec <= 90 || remainingFraction <= 0.22);
  const isAdvisory = !isZeroHour && !isImminent && !isCritical && (totalSec <= 450 || remainingFraction <= 0.5);

  const tipAngleDeg = remainingFraction * 360 - 90;
  const tipAngleRad = (tipAngleDeg * Math.PI) / 180;
  const tipX = 50 + radius * Math.cos(tipAngleRad);
  const tipY = 50 + radius * Math.sin(tipAngleRad);

  return (
    <div
      className={`flex items-center gap-2 sm:gap-3.5 px-2.5 sm:px-4 py-1.5 vr-cut-md transition-colors max-w-[calc(100vw-1rem)] ${
        isZeroHour ? 'vr-panel-crimson border-red-500/80' : 'vr-panel'
      }`}
    >
      {/* Circular Progress Indicator */}
      <div className="relative w-12 h-12 sm:w-16 sm:h-16 shrink-0 flex items-center justify-center">
        <svg className="w-full h-full -rotate-90 select-none overflow-visible" viewBox="0 0 100 100">
          <defs>
            <linearGradient id="quantumCountdownGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00f0ff" />
              <stop offset="35%" stopColor="#38bdf8" />
              <stop offset="65%" stopColor="#c084fc" />
              <stop offset="85%" stopColor="#fb923c" />
              <stop offset="100%" stopColor="#ef4444" />
            </linearGradient>
          </defs>

          <circle cx="50" cy="50" r={radius} fill="rgba(4, 9, 24, 0.88)" stroke="#0f172a" strokeWidth="5.5" />
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke={isZeroHour ? '#ef4444' : '#00f0ff'}
            strokeWidth="0.8"
            strokeDasharray="1.5 5.5"
            strokeOpacity="0.35"
          />
          <line x1="50" y1="5" x2="50" y2="9" stroke="rgba(0,240,255,0.6)" strokeWidth="1.2" />
          <line x1="95" y1="50" x2="91" y2="50" stroke="rgba(0,240,255,0.4)" strokeWidth="1.2" />
          <line x1="50" y1="95" x2="50" y2="91" stroke="rgba(239,68,68,0.5)" strokeWidth="1.2" />
          <line x1="5" y1="50" x2="9" y2="50" stroke="rgba(0,240,255,0.4)" strokeWidth="1.2" />

          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="url(#quantumCountdownGradient)"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            style={{ transition: 'stroke-dashoffset 0.15s linear' }}
          />

          {remainingFraction > 0.01 && <circle cx={tipX} cy={tipY} r="2.6" fill="#ffffff" />}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none tabular-nums">
          <span
            className={`text-[6.5px] sm:text-[7.5px] font-mono font-bold tracking-wider uppercase leading-none ${
              isZeroHour ? 'text-red-400' : isImminent ? 'text-rose-400' : isCritical ? 'text-amber-400' : 'text-cyan-400'
            }`}
          >
            {isZeroHour ? 'COLLAPSE' : 'T-MINUS'}
          </span>
          <div className="flex items-baseline justify-center font-mono font-black tracking-tight leading-none mt-0.5">
            <span
              className={`text-[11px] sm:text-[13px] ${
                isZeroHour ? 'text-red-400' : isImminent ? 'text-rose-400' : isCritical ? 'text-amber-300' : 'text-cyan-200'
              }`}
            >
              {displayMinSec}
            </span>
            <span className="text-[7px] ml-0.5 text-cyan-400/80">{displayHundredths}</span>
          </div>
          <span className="text-[6px] sm:text-[7px] font-mono font-bold leading-none mt-0.5 text-slate-300">
            {isZeroHour ? '0%' : `${Math.round(remainingFraction * 100)}%`}
          </span>
        </div>
      </div>

      {/* Stage & Event Information */}
      <div className="flex flex-col min-w-0 max-w-[140px] sm:max-w-[240px] lg:max-w-[310px]">
        <div className="flex items-center gap-1.5 text-[8px] sm:text-[9px] font-mono leading-none">
          <span className={`font-bold uppercase ${isZeroHour ? 'text-red-400' : isAdvisory ? 'text-sky-300' : 'text-cyan-300'}`}>
            {isZeroHour ? 'Critical 00:00' : 'Submode 10'}
          </span>
          {(nextEventTime || nextEventDef?.countdownTime) && !isZeroHour && (
            <span className="hidden sm:inline text-amber-300 font-semibold truncate ml-auto">
              Next {nextEventTime || nextEventDef?.countdownTime} {nextEventTitle ? `· ${nextEventTitle}` : ''}
            </span>
          )}
          {destructionDist !== null && destructionDist !== undefined && isZeroHour && (
            <span className="text-amber-300 font-semibold ml-auto tabular-nums">
              Front {destructionDist}m
            </span>
          )}
        </div>

        <div className="text-[10px] sm:text-xs font-ui font-bold text-white truncate tracking-wide mt-0.5">
          E{String(eventIndex).padStart(2, '0')}: {currentEventTitle || currentEventDef?.name || 'Singularity Activation'}
        </div>

        <div className="text-[8px] sm:text-[9px] font-mono text-cyan-200/85 truncate leading-tight">
          {currentEventWarning || currentEventDef?.cause || currentEventDef?.subtitle || 'Gravitational anomaly detected'}
        </div>
      </div>

      {/* Submode Actions */}
      <div className="flex items-center gap-1.5 shrink-0 pl-1.5 border-l border-white/10">
        {onOpenStages && (
          <button
            onClick={onOpenStages}
            className="vr-panel-violet vr-cut-sm min-h-[30px] px-2 py-1 text-purple-200 hover:text-white text-[9px] font-mono font-bold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
            title="Open Submode 10 Event Stages Catalog [C]"
          >
            <BookOpen className="w-3 h-3 text-cyan-300 shrink-0" />
            <span className="hidden sm:inline">Stages [C]</span>
            <span className="sm:hidden">[C]</span>
          </button>
        )}

        {onTriggerCollapse && !isZeroHour && (
          <button
            onClick={onTriggerCollapse}
            className="vr-cut-sm min-h-[30px] px-2 py-1 bg-gradient-to-r from-red-600 to-amber-500 text-white font-mono font-black text-[9px] tracking-wider border border-amber-300/60 cursor-pointer transition-transform active:scale-95 whitespace-nowrap"
            title="Fast-forward countdown to 00:00 Final Collapse"
          >
            00:00
          </button>
        )}

        {onToggleDetails && (
          <button
            onClick={onToggleDetails}
            className="vr-panel vr-cut-sm min-w-[30px] min-h-[30px] flex items-center justify-center text-purple-300 hover:text-white cursor-pointer"
            title="Toggle Detailed Gravitational Telemetry"
            aria-label="Toggle Gravitational Telemetry"
          >
            {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>
    </div>
  );
};

export const RaceHUD: React.FC<RaceHUDProps> = ({
  speed,
  boost,
  currentLap,
  totalLaps,
  rank,
  totalPlayers,
  countdown,
  shortcutMessage,
  powerUps,
  hullHealth,
  milestoneMessage,
  currentLapMs,
  cameraMode,
  gameMode,
  trackId = 'circuit_alpha',
  damageZones,
  onTogglePause,
  onToggleCamera,
  onToggleWholeBlackHoleCamera,
  onInputChange,
  onRecover,
  coreTemperature = 320,
  beamTelemetry,
  junctionTelemetry,
  onSelectRoute,
  onCommitRoute,
  modeTelemetry,
  singularityTelemetry,
  missileTelemetry,
  activeShieldTelemetry,
  minimapTelemetry,
  onFireMissile,
  onActivateShield,
  onToggleMinimapMode,
  onZoomInMinimap,
  onZoomOutMinimap,
  onResetMinimapZoom,
  onToggleMinimapExpand,
  isAIRaceActive,
  isAIDebugOpen,
  onToggleAIDebug,
  isIntroActive,
  quantumCountdownTelemetry,
  activeRouteBranchName = 'MAIN ACCRETION CORRIDOR',
  blackHoleCinematicTelemetry,
  onTriggerCollapse,
  onJumpToEvent,
  onOpenPhotoMode,
  tacticalTelemetry,
  onActivateTacticalModule,
  onCycleTacticalModule,
  radioTelemetry,
  onNextRadioStation,
  onToggleRadioPlay,
  ghostTelemetry,
  cosmicWeatherTelemetry,
  rivalChatter,
  bossTelemetry,
  juggernautTelemetry,
  lifeTelemetry,
}) => {
  const frame = useViewportFrame();
  const [hudMode, setHudMode] = useState<'TACTICAL' | 'COMPACT' | 'MINIMAL'>('COMPACT');
  const [showMinimap, setShowMinimap] = useState(true);
  const [showDetails, setShowDetails] = useState(false);
  const [isStagesModalOpen, setIsStagesModalOpen] = useState(false);
  const [hudLayoutConfig] = useState(() => loadScreenLayout('AV_HUD', DEFAULT_AV_HUD_LAYOUT).elements);

  const [hullWarningMessage, setHullWarningMessage] = useState<{ text: string; severity: 'ALERT' | 'CRITICAL' | 'FATAL' } | null>(null);
  const lastTriggeredThresholdRef = useRef<number>(100);
  const lastWarningTimeRef = useRef<number>(0);
  const prevHullRef = useRef<number>(hullHealth);

  useEffect(() => {
    const currentHp = Math.max(0, Math.min(100, hullHealth));
    prevHullRef.current = currentHp;

    if (currentHp > lastTriggeredThresholdRef.current + 5) {
      if (currentHp >= 76) lastTriggeredThresholdRef.current = 100;
      else if (currentHp >= 41) lastTriggeredThresholdRef.current = 75;
      else if (currentHp >= 16) lastTriggeredThresholdRef.current = 40;
    }

    const now = Date.now();
    const canTrigger = now - lastWarningTimeRef.current > 2500;

    if (currentHp === 0 && lastTriggeredThresholdRef.current > 0) {
      lastTriggeredThresholdRef.current = 0;
      lastWarningTimeRef.current = now;
      setHullWarningMessage({ text: 'Ship Disabled', severity: 'FATAL' });
      sound.playAlarmAlert();
      const t = setTimeout(() => setHullWarningMessage(null), 4000);
      return () => clearTimeout(t);
    } else if (currentHp > 0 && currentHp <= 15 && lastTriggeredThresholdRef.current > 15 && canTrigger) {
      lastTriggeredThresholdRef.current = 15;
      lastWarningTimeRef.current = now;
      setHullWarningMessage({ text: 'Structural Failure Imminent', severity: 'CRITICAL' });
      sound.playAlarmAlert();
      const t = setTimeout(() => setHullWarningMessage(null), 3500);
      return () => clearTimeout(t);
    } else if (currentHp > 15 && currentHp <= 40 && lastTriggeredThresholdRef.current > 40 && canTrigger) {
      lastTriggeredThresholdRef.current = 40;
      lastWarningTimeRef.current = now;
      setHullWarningMessage({ text: 'Hull Critical', severity: 'CRITICAL' });
      sound.playAlarmAlert();
      const t = setTimeout(() => setHullWarningMessage(null), 3000);
      return () => clearTimeout(t);
    } else if (currentHp > 40 && currentHp <= 75 && lastTriggeredThresholdRef.current > 75 && canTrigger) {
      lastTriggeredThresholdRef.current = 75;
      lastWarningTimeRef.current = now;
      setHullWarningMessage({ text: 'Hull Damage Detected', severity: 'ALERT' });
      const t = setTimeout(() => setHullWarningMessage(null), 2500);
      return () => clearTimeout(t);
    }
  }, [hullHealth]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'c' || e.key === 'C') {
        setIsStagesModalOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      const isNarrow = window.innerWidth < 1024 || window.innerHeight / window.innerWidth > 1.15;
      if (isNarrow) {
        setHudMode(prev => (prev === 'TACTICAL' ? 'COMPACT' : prev));
      }
      setShowMinimap(true);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const [stickPos, setStickPos] = useState({ x: 0, y: 0 });
  const [touchActive, setTouchActive] = useState(false);
  const joystickRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);

  const formatMinSec = (ms: number) => {
    if (ms <= 0) return '00:00';
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const formatHundredths = (ms: number) => {
    if (ms <= 0) return '00';
    const hundredths = Math.floor((ms % 1000) / 10);
    return hundredths.toString().padStart(2, '0');
  };

  const releaseJoystick = (target?: HTMLElement | null, pointerId?: number | null) => {
    if (target && pointerId !== null && pointerId !== undefined) {
      try {
        if (target.hasPointerCapture?.(pointerId)) {
          target.releasePointerCapture(pointerId);
        }
      } catch (_) {}
    }
    pointerIdRef.current = null;
    setTouchActive(false);
    setStickPos({ x: 0, y: 0 });
    onInputChange?.({ steer: 0, throttle: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (_) {}
    setTouchActive(true);
    updateJoystick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== pointerIdRef.current) return;
    e.preventDefault();
    updateJoystick(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== pointerIdRef.current) return;
    e.preventDefault();
    releaseJoystick(e.currentTarget, e.pointerId);
  };

  const updateJoystick = (clientX: number, clientY: number) => {
    if (!joystickRef.current) return;
    const rect = joystickRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let deltaX = clientX - centerX;
    let deltaY = clientY - centerY;
    const maxRadius = Math.max(12, (rect.width / 2) * 0.72);

    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    if (distance > maxRadius) {
      deltaX = (deltaX / distance) * maxRadius;
      deltaY = (deltaY / distance) * maxRadius;
    }

    setStickPos({ x: deltaX, y: deltaY });

    const normX = Math.max(-1, Math.min(1, deltaX / maxRadius));
    const normY = Math.max(-1, Math.min(1, -deltaY / maxRadius));
    const curve = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 1.15);

    onInputChange?.({
      steer: Math.abs(normX) > 0.05 ? curve(normX) : 0,
      throttle: Math.abs(normY) > 0.05 ? curve(normY) : 0,
    });
  };

  const sectorTitle = SECTOR_NAMES[trackId] || 'SECTOR ALPHA';

  const isSubmode10Active =
    gameMode === 'BLACK_HOLE' &&
    (modeTelemetry?.blackHoleSubmode === 10 || blackHoleCinematicTelemetry?.submode === 'FINAL_COLLAPSE');

  const countdownRemainingMs =
    isIntroActive || countdown !== null
      ? 900000
      : quantumCountdownTelemetry?.remainingMs !== undefined
      ? quantumCountdownTelemetry.remainingMs
      : blackHoleCinematicTelemetry?.finalCountdown !== null &&
        blackHoleCinematicTelemetry?.finalCountdown !== undefined
      ? blackHoleCinematicTelemetry.finalCountdown * 1000
      : 900000;

  const clockElapsedSeconds =
    isIntroActive || countdown !== null
      ? 0
      : quantumCountdownTelemetry?.elapsedMs !== undefined
      ? Math.max(0, Math.min(900, quantumCountdownTelemetry.elapsedMs / 1000))
      : Math.max(0, Math.min(900, (900000 - countdownRemainingMs) / 1000));

  const clockMasterInfo = getMasterEventByElapsedSeconds(clockElapsedSeconds);
  const masterEvent = clockMasterInfo.currentEvent;
  const masterNextEvent = clockMasterInfo.nextEvent;
  const currentEventIdx = masterEvent.eventNumber;
  const nextCollapseEvent = currentEventIdx < 100 ? getFinalCollapseEventByNumber(currentEventIdx + 1) : null;
  const nextEventCountdownTime = masterNextEvent
    ? masterNextEvent.displayTime
    : nextCollapseEvent
    ? nextCollapseEvent.countdownDisplay
    : '00:00';
  const currentEventDef = COSMIC_40_EVENTS[Math.min(COSMIC_40_EVENTS.length - 1, Math.max(0, currentEventIdx - 1))];
  const nextEventDef = currentEventIdx < 100 ? COSMIC_40_EVENTS[Math.min(COSMIC_40_EVENTS.length - 1, currentEventIdx)] : null;
  const gravityStress = Math.min(
    100,
    Math.round(singularityTelemetry?.tidalStress ? singularityTelemetry.tidalStress * 100 : currentEventIdx * 1.0)
  );
  const eventHorizonDist = Math.max(
    10,
    Math.round(singularityTelemetry?.distanceToHorizon ?? 3800 - currentEventIdx * 35)
  );
  const junctionDistanceVal = junctionTelemetry?.distanceToJunction
    ? `${Math.round(junctionTelemetry.distanceToJunction)}M`
    : currentLap === 1
    ? 'LOCKED (LAP 1)'
    : 'APPROACHING';
  const currentRouteVal = activeRouteBranchName || (currentLap === 1 ? 'STANDARD' : 'BRANCH');

  const isCollapseActive =
    blackHoleCinematicTelemetry?.finalCountdown === 0 ||
    currentEventIdx >= 100 ||
    (quantumCountdownTelemetry ? quantumCountdownTelemetry.remainingMs <= 0 : false) ||
    countdownRemainingMs <= 0;
  const destructionDist = blackHoleCinematicTelemetry?.destructionFrontDistance;

  const displayCoreTemp = Math.round(coreTemperature);
  const isOverheating = displayCoreTemp >= 850;
  const isCriticalHeat = displayCoreTemp >= 1050;
  const tempProgress = Math.max(0, Math.min(100, Math.round(((displayCoreTemp - 200) / 1000) * 100)));

  const speedArcRatio = Math.max(0, Math.min(1, Math.abs(speed) / 520));
  const speedArcCircumference = 125;
  const speedArcOffset = speedArcCircumference * (1 - speedArcRatio);

  const cycleHudMode = () => {
    setHudMode(curr => (curr === 'COMPACT' ? 'TACTICAL' : curr === 'TACTICAL' ? 'MINIMAL' : 'COMPACT'));
  };

  const stickVectorX = Math.max(-36, Math.min(36, stickPos.x));
  const stickVectorY = Math.max(-36, Math.min(36, stickPos.y));

  return (
    <div
      className={`absolute inset-0 pointer-events-none z-20 select-none p-1.5 sm:p-3 safe-pad flex flex-col justify-between overflow-hidden ${
        gameMode === 'BLACK_HOLE' ? 'bh-race-hud' : ''
      }`}
    >
      {/* 3D First-Person Cockpit Overlay */}
      <CockpitOverlay
        cameraMode={cameraMode}
        speed={speed}
        boost={boost}
        hullHealth={hullHealth}
        coreTemperature={coreTemperature}
        steerInput={stickPos.x}
        throttleInput={1}
        isBoosting={boost > 10}
        damageZones={damageZones}
      />

      {/* Dynamic Cosmic Weather Hazard Banner */}
      {cosmicWeatherTelemetry && cosmicWeatherTelemetry.currentWeather !== 'CLEAR_COSMIC' && (
        <div className="absolute top-20 inset-x-0 flex justify-center pointer-events-none z-35 px-4">
          <div
            className="vr-panel vr-cut-sm flex items-center gap-2.5 px-4 py-1.5"
            style={{ borderColor: cosmicWeatherTelemetry.color }}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" style={{ color: cosmicWeatherTelemetry.color }} />
            <div className="flex flex-col">
              <span
                className="text-xs font-ui font-bold tracking-wider tabular-nums"
                style={{ color: cosmicWeatherTelemetry.color }}
              >
                {cosmicWeatherTelemetry.title} · {Math.ceil(cosmicWeatherTelemetry.timeRemainingSeconds)}s
              </span>
              <span className="text-[10px] font-mono text-slate-300">{cosmicWeatherTelemetry.description}</span>
            </div>
          </div>
        </div>
      )}

      {/* AI Rival Tactical Radio Chatter */}
      {rivalChatter && (
        <div className="absolute top-32 left-4 sm:left-8 z-35 pointer-events-none max-w-sm">
          <div
            className="vr-panel vr-cut-md flex items-center gap-3 p-3"
            style={{ borderColor: rivalChatter.avatarColor }}
          >
            <div
              className="w-8 h-8 vr-cut-sm flex items-center justify-center font-ui font-black text-xs text-[#020611] shrink-0"
              style={{ backgroundColor: rivalChatter.avatarColor }}
            >
              {rivalChatter.pilotName.charAt(0)}
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-ui font-bold text-white truncate">{rivalChatter.pilotName}</span>
                <span className="text-[10px] font-mono text-slate-400">{rivalChatter.callsign}</span>
              </div>
              <span className="text-[11px] font-mono text-cyan-200 mt-0.5">"{rivalChatter.message}"</span>
            </div>
          </div>
        </div>
      )}

      {/* Megastructure Boss Dreadnought HUD */}
      {bossTelemetry && bossTelemetry.isActive && (
        <div className="absolute top-20 inset-x-0 flex justify-center pointer-events-none z-40 px-4">
          <div
            className={`w-full max-w-xl p-3 vr-cut-md flex flex-col gap-1.5 ${
              bossTelemetry.incomingBarrageWarning ? 'vr-panel-crimson border-red-400 animate-pulse' : 'vr-panel-crimson'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-ui font-bold tracking-wider text-red-300 truncate">
                {bossTelemetry.bossName} · Phase {bossTelemetry.phase}
              </span>
              <span className="font-mono text-[11px] text-slate-300 tabular-nums shrink-0">
                Shield {bossTelemetry.shieldPercent}% · HP {bossTelemetry.totalHealth}/{bossTelemetry.maxTotalHealth}
              </span>
            </div>

            <div className="w-full h-2.5 bg-slate-950 border border-red-500/35 p-[1px] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-600 via-rose-500 to-amber-400 vr-segmented-mask transition-all duration-150"
                style={{ width: `${Math.max(0, Math.min(100, (bossTelemetry.totalHealth / bossTelemetry.maxTotalHealth) * 100))}%` }}
              />
            </div>

            <div className="grid grid-cols-4 gap-1.5 pt-0.5">
              {bossTelemetry.weakPoints.map(wp => (
                <div
                  key={wp.id}
                  className={`px-1.5 py-0.5 vr-cut-sm text-[9px] font-mono border text-center tabular-nums ${
                    wp.destroyed
                      ? 'bg-slate-950/60 border-slate-800 text-slate-500 line-through'
                      : 'bg-[#030713] border-cyan-400/55 text-cyan-300'
                  }`}
                >
                  <span className="truncate block">{wp.name.split(' ')[0]}</span>
                  <span>{wp.destroyed ? 'Destroyed' : `${wp.health} HP`}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Asymmetrical Juggernaut Mode HUD Banner */}
      {juggernautTelemetry && juggernautTelemetry.isActive && (
        <div className="absolute top-20 inset-x-0 flex justify-center pointer-events-none z-40 px-4">
          <div className="w-full max-w-lg p-3 vr-panel-amber vr-cut-md flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-ui font-bold tracking-wider text-amber-300 truncate">
                {juggernautTelemetry.juggernautName} · Extraction Gate
              </span>
              <span className="font-mono text-[11px] text-slate-300 tabular-nums shrink-0">
                Gate {juggernautTelemetry.distanceToEscapeGateMeters}m · {juggernautTelemetry.interceptorsRemaining}/{juggernautTelemetry.totalInterceptors} Interceptors
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-950 border border-amber-500/35 p-[1px] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 vr-segmented-mask transition-all duration-150"
                style={{ width: `${juggernautTelemetry.escapeProgressPercent}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* 1. UNIFIED TOP COCKPIT VISOR */}
      <div className="w-full flex flex-col items-center gap-1.5 z-30">
        <div
          style={{
            maxWidth: hudLayoutConfig.hud_cockpit_visor?.widthPx
              ? `min(${hudLayoutConfig.hud_cockpit_visor.widthPx}px, 100%)`
              : '100%',
          }}
          className="relative w-full vr-panel vr-cut-md px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-2 pointer-events-auto overflow-x-auto"
        >
          <span aria-hidden="true" className="pointer-events-none absolute top-0 inset-x-6 h-[1.5px] bg-gradient-to-r from-cyan-400 via-sky-400/40 to-rose-500/80" />
          {/* Left Telemetry Wing */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
            <div className="hidden lg:flex flex-col">
              <span className="text-cyan-300 font-ui font-black tracking-[0.16em] text-xs leading-none">
                VOID-RIDER
              </span>
              <span className="text-[8px] font-mono text-slate-400 tracking-wider mt-0.5">{sectorTitle}</span>
            </div>

            {/* Position & Lap */}
            <div className="flex items-center gap-1.5 bg-[#030816]/85 border border-cyan-500/30 vr-cut-sm px-2 py-1 font-mono text-xs tabular-nums">
              <span className="text-slate-400 text-[10px]">P</span>
              <span className="text-cyan-300 font-black">{String(rank || 1).padStart(2, '0')}</span>
              <span className="text-slate-600">/</span>
              <span className="text-slate-400 text-[10px]">{String(totalPlayers || 1).padStart(2, '0')}</span>
              <span className="text-slate-700 mx-0.5">·</span>
              <span className="text-slate-400 text-[10px]">L</span>
              <span className="text-white font-black">{String(Math.min(currentLap, totalLaps) || 1).padStart(2, '0')}</span>
              <span className="text-slate-600">/</span>
              <span className="text-slate-400 text-[10px]">{String(totalLaps || 2).padStart(2, '0')}</span>
            </div>

            {/* Hull Integrity Strip */}
            <div
              className={`flex items-center gap-1.5 vr-cut-sm px-2 py-1 border font-mono text-xs tabular-nums ${
                hullHealth < 35
                  ? 'bg-rose-950/85 border-rose-500/75 text-rose-300'
                  : hullHealth < 70
                  ? 'bg-amber-950/75 border-amber-500/60 text-amber-200'
                  : 'bg-[#030816]/85 border-emerald-500/35 text-emerald-300'
              }`}
            >
              <HeartPulse
                className={`w-3.5 h-3.5 shrink-0 ${
                  hullHealth < 35 ? 'text-rose-400 animate-pulse' : hullHealth < 70 ? 'text-amber-400' : 'text-emerald-400'
                }`}
              />
              <div className="w-12 sm:w-18 h-2 bg-slate-950 border border-white/10 p-[1px] overflow-hidden">
                <div
                  className={`h-full vr-segmented-mask transition-all duration-150 ${
                    hullHealth < 35
                      ? 'bg-rose-500'
                      : hullHealth < 70
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, hullHealth))}%` }}
                />
              </div>
              <span className="text-[10px] font-bold">{Math.round(hullHealth)}%</span>
            </div>

            {/* Universal Limited Life Counter */}
            {lifeTelemetry && (
              <LifeIndicatorHUD
                telemetry={lifeTelemetry}
                variant="RACING"
                compact={frame.isNarrow || frame.isUltraShort}
              />
            )}

            {/* Holographic Ghost Split Delta */}
            {ghostTelemetry && ghostTelemetry.hasGhost && (
              <div
                className={`hidden sm:flex items-center gap-1 vr-cut-sm px-2 py-1 border font-mono text-[10px] font-bold tabular-nums ${
                  ghostTelemetry.isAhead
                    ? 'bg-emerald-950/70 border-emerald-400/60 text-emerald-300'
                    : 'bg-rose-950/70 border-rose-500/60 text-rose-300'
                }`}
                title="Holographic Ghost Lap Split Delta"
              >
                <span>Ghost</span>
                <span>
                  {ghostTelemetry.deltaSeconds <= 0 ? '-' : '+'}
                  {Math.abs(ghostTelemetry.deltaSeconds).toFixed(2)}s
                </span>
              </div>
            )}
          </div>

          {/* Right Wing: Lap Timer, Radio & Utility Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="flex items-baseline font-mono font-bold bg-[#030816]/85 border border-cyan-500/30 vr-cut-sm px-2.5 py-1 tabular-nums">
              <span className="text-xs sm:text-sm text-white font-black">{formatMinSec(currentLapMs)}.</span>
              <span className="text-xs sm:text-sm text-cyan-300 font-black">{formatHundredths(currentLapMs)}</span>
            </div>

            {radioTelemetry && (
              <div className="hidden lg:flex items-center gap-2 px-2.5 py-1 bg-[#030816]/85 border border-white/10 vr-cut-sm">
                <button
                  onClick={onToggleRadioPlay}
                  className="p-1 hover:text-cyan-300 text-slate-300 transition-colors cursor-pointer"
                  title={radioTelemetry.isPlaying ? 'Mute Cosmic Radio [O]' : 'Play Cosmic Radio [O]'}
                >
                  <Radio className={`w-3.5 h-3.5 ${radioTelemetry.isPlaying ? 'text-cyan-400' : 'text-slate-500'}`} />
                </button>

                <div className="flex flex-col min-w-[80px]">
                  <span className="text-[9px] font-mono font-bold truncate" style={{ color: radioTelemetry.color }}>
                    {radioTelemetry.stationName}
                  </span>
                  <span className="text-[8px] font-mono text-slate-400 truncate">{radioTelemetry.genre}</span>
                </div>

                <div className="flex items-end gap-0.5 h-3 w-7">
                  {radioTelemetry.waveFrequencies.slice(0, 5).map((val, idx) => (
                    <div
                      key={idx}
                      className="flex-1 transition-all duration-75"
                      style={{
                        height: `${radioTelemetry.isPlaying ? Math.max(20, val) : 12}%`,
                        backgroundColor: radioTelemetry.color,
                      }}
                    />
                  ))}
                </div>

                <button
                  onClick={onNextRadioStation}
                  className="px-1.5 py-0.5 text-[9px] font-mono bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 cursor-pointer"
                  title="Next Station [ ] ]"
                >
                  Next
                </button>
              </div>
            )}

            {/* Visor Utility Toolbar */}
            <div className="flex items-center gap-1">
              {onOpenPhotoMode && (
                <button
                  onClick={onOpenPhotoMode}
                  className="vr-panel vr-cut-sm w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] text-cyan-300 hover:text-white hover:border-cyan-400 flex items-center justify-center cursor-pointer relative"
                  title="Photo Mode Studio [P]"
                  aria-label="Photo Mode"
                >
                  <Eye className="w-4 h-4" />
                  <span className="absolute bottom-0.5 right-1 text-[8px] font-mono font-bold text-cyan-300">P</span>
                </button>
              )}

              <button
                onClick={() => setShowMinimap(prev => !prev)}
                className={`vr-cut-sm w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] border flex items-center justify-center cursor-pointer ${
                  showMinimap
                    ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                    : 'vr-panel text-slate-400 hover:text-white'
                }`}
                title={showMinimap ? 'Hide Minimap Radar' : 'Show Minimap Radar'}
                aria-label="Toggle Minimap"
              >
                <Map className="w-4 h-4" />
              </button>

              <button
                onClick={cycleHudMode}
                className="vr-panel vr-cut-sm w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] text-slate-200 hover:text-cyan-300 hover:border-cyan-400 flex items-center justify-center cursor-pointer"
                title={`HUD Mode: ${hudMode}`}
                aria-label="Cycle HUD Density"
              >
                <Layers className="w-4 h-4 text-cyan-300" />
              </button>

              <button
                onClick={onToggleCamera}
                className="vr-panel vr-cut-sm w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] text-slate-200 hover:text-white hover:border-cyan-400 flex items-center justify-center cursor-pointer"
                title={`Camera Mode: ${cameraMode}`}
                aria-label="Cycle Camera"
              >
                <Camera className="w-4 h-4" />
              </button>

              <button
                onClick={onTogglePause}
                className="vr-panel vr-cut-sm w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] text-slate-200 hover:text-white hover:border-cyan-400 flex items-center justify-center cursor-pointer"
                title="Pause Race"
                aria-label="Pause Race"
              >
                <Pause className="w-4 h-4" />
              </button>

              {isAIRaceActive && onToggleAIDebug && (
                <button
                  onClick={onToggleAIDebug}
                  className={`vr-cut-sm w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] border flex items-center justify-center cursor-pointer ${
                    isAIDebugOpen
                      ? 'bg-cyan-400/25 border-cyan-400 text-cyan-200'
                      : 'vr-panel text-slate-400 hover:text-cyan-300'
                  }`}
                  title="Toggle AI Intelligence Telemetry"
                  aria-label="AI Telemetry"
                >
                  <Cpu className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Row 2: Mode Telemetry & Submode 10 */}
        {hudMode !== 'MINIMAL' && (
          <div className="w-full max-w-3xl flex flex-col items-center justify-center gap-1.5 px-1 pointer-events-auto">
            {isSubmode10Active ? (
              <div className="flex flex-col items-center gap-1.5 w-full">
                <CircularCountdownIndicator
                  remainingMs={countdownRemainingMs}
                  initialMs={quantumCountdownTelemetry?.initialDurationMs || 900000}
                  isCollapseActive={isCollapseActive}
                  eventIndex={currentEventIdx}
                  currentEventTitle={masterEvent.eventName}
                  currentEventWarning={masterEvent.alertMessage}
                  nextEventTime={nextEventCountdownTime}
                  nextEventTitle={masterNextEvent?.eventName}
                  currentEventDef={currentEventDef}
                  nextEventDef={nextEventDef}
                  destructionDist={destructionDist}
                  gravityStress={gravityStress}
                  eventHorizonDist={eventHorizonDist}
                  onTriggerCollapse={onTriggerCollapse}
                  onOpenStages={() => setIsStagesModalOpen(true)}
                  showDetails={showDetails}
                  onToggleDetails={() => setShowDetails(prev => !prev)}
                />

                <CompactEventAlertBar
                  eventNumber={masterEvent.eventNumber}
                  displayTime={masterEvent.displayTime}
                  eventName={masterEvent.eventName}
                  alertMessage={masterEvent.alertMessage}
                  severity={masterEvent.severity}
                  severityLevel={masterEvent.severityLevel}
                  isZeroHour={isCollapseActive || currentEventIdx >= 100}
                />

                {blackHoleCinematicTelemetry?.escapeMission?.missionId && (
                  <div className="w-full max-w-2xl px-3 py-1.5 vr-panel vr-cut-sm flex flex-col gap-1 animate-fadeIn">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono leading-tight">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Rocket className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span className="font-bold text-cyan-300 truncate">
                          {blackHoleCinematicTelemetry.escapeMission.routeName}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-slate-200 font-semibold truncate">
                          {blackHoleCinematicTelemetry.escapeMission.currentStageId}:{' '}
                          {blackHoleCinematicTelemetry.escapeMission.currentStageName}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <span className="text-slate-400">
                          CP {blackHoleCinematicTelemetry.escapeMission.checkpointsValidated}/
                          {blackHoleCinematicTelemetry.escapeMission.totalCheckpoints}
                        </span>
                        <span
                          className={`font-bold ${
                            blackHoleCinematicTelemetry.escapeMission.safeZoneStatus === 'VALIDATED'
                              ? 'text-emerald-300'
                              : blackHoleCinematicTelemetry.escapeMission.safeZoneStatus === 'APPROACHING'
                              ? 'text-amber-300'
                              : blackHoleCinematicTelemetry.escapeMission.safeZoneStatus === 'DEADLINE_EXPIRED'
                              ? 'text-rose-400'
                              : 'text-slate-300'
                          }`}
                        >
                          {blackHoleCinematicTelemetry.escapeMission.safeZoneStatus}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 w-full">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map(stg => (
                        <div
                          key={`pip-${stg}`}
                          className={`h-1 flex-1 transition-colors ${
                            stg < (blackHoleCinematicTelemetry.escapeMission?.currentStageNumber ?? 1) ||
                            blackHoleCinematicTelemetry.escapeMission?.isMissionCompleted
                              ? 'bg-emerald-400'
                              : stg === blackHoleCinematicTelemetry.escapeMission?.currentStageNumber
                              ? 'bg-cyan-400'
                              : 'bg-slate-800'
                          }`}
                          title={`Stage ${stg}`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {(blackHoleCinematicTelemetry?.haven04 ||
                  blackHoleCinematicTelemetry?.escapeMission?.routeId === 'bh10_haven04_route' ||
                  activeRouteBranchName?.includes('HAVEN')) && (
                  <div className="w-full max-w-2xl px-3 py-2 vr-panel-teal vr-cut-md border-emerald-400/70 flex flex-col gap-1.5 animate-fadeIn">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono border-b border-emerald-500/25 pb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                        <span className="font-bold text-emerald-200 truncate">
                          Haven-04 Open-Dome Sanctuary
                        </span>
                        <span className="text-emerald-300 font-semibold shrink-0">
                          {blackHoleCinematicTelemetry?.haven04?.isParkingValidated
                            ? '· Secured'
                            : (blackHoleCinematicTelemetry?.haven04?.settleProgress ?? 0) > 0
                            ? `· Locking ${Math.round((blackHoleCinematicTelemetry?.haven04?.settleProgress ?? 0) * 100)}%`
                            : '· Free Passage'}
                        </span>
                      </div>
                      {onToggleWholeBlackHoleCamera && (
                        <button
                          type="button"
                          onClick={onToggleWholeBlackHoleCamera}
                          className="pointer-events-auto vr-panel vr-cut-sm px-2.5 py-1 text-cyan-200 hover:text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                          title="Toggle Sanctuary & Grand Black Hole Panorama Camera"
                        >
                          <Eye className="w-3 h-3 text-cyan-400" />
                          <span>Panorama Cam (V)</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[9.5px] font-mono">
                      <div className="bg-emerald-950/40 p-1.5 border border-emerald-500/20">
                        <span className="text-slate-400 block text-[8px]">Shield Volume</span>
                        <strong className="text-emerald-300">
                          {blackHoleCinematicTelemetry?.haven04?.isInsideShield ? 'Inside 100% Shield' : 'Approaching Dome'}
                        </strong>
                      </div>
                      <div className="bg-emerald-950/40 p-1.5 border border-emerald-500/20">
                        <span className="text-slate-400 block text-[8px]">Bay 01 Clamps</span>
                        <strong className={blackHoleCinematicTelemetry?.haven04?.isParkingValidated ? 'text-emerald-300' : 'text-amber-300'}>
                          {blackHoleCinematicTelemetry?.haven04?.isParkingValidated
                            ? '4/4 Locked'
                            : (blackHoleCinematicTelemetry?.haven04?.settleProgress ?? 0) > 0
                            ? `Engaging ${Math.round((blackHoleCinematicTelemetry?.haven04?.settleProgress ?? 0) * 100)}%`
                            : 'Standby'}
                        </strong>
                      </div>
                      <div className="bg-emerald-950/40 p-1.5 border border-emerald-500/20">
                        <span className="text-slate-400 block text-[8px]">Blast Shutters</span>
                        <strong className="text-cyan-300">
                          {blackHoleCinematicTelemetry?.haven04?.blastShuttersRetracted
                            ? 'Retracted (Open)'
                            : (blackHoleCinematicTelemetry?.haven04?.shutterOpenAmount ?? 0) > 0
                            ? `Opening ${Math.round((blackHoleCinematicTelemetry?.haven04?.shutterOpenAmount ?? 0) * 100)}%`
                            : 'Protective Seal'}
                        </strong>
                      </div>
                      <div className="bg-emerald-950/40 p-1.5 border border-emerald-500/20">
                        <span className="text-slate-400 block text-[8px]">Nanite Repair</span>
                        <strong className="text-cyan-300">
                          {blackHoleCinematicTelemetry?.haven04?.naniteRepairActive ? 'Active (+25 HP/s)' : 'Ready Bay 01'}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : modeTelemetry ? (
              <div className="vr-panel vr-cut-sm flex items-center gap-2 px-3.5 py-1 text-xs font-mono">
                <span className="text-cyan-300 font-bold">{modeTelemetry.modeName}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-white font-semibold truncate max-w-[200px] sm:max-w-[340px]">
                  {modeTelemetry.primaryMetric}
                </span>
                {modeTelemetry.warningText && (
                  <span className="text-amber-300 font-bold animate-pulse ml-1">{modeTelemetry.warningText}</span>
                )}
              </div>
            ) : null}
          </div>
        )}

        {(showDetails || hudMode === 'TACTICAL') && gameMode === 'BLACK_HOLE' && (
          <div className="w-full max-w-xl vr-panel-violet vr-cut-sm px-3.5 py-2 text-[10px] font-mono text-slate-300 animate-fadeIn tabular-nums">
            <div className="grid grid-cols-4 gap-2">
              <div>
                <span className="text-slate-400 block text-[8.5px]">Grav Stress</span>
                <strong className={gravityStress > 70 ? 'text-rose-400' : 'text-cyan-300'}>{gravityStress}%</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[8.5px]">Horizon Dist</span>
                <strong className={eventHorizonDist < 800 ? 'text-rose-400' : 'text-purple-300'}>{eventHorizonDist}m</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[8.5px]">Junction</span>
                <strong className="text-cyan-300 truncate block">{junctionDistanceVal}</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[8.5px]">Route Vector</span>
                <strong className="text-fuchsia-300 truncate block">{currentRouteVal}</strong>
              </div>
            </div>
          </div>
        )}

        {blackHoleCinematicTelemetry?.objective && isCollapseActive && (
          <div className="mt-1 px-3.5 py-1 vr-panel-teal vr-cut-sm text-emerald-300 text-xs font-mono font-bold animate-fadeIn">
            Objective: {blackHoleCinematicTelemetry.objective}
          </div>
        )}
      </div>

      {/* 2. FLOATING RADAR MINIMAP */}
      {showMinimap && hudMode !== 'MINIMAL' && !frame.isUltraShort && (
        <div
          className={`fixed ${
            frame.isCompactHeight ? 'top-14' : 'top-16 sm:top-20 lg:top-16'
          } right-2 sm:right-3 z-30 pointer-events-auto transition-all duration-150`}
        >
          {minimapTelemetry ? (
            <InteractiveMinimap
              telemetry={minimapTelemetry}
              onToggleMode={onToggleMinimapMode}
              onZoomIn={onZoomInMinimap}
              onZoomOut={onZoomOutMinimap}
              onResetZoom={onResetMinimapZoom}
              onToggleExpand={onToggleMinimapExpand}
              compact={frame.isCompactHeight || frame.isUltraNarrow}
            />
          ) : (
            <div className="w-20 h-20 sm:w-28 sm:h-28 vr-panel vr-cut-md relative flex items-center justify-center overflow-hidden pointer-events-none">
              <svg className="absolute inset-0 w-full h-full opacity-35" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="44" fill="none" stroke="#00f0ff" strokeWidth="0.8" strokeDasharray="2,2" />
                <circle cx="50" cy="50" r="28" fill="none" stroke="#00f0ff" strokeWidth="0.8" strokeDasharray="2,2" />
                <line x1="50" y1="6" x2="50" y2="94" stroke="#00f0ff" strokeWidth="0.6" />
                <line x1="6" y1="50" x2="94" y2="50" stroke="#00f0ff" strokeWidth="0.6" />
              </svg>
              <div className="absolute bottom-1.5 text-[8px] font-mono font-bold text-cyan-300 text-center w-full truncate px-1">
                {sectorTitle}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. CENTER OVERLAYS */}
      <div className="flex flex-col items-center justify-center pointer-events-none z-10 space-y-2">
        {countdown !== null && (
          <div className="text-center select-none">
            <span className="font-ui font-black text-6xl sm:text-8xl italic text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-amber-300">
              {countdown === 0 ? 'LAUNCH!' : countdown}
            </span>
          </div>
        )}

        {milestoneMessage && (
          <div className="vr-panel-amber vr-cut-sm px-4 py-1.5 text-amber-200 text-xs font-ui font-bold tracking-wider">
            {milestoneMessage}
          </div>
        )}

        {shortcutMessage && (
          <div className="vr-panel-violet vr-cut-sm px-4 py-1.5 text-fuchsia-200 text-xs font-ui font-bold tracking-wider">
            Warp Passage: {shortcutMessage}
          </div>
        )}

        {hullWarningMessage && (
          <div
            className={`vr-cut-sm px-4 py-1.5 font-mono font-bold text-xs flex items-center gap-2 animate-fadeIn ${
              hullWarningMessage.severity === 'FATAL' || hullWarningMessage.severity === 'CRITICAL'
                ? 'vr-panel-crimson text-rose-300 animate-pulse'
                : 'vr-panel-amber text-amber-300'
            }`}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{hullWarningMessage.text}</span>
          </div>
        )}

        {missileTelemetry?.hasTargetLock && missileTelemetry.targetInfo && (
          <div className="flex flex-col items-center pointer-events-none select-none animate-fadeIn">
            <div className="w-16 h-16 sm:w-20 sm:h-20 border-2 border-red-500 rotate-45 flex items-center justify-center">
              <Crosshair className="w-5 h-5 text-red-400 -rotate-45" />
            </div>
            <div className="mt-1.5 vr-panel-crimson vr-cut-sm px-2.5 py-0.5 text-[10px] font-mono font-bold text-red-200 tabular-nums">
              Missile Lock · {missileTelemetry.targetInfo.name} · {Math.round(missileTelemetry.targetInfo.distance)}m
            </div>
          </div>
        )}

        {beamTelemetry && beamTelemetry.hasTargetLock && (
          <div className="flex flex-col items-center pointer-events-none select-none animate-fadeIn">
            <div
              className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 flex items-center justify-center transition-colors ${
                beamTelemetry.isFiring ? 'border-rose-500 scale-95' : 'border-cyan-400/80'
              }`}
            >
              <div className="w-3 h-3 rounded-full border border-dashed border-cyan-200" />
            </div>
            <div className="mt-1.5 vr-panel vr-cut-sm px-2.5 py-0.5 text-cyan-200 text-[10px] font-mono font-bold tabular-nums">
              Beam Lock · {beamTelemetry.targetType || 'Asteroid'} · {Math.round(beamTelemetry.targetDistance)}m
            </div>
          </div>
        )}

        {powerUps.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 max-w-md">
            {powerUps.map(p => (
              <div
                key={p.type}
                className="vr-panel vr-cut-sm flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono text-cyan-200 tabular-nums"
              >
                <Zap className="w-3 h-3 text-cyan-400 shrink-0" />
                <span className="font-semibold">{p.type.replace(/_/g, ' ')}</span>
                <span className="font-bold text-white">{p.remainingTime}s</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. BOTTOM FLIGHT CONTROLS & ERGONOMIC TELEMETRY DECK */}
      <div className="w-full flex items-end justify-between safe-pad-b gap-2 z-30">
        {/* Bottom Left: Precision Vector Flight Stick */}
        <div className="flex flex-col items-start pointer-events-auto select-none shrink-0">
          <div
            ref={joystickRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onLostPointerCapture={handlePointerUp}
            className={`relative ${
              frame.isUltraShort || frame.isUltraNarrow
                ? 'w-[76px] h-[76px]'
                : 'w-[90px] h-[90px] sm:w-[116px] sm:h-[116px]'
            } rounded-full vr-panel border-2 border-cyan-400/50 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing select-none shadow-[0_0_24px_-6px_rgba(0,240,255,0.4)]`}
          >
            {/* Precision Vector Reticle & Deflection Beam */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(0,240,255,0.34)" strokeWidth="1.2" strokeDasharray="3 3" />
              <circle cx="50" cy="50" r="25" fill="none" stroke="rgba(244,63,94,0.38)" strokeWidth="1" />
              <line x1="50" y1="4" x2="50" y2="16" stroke="#00f0ff" strokeWidth="1.6" />
              <line x1="50" y1="84" x2="50" y2="96" stroke="#f43f5e" strokeWidth="1.4" />
              <line x1="4" y1="50" x2="16" y2="50" stroke="#00f0ff" strokeWidth="1.4" />
              <line x1="84" y1="50" x2="96" y2="50" stroke="#00f0ff" strokeWidth="1.4" />
              {(stickVectorX !== 0 || stickVectorY !== 0) && (
                <line
                  x1="50"
                  y1="50"
                  x2={50 + stickVectorX * 0.9}
                  y2={50 + stickVectorY * 0.9}
                  stroke="#00f0ff"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              )}
            </svg>

            {/* Movable Vector Thumb Puck */}
            <div
              className={`absolute w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 border-white flex items-center justify-center pointer-events-none will-change-transform ${
                touchActive
                  ? 'bg-gradient-to-b from-cyan-300 to-sky-500 shadow-[0_0_24px_rgba(0,240,255,0.9)] scale-95'
                  : 'bg-gradient-to-b from-cyan-400 to-sky-700 shadow-[0_0_16px_rgba(0,240,255,0.55)]'
              }`}
              style={{
                transform: `translate3d(${stickPos.x}px, ${stickPos.y}px, 0)`,
              }}
            >
              <div className="w-2.5 h-2.5 rounded-full bg-white" />
            </div>
          </div>
          {!frame.isUltraShort && (
            <div className="text-[9px] font-mono font-bold text-cyan-300 mt-1 pl-1">
              Steer · Thrust
            </div>
          )}
        </div>

        {/* Bottom Center: Recover Orientation */}
        <div className="flex flex-col items-center pointer-events-auto select-none mb-0.5 shrink-0">
          <button
            type="button"
            onPointerDown={e => {
              e.preventDefault();
              onRecover?.();
            }}
            className="vr-panel vr-cut-sm w-[40px] h-[40px] sm:w-[44px] sm:h-[44px] text-slate-300 hover:text-white hover:border-cyan-400 active:bg-cyan-400 active:text-[#020611] flex flex-col items-center justify-center transition-colors active:scale-95 cursor-pointer touch-none"
            title="Reset Orientation [R]"
            aria-label="Reset Orientation"
          >
            <RotateCcw className="w-4 h-4 text-cyan-300" />
            <span className="text-[8px] font-mono font-bold text-slate-400 leading-none mt-0.5">R</span>
          </button>
        </div>

        {/* Bottom Right: Curved Arc Speedometer + Vitals + Ergonomic Action Cluster */}
        <div
          className={`flex ${
            frame.isCompactHeight ? 'flex-row items-end gap-2' : 'flex-col items-end gap-1.5 sm:gap-2'
          } pointer-events-auto select-none min-w-0`}
        >
          {/* Curved Arc Speedometer & Vitals Pod */}
          <div
            style={{
              width: hudLayoutConfig.hud_speed_vitals?.widthPx
                ? `${Math.min(
                    hudLayoutConfig.hud_speed_vitals.widthPx,
                    Math.max(145, Math.floor(frame.width * (frame.isCompactHeight ? 0.30 : 0.48)))
                  )}px`
                : undefined,
            }}
            className={`relative vr-panel vr-cut-md flex flex-col gap-1.5 ${
              frame.isCompactHeight ? 'p-2' : 'p-2.5 sm:p-3.5'
            } min-w-[145px] sm:min-w-[218px] max-w-[48vw] sm:max-w-none`}
          >
            <span aria-hidden="true" className="pointer-events-none absolute top-0 inset-x-4 h-[1.5px] bg-gradient-to-r from-cyan-400 via-sky-400/50 to-amber-400" />
            {/* Digital Speed + Dual-Arc Fighter Tachometer + Core Temp */}
            <div className="flex items-center justify-between gap-2 border-b border-cyan-500/20 pb-1.5">
              <div className="flex items-center gap-2">
                {/* Dual-Arc Tachometer Dial */}
                <svg className="hidden sm:block w-11 h-11 shrink-0" viewBox="0 0 56 56">
                  <path
                    d="M 10 42 A 22 22 0 1 1 46 42"
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 10 42 A 22 22 0 1 1 46 42"
                    fill="none"
                    stroke={speed > 340 ? '#f43f5e' : speed > 260 ? '#f59e0b' : '#00f0ff'}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={speedArcCircumference}
                    strokeDashoffset={speedArcOffset}
                  />
                  <path
                    d="M 14 39 A 17 17 0 1 1 42 39"
                    fill="none"
                    stroke="rgba(0,240,255,0.28)"
                    strokeWidth="1.2"
                    strokeDasharray="2 3"
                  />
                </svg>
                <div className="flex items-baseline tabular-nums">
                  <span
                    className={`text-xl sm:text-3xl font-ui font-black leading-none ${
                      speed > 340 ? 'text-rose-400' : speed > 260 ? 'text-amber-300' : 'text-cyan-300'
                    }`}
                  >
                    {speed < 0 ? `R${Math.abs(speed)}` : speed}
                  </span>
                  <span className="text-[8px] sm:text-[10px] font-mono font-bold text-cyan-400/85 ml-1">KM/H</span>
                </div>
              </div>

              <div className="flex flex-col items-end tabular-nums">
                <div className="flex items-center gap-1 font-mono text-xs">
                  <Thermometer
                    className={`w-3.5 h-3.5 ${
                      isCriticalHeat ? 'text-rose-500 animate-pulse' : isOverheating ? 'text-amber-400' : 'text-cyan-400'
                    }`}
                  />
                  <span className={`font-bold ${isCriticalHeat ? 'text-rose-400' : isOverheating ? 'text-amber-300' : 'text-cyan-200'}`}>
                    {displayCoreTemp}°C
                  </span>
                </div>
                <span className={`text-[8px] font-mono ${isCriticalHeat ? 'text-rose-400 font-bold' : isOverheating ? 'text-amber-300' : 'text-slate-400'}`}>
                  {isCriticalHeat ? 'Meltdown' : isOverheating ? 'Overheat' : 'Thermal OK'}
                </span>
              </div>
            </div>

            {/* Segmented Vitals Bars */}
            <div className="flex flex-col gap-1.5 text-[9px] font-mono tabular-nums">
              <div className="flex items-center justify-between gap-2">
                <span className={hullHealth < 40 ? 'text-rose-400 font-bold' : 'text-emerald-300 font-bold'}>HULL</span>
                <div className="flex-1 h-2 bg-slate-950 border border-white/10 p-[1px] overflow-hidden">
                  <div
                    className={`h-full vr-segmented-mask transition-all duration-150 ${
                      hullHealth < 40 ? 'bg-rose-500' : hullHealth < 75 ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, hullHealth))}%` }}
                  />
                </div>
                <span className="w-7 text-right text-slate-200">{Math.round(Math.max(0, Math.min(100, hullHealth)))}%</span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-fuchsia-300 font-bold">BST</span>
                <div className="flex-1 h-2 bg-slate-950 border border-white/10 p-[1px] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-fuchsia-500 to-cyan-400 vr-segmented-mask transition-all duration-100"
                    style={{ width: `${Math.max(0, Math.min(100, boost))}%` }}
                  />
                </div>
                <span className="w-7 text-right text-slate-200">{Math.round(boost)}%</span>
              </div>

              {beamTelemetry && (
                <div className="flex items-center justify-between gap-2">
                  <span className={beamTelemetry.isOverheated ? 'text-rose-400 font-bold' : 'text-rose-300 font-bold'}>
                    {beamTelemetry.isOverheated ? 'LOCK' : 'BEAM'}
                  </span>
                  <div className="flex-1 h-2 bg-slate-950 border border-white/10 p-[1px] overflow-hidden">
                    <div
                      className={`h-full vr-segmented-mask transition-all duration-75 ${
                        beamTelemetry.isOverheated ? 'bg-amber-500' : 'bg-gradient-to-r from-rose-500 to-amber-400'
                      }`}
                      style={{ width: `${Math.max(0, Math.min(100, beamTelemetry.energy))}%` }}
                    />
                  </div>
                  <span className="w-7 text-right text-slate-200">{Math.round(beamTelemetry.energy)}%</span>
                </div>
              )}

              {!frame.isCompactHeight && (
                <div className="hidden sm:flex items-center justify-between gap-2">
                  <span className="text-amber-300 font-bold">HEAT</span>
                  <div className="flex-1 h-1.5 bg-slate-950 border border-white/10 p-[1px] overflow-hidden">
                    <div
                      className={`h-full vr-segmented-mask transition-all duration-150 ${
                        isCriticalHeat ? 'bg-rose-500' : isOverheating ? 'bg-amber-400' : 'bg-cyan-400'
                      }`}
                      style={{ width: `${tempProgress}%` }}
                    />
                  </div>
                  <span className="w-7 text-right text-slate-400">{tempProgress}%</span>
                </div>
              )}
            </div>
          </div>

          {/* Ergonomic Thumb-Arc Action Cluster (>= 42-54px Targets) */}
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            {/* Row 1: Auxiliary Tactical Controls */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onPointerDown={e => {
                  e.preventDefault();
                  try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
                  onInputChange?.({ drift: true });
                }}
                onPointerUp={e => {
                  e.preventDefault();
                  onInputChange?.({ drift: false });
                }}
                onPointerCancel={() => onInputChange?.({ drift: false })}
                onLostPointerCapture={() => onInputChange?.({ drift: false })}
                className={`${
                  frame.isUltraShort ? 'w-[38px] h-[38px]' : 'w-[42px] h-[42px] sm:w-[48px] sm:h-[48px]'
                } vr-cut-sm border border-fuchsia-400/75 bg-fuchsia-950/65 text-fuchsia-200 flex flex-col items-center justify-center active:scale-95 active:bg-fuchsia-400 active:text-[#020611] transition-colors cursor-pointer touch-none`}
                title="Drift Brake [Shift]"
              >
                <Wind className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="text-[8px] font-ui font-bold leading-none mt-0.5">Drift</span>
              </button>

              <button
                type="button"
                onPointerDown={e => {
                  e.preventDefault();
                  if (missileTelemetry?.status !== 'RELOADING') {
                    onFireMissile?.();
                    onInputChange?.({ fireMissile: true });
                    setTimeout(() => onInputChange?.({ fireMissile: false }), 100);
                  }
                }}
                disabled={missileTelemetry?.status === 'RELOADING'}
                className={`relative ${
                  frame.isUltraShort ? 'w-[38px] h-[38px]' : 'w-[42px] h-[42px] sm:w-[48px] sm:h-[48px]'
                } vr-cut-sm border flex flex-col items-center justify-center transition-colors active:scale-95 cursor-pointer ${
                  missileTelemetry?.status === 'RELOADING'
                    ? 'bg-slate-950/75 border-slate-800 text-slate-600'
                    : missileTelemetry?.hasTargetLock
                    ? 'bg-red-500 text-white border-white animate-pulse'
                    : 'bg-red-950/65 border-red-400/75 text-red-200'
                }`}
                title="Fire Guided Missile [M]"
              >
                <Rocket className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="text-[8px] font-ui font-bold leading-none mt-0.5">Missile</span>
              </button>

              <button
                type="button"
                onPointerDown={e => {
                  e.preventDefault();
                  if (activeShieldTelemetry?.status !== 'RECHARGING') {
                    onActivateShield?.();
                    onInputChange?.({ activateShield: true });
                    setTimeout(() => onInputChange?.({ activateShield: false }), 100);
                  }
                }}
                disabled={activeShieldTelemetry?.status === 'RECHARGING'}
                className={`relative ${
                  frame.isUltraShort ? 'w-[38px] h-[38px]' : 'w-[42px] h-[42px] sm:w-[48px] sm:h-[48px]'
                } vr-cut-sm border flex flex-col items-center justify-center transition-colors active:scale-95 cursor-pointer ${
                  activeShieldTelemetry?.status === 'ACTIVE'
                    ? 'bg-cyan-400 text-[#020611] border-white'
                    : activeShieldTelemetry?.status === 'RECHARGING'
                    ? 'bg-slate-950/75 border-slate-800 text-slate-600'
                    : 'bg-cyan-950/65 border-cyan-400/75 text-cyan-200'
                }`}
                title="Deploy Active Shield [C]"
              >
                <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="text-[8px] font-ui font-bold leading-none mt-0.5">Shield</span>
              </button>

              {tacticalTelemetry && (
                <button
                  type="button"
                  onPointerDown={e => {
                    e.preventDefault();
                    if (tacticalTelemetry.ready) {
                      onActivateTacticalModule?.();
                    }
                  }}
                  onContextMenu={e => {
                    e.preventDefault();
                    onCycleTacticalModule?.();
                  }}
                  disabled={!tacticalTelemetry.ready}
                  className={`relative ${
                    frame.isUltraShort ? 'w-[38px] h-[38px]' : 'w-[42px] h-[42px] sm:w-[48px] sm:h-[48px]'
                  } vr-cut-sm border flex flex-col items-center justify-center transition-colors active:scale-95 cursor-pointer ${
                    tacticalTelemetry.isActive
                      ? 'bg-amber-400 text-[#020611] border-white'
                      : !tacticalTelemetry.ready
                      ? 'bg-slate-950/75 border-slate-800 text-slate-600'
                      : 'bg-amber-950/65 border-amber-400/80 text-amber-200'
                  }`}
                  title={`Tactical Module: ${tacticalTelemetry.equippedModule} (Right-click to cycle)`}
                >
                  <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="text-[8px] font-ui font-bold leading-none mt-0.5">
                    {tacticalTelemetry.equippedModule === 'EMP_SURGE'
                      ? 'EMP'
                      : tacticalTelemetry.equippedModule === 'PHASE_WARP'
                      ? 'Warp'
                      : 'Anchor'}
                  </span>
                  {!tacticalTelemetry.ready && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/70 text-[10px] font-mono font-bold text-amber-300 tabular-nums">
                      {Math.ceil(tacticalTelemetry.cooldownRemaining)}s
                    </span>
                  )}
                </button>
              )}
            </div>

            {/* Row 2: Primary Propulsion & Weapon Cluster */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onPointerDown={e => {
                  e.preventDefault();
                  try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
                  if (!beamTelemetry?.isOverheated && (beamTelemetry?.energy ?? 100) > 3) {
                    onInputChange?.({ fireBeam: true });
                  }
                }}
                onPointerUp={e => {
                  e.preventDefault();
                  onInputChange?.({ fireBeam: false });
                }}
                onPointerCancel={() => onInputChange?.({ fireBeam: false })}
                onLostPointerCapture={() => onInputChange?.({ fireBeam: false })}
                disabled={beamTelemetry?.isOverheated || (beamTelemetry?.energy ?? 100) <= 3}
                className={`${
                  frame.isUltraShort ? 'w-[42px] h-[42px]' : 'w-[46px] h-[46px] sm:w-[52px] sm:h-[52px]'
                } vr-cut-sm border-2 flex flex-col items-center justify-center transition-colors active:scale-95 cursor-pointer touch-none ${
                  beamTelemetry?.isFiring
                    ? 'vr-trigger-crimson text-white border-white'
                    : beamTelemetry?.isOverheated
                    ? 'bg-rose-950/35 border-rose-900 text-rose-800'
                    : 'vr-panel-crimson border-rose-400 text-rose-200'
                }`}
                title="Fire Asteroid Beam [E]"
              >
                <Flame className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-[8.5px] font-ui font-bold leading-none mt-0.5">Beam</span>
              </button>

              <button
                type="button"
                onPointerDown={e => {
                  e.preventDefault();
                  try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
                  onInputChange?.({ throttle: -1 });
                }}
                onPointerUp={e => {
                  e.preventDefault();
                  onInputChange?.({ throttle: 0 });
                }}
                onPointerCancel={() => onInputChange?.({ throttle: 0 })}
                onLostPointerCapture={() => onInputChange?.({ throttle: 0 })}
                className={`${
                  frame.isUltraShort ? 'w-[42px] h-[42px]' : 'w-[46px] h-[46px] sm:w-[52px] sm:h-[52px]'
                } vr-cut-sm vr-panel-amber border-2 border-amber-400/85 text-amber-200 flex flex-col items-center justify-center active:scale-95 active:bg-amber-400 active:text-[#02050d] transition-colors cursor-pointer touch-none`}
                title="Brake & Reverse [S / Down]"
              >
                <ChevronsDown className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-[8.5px] font-ui font-bold leading-none mt-0.5">Brake</span>
              </button>

              <button
                type="button"
                onPointerDown={e => {
                  e.preventDefault();
                  try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
                  if (boost > 5) onInputChange?.({ boost: true });
                }}
                onPointerUp={e => {
                  e.preventDefault();
                  onInputChange?.({ boost: false });
                }}
                onPointerCancel={() => onInputChange?.({ boost: false })}
                onLostPointerCapture={() => onInputChange?.({ boost: false })}
                disabled={boost <= 5}
                className={`${
                  frame.isUltraShort ? 'w-[46px] h-[46px]' : 'w-[52px] h-[52px] sm:w-[58px] sm:h-[58px]'
                } vr-cut-md border-2 flex flex-col items-center justify-center active:scale-95 transition-colors cursor-pointer touch-none ${
                  speed > 250
                    ? 'vr-trigger-cyan text-[#02050d] border-white'
                    : boost > 5
                    ? 'vr-panel border-cyan-400 text-cyan-200 active:bg-cyan-400 active:text-[#02050d]'
                    : 'bg-slate-950/70 border-slate-800 text-slate-600'
                }`}
                title="Hyper-Boost [Space / Hold]"
              >
                <ChevronsUp className="w-5 h-5 sm:w-6 sm:h-6 leading-none" />
                <span className="text-[9px] font-ui font-black leading-none mt-0.5">Boost</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Holographic Branching Path & Junction Switching HUD */}
      <JunctionHUD telemetry={junctionTelemetry} onSelectRoute={onSelectRoute} onCommitRoute={onCommitRoute} />

      {/* Submode 10 Collapse Chronicles Modal */}
      {isStagesModalOpen && (
        <Submode10StagesModal
          isOpen={isStagesModalOpen}
          onClose={() => setIsStagesModalOpen(false)}
          elapsedSeconds={quantumCountdownTelemetry ? Math.floor(quantumCountdownTelemetry.elapsedMs / 1000) : 0}
          onSkipToZero={onTriggerCollapse}
          onJumpToEvent={onJumpToEvent}
        />
      )}
    </div>
  );
};
