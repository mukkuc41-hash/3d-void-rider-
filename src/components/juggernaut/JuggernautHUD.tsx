/**
 * VOID-RIDER 3D — UNIFIED JUGGERNAUT MODE COMBAT HUD
 *
 * Combines cinematic spaceship combat presentation (scoreboard, class card, curved reticle arcs,
 * circular Boost/Reactor rings, 6-slot class-specific ability bar + Ultimate charge) with
 * advanced 6-axis flight controls, targeting, defensive systems, transformation controls,
 * and adaptive Desktop / Mobile Dual-Stick / Gamepad layouts.
 *
 * Zero backdrop-filter over WebGL canvas. Zero decorative pulsing dots. Zero dead buttons.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Crosshair,
  Crown,
  Eye,
  EyeOff,
  Flame,
  Gamepad2,
  Heart,
  Layers,
  Lock,
  LogOut,
  Orbit,
  Pause,
  Play,
  Radar,
  RefreshCw,
  RotateCcw,
  Settings,
  Shield,
  Sparkles,
  Target,
  TriangleAlert,
  Unlock,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ClassAbilitySlotState,
  CombatCameraMode,
  FlightAssistMode,
  HudLayoutMode,
  JuggernautCombatTelemetry,
  SpectatorCameraMode,
} from '../../game/juggernaut/juggernautTypes';
import { ReactorPreset } from '../../game/juggernaut/juggernautSystems';
import { loadJuggernautProfile, saveJuggernautProfile } from '../../game/juggernaut/juggernautProgression';
import {
  FLIGHT_ASSIST_PRESETS,
  FlightManoeuvreId,
  FlightSettingsProfile,
  formatKeyCode,
  loadFlightSettings,
} from '../../game/juggernaut/juggernautFlightConfig';
import { LifeIndicatorHUD } from '../LifeIndicatorHUD';
import { JuggernautShipIcon } from './JuggernautShipIcon';
import { FlightSettingsPanel } from './FlightSettingsPanel';
import { ClassAbilitiesPanel } from './ClassAbilitiesPanel';

export interface JuggernautHUDProps {
  telemetry: JuggernautCombatTelemetry;
  onTriggerAbility: (abilityId: string) => void;
  onTriggerClassAbility?: (slotIndex: number) => void;
  onExit: () => void;
  onDirectionalInput?: (input: {
    forward?: boolean;
    backward?: boolean;
    left?: boolean;
    right?: boolean;
    up?: boolean;
    down?: boolean;
  }) => void;
  onJoystickChange?: (steerX: number, pitchY: number) => void;
  onRightStickChange?: (yaw: number, pitch: number) => void;
  onStrafeChange?: (x: number, y: number) => void;
  onFiringChange?: (firing: boolean) => void;
  onSecondaryFiringChange?: (firing: boolean) => void;
  onBoostingChange?: (boosting: boolean) => void;
  onDriftChange?: (drifting: boolean) => void;
  onReactorPreset?: (preset: ReactorPreset) => void;
  onTransform?: () => void;
  onCameraModeChange?: (mode: CombatCameraMode) => void;
  onCameraZoom?: (delta: number) => void;
  onFlightAssistChange?: (mode: FlightAssistMode) => void;
  onAutoLevel?: () => void;
  onBarrelRoll?: (dir?: -1 | 1) => void;
  onEvade?: () => void;
  onManoeuvre?: (id: FlightManoeuvreId) => void;
  onBoostOverdrive?: () => void;
  onBrakeChange?: (braking: boolean) => void;
  onRollTouchChange?: (dir: -1 | 0 | 1) => void;
  onFlightSettingsChange?: (next: FlightSettingsProfile) => void;
  onToggleTargetLock?: () => void;
  onCycleTarget?: () => void;
  onTogglePause?: () => void;
  onSpectatorChange?: (mode: SpectatorCameraMode) => void;
  onReplayControl?: (ctrl: { playing?: boolean; seekSec?: number; speed?: number }) => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function formatDist(meters: number): string {
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters)} m`;
}

function renderAbilityIcon(key: string, cls = 'h-4 w-4') {
  switch (key) {
    case 'dash':
      return <Wind className={cls} />;
    case 'shield':
      return <Shield className={cls} />;
    case 'crosshair':
      return <Crosshair className={cls} />;
    case 'nova':
      return <Sparkles className={cls} />;
    case 'decoys':
      return <Layers className={cls} />;
    case 'crown':
      return <Crown className={cls} />;
    case 'repair':
      return <Heart className={cls} />;
    case 'drone':
      return <Radar className={cls} />;
    case 'emp':
      return <Zap className={cls} />;
    case 'cloak':
      return <EyeOff className={cls} />;
    case 'missile':
      return <Target className={cls} />;
    case 'rail':
      return <Flame className={cls} />;
    case 'flame':
      return <Flame className={cls} />;
    case 'zap':
      return <Zap className={cls} />;
    case 'orbit':
      return <Orbit className={cls} />;
    default:
      return <Sparkles className={cls} />;
  }
}

interface TouchStickProps {
  label: string;
  size?: number;
  sensitivity?: number;
  accent?: 'cyan' | 'purple';
  axisMode?: '2D' | 'VERTICAL_1D' | 'XZ_2D';
  onChange: (x: number, y: number) => void;
}

const TouchJoystick: React.FC<TouchStickProps> = ({
  label,
  size = 112,
  sensitivity = 1.0,
  accent = 'cyan',
  axisMode = '2D',
  onChange,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const maxOffset = size * 0.31;
  const isVertical1D = axisMode === 'VERTICAL_1D';
  const isFlightXZ = axisMode === 'XZ_2D';

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = isVertical1D ? 0 : clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxOffset) {
      dx = (dx / dist) * maxOffset;
      dy = (dy / dist) * maxOffset;
    }
    setKnob({ x: dx, y: dy });
    const rawX = isVertical1D ? 0 : dx / maxOffset;
    const rawY = dy / maxOffset;
    // Tiny radial deadzone for crisp center snap without sacrificing diagonal smoothness
    const mag = Math.hypot(rawX, rawY);
    if (mag < 0.06) {
      onChange(0, 0);
      return;
    }
    const nx = isVertical1D ? 0 : Math.max(-1, Math.min(1, rawX * sensitivity));
    const ny = Math.max(-1, Math.min(1, rawY * sensitivity));
    onChange(nx, ny);
  };

  const reset = () => {
    pointerIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  const isViolet = accent === 'purple';
  const strokeMain = isViolet ? '#c084fc' : '#22d3ee';
  const strokeSoft = isViolet ? 'rgba(192,132,252,0.28)' : 'rgba(34,211,238,0.28)';
  const capRing = isViolet
    ? 'border-purple-200/80 bg-[radial-gradient(circle_at_35%_30%,#d8b4fe_0%,#7e22ce_48%,#1e1038_100%)] shadow-[0_0_14px_rgba(192,132,252,0.45)]'
    : 'border-cyan-100/90 bg-[radial-gradient(circle_at_35%_30%,#e0f2fe_0%,#22d3ee_38%,#0284c7_72%,#072038_100%)] shadow-[0_0_18px_rgba(34,211,238,0.65)]';
  const tickAngles = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

  return (
    <div
      ref={baseRef}
      style={{ width: size, height: size, touchAction: 'none' }}
      className={`relative flex select-none items-center justify-center rounded-full bg-[radial-gradient(circle_at_center,rgba(12,18,40,0.72)_0%,rgba(5,8,20,0.92)_74%,rgba(8,12,28,0.96)_100%)] transition-transform duration-150 ${
        active ? 'scale-[1.03]' : ''
      }`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        pointerIdRef.current = e.pointerId;
        setActive(true);
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current === e.pointerId) {
          updateFromClient(e.clientX, e.clientY);
        }
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current === e.pointerId) reset();
      }}
      onPointerCancel={() => reset()}
      onLostPointerCapture={() => reset()}
    >
      {/* Precision aerospace SVG gimbal reticle (4-arrow neon cyan pad for FLIGHT XZ_2D) */}
      {isFlightXZ ? (
        <svg viewBox="0 0 120 120" className="pointer-events-none absolute inset-0 h-full w-full">
          <defs>
            <filter id="flightArrowGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="1.8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {/* Outer neon-cyan circular rim */}
          <circle
            cx="60"
            cy="60"
            r="56.5"
            fill="none"
            stroke={active ? '#67e8f9' : '#22d3ee'}
            strokeWidth={active ? '2.4' : '2'}
          />
          <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(34,211,238,0.22)" strokeWidth="1" />
          {/* Subtle inner guide ring */}
          <circle cx="60" cy="60" r="24" fill="none" stroke="rgba(34,211,238,0.3)" strokeWidth="1" />
          <line x1="60" y1="26" x2="60" y2="94" stroke="rgba(34,211,238,0.12)" strokeWidth="1" />
          <line x1="26" y1="60" x2="94" y2="60" stroke="rgba(34,211,238,0.12)" strokeWidth="1" />

          {/* Four glowing directional arrows: UP, DOWN, LEFT, RIGHT */}
          <g filter="url(#flightArrowGlow)">
            {/* UP arrow */}
            <path
              d="M60 7 L68 18 L63 18 L63 23 L57 23 L57 18 L52 18 Z"
              fill={knob.y < -5 ? '#a5f3fc' : '#22d3ee'}
              opacity={knob.y < -5 ? 1 : 0.85}
            />
            {/* DOWN arrow */}
            <path
              d="M60 113 L68 102 L63 102 L63 97 L57 97 L57 102 L52 102 Z"
              fill={knob.y > 5 ? '#a5f3fc' : '#22d3ee'}
              opacity={knob.y > 5 ? 1 : 0.85}
            />
            {/* LEFT arrow */}
            <path
              d="M7 60 L18 52 L18 57 L24 57 L24 63 L18 63 L18 68 Z"
              fill={knob.x < -5 ? '#a5f3fc' : '#22d3ee'}
              opacity={knob.x < -5 ? 1 : 0.85}
            />
            {/* RIGHT arrow */}
            <path
              d="M113 60 L102 52 L102 57 L96 57 L96 63 L102 63 L102 68 Z"
              fill={knob.x > 5 ? '#a5f3fc' : '#22d3ee'}
              opacity={knob.x > 5 ? 1 : 0.85}
            />
          </g>
        </svg>
      ) : (
        <svg viewBox="0 0 120 120" className="pointer-events-none absolute inset-0 h-full w-full">
          <circle cx="60" cy="60" r="57" fill="none" stroke={strokeSoft} strokeWidth="1.5" />
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke={active ? strokeMain : strokeSoft}
            strokeWidth={active ? '2' : '1.2'}
            strokeDasharray="24 14"
          />
          <circle cx="60" cy="60" r="37" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          {isVertical1D ? (
            <>
              <rect x="52" y="18" width="16" height="84" rx="8" fill="rgba(6,16,32,0.75)" stroke={strokeSoft} strokeWidth="1.2" />
              <line x1="60" y1="22" x2="60" y2="98" stroke={strokeMain} strokeWidth="1.5" strokeDasharray="3 4" opacity="0.55" />
            </>
          ) : (
            <>
              <line x1="60" y1="16" x2="60" y2="104" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
              <line x1="16" y1="60" x2="104" y2="60" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
            </>
          )}
          {tickAngles.map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const r1 = deg % 90 === 0 ? 45 : 49;
            const r2 = 54;
            return (
              <line
                key={deg}
                x1={60 + Math.cos(rad) * r1}
                y1={60 + Math.sin(rad) * r1}
                x2={60 + Math.cos(rad) * r2}
                y2={60 + Math.sin(rad) * r2}
                stroke={deg % 90 === 0 ? strokeMain : 'rgba(226,232,240,0.32)'}
                strokeWidth={deg % 90 === 0 ? '1.8' : '1'}
                strokeLinecap="round"
              />
            );
          })}
          <polygon points="60,6 56,12 64,12" fill={strokeMain} opacity={knob.y < -6 ? 1 : 0.7} />
          <polygon points="60,114 56,108 64,108" fill={strokeMain} opacity={knob.y > 6 ? 1 : 0.55} />
          {!isVertical1D && (
            <>
              <polygon points="6,60 12,56 12,64" fill={strokeMain} opacity={knob.x < -6 ? 1 : 0.45} />
              <polygon points="114,60 108,56 108,64" fill={strokeMain} opacity={knob.x > 6 ? 1 : 0.45} />
            </>
          )}
        </svg>
      )}

      {isVertical1D ? (
        <>
          <span className="pointer-events-none absolute top-[15%] font-['Orbitron',sans-serif] text-[6.5px] font-bold tracking-[0.18em] text-cyan-200/90">
            FWD
          </span>
          <span className="pointer-events-none absolute bottom-[15%] font-['Orbitron',sans-serif] text-[6.5px] font-bold tracking-[0.18em] text-cyan-200/75">
            REV
          </span>
        </>
      ) : (
        <span
          className={`pointer-events-none absolute font-['Orbitron',sans-serif] font-bold tracking-[0.18em] ${
            isFlightXZ
              ? 'top-[22%] text-[7.5px] text-cyan-100/95'
              : `top-[14%] text-[7px] ${isViolet ? 'text-purple-200/80' : 'text-cyan-200/80'}`
          }`}
        >
          {label}
        </span>
      )}

      {/* Tactile vector line from center to thumb cap */}
      <svg viewBox="0 0 120 120" className="pointer-events-none absolute inset-0 h-full w-full">
        {(Math.abs(knob.x) > 2 || Math.abs(knob.y) > 2) && (
          <line
            x1="60"
            y1="60"
            x2={60 + (knob.x / size) * 120}
            y2={60 + (knob.y / size) * 120}
            stroke={strokeMain}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />
        )}
      </svg>

      {/* Metallic glowing thumb cap */}
      <div
        className={`pointer-events-none relative flex h-10 w-10 items-center justify-center rounded-full border ${capRing}`}
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      >
        <div className="h-4 w-4 rounded-full border border-white/45 bg-white/10" />
        <div className="absolute h-1.5 w-1.5 rounded-full bg-white/95" />
      </div>
    </div>
  );
};

