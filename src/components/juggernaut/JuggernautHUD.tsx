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
import { LifeIndicatorHUD } from '../LifeIndicatorHUD';
import { JuggernautShipIcon } from './JuggernautShipIcon';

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
  accent?: 'cyan' | 'purple';
  onChange: (x: number, y: number) => void;
}

const TouchJoystick: React.FC<TouchStickProps> = ({
  label,
  size = 112,
  accent = 'cyan',
  onChange,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxOffset = size * 0.32;

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxOffset) {
      dx = (dx / dist) * maxOffset;
      dy = (dy / dist) * maxOffset;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx / maxOffset, dy / maxOffset);
  };

  const reset = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  const borderCls = accent === 'purple' ? 'border-purple-400/50' : 'border-cyan-400/55';
  const knobCls =
    accent === 'purple'
      ? 'bg-purple-400/80 border-purple-200'
      : 'bg-cyan-400/85 border-cyan-100';

  return (
    <div
      ref={baseRef}
      style={{ width: size, height: size, touchAction: 'none' }}
      className={`relative flex select-none items-center justify-center rounded-full border-2 ${borderCls} bg-[#061124]/75`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        pointerIdRef.current = e.pointerId;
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
    >
      <div className="pointer-events-none absolute inset-3 rounded-full border border-white/10" />
      <span className="pointer-events-none absolute top-1.5 text-[9px] font-bold tracking-wider text-slate-300/80">
        {label}
      </span>
      <div
        className={`pointer-events-none h-10 w-10 rounded-full border ${knobCls}`}
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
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
  onToggleTargetLock,
  onCycleTarget,
  onTogglePause,
  onSpectatorChange,
  onReplayControl,
}) => {
  const [zenMode, setZenMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [layoutMode, setLayoutMode] = useState<HudLayoutMode>('AUTO');
  const [hudScale, setHudScale] = useState(1.0);
  const [hudOpacity, setHudOpacity] = useState(0.95);
  const [isTouchViewport, setIsTouchViewport] = useState(false);
  const [muted, setMuted] = useState(() => loadJuggernautProfile().controls.muted);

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

  const renderAbilitySlots = (compact = false) => (
    <div className={`grid grid-cols-6 ${compact ? 'gap-1' : 'gap-1.5'}`}>
      {classAbilities.map((ab) => {
        const keyHint = effectiveLayout === 'GAMEPAD' ? ab.gamepadLabel : ab.keyLabel;
        const statusText = ab.isUltimate
          ? ab.ready
            ? 'READY'
            : `${ultPct}%`
          : ab.currentCooldown > 0
          ? `${ab.currentCooldown.toFixed(1)}s`
          : ab.activeRemaining > 0
          ? `${ab.activeRemaining.toFixed(1)}s`
          : `${ab.energyCost} EN`;
        return (
          <button
            key={ab.id}
            type="button"
            onClick={() => triggerSlot(ab)}
            title={`${ab.name}: ${ab.description}`}
            className={`relative flex flex-col items-center justify-between overflow-hidden rounded-lg border transition ${
              compact ? 'min-w-[46px] px-1 py-1.5' : 'min-w-[74px] px-2 py-2'
            } ${slotAccentBorder(ab)}`}
          >
            <div className="flex w-full items-center justify-between text-[8px] font-black leading-none opacity-85">
              <span>{keyHint}</span>
              <span className="font-mono tabular-nums">{statusText}</span>
            </div>
            <div className={`my-1 ${ab.isUltimate ? 'text-amber-300' : ''}`}>
              {renderAbilityIcon(ab.iconKey, compact ? 'h-3.5 w-3.5' : 'h-4 w-4')}
            </div>
            <div
              className={`w-full truncate text-center font-bold leading-tight ${
                compact ? 'text-[8px]' : 'text-[9px]'
              } ${ab.isUltimate ? 'text-amber-200' : ''}`}
            >
              {ab.shortName}
            </div>
            {/* Cooldown overlay */}
            {!ab.isUltimate && ab.currentCooldown > 0 && ab.cooldownSeconds > 0 && (
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 bg-slate-950/65"
                style={{ height: `${Math.min(100, (ab.currentCooldown / ab.cooldownSeconds) * 100)}%` }}
              />
            )}
          </button>
        );
      })}
    </div>
  );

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
                strokeDashoffset={160 * (1 - Math.min(1, telemetry.playerSpeedKmh / 900))}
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
          <div className="rounded-lg border border-cyan-400/35 bg-[#061124]/90 px-2.5 py-1.5">
            <div className="font-['Orbitron',sans-serif] text-xs font-black tracking-wide text-white sm:text-sm whitespace-nowrap">
              3D-VOID-RIDER
            </div>
            <div className="text-[9px] font-bold tracking-widest text-purple-300 whitespace-nowrap">
              JUGGERNAUT MODE · {telemetry.variantId.replace('_', ' ')}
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
            <div className="flex items-stretch overflow-hidden rounded-lg border border-cyan-400/40 bg-[#050e1e]/92">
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
            <div className="rounded-xl border border-cyan-400/40 bg-[#061124]/90 p-2.5 text-[10px]">
              <div className="flex items-center gap-2 border-b border-cyan-400/20 pb-2">
                <JuggernautShipIcon classId={telemetry.playerClassId} className="h-10 w-14 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[8px] font-bold tracking-wider text-cyan-300">YOUR CLASS</div>
                  <div className="truncate text-[11px] font-black text-white">
                    {telemetry.playerClassName || telemetry.playerClassId}
                  </div>
                  <div className="text-[9px] text-slate-300">
                    {telemetry.playerSpeedKmh} km/h · THR {telemetry.throttlePct ?? 0}%
                  </div>
                </div>
              </div>

              {/* Hull, Shields, Armour, Reactor, Engine bars */}
              <div className="mt-2 space-y-1">
                {[
                  { label: 'Hull', pct: hullPct, color: 'bg-cyan-400', text: 'text-cyan-200' },
                  { label: 'Shields', pct: shieldPct, color: 'bg-emerald-400', text: 'text-emerald-200' },
                  { label: 'Armour', pct: armorPct, color: 'bg-amber-400', text: 'text-amber-200' },
                  { label: 'Reactor', pct: energyPct, color: 'bg-purple-400', text: 'text-purple-200' },
                  { label: 'Engines', pct: engPct, color: engPct > 50 ? 'bg-sky-400' : 'bg-red-400', text: engPct > 50 ? 'text-sky-200' : 'text-red-200' },
                ].map((bar) => (
                  <div key={bar.label} className="flex items-center gap-2">
                    <span className="w-11 text-[9px] font-bold text-slate-300">{bar.label}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                      <div className={`h-full ${bar.color}`} style={{ width: `${Math.min(100, Math.max(0, bar.pct))}%` }} />
                    </div>
                    <span className={`w-7 text-right font-mono text-[9px] font-bold tabular-nums ${bar.text}`}>
                      {bar.pct}%
                    </span>
                  </div>
                ))}
              </div>

              {/* Mini 4-arc directional shield readout + Passive */}
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                <div className="grid h-11 w-11 shrink-0 grid-cols-3 grid-rows-3 gap-0.5 text-[7px] font-bold">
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
                  <div className="font-bold text-emerald-300">PASSIVE</div>
                  <div className="truncate font-semibold text-white">{telemetry.passiveAbility?.name || 'Active'}</div>
                  <div className="mt-0.5 font-mono text-[8px] text-cyan-300">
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
            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={() => onDriftChange?.(!telemetry.playerIsDrifting)}
                className={`rounded border px-1 py-1 text-[8px] font-bold ${
                  telemetry.playerIsDrifting
                    ? 'border-purple-400 bg-purple-500/30 text-purple-100'
                    : 'border-slate-700 bg-[#061124]/90 text-slate-300 hover:text-white'
                }`}
              >
                Drift
              </button>
              <button
                type="button"
                onClick={() => onBarrelRoll?.(1)}
                className="rounded border border-slate-700 bg-[#061124]/90 px-1 py-1 text-[8px] font-bold text-slate-300 hover:border-cyan-400 hover:text-white"
              >
                Roll
              </button>
              <button
                type="button"
                onClick={() => onEvade?.()}
                className="rounded border border-slate-700 bg-[#061124]/90 px-1 py-1 text-[8px] font-bold text-slate-300 hover:border-cyan-400 hover:text-white"
              >
                Evade
              </button>
              <button
                type="button"
                onClick={() => onAutoLevel?.()}
                className="rounded border border-slate-700 bg-[#061124]/90 px-1 py-1 text-[8px] font-bold text-slate-300 hover:border-emerald-400 hover:text-white"
              >
                Level
              </button>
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
                  {effectiveLayout === 'GAMEPAD' ? 'R3 Lock' : 'Lock (R)'}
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
                  <Sparkles className="h-3 w-3" /> TRANSFORM ({effectiveLayout === 'GAMEPAD' ? 'D-UP' : 'T'})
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
                label="BOOST"
                sublabel={telemetry.playerBoostChain > 1 ? `x${telemetry.playerBoostChain} CHAIN` : boostPct > 25 ? 'READY' : 'LOW'}
                color="#00e5ff"
                size={72}
              />
              <div className="w-24 space-y-1.5 text-[9px]">
                <div>
                  <div className="flex justify-between font-bold text-purple-300">
                    <span>DRIFT</span>
                    <span className="font-mono tabular-nums">{Math.round(driftPct)}%</span>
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
                  ) : (
                    <span>W/S/A/D · SHIFT BST</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom-Center: Ultimate Charge Bar + 6 Class-Specific Ability Slots */}
          <div className="pointer-events-auto flex flex-col items-center gap-1 rounded-xl border border-cyan-400/40 bg-[#050e1f]/92 px-2.5 py-2">
            <div className="flex w-full items-center gap-2">
              <span className="whitespace-nowrap text-[9px] font-black tracking-wider text-purple-200">
                ULTIMATE CHARGE:
              </span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-purple-400/45 bg-slate-900">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 via-fuchsia-400 to-amber-300"
                  style={{ width: `${ultPct}%` }}
                />
              </div>
              <span
                className={`w-10 text-right font-mono text-[10px] font-black tabular-nums ${
                  ultPct >= 100 ? 'text-amber-300' : 'text-purple-200'
                }`}
              >
                {ultPct}%
              </span>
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

      {/* ── DEDICATED MOBILE DUAL-STICK TOUCH LAYOUT ────────────────────── */}
      {!zenMode && !telemetry.isReplayMode && effectiveLayout === 'MOBILE' && (
        <div className="pointer-events-none flex flex-col gap-2">
          {/* Collision warning */}
          {telemetry.collisionWarning?.active && (
            <div className="mx-auto flex items-center gap-1 rounded border border-amber-400 bg-amber-950/90 px-2 py-0.5 text-[9px] font-bold text-amber-200">
              <TriangleAlert className="h-3 w-3" /> {telemetry.collisionWarning.source} ({telemetry.collisionWarning.distance}m)
            </div>
          )}

          {/* Dual joysticks + ergonomic action buttons */}
          <div className="pointer-events-auto flex items-end justify-between px-1">
            {/* Left: 6-axis flight joystick */}
            <div className="flex flex-col items-center gap-1">
              <div className="flex gap-1 text-[9px] font-mono text-cyan-200">
                <span>H:{hullPct}%</span>
                <span>S:{shieldPct}%</span>
                <span>{telemetry.playerSpeedKmh}</span>
              </div>
              <TouchJoystick
                label="FLIGHT"
                size={108}
                accent="cyan"
                onChange={(x, y) => {
                  onJoystickChange?.(x, y);
                  onStrafeChange?.(x * 0.4, -y * 0.4);
                }}
              />
              <div className="flex gap-1">
                <button
                  type="button"
                  onPointerDown={() => onDirectionalInput?.({ forward: true })}
                  onPointerUp={() => onDirectionalInput?.({ forward: false })}
                  className="rounded border border-cyan-400/50 bg-[#07162e]/90 px-2.5 py-1 text-[9px] font-bold text-cyan-100"
                >
                  THR
                </button>
                <button
                  type="button"
                  onClick={() => onAutoLevel?.()}
                  className="rounded border border-slate-600 bg-[#07162e]/90 px-2 py-1 text-[9px] font-bold text-slate-200"
                >
                  LVL
                </button>
              </div>
            </div>

            {/* Right: Camera/Aim joystick + Fire/Boost/Lock/Transform */}
            <div className="flex flex-col items-end gap-1.5">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onToggleTargetLock?.()}
                  className={`rounded border px-2 py-1 text-[9px] font-bold ${
                    telemetry.targetLocked
                      ? 'border-red-400 bg-red-500/25 text-red-100'
                      : 'border-slate-600 bg-[#07162e]/90 text-slate-200'
                  }`}
                >
                  LCK
                </button>
                <button
                  type="button"
                  onClick={() => onTransform?.()}
                  className="rounded border border-purple-400/60 bg-purple-950/75 px-2 py-1 text-[9px] font-bold text-purple-200"
                >
                  TRN
                </button>
                <button
                  type="button"
                  onPointerDown={() => onDriftChange?.(true)}
                  onPointerUp={() => onDriftChange?.(false)}
                  className="rounded border border-cyan-400/50 bg-[#07162e]/90 px-2 py-1 text-[9px] font-bold text-cyan-200"
                >
                  DRF
                </button>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onPointerDown={() => onBoostingChange?.(true)}
                    onPointerUp={() => onBoostingChange?.(false)}
                    onPointerCancel={() => onBoostingChange?.(false)}
                    className="rounded-xl border border-cyan-400 bg-cyan-500/25 px-3 py-2 text-[10px] font-black text-cyan-100"
                  >
                    BST {boostPct}%
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => onSecondaryFiringChange?.(true)}
                    onPointerUp={() => onSecondaryFiringChange?.(false)}
                    onPointerCancel={() => onSecondaryFiringChange?.(false)}
                    className="rounded-xl border border-amber-400/70 bg-amber-500/20 px-3 py-1.5 text-[10px] font-bold text-amber-100"
                  >
                    MSL
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => onFiringChange?.(true)}
                    onPointerUp={() => onFiringChange?.(false)}
                    onPointerCancel={() => onFiringChange?.(false)}
                    className="rounded-xl border-2 border-amber-400 bg-amber-500/35 px-4 py-2.5 text-xs font-black text-white"
                  >
                    FIRE
                  </button>
                </div>
                <TouchJoystick
                  label="AIM/CAM"
                  size={104}
                  accent="purple"
                  onChange={(x, y) => onRightStickChange?.(x, y)}
                />
              </div>
            </div>
          </div>

          {/* Mobile bottom scrollable class-specific 6-slot ability bar */}
          <div className="pointer-events-auto overflow-x-auto rounded-lg border border-cyan-400/35 bg-[#050e1f]/92 p-1.5">
            {renderAbilitySlots(true)}
          </div>
        </div>
      )}

      {/* ── HUD SETTINGS & CUSTOMIZER MODAL ─────────────────────────────── */}
      {settingsOpen && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-cyan-400/45 bg-[#071329] p-4 text-xs text-white shadow-2xl">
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

              {/* Flight assist */}
              <div>
                <div className="mb-1 text-[10px] font-bold tracking-wider text-cyan-300">FLIGHT ASSIST</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['ASSISTED', 'HYBRID', 'MANUAL'] as FlightAssistMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onFlightAssistChange?.(m)}
                      className={`rounded-lg border px-2 py-1.5 text-[10px] font-bold ${
                        assistMode === m
                          ? 'border-emerald-300 bg-emerald-500/25 text-white'
                          : 'border-slate-700 bg-slate-900 text-slate-300'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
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