interface RingGaugeProps {
  value: number; // 0..100
  label: string;
  sublabel?: string;
  color: string;
  secondaryValue?: number; // e.g., heat ring
  secondaryColor?: string;
  size?: number;
}

const CircularRingGauge: React.FC<RingGaugeProps> = ({
  value,
  label,
  sublabel,
  color,
  secondaryValue,
  secondaryColor = '#f97316',
  size = 78,
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  const r = 30;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - clamped / 100);
  const rInner = 24;
  const circInner = 2 * Math.PI * rInner;
  const innerOffset = secondaryValue !== undefined ? circInner * (1 - Math.max(0, Math.min(100, secondaryValue)) / 100) : 0;

  return (
    <div className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 76 76" className="h-full w-full -rotate-90">
        <circle cx="38" cy="38" r={r} fill="#061124" fillOpacity="0.88" stroke="#1e293b" strokeWidth="6" />
        <circle
          cx="38"
          cy="38"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
        />
        {secondaryValue !== undefined && (
          <>
            <circle cx="38" cy="38" r={rInner} fill="none" stroke="#1e293b" strokeWidth="3" />
            <circle
              cx="38"
              cy="38"
              r={rInner}
              fill="none"
              stroke={secondaryColor}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={circInner}
              strokeDashoffset={innerOffset}
            />
          </>
        )}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-[9px] font-bold tracking-wider text-slate-300">{label}</span>
        <span className="mt-0.5 font-mono text-sm font-black tabular-nums text-white">{Math.round(clamped)}%</span>
        {sublabel && <span className="mt-0.5 text-[8px] font-bold text-cyan-300">{sublabel}</span>}
      </div>
    </div>
  );
};

export const JuggernautHUD: React.FC<JuggernautHUDProps> = ({
  telemetry,
  onTriggerAbility,
  onTriggerClassAbility,
  onExit,
  onDirectionalInput,
  onJoystickChange,
  onRightStickChange,
  onStrafeChange,
  onFiringChange,
  onSecondaryFiringChange,
  onBoostingChange,
  onDriftChange,
  onReactorPreset,
  onTransform,
  onCameraModeChange,
  onCameraZoom,
  onFlightAssistChange,
  onAutoLevel,
  onBarrelRoll,
  onEvade,
  onManoeuvre,
  onBoostOverdrive,
  onBrakeChange,
  onRollTouchChange,
  onFlightSettingsChange,
  onToggleTargetLock,
  onCycleTarget,
  onTogglePause,
  onSpectatorChange,
  onReplayControl,
}) => {
  const [zenMode, setZenMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [abilitiesOpen, setAbilitiesOpen] = useState(false);
  const [layoutMode, setLayoutMode] = useState<HudLayoutMode>('AUTO');
  const [hudScale, setHudScale] = useState(1.0);
  const [hudOpacity, setHudOpacity] = useState(0.95);
  const [isTouchViewport, setIsTouchViewport] = useState(false);
  const [muted, setMuted] = useState(() => loadJuggernautProfile().controls.muted);
  const [flightSettings, setFlightSettings] = useState<FlightSettingsProfile>(() => loadFlightSettings());

  const handleFlightSettingsUpdate = (next: FlightSettingsProfile) => {
    setFlightSettings(next);
    onFlightSettingsChange?.(next);
  };

  const triggerManoeuvreAction = (id: FlightManoeuvreId) => {
    if (onManoeuvre) {
      onManoeuvre(id);
    } else if (id === 'BARREL_ROLL_LEFT') {
      onBarrelRoll?.(-1);
    } else if (id === 'BARREL_ROLL_RIGHT') {
      onBarrelRoll?.(1);
    } else if (id === 'EVASIVE_LEFT' || id === 'EVASIVE_RIGHT') {
      onEvade?.();
    }
  };

  useEffect(() => {
    const detect = () => {
      if (typeof window === 'undefined') return;
      setIsTouchViewport(window.innerWidth < 920);
    };
    detect();
    window.addEventListener('resize', detect);
    return () => window.removeEventListener('resize', detect);
  }, []);

  const effectiveLayout: 'DESKTOP' | 'MOBILE' | 'GAMEPAD' = useMemo(() => {
    if (layoutMode === 'MOBILE') return 'MOBILE';
    if (layoutMode === 'GAMEPAD') return 'GAMEPAD';
    if (layoutMode === 'DESKTOP') return 'DESKTOP';
    if (telemetry.gamepadConnected && !isTouchViewport) return 'GAMEPAD';
    return isTouchViewport ? 'MOBILE' : 'DESKTOP';
  }, [layoutMode, isTouchViewport, telemetry.gamepadConnected]);

  const hullPct = Math.round((telemetry.playerHealth / Math.max(1, telemetry.playerMaxHealth)) * 100);
  const shieldPct = Math.round((telemetry.playerShield / Math.max(1, telemetry.playerMaxShield)) * 100);
  const armorPct = Math.round(
    (telemetry.playerComponents.armor / Math.max(1, telemetry.playerComponents.maxArmor)) * 100
  );
  const energyPct = Math.round(
    (telemetry.playerReactor.energy / Math.max(1, telemetry.playerReactor.maxEnergy)) * 100
  );
  const heatPct = Math.round(
    (telemetry.playerReactor.heat / Math.max(1, telemetry.playerReactor.maxHeat)) * 100
  );
  const boostPct = Math.round((telemetry.playerBoostCharge / Math.max(1, telemetry.playerBoostMax)) * 100);
  const boostHeatPct = Math.round(telemetry.boostHeatPct ?? 0);
  const maxSpeedRef = Math.max(400, telemetry.playerMaxSpeedKmh || 900);
  const manoeuvreCds = telemetry.manoeuvreCooldowns || {};
  const ultPct = Math.max(0, Math.min(100, telemetry.ultimateCharge ?? 0));
  const driftPct = telemetry.driftGauge ?? 100;
  const engPct = Math.round(telemetry.playerComponents.engines);
  const cameraMode: CombatCameraMode = telemetry.cameraMode || 'THIRD_PERSON';
  const assistMode: FlightAssistMode = telemetry.flightAssistMode || 'HYBRID';
  const classAbilities: ClassAbilitySlotState[] = telemetry.classAbilities || [];

  const leftTeam = telemetry.teamScores?.[0];
  const rightTeam = telemetry.teamScores?.[1];
  // Put Hunters/Survivors left, Juggernaut/Boss right when asymmetric (matches references)
  const [scoreLeft, scoreRight] = useMemo(() => {
    if (!telemetry.teamScores || telemetry.teamScores.length < 2) return [leftTeam, rightTeam];
    const titanSide = telemetry.teamScores.find((t) => t.isTitanSide);
    const swarmSide = telemetry.teamScores.find((t) => !t.isTitanSide);
    if (titanSide && swarmSide) return [swarmSide, titanSide];
    return [telemetry.teamScores[0], telemetry.teamScores[1]];
  }, [telemetry.teamScores, leftTeam, rightTeam]);

  const ds = telemetry.playerDirectionalShields;
  const arcPct = (v: number) => Math.round((v / Math.max(1, ds.maxPerArc)) * 100);
  const arcBorder = (v: number) => {
    const p = arcPct(v);
    if (p > 55) return 'border-cyan-400/80 text-cyan-200';
    if (p > 20) return 'border-amber-400/80 text-amber-200';
    return 'border-red-500/85 text-red-300';
  };

  const triggerSlot = (slot: ClassAbilitySlotState) => {
    if (onTriggerClassAbility) {
      onTriggerClassAbility(slot.slotIndex);
    } else {
      onTriggerAbility(`slot_${slot.slotIndex}`);
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    const profile = loadJuggernautProfile();
    profile.controls.muted = next;
    saveJuggernautProfile(profile);
  };

  const slotAccentBorder = (ab: ClassAbilitySlotState) => {
    if (ab.isUltimate) {
      return ab.ready
        ? 'border-amber-400 bg-gradient-to-b from-amber-500/30 to-purple-950/90 text-amber-100'
        : 'border-amber-500/45 bg-[#120d21]/90 text-amber-200/75';
    }
    if (!ab.ready) return 'border-slate-700/80 bg-[#081020]/85 text-slate-400';
    switch (ab.accentColor) {
      case 'purple':
        return 'border-purple-400/80 bg-[#15102b]/90 text-purple-100 hover:bg-purple-500/25';
      case 'emerald':
        return 'border-emerald-400/80 bg-[#081e22]/90 text-emerald-100 hover:bg-emerald-500/25';
      case 'amber':
        return 'border-amber-400/80 bg-[#1f1608]/90 text-amber-100 hover:bg-amber-500/25';
      case 'red':
        return 'border-red-400/80 bg-[#220d14]/90 text-red-100 hover:bg-red-500/25';
      default:
        return 'border-cyan-400/80 bg-[#081b33]/90 text-cyan-100 hover:bg-cyan-500/25';
    }
  };

  const cycleAssist = () => {
    const next: FlightAssistMode =
      assistMode === 'ASSISTED' ? 'HYBRID' : assistMode === 'HYBRID' ? 'MANUAL' : 'ASSISTED';
    const nextSettings: FlightSettingsProfile = {
      ...flightSettings,
      assist: { ...FLIGHT_ASSIST_PRESETS[next] },
    };
    setFlightSettings(nextSettings);
    onFlightSettingsChange?.(nextSettings);
    onFlightAssistChange?.(next);
  };

  const radarSize = effectiveLayout === 'MOBILE' ? 76 : 114;

  const renderRadar = () => (
    <div
      style={{ width: radarSize, height: radarSize }}
      className="relative shrink-0 overflow-hidden rounded-full border border-cyan-400/50 bg-[#040c1a]/90"
    >
      {/* Concentric rings & crosshairs */}
      <div className="absolute inset-[18%] rounded-full border border-cyan-400/18" />
      <div className="absolute inset-[36%] rounded-full border border-cyan-400/18" />
      <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-cyan-400/15" />
      <div className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-cyan-400/15" />
      {/* Forward vision cone */}
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full">
        <polygon points="50,50 28,6 72,6" fill="rgba(56,189,248,0.12)" />
      </svg>
      {/* Compass markers */}
      <span className="pointer-events-none absolute left-1/2 top-0.5 -translate-x-1/2 text-[8px] font-bold text-cyan-300">N</span>
      <span className="pointer-events-none absolute bottom-0.5 left-1/2 -translate-x-1/2 text-[8px] font-bold text-slate-400">S</span>
      <span className="pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 text-[8px] font-bold text-slate-400">W</span>
      <span className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-[8px] font-bold text-slate-400">E</span>
      {/* Player center chevron */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-0 w-0 -translate-x-1/2 -translate-y-1/2 border-b-[9px] border-l-[5px] border-r-[5px] border-b-cyan-300 border-l-transparent border-r-transparent"
      />
      {/* Live ships */}
      {telemetry.allShips.map((s) => {
        if (!s.isAlive || s.isPlayer) return null;
        const isAlly = s.faction === telemetry.playerFaction && telemetry.variantId !== 'TITAN_DOMINION';
        const color = isAlly ? '#38bdf8' : s.isTitan ? '#fbbf24' : '#ef4444';
        const sz = s.isTitan ? 8 : 6;
        return (
          <div
            key={s.id}
            title={`${s.name} (${s.distanceToPlayer}m)`}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rotate-45"
            style={{
              left: `${50 + s.relX * 40}%`,
              top: `${50 + s.relZ * 40}%`,
              width: sz,
              height: sz,
              backgroundColor: color,
            }}
          />
        );
      })}
    </div>
  );

  const renderCameraButtons = (compact = false) => {
    const items: Array<{ id: CombatCameraMode; label: string }> = [
      { id: 'THIRD_PERSON', label: '3P' },
      { id: 'COCKPIT', label: '1P' },
      { id: 'COMBAT', label: 'CMBT' },
      { id: 'CINEMATIC', label: 'CINE' },
      { id: 'FREE', label: 'FREE' },
      { id: 'SPECTATOR', label: 'SPEC' },
    ];
    return (
      <div className={`grid ${compact ? 'grid-cols-6 gap-1' : 'grid-cols-3 gap-1'}`}>
        {items.map((cam) => (
          <button
            key={cam.id}
            type="button"
            onClick={() => onCameraModeChange?.(cam.id)}
            className={`rounded border px-1.5 py-1 text-[9px] font-bold whitespace-nowrap transition ${
              cameraMode === cam.id
                ? 'border-cyan-300 bg-cyan-500/30 text-white'
                : 'border-slate-700/80 bg-[#081326]/90 text-slate-300 hover:border-cyan-400/50 hover:text-white'
            }`}
          >
            {cam.label}
          </button>
        ))}
      </div>
    );
  };

  const renderAbilitySlots = (compact = false) => {
    const actives = classAbilities.filter((ab) => !ab.isUltimate).slice(0, 3);
    const ultimate = classAbilities.find((ab) => ab.isUltimate) || null;
    const passive = telemetry.passiveAbility;

    const getTopRailClass = (ab: ClassAbilitySlotState) => {
      if (ab.isUltimate) return ab.ready || ab.activeRemaining > 0 ? 'bg-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.9)]' : 'bg-amber-400/55';
      if (ab.activeRemaining > 0) return 'bg-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.9)]';
      if (!ab.ready) return 'bg-slate-600/70';
      if (ab.accentColor === 'purple') return 'bg-purple-400/90';
      if (ab.accentColor === 'amber') return 'bg-amber-400/90';
      if (ab.accentColor === 'emerald') return 'bg-emerald-400/90';
      if (ab.accentColor === 'red') return 'bg-rose-400/90';
      return 'bg-cyan-400/90';
    };

    const getIconMedallionClass = (ab: ClassAbilitySlotState) => {
      if (ab.isUltimate) {
        return ab.ready || ab.activeRemaining > 0
          ? 'border-amber-300/70 bg-amber-400/20 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.35)]'
          : 'border-amber-400/30 bg-amber-500/10 text-amber-300/90';
      }
      if (ab.activeRemaining > 0) return 'border-cyan-200/80 bg-cyan-400/25 text-white';
      if (!ab.ready) return 'border-slate-700/80 bg-slate-900/70 text-slate-500';
      if (ab.accentColor === 'purple') return 'border-purple-400/45 bg-purple-500/15 text-purple-200';
      if (ab.accentColor === 'amber') return 'border-amber-400/45 bg-amber-500/15 text-amber-200';
      if (ab.accentColor === 'emerald') return 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200';
      if (ab.accentColor === 'red') return 'border-rose-400/45 bg-rose-500/15 text-rose-200';
      return 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200';
    };

    const renderActionSlot = (ab: ClassAbilitySlotState) => {
      const keyHint = effectiveLayout === 'GAMEPAD' ? ab.gamepadLabel : ab.keyLabel;
      const isActive = ab.activeRemaining > 0;
      const isLowEnergy = !ab.isUltimate && !isActive && ab.currentCooldown <= 0 && telemetry.playerReactor.energy < ab.energyCost;
      const statusText = ab.isUltimate
        ? isActive
          ? `${ab.activeRemaining.toFixed(1)}s`
          : ab.ready
            ? 'READY'
            : `${Math.round(ultPct)}%`
        : isActive
          ? `${ab.activeRemaining.toFixed(1)}s`
          : ab.currentCooldown > 0
            ? `${ab.currentCooldown.toFixed(1)}s`
            : telemetry.playerReactor.overheated
              ? 'HOT'
              : isLowEnergy
                ? 'LOW'
                : `${ab.energyCost}E`;

      return (
        <button
          key={ab.id}
          type="button"
          onClick={() => triggerSlot(ab)}
          title={`${ab.name}: ${ab.description}`}
          className={`group relative flex flex-col items-center justify-between overflow-hidden rounded-[8px] border transition-transform duration-150 active:scale-[0.96] [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)] ${
            compact ? 'min-w-[58px] px-1.5 py-1.5' : 'min-w-[88px] px-2.5 py-2'
          } ${
            ab.isUltimate
              ? isActive
                ? 'border-amber-300/80 bg-[linear-gradient(180deg,rgba(69,43,10,0.96)_0%,rgba(14,12,24,0.96)_100%)] text-amber-100'
                : ab.ready
                  ? 'border-amber-300/75 bg-[linear-gradient(180deg,rgba(56,36,10,0.94)_0%,rgba(10,14,28,0.96)_100%)] text-amber-100 shadow-[0_0_18px_rgba(251,191,36,0.2)]'
                  : 'border-amber-400/25 bg-[linear-gradient(180deg,rgba(24,18,32,0.92)_0%,rgba(7,10,22,0.96)_100%)] text-slate-300'
              : isActive
                ? 'border-cyan-300/80 bg-[linear-gradient(180deg,rgba(14,54,84,0.95)_0%,rgba(7,16,32,0.96)_100%)] text-white'
                : ab.ready
                  ? 'border-white/15 bg-[linear-gradient(180deg,rgba(16,24,48,0.92)_0%,rgba(6,10,22,0.96)_100%)] text-white hover:border-cyan-300/60'
                  : 'border-white/10 bg-[linear-gradient(180deg,rgba(10,13,26,0.92)_0%,rgba(5,7,16,0.95)_100%)] text-slate-400'
          }`}
        >
          {/* Luminous top energy rail */}
          <div className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${getTopRailClass(ab)}`} />

          <div className="relative z-10 flex w-full items-center justify-between text-[8px] font-bold leading-none">
            <span className={`font-mono ${ab.isUltimate ? 'text-amber-300' : 'text-cyan-300/90'}`}>
              {keyHint}
            </span>
            <span className={`font-mono tabular-nums ${isActive ? 'text-cyan-200' : ab.isUltimate && ab.ready ? 'text-amber-200' : 'text-slate-300/90'}`}>
              {statusText}
            </span>
          </div>

          <div
            className={`relative z-10 my-1 flex items-center justify-center rounded-full border ${
              compact ? 'h-6 w-6' : 'h-7 w-7'
            } ${getIconMedallionClass(ab)}`}
          >
            {renderAbilityIcon(ab.iconKey, compact ? 'h-3 w-3' : 'h-3.5 w-3.5')}
          </div>

          <div
            className={`relative z-10 w-full truncate text-center font-['Plus_Jakarta_Sans',sans-serif] font-semibold leading-tight tracking-[0.01em] ${
              compact ? 'text-[8.5px]' : 'text-[9.5px]'
            } ${ab.isUltimate ? 'text-amber-100' : 'text-slate-100'}`}
          >
            {ab.shortName}
          </div>

          {/* Active cooldown dark sweep */}
          {!ab.isUltimate && ab.currentCooldown > 0 && ab.cooldownSeconds > 0 && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#03050d]/72"
              style={{ height: `${Math.min(100, (ab.currentCooldown / ab.cooldownSeconds) * 100)}%` }}
            />
          )}
          {/* Ultimate charge vertical luminance sweep */}
          {ab.isUltimate && !ab.ready && !isActive && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 bg-[linear-gradient(0deg,rgba(245,158,11,0.34)_0%,rgba(168,85,247,0.12)_100%)]"
              style={{ height: `${Math.min(100, ultPct)}%` }}
            />
          )}
        </button>
      );
    };

    return (
      <div className={`grid grid-cols-5 ${compact ? 'gap-1.5' : 'gap-2'}`}>
        {actives.map((ab) => renderActionSlot(ab))}

        {/* Exact Position 4: Passive System (Read-Only, NON-Clickable) */}
        <div
          title={
            passive
              ? `PASSIVE (Automatic): ${passive.name} — ${passive.description}${
                  passive.triggerCondition ? ` [${passive.triggerCondition}]` : ''
                }`
              : 'PASSIVE (Automatic)'
          }
          aria-label={passive ? `Passive system: ${passive.name}` : 'Passive system'}
          className={`relative flex select-none flex-col items-center justify-between overflow-hidden rounded-[8px] border border-emerald-400/25 bg-[linear-gradient(180deg,rgba(9,32,34,0.92)_0%,rgba(5,12,20,0.96)_100%)] text-emerald-100 [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)] ${
            compact ? 'min-w-[58px] px-1.5 py-1.5' : 'min-w-[88px] px-2.5 py-2'
          }`}
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-emerald-400/75" />
          <div className="flex w-full items-center justify-between text-[8px] font-bold leading-none">
            <span className="font-mono text-emerald-300">P</span>
            <span className="font-mono text-[7px] text-emerald-300/85">
              {passive?.active === false ? 'IDLE' : 'AUTO'}
            </span>
          </div>
          <div
            className={`my-1 flex items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-500/15 text-emerald-200 ${
              compact ? 'h-6 w-6' : 'h-7 w-7'
            }`}
          >
            {renderAbilityIcon(passive?.iconKey || 'shield', compact ? 'h-3 w-3' : 'h-3.5 w-3.5')}
          </div>
          <div
            className={`w-full truncate text-center font-['Plus_Jakarta_Sans',sans-serif] font-semibold leading-tight text-emerald-50 ${
              compact ? 'text-[8.5px]' : 'text-[9.5px]'
            }`}
          >
            {passive?.name || 'Passive'}
          </div>
        </div>

        {ultimate ? (
          renderActionSlot(ultimate)
        ) : (
          <div className="flex items-center justify-center rounded-[8px] border border-white/10 bg-[#070a18]/90 text-[8px] text-slate-500">
            ULT
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between overflow-hidden p-2 sm:p-3"
      style={{ opacity: hudOpacity }}
    >
      {/* Subtle hit flash frame */}
      {telemetry.playerDamageFlash && (
        <div className="pointer-events-none fixed inset-0 border-4 border-red-500/65" />
      )}

      {/* ── CENTER 3D RETICLE & CURVED SPEED / ALTITUDE ARCS ─────────────── */}
      {!zenMode && !telemetry.isReplayMode && (
        <div className="pointer-events-none fixed left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-24 sm:flex">
          {/* Left curved Speed arc */}
          <div className="relative flex items-center">
            <svg width="46" height="156" viewBox="0 0 46 156">
              <path
                d="M 42 8 Q 4 78 42 148"
                fill="none"
                stroke="rgba(56,189,248,0.22)"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M 42 8 Q 4 78 42 148"
                fill="none"
                stroke="#00e5ff"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="160"
                strokeDashoffset={160 * (1 - Math.min(1, telemetry.playerSpeedKmh / maxSpeedRef))}
              />
            </svg>
            <div className="-ml-2 text-left leading-tight">
              <div className="text-[8px] font-bold tracking-wider text-cyan-300">SPEED</div>
              <div className="font-mono text-sm font-black tabular-nums text-white">{telemetry.playerSpeedKmh}</div>
              <div className="text-[8px] text-slate-300">km/h</div>
            </div>
          </div>

          {/* Center adaptive reticle */}
          <svg width="54" height="54" viewBox="0 0 54 54" className="opacity-80">
            <circle cx="27" cy="27" r="14" fill="none" stroke="#38bdf8" strokeWidth="1.4" strokeDasharray="6 4" />
            <circle cx="27" cy="27" r="2.2" fill="#00e5ff" />
            <line x1="6" y1="27" x2="15" y2="27" stroke="#38bdf8" strokeWidth="1.4" />
            <line x1="39" y1="27" x2="48" y2="27" stroke="#38bdf8" strokeWidth="1.4" />
            <line x1="27" y1="6" x2="27" y2="15" stroke="#38bdf8" strokeWidth="1.4" />
            <line x1="27" y1="39" x2="27" y2="48" stroke="#38bdf8" strokeWidth="1.4" />
          </svg>

          {/* Right curved Altitude / Shield arc */}
          <div className="relative flex items-center">
            <div className="-mr-2 text-right leading-tight">
              <div className="text-[8px] font-bold tracking-wider text-red-300">ALT</div>
              <div className="font-mono text-sm font-black tabular-nums text-white">{telemetry.playerAltitude}</div>
              <div className="text-[8px] text-slate-300">m</div>
            </div>
            <svg width="46" height="156" viewBox="0 0 46 156">
              <path
                d="M 4 8 Q 42 78 4 148"
                fill="none"
                stroke="rgba(239,68,68,0.22)"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M 4 8 Q 42 78 4 148"
                fill="none"
                stroke={shieldPct > 35 ? '#38bdf8' : '#ef4444'}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="160"
                strokeDashoffset={160 * (1 - shieldPct / 100)}
              />
            </svg>
          </div>
        </div>
      )}

      {/* Projected Target Lock Bracket + Predictive Lead Reticle */}
      {!zenMode &&
        telemetry.lockedTarget &&
        telemetry.lockedTarget.screenX !== undefined &&
        telemetry.lockedTarget.screenY !== undefined && (
          <div
            className="pointer-events-none fixed -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${telemetry.lockedTarget.screenX * 100}%`,
              top: `${telemetry.lockedTarget.screenY * 100}%`,
            }}
          >
            <div className="flex flex-col items-center">
              <div className="mb-1 whitespace-nowrap rounded border border-red-500/70 bg-[#1a0a10]/90 px-1.5 py-0.5 text-[9px] font-bold text-red-200">
                {telemetry.lockedTarget.name}
              </div>
              <div className="mb-1 h-1.5 w-16 overflow-hidden rounded-full bg-slate-900/90">
                <div
                  className="h-full bg-red-500"
                  style={{
                    width: `${Math.min(
                      100,
                      (telemetry.lockedTarget.health / Math.max(1, telemetry.lockedTarget.maxHealth)) * 100
                    )}%`,
                  }}
                />
              </div>
              <div className="h-12 w-12 rounded-md border-2 border-red-500/85" />
              <div className="mt-1 whitespace-nowrap font-mono text-[10px] font-bold tabular-nums text-red-200">
                {formatDist(telemetry.lockedTarget.distance)}
              </div>
            </div>
          </div>
        )}
      {!zenMode &&
        telemetry.lockedTarget &&
        telemetry.lockedTarget.leadScreenX !== undefined &&
        telemetry.lockedTarget.leadScreenY !== undefined && (
          <div
            className="pointer-events-none fixed -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${telemetry.lockedTarget.leadScreenX * 100}%`,
              top: `${telemetry.lockedTarget.leadScreenY * 100}%`,
            }}
          >
            <Crosshair className="h-6 w-6 text-amber-300/90" />
          </div>
        )}

      {/* ── TOP SECTION: Brand · Accurate Scoreboard · Controls ────────────── */}
      <div className="flex items-start justify-between gap-2">
        {/* Left: Brand & Match Tag */}
        <div className="pointer-events-auto flex min-w-0 flex-col gap-1">
          <div className="rounded-[8px] border border-white/12 bg-[linear-gradient(135deg,rgba(8,12,28,0.92)_0%,rgba(14,10,30,0.88)_100%)] px-2.5 py-1.5 [clip-path:polygon(0_0,calc(100%-10px)_0,100%_10px,100%_100%,0_100%)]">
            <div className="font-['Orbitron',sans-serif] text-xs font-black tracking-[0.06em] text-white sm:text-sm whitespace-nowrap">
              3D-VOID-RIDER
            </div>
            <div className="text-[8.5px] font-bold tracking-[0.18em] text-purple-300/90 whitespace-nowrap">
              JUGGERNAUT · {telemetry.variantId.replace('_', ' ')}
            </div>
          </div>
          {telemetry.lifeTelemetry && !telemetry.isTraining && !telemetry.isReplayMode && (
            <LifeIndicatorHUD telemetry={telemetry.lifeTelemetry} compact />
          )}
          {telemetry.activeArenaEvent && (
            <div className="rounded border border-amber-400/50 bg-amber-950/90 px-2 py-0.5 text-[9px] font-bold text-amber-200 whitespace-nowrap">
              {telemetry.activeArenaEvent.name} ({telemetry.activeArenaEvent.remainingSec}s)
            </div>
          )}
        </div>

        {/* Center: Dynamic Scoreboard + Timer */}
        {!zenMode && (
          <div className="flex flex-col items-center gap-1">
            <div className="flex items-stretch overflow-hidden rounded-[8px] border border-white/14 bg-[linear-gradient(180deg,rgba(9,13,30,0.94)_0%,rgba(5,8,20,0.92)_100%)] [clip-path:polygon(10px_0,calc(100%-10px)_0,100%_10px,100%_100%,0_100%,0_10px)]">
              {scoreLeft && (
                <div className="flex items-center gap-2 border-r border-cyan-400/25 px-2.5 py-1 sm:px-4">
                  <span
                    className="h-2.5 w-2.5 rotate-45"
                    style={{ backgroundColor: scoreLeft.colorHex }}
                    aria-hidden="true"
                  />
                  <div className="leading-none">
                    <div className="text-[8px] font-bold tracking-wider text-cyan-300 sm:text-[9px] whitespace-nowrap">
                      {scoreLeft.label}
                    </div>
                    <div className="font-mono text-sm font-black tabular-nums text-white sm:text-base">
                      {scoreLeft.aliveCount}
                    </div>
                  </div>
                </div>
              )}
              <div
                className={`flex flex-col items-center justify-center px-3 py-1 sm:px-5 ${
                  telemetry.isOvertime ? 'bg-amber-950/90 text-amber-300' : 'text-white'
                }`}
              >
                <div className="font-mono text-sm font-black tabular-nums sm:text-lg leading-none">
                  {telemetry.isOvertime ? 'OT ' : ''}
                  {formatClock(telemetry.timeRemainingSeconds)}
                </div>
                <div className="mt-0.5 text-[8px] font-bold tracking-wider text-slate-300 whitespace-nowrap">
                  MATCH TIME
                </div>
              </div>
              {scoreRight && (
                <div className="flex items-center gap-2 border-l border-red-400/25 px-2.5 py-1 sm:px-4">
                  <div className="text-right leading-none">
                    <div className="text-[8px] font-bold tracking-wider text-red-300 sm:text-[9px] whitespace-nowrap">
                      {scoreRight.label}
                    </div>
                    <div className="font-mono text-sm font-black tabular-nums text-white sm:text-base">
                      {scoreRight.aliveCount}
                    </div>
                  </div>
                  <span
                    className="h-2.5 w-2.5 rotate-45"
                    style={{ backgroundColor: scoreRight.colorHex }}
                    aria-hidden="true"
                  />
                </div>
              )}
            </div>
            {/* Match subtitle & boss bar */}
            {telemetry.bossOrTitanShip && (
              <div className="hidden w-56 rounded border border-red-500/40 bg-[#140a14]/90 px-2 py-0.5 sm:block">
                <div className="flex justify-between text-[9px] font-bold text-red-200">
                  <span className="truncate">{telemetry.bossOrTitanShip.name}</span>
                  <span className="font-mono tabular-nums">
                    {Math.round(
                      (telemetry.bossOrTitanShip.health / Math.max(1, telemetry.bossOrTitanShip.maxHealth)) * 100
                    )}
                    %
                  </span>
                </div>
                <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-slate-900">
                  <div
                    className="h-full bg-red-500"
                    style={{
                      width: `${Math.min(
                        100,
                        (telemetry.bossOrTitanShip.health / Math.max(1, telemetry.bossOrTitanShip.maxHealth)) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Right: Players · Connection · Settings · Pause · Exit */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-[#061124]/92 px-2 py-1 text-[10px] font-bold text-white">
            <span className="hidden items-center gap-1 pr-1.5 text-cyan-200 md:flex whitespace-nowrap">
              <Users className="h-3.5 w-3.5" />
              <span className="font-mono tabular-nums">
                {telemetry.alivePlayers ?? telemetry.allShips.filter((s) => s.isAlive).length}/
                {telemetry.totalPlayers ?? telemetry.allShips.length}
              </span>
            </span>
            <span className="hidden border-r border-slate-700 pr-1.5 text-[9px] text-emerald-300 lg:inline whitespace-nowrap">
              {telemetry.connectionLabel || 'LOCAL AI'}
            </span>
            {telemetry.gamepadConnected && (
              <span title="Gamepad Connected" className="pr-1 text-purple-300">
                <Gamepad2 className="h-3.5 w-3.5" />
              </span>
            )}
            <button
              type="button"
              onClick={() => setZenMode((v) => !v)}
              title="Toggle Minimal HUD"
              className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              {zenMode ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="HUD & Control Settings"
              className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <Settings className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onTogglePause?.()}
              title={telemetry.isPaused ? 'Resume' : 'Pause'}
              className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              {telemetry.isPaused ? <Play className="h-3.5 w-3.5 text-emerald-300" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onExit}
              title="Exit Match"
              className="rounded border border-red-500/40 bg-red-950/60 p-1 text-red-200 hover:bg-red-900/70 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
          {/* Radar sits top-right */}
          {!zenMode && renderRadar()}
          {/* Compact Top-Right Live Telemetry Panel (Desktop/Tablet) */}
          {!zenMode && effectiveLayout !== 'MOBILE' && (
            <div className="hidden w-40 rounded-xl border border-cyan-400/35 bg-[#050e1f]/90 p-2 text-[8px] sm:block">
              <div className="mb-1 flex items-center justify-between border-b border-white/10 pb-0.5 font-bold">
                <span className="truncate text-cyan-300">{telemetry.playerRole}</span>
                <span className="font-mono text-purple-200">{telemetry.playerTransformation.stageCode}</span>
              </div>
              <div className="space-y-0.5 font-mono tabular-nums">
                {[
                  { k: 'SPD', v: `${telemetry.playerSpeedKmh}`, pct: Math.min(100, (telemetry.playerSpeedKmh / maxSpeedRef) * 100), bar: 'bg-cyan-400', txt: 'text-cyan-200' },
                  { k: 'HUL', v: `${hullPct}%`, pct: hullPct, bar: 'bg-emerald-400', txt: 'text-emerald-200' },
                  { k: 'ARM', v: `${armorPct}%`, pct: armorPct, bar: 'bg-emerald-500', txt: 'text-emerald-200' },
                  { k: 'SHD', v: `${shieldPct}%`, pct: shieldPct, bar: 'bg-sky-400', txt: 'text-sky-200' },
                  { k: 'BST', v: `${boostPct}%`, pct: boostPct, bar: 'bg-purple-400', txt: 'text-purple-200' },
                  { k: 'RCT', v: `${energyPct}%`, pct: energyPct, bar: 'bg-purple-500', txt: 'text-purple-200' },
                  { k: 'WPN', v: `${Math.round(telemetry.playerComponents.weapons)}%`, pct: Math.round(telemetry.playerComponents.weapons), bar: 'bg-cyan-300', txt: 'text-cyan-200' },
                  { k: 'ENG', v: `${engPct}%`, pct: engPct, bar: engPct > 45 ? 'bg-emerald-400' : 'bg-red-400', txt: engPct > 45 ? 'text-emerald-200' : 'text-red-300' },
                  { k: 'TMP', v: `${heatPct}%`, pct: heatPct, bar: heatPct > 75 ? 'bg-red-500' : heatPct > 45 ? 'bg-amber-400' : 'bg-cyan-400', txt: heatPct > 75 ? 'text-red-300' : heatPct > 45 ? 'text-amber-200' : 'text-slate-200' },
                ].map((row) => (
                  <div key={row.k} className="flex items-center gap-1">
                    <span className="w-6 font-bold text-slate-400">{row.k}</span>
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-slate-800">
                      <div className={`h-full ${row.bar}`} style={{ width: `${Math.max(0, Math.min(100, row.pct))}%` }} />
                    </div>
                    <span className={`w-8 text-right font-bold ${row.txt}`}>{row.v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── PAUSED BANNER ───────────────────────────────────────────────── */}
      {telemetry.isPaused && (
        <div className="pointer-events-auto mx-auto rounded-xl border border-cyan-400/50 bg-[#061124]/95 px-6 py-3 text-center">
          <div className="font-['Orbitron',sans-serif] text-sm font-black tracking-widest text-white">
            MATCH PAUSED
          </div>
          <div className="mt-2 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => onTogglePause?.()}
              className="rounded-lg bg-cyan-500 px-4 py-1.5 text-xs font-black text-slate-950 hover:bg-cyan-400"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={onExit}
              className="rounded-lg border border-red-400/60 bg-red-950/80 px-4 py-1.5 text-xs font-bold text-red-200 hover:bg-red-900"
            >
              Exit Match
            </button>
          </div>
        </div>
      )}

      {/* ── CENTER NOTIFICATIONS ────────────────────────────────────────── */}
      {!zenMode && !telemetry.isPaused && telemetry.notifications.length > 0 && (
        <div className="pointer-events-none mx-auto flex max-w-md flex-col items-center gap-1">
          {telemetry.notifications.slice(0, 2).map((n) => (
            <div
              key={n.id}
              className={`rounded border border-white/10 bg-[#061124]/90 px-3 py-1 text-[10px] font-bold ${n.colorClass}`}
            >
              {n.text}
            </div>
          ))}
        </div>
      )}

      {/* ── MIDDLE SIDES: Desktop/Gamepad Left Class Card + Right Controls ─ */}
      {!zenMode && !telemetry.isReplayMode && effectiveLayout !== 'MOBILE' && (
        <div className="flex flex-1 items-center justify-between gap-2 overflow-hidden py-1" style={{ transform: `scale(${hudScale})`, transformOrigin: 'center' }}>
          {/* LEFT SECTION: Ship Class, Condition, Flight Assist, Camera, 6-Axis */}
          <div className="pointer-events-auto flex w-56 flex-col gap-2">
            <div className="rounded-xl border border-cyan-400/35 bg-[#050f20]/90 p-2.5 text-[10px]">
              <div className="flex items-center gap-2 border-b border-cyan-400/20 pb-2">
                <JuggernautShipIcon classId={telemetry.playerClassId} className="h-10 w-14 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1 text-[8px] font-bold tracking-wider">
                    <span className="truncate text-cyan-300">
                      {telemetry.playerShipClassLabel || telemetry.playerClassName || 'SPACECRAFT'}
                    </span>
                    <span className="shrink-0 rounded border border-cyan-400/35 bg-cyan-500/15 px-1 text-[7px] font-black text-cyan-200">
                      {telemetry.playerRole || 'COMBAT'}
                    </span>
                  </div>
                  <div className="truncate text-[11px] font-black text-white">
                    {telemetry.playerShipName || telemetry.playerClassName || telemetry.playerClassId}
                  </div>
                  <div className="font-mono text-[9px] text-slate-300 tabular-nums">
                    {telemetry.playerSpeedKmh} km/h · THR {telemetry.throttlePct ?? 0}%
                    {(telemetry.forwardInput ?? 0) < -0.05 && (
                      <span className="ml-1 rounded bg-amber-500/25 px-1 text-[7px] font-black text-amber-300">REV</span>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap gap-1 text-[7px] font-black">
                    <span className="rounded bg-slate-800/90 px-1 text-slate-200">
                      STG-{telemetry.playerTransformStage ?? 0}
                    </span>
                    {telemetry.assistStabilizing && <span className="rounded bg-cyan-500/20 px-1 text-cyan-300">STAB</span>}
                    {telemetry.assistAutoLeveling && <span className="rounded bg-emerald-500/20 px-1 text-emerald-300">LVL</span>}
                    {telemetry.assistAutoBraking && <span className="rounded bg-amber-500/20 px-1 text-amber-300">BRK</span>}
                    {telemetry.isTransforming && <span className="rounded bg-purple-500/25 px-1 text-purple-200">TRNS</span>}
                  </div>
                </div>
              </div>

              {/* Hull, Shields, Armour, Reactor, Boost, Engines, Thermal bars */}
              <div className="mt-2 space-y-1">
                {[
                  { label: 'Hull', pct: hullPct, color: 'bg-cyan-400', text: 'text-cyan-200' },
                  { label: 'Shields', pct: shieldPct, color: 'bg-emerald-400', text: 'text-emerald-200' },
                  { label: 'Armour', pct: armorPct, color: 'bg-amber-400', text: 'text-amber-200' },
                  {
                    label: 'Reactor',
                    pct: energyPct,
                    color: telemetry.playerReactor.overheated ? 'bg-red-500' : 'bg-blue-400',
                    text: telemetry.playerReactor.overheated ? 'text-red-300' : 'text-blue-200',
                  },
                  {
                    label: 'Boost',
                    pct: boostPct,
                    color: telemetry.boostOverheated ? 'bg-red-500' : 'bg-cyan-300',
                    text: telemetry.boostOverheated ? 'text-red-300' : 'text-cyan-200',
                  },
                  {
                    label: 'Engines',
                    pct: engPct,
                    color: engPct > 50 ? 'bg-sky-400' : 'bg-red-400',
                    text: engPct > 50 ? 'text-sky-200' : 'text-red-200',
                  },
                  {
                    label: 'Thermal',
                    pct: heatPct,
                    color: heatPct > 80 ? 'bg-red-500' : heatPct > 55 ? 'bg-amber-400' : 'bg-slate-400',
                    text: heatPct > 80 ? 'text-red-300' : heatPct > 55 ? 'text-amber-200' : 'text-slate-300',
                  },
                ].map((bar) => (
                  <div key={bar.label} className="flex items-center gap-2">
                    <span className="w-11 text-[9px] font-bold text-slate-300">{bar.label}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800/90">
                      <div className={`h-full ${bar.color}`} style={{ width: `${Math.min(100, Math.max(0, bar.pct))}%` }} />
                    </div>
                    <span className={`w-7 text-right font-mono text-[9px] font-bold tabular-nums ${bar.text}`}>
                      {bar.pct}%
                    </span>
                  </div>
                ))}
              </div>

              {/* Mini 4-arc directional shield readout + Weapon/Passive status */}
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-cyan-400/15 pt-2">
                <div className="grid h-11 w-11 shrink-0 grid-cols-3 grid-rows-3 gap-0.5 text-[7px] font-bold tabular-nums">
                  <div />
                  <div className={`flex items-center justify-center rounded border ${arcBorder(ds.front)}`}>{arcPct(ds.front)}</div>
                  <div />
                  <div className={`flex items-center justify-center rounded border ${arcBorder(ds.left)}`}>{arcPct(ds.left)}</div>
                  <div className="flex items-center justify-center text-cyan-400">
                    <Shield className="h-2.5 w-2.5" />
                  </div>
                  <div className={`flex items-center justify-center rounded border ${arcBorder(ds.right)}`}>{arcPct(ds.right)}</div>
                  <div />
                  <div className={`flex items-center justify-center rounded border ${arcBorder(ds.rear)}`}>{arcPct(ds.rear)}</div>
                  <div />
                </div>
                <div className="min-w-0 flex-1 text-[8px] leading-snug text-slate-300">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-emerald-300">PASSIVE</span>
                    <span className="font-mono text-cyan-300 tabular-nums">
                      WPN {Math.round(telemetry.playerReactor.distribution?.weapons ?? 33)}%
                    </span>
                  </div>
                  <div className="truncate font-semibold text-white">
                    {telemetry.passiveAbility?.name || 'Active'}
                  </div>
                  <div className="mt-0.5 font-mono text-[8px] text-cyan-300 tabular-nums">
                    P {telemetry.pitchDeg ?? 0}° · R {telemetry.rollDeg ?? 0}° · HDG {telemetry.headingDeg ?? 0}°
                  </div>
                </div>
              </div>
            </div>

            {/* Camera selector + Zoom */}
            <div className="rounded-xl border border-cyan-400/35 bg-[#061124]/90 p-2">
              <div className="mb-1 flex items-center justify-between text-[9px] font-bold text-cyan-300">
                <span className="flex items-center gap-1">
                  <Camera className="h-3 w-3" /> CAMERA
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onCameraZoom?.(-0.15)}
                    title="Zoom In"
                    className="rounded border border-slate-700 p-0.5 text-slate-300 hover:text-white"
                  >
                    <ZoomIn className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onCameraZoom?.(0.15)}
                    title="Zoom Out"
                    className="rounded border border-slate-700 p-0.5 text-slate-300 hover:text-white"
                  >
                    <ZoomOut className="h-3 w-3" />
                  </button>
                </div>
              </div>
              {renderCameraButtons()}
            </div>

            {/* Advanced Manoeuvres */}
            <div className="rounded-xl border border-cyan-400/30 bg-[#061124]/90 p-1.5">
              <div className="mb-1 flex items-center justify-between text-[8px] font-bold text-cyan-300">
                <span>MANOEUVRES</span>
                {telemetry.activeManoeuvreLabel && (
                  <span className="rounded bg-purple-500/30 px-1 text-purple-100">
                    {telemetry.activeManoeuvreLabel}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={() => onDriftChange?.(!telemetry.playerIsDrifting)}
                  className={`rounded border px-1 py-1 text-[8px] font-bold ${
                    telemetry.playerIsDrifting
                      ? 'border-purple-400 bg-purple-500/30 text-purple-100'
                      : 'border-slate-700 bg-[#091529] text-slate-300 hover:text-white'
                  }`}
                >
                  Drift
                </button>
                {(
                  [
                    { id: 'BARREL_ROLL_LEFT', label: 'Roll L' },
                    { id: 'BARREL_ROLL_RIGHT', label: 'Roll R' },
                    { id: 'EVASIVE_RIGHT', label: 'Evade' },
                    { id: 'REVERSE_TURN', label: '180°' },
                    { id: 'VECTOR_CHANGE', label: 'Vector' },
                    { id: 'BOOST_DASH', label: 'Dash' },
                    { id: 'EMERGENCY_MANOEUVRE', label: 'Emerg' },
                  ] as Array<{ id: FlightManoeuvreId; label: string }>
                ).map((m) => {
                  const cd = manoeuvreCds[m.id] ?? 0;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => triggerManoeuvreAction(m.id)}
                      className={`rounded border px-1 py-1 text-[8px] font-bold ${
                        cd > 0
                          ? 'border-slate-800 bg-slate-900/70 text-slate-500'
                          : 'border-slate-700 bg-[#091529] text-slate-200 hover:border-cyan-400 hover:text-white'
                      }`}
                    >
                      {cd > 0 ? `${cd.toFixed(0)}s` : m.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onPointerDown={() => onBrakeChange?.(true)}
                  onPointerUp={() => onBrakeChange?.(false)}
                  onPointerLeave={() => onBrakeChange?.(false)}
                  onPointerCancel={() => onBrakeChange?.(false)}
                  className="col-span-2 rounded border border-amber-400/40 bg-amber-950/40 px-1 py-1 text-[8px] font-bold text-amber-200 hover:bg-amber-900/50"
                >
                  Brake ({formatKeyCode(flightSettings.bindings.brake)})
                </button>
                <button
                  type="button"
                  onClick={() => onBoostOverdrive?.()}
                  className={`rounded border px-1 py-1 text-[8px] font-bold ${
                    telemetry.overdriveActive
                      ? 'border-amber-300 bg-amber-500/35 text-white'
                      : (telemetry.overdriveCooldown ?? 0) > 0
                      ? 'border-slate-800 bg-slate-900/70 text-slate-500'
                      : 'border-cyan-400/50 bg-cyan-950/40 text-cyan-200 hover:bg-cyan-900/50'
                  }`}
                >
                  {(telemetry.overdriveCooldown ?? 0) > 0 && !telemetry.overdriveActive
                    ? `OD ${Math.ceil(telemetry.overdriveCooldown ?? 0)}s`
                    : 'OD'}
                </button>
                <button
                  type="button"
                  onClick={() => onAutoLevel?.()}
                  className="rounded border border-slate-700 bg-[#091529] px-1 py-1 text-[8px] font-bold text-slate-300 hover:border-emerald-400 hover:text-white"
                >
                  Level
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT SECTION: Combat Controls, Defensive Systems, Transformation */}
          <div className="pointer-events-auto flex w-48 flex-col gap-2">
            {/* Combat & Targeting */}
            <div className="rounded-xl border border-cyan-400/40 bg-[#061124]/90 p-2 text-[9px]">
              <div className="mb-1.5 font-bold tracking-wider text-cyan-300">COMBAT &amp; TARGETING</div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onPointerDown={() => onFiringChange?.(true)}
                  onPointerUp={() => onFiringChange?.(false)}
                  onPointerLeave={() => onFiringChange?.(false)}
                  className="flex items-center justify-center gap-1 rounded border border-cyan-400/60 bg-cyan-500/20 px-1.5 py-1.5 font-bold text-cyan-100 hover:bg-cyan-500/35"
                >
                  <Crosshair className="h-3 w-3" /> Fire
                </button>
                <button
                  type="button"
                  onClick={() => onTriggerAbility('secondary')}
                  className="flex items-center justify-center gap-1 rounded border border-amber-400/50 bg-amber-500/15 px-1.5 py-1.5 font-bold text-amber-100 hover:bg-amber-500/30"
                >
                  <Target className="h-3 w-3" />
                  {telemetry.secondaryMaxAmmo
                    ? `MSL ${telemetry.secondaryAmmo ?? 0}`
                    : 'Missile'}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTargetLock?.()}
                  className={`flex items-center justify-center gap-1 rounded border px-1.5 py-1 font-bold ${
                    telemetry.targetLocked
                      ? 'border-red-400/70 bg-red-500/20 text-red-100'
                      : 'border-slate-700 bg-[#091529] text-slate-300'
                  }`}
                >
                  {telemetry.targetLocked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                  {effectiveLayout === 'GAMEPAD' ? 'R3 Lock' : `Lock (${formatKeyCode(flightSettings.bindings.toggleLock)})`}
                </button>
                <button
                  type="button"
                  onClick={() => onCycleTarget?.()}
                  className="flex items-center justify-center gap-1 rounded border border-slate-700 bg-[#091529] px-1.5 py-1 font-bold text-slate-200 hover:border-cyan-400"
                >
                  <RefreshCw className="h-3 w-3" /> Next
                </button>
              </div>
            </div>

            {/* Defensive Systems */}
            <div className="rounded-xl border border-cyan-400/35 bg-[#061124]/90 p-2 text-[9px]">
              <div className="mb-1.5 font-bold tracking-wider text-emerald-300">DEFENSIVE SYSTEMS</div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => onTriggerAbility('countermeasure')}
                  className="flex w-full items-center justify-between rounded border border-slate-700 bg-[#091529] px-2 py-1 font-bold text-slate-200 hover:border-cyan-400"
                >
                  <span>Countermeasures</span>
                  <span className="font-mono text-cyan-300">{ds.countermeasures}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTriggerAbility('drones')}
                  disabled={!telemetry.hasDefensiveDrones}
                  className={`flex w-full items-center justify-between rounded border px-2 py-1 font-bold ${
                    telemetry.hasDefensiveDrones
                      ? 'border-emerald-400/45 bg-emerald-950/50 text-emerald-200 hover:bg-emerald-900/60'
                      : 'cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-500'
                  }`}
                >
                  <span>Drones</span>
                  <span>{telemetry.hasDefensiveDrones ? (ds.dronesActive ? 'ACTIVE' : 'READY') : 'N/A'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTriggerAbility('emergency')}
                  className="flex w-full items-center justify-between rounded border border-amber-400/40 bg-amber-950/40 px-2 py-1 font-bold text-amber-200 hover:bg-amber-900/50"
                >
                  <span>Emerg. Power</span>
                  <span className="font-mono">
                    {telemetry.playerReactor.emergencyPowerCooldown > 0
                      ? `${telemetry.playerReactor.emergencyPowerCooldown}s`
                      : 'READY'}
                  </span>
                </button>
              </div>
            </div>

            {/* Transformation */}
            <button
              type="button"
              onClick={() => onTransform?.()}
              className={`rounded-xl border p-2 text-left transition ${
                telemetry.playerTransformation.currentStage > 0
                  ? 'border-purple-400 bg-purple-950/75 text-purple-100'
                  : 'border-cyan-400/45 bg-[#061124]/90 text-white hover:border-purple-400'
              }`}
            >
              <div className="flex items-center justify-between text-[9px] font-bold">
                <span className="flex items-center gap-1 text-purple-300">
                  <Sparkles className="h-3 w-3" /> TRANSFORM ({effectiveLayout === 'GAMEPAD' ? 'Y' : formatKeyCode(flightSettings.bindings.transform)})
                </span>
                <span className="font-mono">{telemetry.playerTransformation.stageCode}</span>
              </div>
              <div className="mt-0.5 truncate text-[9px] text-slate-300">
                {telemetry.playerTransformation.stageName}
              </div>
            </button>
          </div>
        </div>
      )}

      {/* ── REPLAY PLAYBACK BAR ─────────────────────────────────────────── */}
      {telemetry.isReplayMode && (
        <div className="pointer-events-auto mx-auto flex items-center gap-3 rounded-xl border border-purple-400/45 bg-[#090d20]/95 px-4 py-2 text-xs text-white">
          <button
            type="button"
            onClick={() => onReplayControl?.({ playing: !telemetry.replayPlaying })}
            className="rounded-lg bg-purple-500/25 p-1.5 text-purple-200"
          >
            {telemetry.replayPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={telemetry.replayDurationSec || 10}
            step={0.5}
            value={telemetry.replayTimeSec || 0}
            onChange={(e) => onReplayControl?.({ seekSec: Number(e.target.value) })}
            className="w-40 accent-purple-400"
          />
          <span className="font-mono text-[11px] tabular-nums">
            {telemetry.replayTimeSec?.toFixed(1)}s / {telemetry.replayDurationSec}s
          </span>
          <button
            type="button"
            onClick={() => onReplayControl?.({ seekSec: 0 })}
            className="rounded-lg bg-slate-800 p-1.5 text-slate-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* ── SPECTATOR CONTROLS ──────────────────────────────────────────── */}
      {telemetry.spectatorMode !== 'NONE' && !telemetry.isReplayMode && (
        <div className="pointer-events-auto mx-auto flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-[#061124]/95 px-3 py-1.5 text-[10px]">
          <span className="font-bold text-cyan-300">SPECTATING:</span>
          {(['FOLLOW_TITAN', 'FOLLOW_PLAYER', 'FREE'] as SpectatorCameraMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onSpectatorChange?.(m)}
              className={`rounded px-2 py-1 font-bold ${
                telemetry.spectatorMode === m
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {m.replace('_', ' ')}
            </button>
          ))}
        </div>
      )}

      {/* ── BOTTOM SECTION (DESKTOP / GAMEPAD) ──────────────────────────── */}
      {!zenMode && !telemetry.isReplayMode && effectiveLayout !== 'MOBILE' && (
        <div className="flex items-end justify-between gap-2">
          {/* Bottom-Left: Collision Warning + Circular Boost Ring + Drift */}
          <div className="pointer-events-auto flex flex-col gap-1.5">
            {telemetry.collisionWarning?.active && (
              <div className="flex items-center gap-1.5 rounded border border-amber-400/80 bg-amber-950/90 px-2.5 py-1 text-[10px] font-black text-amber-200">
                <TriangleAlert className="h-3.5 w-3.5 text-amber-300" />
                <span>
                  COLLISION WARNING · {telemetry.collisionWarning.source} ({telemetry.collisionWarning.distance}m)
                </span>
              </div>
            )}
            <div className="flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-[#061124]/90 px-2.5 py-1.5">
              <CircularRingGauge
                value={boostPct}
                label={telemetry.boostOverheated ? 'HOT' : telemetry.overdriveActive ? 'OVRD' : 'BOOST'}
                sublabel={
                  telemetry.boostOverheated
                    ? 'OVERHEAT'
                    : telemetry.overdriveActive
                    ? `${(telemetry.overdriveRemaining ?? 0).toFixed(1)}s`
                    : telemetry.playerBoostChain > 1
                    ? `x${telemetry.playerBoostChain} CHAIN`
                    : telemetry.boostMode && telemetry.boostMode !== 'IDLE'
                    ? telemetry.boostMode
                    : `HEAT ${boostHeatPct}%`
                }
                color={
                  telemetry.boostOverheated
                    ? '#ef4444'
                    : telemetry.overdriveActive
                    ? '#f59e0b'
                    : '#00e5ff'
                }
                secondaryValue={boostHeatPct}
                secondaryColor={boostHeatPct > 80 ? '#ef4444' : '#f97316'}
                size={76}
              />
              <div className="w-28 space-y-1.5 text-[9px]">
                <div>
                  <div className="flex justify-between font-bold text-purple-300">
                    <span>DRIFT {telemetry.driftBoostAssisted ? '· BST' : ''}</span>
                    <span className="font-mono tabular-nums">
                      {telemetry.driftSlipAngleDeg ? `${Math.round(telemetry.driftSlipAngleDeg)}°` : `${Math.round(driftPct)}%`}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div className="h-full bg-purple-400" style={{ width: `${driftPct}%` }} />
                  </div>
                </div>
                <div className="text-[8px] text-slate-300">
                  {telemetry.playerInRepairStation ? (
                    <span className="font-bold text-emerald-300">IN REPAIR BAY</span>
                  ) : telemetry.playerCloaked ? (
                    <span className="font-bold text-purple-300">PHASE CLOAK</span>
                  ) : telemetry.activeManoeuvreLabel ? (
                    <span className="font-bold text-cyan-300">{telemetry.activeManoeuvreLabel.toUpperCase()}</span>
                  ) : (
                    <span>
                      W/S/A/D · {formatKeyCode(flightSettings.bindings.boost)} BST
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom-Center: Ultimate Charge Bar + Sculpted 5-Slot Command Dock */}
          <div className="pointer-events-auto relative flex flex-col items-center gap-1.5 rounded-[10px] border border-white/12 bg-[linear-gradient(180deg,rgba(7,10,24,0.92)_0%,rgba(4,6,16,0.96)_100%)] px-3 py-2 shadow-[0_-4px_24px_rgba(0,0,0,0.45)]">
            <div className="pointer-events-none absolute inset-x-4 top-0 h-[1px] bg-[linear-gradient(90deg,transparent,rgba(34,211,238,0.65),rgba(192,132,252,0.65),rgba(251,191,36,0.55),transparent)]" />
            <div className="flex w-full items-center gap-2">
              <span className="whitespace-nowrap font-['Orbitron',sans-serif] text-[8.5px] font-bold tracking-[0.14em] text-cyan-200/90">
                ULTIMATE:
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full border border-cyan-400/35 bg-slate-900">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 via-blue-400 to-amber-300 transition-[width] duration-150"
                  style={{ width: `${ultPct}%` }}
                />
              </div>
              <span
                className={`w-9 text-right font-mono text-[10px] font-black tabular-nums ${
                  ultPct >= 100 ? 'text-amber-300' : 'text-cyan-200'
                }`}
              >
                {Math.round(ultPct)}%
              </span>
              <button
                type="button"
                onClick={() => setAbilitiesOpen(true)}
                className="flex shrink-0 items-center gap-1 rounded border border-cyan-400/60 bg-cyan-500/20 px-2 py-0.5 text-[9px] font-black tracking-wide text-cyan-100 hover:bg-cyan-500/35"
              >
                <Sparkles className="h-3 w-3 text-cyan-300" />
                ABILITIES
              </button>
            </div>
            {renderAbilitySlots(false)}
          </div>

          {/* Bottom-Right: Circular Reactor Ring + Routing + Flight Assist */}
          <div className="pointer-events-auto flex flex-col items-end gap-1.5">
            <div className="flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-[#061124]/90 px-2.5 py-1.5">
              <CircularRingGauge
                value={energyPct}
                label={telemetry.playerReactor.overheated ? 'LOCK' : 'REACTOR'}
                sublabel={`HEAT ${heatPct}%`}
                color={telemetry.playerReactor.overheated ? '#ef4444' : '#38bdf8'}
                secondaryValue={heatPct}
                secondaryColor={heatPct > 80 ? '#ef4444' : '#f59e0b'}
                size={72}
              />
              <div className="flex w-28 flex-col gap-1 text-[9px]">
                {(['WEAPONS', 'SHIELDS', 'ENGINES', 'BALANCED'] as ReactorPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onReactorPreset?.(p)}
                    className={`flex items-center justify-between rounded border px-1.5 py-0.5 font-bold ${
                      telemetry.playerReactor.preset === p
                        ? 'border-cyan-300 bg-cyan-500/30 text-white'
                        : 'border-slate-700/80 bg-[#091529] text-slate-300 hover:text-white'
                    }`}
                  >
                    <span>{p[0] + p.slice(1).toLowerCase()}</span>
                    <span className="font-mono text-[8px]">
                      {p === 'WEAPONS'
                        ? `${telemetry.playerReactor.distribution.weapons}%`
                        : p === 'SHIELDS'
                        ? `${telemetry.playerReactor.distribution.shields}%`
                        : p === 'ENGINES'
                        ? `${telemetry.playerReactor.distribution.engines}%`
                        : 'EQ'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={cycleAssist}
              className="rounded border border-cyan-400/45 bg-[#061124]/92 px-3 py-1 text-[9px] font-bold tracking-wider text-cyan-200 hover:bg-cyan-500/20"
            >
              FLIGHT ASSIST: <span className="text-white">{assistMode}</span>
            </button>
          </div>
        </div>
      )}

      {/* ── DEDICATED MOBILE DUAL-STICK AVIONICS LAYOUT ─────────────────── */}
      {!zenMode && !telemetry.isReplayMode && effectiveLayout === 'MOBILE' && (
        <div
          className="pointer-events-none flex flex-col gap-1.5"
          style={{ opacity: flightSettings.mobile.opacity }}
        >
          {/* Collision warning */}
          {telemetry.collisionWarning?.active && (
            <div className="mx-auto flex items-center gap-1.5 border border-amber-400/70 bg-[#1a0f08]/95 px-2.5 py-0.5 font-['Orbitron',sans-serif] text-[9px] font-bold tracking-wider text-amber-200 [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)]">
              <TriangleAlert className="h-3 w-3 text-amber-400" /> {telemetry.collisionWarning.source} ({telemetry.collisionWarning.distance}m)
            </div>
          )}

          {/* Dual precision gimbal joysticks + sculpted obsidian action deck */}
          <div className="pointer-events-auto flex items-end justify-between gap-1 px-0.5">
            {/* LEFT FLIGHT CONSOLE: Telemetry Instrument Ribbon + Gimbal Stick + Compact Vertical/Trim */}
            <div
              className="flex flex-col items-start gap-1.5"
              style={{
                transform: `translate(${flightSettings.mobile.leftStickOffsetX}px, ${flightSettings.mobile.leftStickOffsetY}px)`,
              }}
            >
              {/* Sleek readable ship instrument strip (Hull, Shield, Speed) */}
              <div className="flex items-center gap-2 border border-white/14 bg-[linear-gradient(135deg,rgba(6,10,24,0.92)_0%,rgba(14,11,30,0.9)_100%)] px-2.5 py-1 [clip-path:polygon(0_0,calc(100%-8px)_0,100%_8px,100%_100%,0_100%)]">
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[7px] font-bold tracking-wider text-cyan-300/90">H</span>
                    <div className="h-1.5 w-11 overflow-hidden rounded-full bg-slate-800/90">
                      <div className="h-full bg-cyan-400" style={{ width: `${hullPct}%` }} />
                    </div>
                    <span className="font-mono text-[8px] font-bold tabular-nums text-white">{hullPct}%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[7px] font-bold tracking-wider text-purple-300/90">S</span>
                    <div className="h-1.5 w-11 overflow-hidden rounded-full bg-slate-800/90">
                      <div className="h-full bg-purple-400" style={{ width: `${shieldPct}%` }} />
                    </div>
                    <span className="font-mono text-[8px] font-bold tabular-nums text-purple-100">{shieldPct}%</span>
                  </div>
                </div>
                <div className="h-6 w-px bg-white/12" />
                <div className="leading-none">
                  <div className="font-['Orbitron',sans-serif] text-[12px] font-black tabular-nums text-white">
                    {telemetry.playerSpeedKmh}
                  </div>
                  <div className="font-mono text-[6.5px] font-bold tracking-[0.14em] text-cyan-300/80">
                    KM/H
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {flightSettings.mobile.showVerticalControls && (
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onPointerDown={() => onDirectionalInput?.({ up: true })}
                      onPointerUp={() => onDirectionalInput?.({ up: false })}
                      onPointerCancel={() => onDirectionalInput?.({ up: false })}
                      onLostPointerCapture={() => onDirectionalInput?.({ up: false })}
                      className="relative flex h-11 w-9 items-center justify-center overflow-hidden border border-white/14 bg-[linear-gradient(180deg,rgba(14,22,46,0.92)_0%,rgba(6,9,20,0.95)_100%)] font-['Orbitron',sans-serif] text-[8.5px] font-bold text-cyan-100 transition-transform active:scale-95 [clip-path:polygon(6px_0,100%_0,100%_100%,0_100%,0_6px)]"
                    >
                      <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-cyan-400/75" />
                      UP
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => onDirectionalInput?.({ down: true })}
                      onPointerUp={() => onDirectionalInput?.({ down: false })}
                      onPointerCancel={() => onDirectionalInput?.({ down: false })}
                      onLostPointerCapture={() => onDirectionalInput?.({ down: false })}
                      className="relative flex h-11 w-9 items-center justify-center overflow-hidden border border-white/14 bg-[linear-gradient(180deg,rgba(14,22,46,0.92)_0%,rgba(6,9,20,0.95)_100%)] font-['Orbitron',sans-serif] text-[8.5px] font-bold text-cyan-100 transition-transform active:scale-95 [clip-path:polygon(0_0,100%_0,100%_calc(100%-6px),calc(100%-6px)_100%,0_100%)]"
                    >
                      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-purple-400/65" />
                      DN
                    </button>
                  </div>
                )}
                <TouchJoystick
                  label="FLIGHT"
                  size={Math.round(108 * flightSettings.mobile.leftStickScale)}
                  sensitivity={flightSettings.mobile.joystickSensitivity}
                  accent="cyan"
                  axisMode="XZ_2D"
                  onChange={(x, y) => {
                    // Full 2D X + Z directional movement: UP/DOWN = forward/reverse, LEFT/RIGHT = strafe left/right (diagonal supported).
                    // Vertical Y stays untouched (owned strictly by UP/DN buttons).
                    onJoystickChange?.(x, y);
                    onStrafeChange?.(0, 0);
                  }}
                />
              </div>

              <div className="flex w-full justify-center gap-1.5 pl-4">
                <button
                  type="button"
                  onPointerDown={() => onDirectionalInput?.({ forward: true })}
                  onPointerUp={() => onDirectionalInput?.({ forward: false })}
                  onPointerCancel={() => onDirectionalInput?.({ forward: false })}
                  onLostPointerCapture={() => onDirectionalInput?.({ forward: false })}
                  className="min-h-[30px] border border-cyan-400/35 bg-[linear-gradient(180deg,rgba(12,34,58,0.92)_0%,rgba(5,10,24,0.95)_100%)] px-3 font-['Orbitron',sans-serif] text-[8px] font-bold tracking-wider text-cyan-100 transition-transform active:scale-95 [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)]"
                >
                  THR
                </button>
                <button
                  type="button"
                  onClick={() => onAutoLevel?.()}
                  className="min-h-[30px] border border-white/15 bg-[linear-gradient(180deg,rgba(18,22,42,0.9)_0%,rgba(7,10,22,0.95)_100%)] px-3 font-['Orbitron',sans-serif] text-[8px] font-bold tracking-wider text-slate-200 transition-transform active:scale-95 [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)]"
                >
                  LVL
                </button>
              </div>
            </div>

            {/* RIGHT COMBAT CONSOLE: Unified Command Strip + Chamfered Action Deck + Gimbal Aim Stick */}
            {(() => {
              const shieldSlot = classAbilities.find((a) => a.iconKey === 'shield');
              const empSlot = classAbilities.find((a) => a.iconKey === 'emp');
              const empAvailable = Boolean(empSlot) && telemetry.shipHasEmp !== false;
              const tacBtnCls =
                'relative flex min-h-[36px] items-center justify-center gap-1 overflow-hidden border border-white/14 bg-[linear-gradient(180deg,rgba(15,21,42,0.92)_0%,rgba(6,9,20,0.96)_100%)] px-2 font-[\'Orbitron\',sans-serif] text-[8px] font-bold tracking-wider text-slate-100 transition-transform active:scale-95 [clip-path:polygon(6px_0,100%_0,100%_calc(100%-6px),calc(100%-6px)_100%,0_100%,0_6px)]';
              return (
                <div
                  className="flex flex-col items-end gap-1.5"
                  style={{
                    transform: `translate(${flightSettings.mobile.rightStickOffsetX}px, ${flightSettings.mobile.rightStickOffsetY}px)`,
                  }}
                >
                  {/* Unified top command strip */}
                  <div className="flex items-center overflow-hidden border border-white/14 bg-[linear-gradient(90deg,rgba(8,14,30,0.94)_0%,rgba(20,12,38,0.94)_100%)] [clip-path:polygon(8px_0,100%_0,100%_100%,0_100%,0_8px)]">
                    <button
                      type="button"
                      onClick={() => setAbilitiesOpen(true)}
                      className="flex min-h-[32px] items-center gap-1 border-r border-white/12 bg-cyan-500/18 px-2.5 font-['Orbitron',sans-serif] text-[8px] font-bold tracking-wider text-cyan-100 transition-colors active:bg-cyan-500/35"
                    >
                      <Sparkles className="h-3 w-3 text-cyan-300" /> ABILITIES
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleTargetLock?.()}
                      className={`flex min-h-[32px] items-center gap-1 border-r border-white/12 px-2.5 font-['Orbitron',sans-serif] text-[8px] font-bold tracking-wider transition-colors ${
                        telemetry.targetLocked
                          ? 'bg-rose-500/30 text-rose-100'
                          : 'text-slate-200 active:bg-white/10'
                      }`}
                    >
                      <Crosshair className="h-3 w-3 text-rose-300/90" /> LCK
                    </button>
                    <button
                      type="button"
                      onClick={() => onTransform?.()}
                      className="flex min-h-[32px] items-center gap-1 bg-purple-500/18 px-2.5 font-['Orbitron',sans-serif] text-[8px] font-bold tracking-wider text-purple-100 transition-colors active:bg-purple-500/35"
                    >
                      <Orbit className="h-3 w-3 text-purple-300" /> TRN
                    </button>
                  </div>

                  {/* Chamfered Tactical Deck + Aim Gimbal Stick */}
                  <div className="flex items-end gap-2">
                    <div
                      className="flex flex-col gap-1.5"
                      style={{ transform: `scale(${flightSettings.mobile.buttonScale})`, transformOrigin: 'bottom right' }}
                    >
                      {/* 3×2 Tactical Keys (Zero duplicates, crisp top accent rails) */}
                      <div className="grid grid-cols-3 gap-1">
                        <button
                          type="button"
                          onPointerDown={() => onDriftChange?.(true)}
                          onPointerUp={() => onDriftChange?.(false)}
                          onPointerCancel={() => onDriftChange?.(false)}
                          onLostPointerCapture={() => onDriftChange?.(false)}
                          className={`${tacBtnCls} ${telemetry.playerIsDrifting ? 'border-cyan-300/80 text-white' : ''}`}
                        >
                          <span className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${telemetry.playerIsDrifting ? 'bg-cyan-200' : 'bg-cyan-400/80'}`} />
                          <Wind className="h-2.5 w-2.5 text-cyan-300" />
                          <span>DRIFT</span>
                        </button>
                        <button
                          type="button"
                          onPointerDown={() => onSecondaryFiringChange?.(true)}
                          onPointerUp={() => onSecondaryFiringChange?.(false)}
                          onPointerCancel={() => onSecondaryFiringChange?.(false)}
                          onLostPointerCapture={() => onSecondaryFiringChange?.(false)}
                          className={tacBtnCls}
                        >
                          <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-amber-400/85" />
                          <Target className="h-2.5 w-2.5 text-amber-300" />
                          <span>MISSILE</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => (shieldSlot ? triggerSlot(shieldSlot) : onReactorPreset?.('SHIELDS'))}
                          className={`${tacBtnCls} ${shieldSlot && !shieldSlot.ready ? 'opacity-65' : ''}`}
                        >
                          <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-emerald-400/85" />
                          <Shield className="h-2.5 w-2.5 text-emerald-300" />
                          <span>
                            {shieldSlot && shieldSlot.currentCooldown > 0
                              ? `${Math.ceil(shieldSlot.currentCooldown)}s`
                              : 'SHIELD'}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={!empAvailable}
                          onClick={() => empAvailable && empSlot && triggerSlot(empSlot)}
                          title={empAvailable && empSlot ? empSlot.name : 'EMP not equipped on this spacecraft'}
                          className={`${tacBtnCls} ${
                            !empAvailable ? 'cursor-not-allowed opacity-40' : empSlot && !empSlot.ready ? 'opacity-65' : ''
                          }`}
                        >
                          <span className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${empAvailable ? 'bg-purple-400/85' : 'bg-slate-600/50'}`} />
                          <Zap className={`h-2.5 w-2.5 ${empAvailable ? 'text-purple-300' : 'text-slate-500'}`} />
                          <span>
                            {empAvailable && empSlot && empSlot.currentCooldown > 0
                              ? `${Math.ceil(empSlot.currentCooldown)}s`
                              : empAvailable
                                ? 'EMP'
                                : 'EMP'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onPointerDown={() => onBrakeChange?.(true)}
                          onPointerUp={() => onBrakeChange?.(false)}
                          onPointerCancel={() => onBrakeChange?.(false)}
                          onLostPointerCapture={() => onBrakeChange?.(false)}
                          className={tacBtnCls}
                        >
                          <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-orange-400/85" />
                          <RotateCcw className="h-2.5 w-2.5 text-orange-300" />
                          <span>BRAKE</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerManoeuvreAction('BARREL_ROLL_RIGHT')}
                          className={tacBtnCls}
                        >
                          <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-sky-400/85" />
                          <RefreshCw className="h-2.5 w-2.5 text-sky-300" />
                          <span>
                            {(manoeuvreCds.BARREL_ROLL_RIGHT ?? 0) > 0
                              ? `${Math.ceil(manoeuvreCds.BARREL_ROLL_RIGHT ?? 0)}s`
                              : 'ROLL'}
                          </span>
                        </button>
                      </div>

                      {/* Primary Hero Triggers: BOOST (with live charge bar) + BEAM (solar amber) */}
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onPointerDown={() => onBoostingChange?.(true)}
                          onPointerUp={() => onBoostingChange?.(false)}
                          onPointerCancel={() => onBoostingChange?.(false)}
                          onLostPointerCapture={() => onBoostingChange?.(false)}
                          className={`relative flex min-h-[44px] items-center justify-center gap-1.5 overflow-hidden border font-['Orbitron',sans-serif] text-[9.5px] font-black tracking-wider transition-transform active:scale-95 [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)] ${
                            telemetry.boostOverheated
                              ? 'border-red-400/80 bg-[linear-gradient(180deg,rgba(82,18,22,0.95)_0%,rgba(24,7,10,0.96)_100%)] text-red-100'
                              : 'border-cyan-300/75 bg-[linear-gradient(180deg,rgba(12,56,82,0.92)_0%,rgba(6,16,32,0.96)_100%)] text-cyan-50 shadow-[0_0_16px_rgba(34,211,238,0.2)]'
                          }`}
                        >
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-slate-950/70">
                            <div
                              className={`h-full transition-[width] duration-150 ${
                                telemetry.boostOverheated ? 'bg-red-400' : 'bg-cyan-300'
                              }`}
                              style={{ width: `${Math.max(0, Math.min(100, boostPct))}%` }}
                            />
                          </div>
                          <Zap className="h-3.5 w-3.5 text-cyan-200" />
                          <span className="tabular-nums">BOOST {boostPct}%</span>
                        </button>
                        <button
                          type="button"
                          onPointerDown={() => onFiringChange?.(true)}
                          onPointerUp={() => onFiringChange?.(false)}
                          onPointerCancel={() => onFiringChange?.(false)}
                          onLostPointerCapture={() => onFiringChange?.(false)}
                          className="relative flex min-h-[44px] items-center justify-center gap-1.5 overflow-hidden border border-amber-300/85 bg-[linear-gradient(180deg,rgba(217,119,6,0.72)_0%,rgba(120,53,15,0.88)_100%)] font-['Orbitron',sans-serif] text-[10.5px] font-black tracking-widest text-white shadow-[0_0_20px_rgba(245,158,11,0.35)] transition-transform active:scale-95 [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)]"
                        >
                          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-amber-200/90" />
                          <Flame className="h-4 w-4 text-amber-100" />
                          <span>BEAM</span>
                        </button>
                      </div>
                    </div>

                    <TouchJoystick
                      label="AIM/CAM"
                      size={Math.round(98 * flightSettings.mobile.rightStickScale)}
                      sensitivity={flightSettings.mobile.joystickSensitivity}
                      accent="purple"
                      onChange={(x, y) => onRightStickChange?.(x, y)}
                    />
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Low-profile manoeuvre rail tucked cleanly above the 5-ability command dock */}
          {flightSettings.mobile.showManoeuvreRow && (
            <div className="pointer-events-auto mx-auto flex items-center overflow-hidden border border-white/12 bg-[linear-gradient(90deg,rgba(6,9,20,0.86)_0%,rgba(14,12,30,0.88)_50%,rgba(6,9,20,0.86)_100%)] [clip-path:polygon(10px_0,calc(100%-10px)_0,100%_100%,0_100%)]">
              {(
                [
                  { id: 'BARREL_ROLL_LEFT', label: 'Roll L' },
                  { id: 'EVASIVE_RIGHT', label: 'Evade' },
                  { id: 'REVERSE_TURN', label: '180°' },
                  { id: 'BOOST_DASH', label: 'Dash' },
                ] as Array<{ id: FlightManoeuvreId; label: string }>
              ).map((m, idx) => {
                const cd = manoeuvreCds[m.id] ?? 0;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => triggerManoeuvreAction(m.id)}
                    className={`min-h-[26px] px-3 font-['Orbitron',sans-serif] text-[8px] font-bold tracking-wider transition-colors ${
                      idx > 0 ? 'border-l border-white/10' : ''
                    } ${
                      cd > 0
                        ? 'text-slate-500'
                        : 'text-slate-200 hover:bg-cyan-500/15 hover:text-cyan-100 active:bg-cyan-500/25'
                    }`}
                  >
                    {cd > 0 ? `${cd.toFixed(0)}s` : m.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Sculpted Mobile Bottom 5-Position Command Dock (3 Active + 1 Passive + 1 Ultimate) */}
          <div className="pointer-events-auto relative overflow-x-auto rounded-[10px] border border-white/12 bg-[linear-gradient(180deg,rgba(7,10,24,0.92)_0%,rgba(4,6,16,0.96)_100%)] p-1.5 shadow-[0_-4px_24px_rgba(0,0,0,0.45)]">
            <div className="pointer-events-none absolute inset-x-4 top-0 h-[1px] bg-[linear-gradient(90deg,transparent,rgba(34,211,238,0.65),rgba(192,132,252,0.65),rgba(251,191,36,0.55),transparent)]" />
            {renderAbilitySlots(true)}
          </div>
        </div>
      )}

      {/* ── UNIVERSAL CLASS ABILITIES PANEL ─────────────────────────────── */}
      {abilitiesOpen && (
        <ClassAbilitiesPanel
          telemetry={telemetry}
          renderIcon={renderAbilityIcon}
          onActivateSlot={(slot) => triggerSlot(slot)}
          onClose={() => setAbilitiesOpen(false)}
        />
      )}

      {/* ── HUD SETTINGS & CUSTOMIZER MODAL ─────────────────────────────── */}
      {settingsOpen && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-cyan-400/45 bg-[#071329] p-4 text-xs text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div>
                <div className="font-['Orbitron',sans-serif] text-sm font-black tracking-wide">
                  HUD &amp; Control Settings
                </div>
                <div className="text-[10px] text-slate-300">
                  Class: {telemetry.playerClassName || telemetry.playerClassId}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-3">
              {/* Layout profile */}
              <div>
                <div className="mb-1 text-[10px] font-bold tracking-wider text-cyan-300">INTERFACE LAYOUT</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['AUTO', 'DESKTOP', 'MOBILE', 'GAMEPAD'] as HudLayoutMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setLayoutMode(m)}
                      className={`rounded-lg border px-2 py-1.5 text-[10px] font-bold ${
                        layoutMode === m
                          ? 'border-cyan-300 bg-cyan-500/30 text-white'
                          : 'border-slate-700 bg-slate-900 text-slate-300'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Camera selector */}
              <div>
                <div className="mb-1 text-[10px] font-bold tracking-wider text-cyan-300">CAMERA VIEW</div>
                {renderCameraButtons(true)}
              </div>

              {/* Scale & Opacity */}
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-[10px] font-bold text-slate-300">HUD Scale ({Math.round(hudScale * 100)}%)</span>
                  <input
                    type="range"
                    min={0.8}
                    max={1.15}
                    step={0.05}
                    value={hudScale}
                    onChange={(e) => setHudScale(Number(e.target.value))}
                    className="mt-1 w-full accent-cyan-400"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-bold text-slate-300">Opacity ({Math.round(hudOpacity * 100)}%)</span>
                  <input
                    type="range"
                    min={0.65}
                    max={1}
                    step={0.05}
                    value={hudOpacity}
                    onChange={(e) => setHudOpacity(Number(e.target.value))}
                    className="mt-1 w-full accent-cyan-400"
                  />
                </label>
              </div>

              {/* Full 6-Axis Flight, Assist, Keys, Mobile & Gamepad Customizer */}
              <div className="border-t border-white/10 pt-3">
                <FlightSettingsPanel
                  settings={flightSettings}
                  gamepadConnected={!!telemetry.gamepadConnected}
                  onSettingsChange={handleFlightSettingsUpdate}
                />
              </div>

              {/* Audio & Passive note */}
              <div className="flex items-center justify-between rounded-lg border border-white/10 bg-slate-900/70 px-3 py-2">
                <div className="text-[10px] text-slate-300">
                  <span className="font-bold text-emerald-300">Passive:</span>{' '}
                  {telemetry.passiveAbility?.name || 'Active'}
                </div>
                <button
                  type="button"
                  onClick={toggleMute}
                  className="flex items-center gap-1 rounded border border-slate-700 px-2.5 py-1 text-[10px] font-bold text-slate-200 hover:text-white"
                >
                  {muted ? <VolumeX className="h-3.5 w-3.5 text-red-300" /> : <Volume2 className="h-3.5 w-3.5 text-cyan-300" />}
                  {muted ? 'Muted' : 'Audio On'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
