/**
 * VOID-RIDER 3D — CONVOY GUARDIAN MISSION HUD (Orbital Avionics Edition)
 */
import React, { useRef, useState, useEffect } from 'react';
import {
  ShieldAlert,
  Radio,
  Timer,
  Zap,
  Crosshair,
  Pause,
  Flame,
  Skull,
  Navigation,
  Power,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Shield,
  Camera,
  Lock,
  Anchor,
  Radar,
  Users,
} from 'lucide-react';
import {
  ConvoyTelemetry,
  DirectionalThrustState,
  ConvoyFormationPreset,
  ConvoyFleetCommand,
} from '../../game/convoy/convoyTypes';
import { sound } from '../../game/audio';
import { useViewportFrame } from '../../hooks/useViewportFrame';
import { LifeIndicatorHUD } from '../LifeIndicatorHUD';

interface ConvoyHUDProps {
  telemetry: ConvoyTelemetry;
  onTogglePause: () => void;
  onJoystickInput?: (input: { steerX: number; pitchY: number }) => void;
  onFirePress?: (isFiring: boolean) => void;
  onBoostPress?: (isBoosting: boolean) => void;
  onShieldPress?: (isShielding: boolean) => void;
  onDirectionalInput?: (input: Partial<DirectionalThrustState>) => void;
  onToggleEngine?: () => void;
  onTriggerAbility?: (slotIndex: number) => void;
  onSelectRadarContact?: (contactId: string) => void;
  onSetRadarZoom?: (zoom: number) => void;
  onToggleRadarExpanded?: () => void;
  onCycleCameraPerspective?: () => void;
  onCameraZoomIn?: () => void;
  onCameraZoomOut?: () => void;
  onEngageParkingLock?: () => void;
  onToggleAssistedParking?: () => void;
  onRepositionPlayer?: () => void;
  onSetFormation?: (formation: ConvoyFormationPreset) => void;
  onIssueCommand?: (command: ConvoyFleetCommand) => void;
  onTriggerEmergencyEscape?: () => void;
  onCallBackup?: (division: 'D5' | 'D4' | 'D3' | 'D2' | 'D1') => void;
  onSelectBackupDivision?: (division: 'D5' | 'D4' | 'D3' | 'D2' | 'D1') => void;
}

export const ConvoyHUD: React.FC<ConvoyHUDProps> = ({
  telemetry,
  onTogglePause,
  onJoystickInput,
  onFirePress,
  onBoostPress,
  onShieldPress,
  onDirectionalInput,
  onToggleEngine,
  onTriggerAbility,
  onSelectRadarContact,
  onSetRadarZoom,
  onToggleRadarExpanded,
  onCycleCameraPerspective,
  onCameraZoomIn,
  onCameraZoomOut,
  onEngageParkingLock,
  onToggleAssistedParking,
  onRepositionPlayer,
  onSetFormation,
  onIssueCommand,
  onTriggerEmergencyEscape,
  onCallBackup,
  onSelectBackupDivision,
}) => {
  const frame = useViewportFrame();
  const [stickPos, setStickPos] = useState({ x: 0, y: 0 });
  const [touchActive, setTouchActive] = useState(false);
  const [isFiringActive, setIsFiringActive] = useState(false);
  const [isBoostActive, setIsBoostActive] = useState(false);
  const [isShieldActive, setIsShieldActive] = useState(false);
  const [showBackupDrawer, setShowBackupDrawer] = useState(false);
  const [showFleetDrawer, setShowFleetDrawer] = useState(false);
  const [showRadarDrawer, setShowRadarDrawer] = useState(true);
  const joystickRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const pinchDistanceRef = useRef<number | null>(null);

  const callbacksRef = useRef({
    onJoystickInput,
    onFirePress,
    onBoostPress,
    onShieldPress,
    onDirectionalInput,
  });
  callbacksRef.current = {
    onJoystickInput,
    onFirePress,
    onBoostPress,
    onShieldPress,
    onDirectionalInput,
  };

  useEffect(() => {
    const distance = (touches: TouchList) => {
      if (touches.length < 2) return null;
      const dx = touches[0].clientX - touches[1].clientX;
      const dy = touches[0].clientY - touches[1].clientY;
      return Math.hypot(dx, dy);
    };

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length === 2) {
        pinchDistanceRef.current = distance(event.touches);
      }
    };
    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length !== 2 || pinchDistanceRef.current === null) return;
      const nextDistance = distance(event.touches);
      if (nextDistance === null) return;
      const delta = nextDistance - pinchDistanceRef.current;
      if (Math.abs(delta) >= 28) {
        event.preventDefault();
        if (delta > 0) onCameraZoomIn?.();
        else onCameraZoomOut?.();
        pinchDistanceRef.current = nextDistance;
      }
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) {
        pinchDistanceRef.current = null;
      }
    };

    document.addEventListener('touchstart', onTouchStart, { capture: true, passive: true });
    document.addEventListener('touchmove', onTouchMove, { capture: true, passive: false });
    document.addEventListener('touchend', onTouchEnd, { capture: true, passive: true });
    document.addEventListener('touchcancel', onTouchEnd, { capture: true, passive: true });
    return () => {
      document.removeEventListener('touchstart', onTouchStart, true);
      document.removeEventListener('touchmove', onTouchMove, true);
      document.removeEventListener('touchend', onTouchEnd, true);
      document.removeEventListener('touchcancel', onTouchEnd, true);
    };
  }, [onCameraZoomIn, onCameraZoomOut]);

  const activeThrustRef = useRef<DirectionalThrustState>({
    up: false,
    down: false,
    left: false,
    right: false,
    forward: false,
    backward: false,
  });

  useEffect(() => {
    return () => {
      callbacksRef.current.onJoystickInput?.({ steerX: 0, pitchY: 0 });
      callbacksRef.current.onFirePress?.(false);
      callbacksRef.current.onBoostPress?.(false);
      callbacksRef.current.onShieldPress?.(false);
      callbacksRef.current.onDirectionalInput?.({
        up: false,
        down: false,
        left: false,
        right: false,
        forward: false,
        backward: false,
      });
    };
  }, []);

  if (!telemetry.isActive) return null;

  const isSpaciousDesktop = frame.width >= 960 && frame.height >= 700;
  const compactControls = frame.isCompactHeight || frame.isNarrow;
  const showRadar =
    isSpaciousDesktop ||
    (!frame.isUltraShort && showRadarDrawer) ||
    (frame.isUltraShort && showRadarDrawer && showBackupDrawer === false);
  const showBackupPanel = !!telemetry.backupTelemetry && (isSpaciousDesktop ? true : showBackupDrawer);
  const showFleetPanel = isSpaciousDesktop || showFleetDrawer;

  const minutes = Math.floor(telemetry.timeElapsedSeconds / 60);
  const seconds = telemetry.timeElapsedSeconds % 60;
  const timeFormatted = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  const playerHealthPct = Math.max(0, Math.min(100, (telemetry.playerHealth / telemetry.playerMaxHealth) * 100));
  const playerShieldPct = Math.max(0, Math.min(100, (telemetry.playerShield / telemetry.playerMaxShield) * 100));

  const handleThrustStart = (axis: keyof DirectionalThrustState, e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
    activeThrustRef.current[axis] = true;
    onDirectionalInput?.({ [axis]: true });
  };

  const handleThrustEnd = (axis: keyof DirectionalThrustState, e?: React.PointerEvent<HTMLButtonElement>) => {
    if (e) {
      e.preventDefault();
      try {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch (_) {}
    }
    activeThrustRef.current[axis] = false;
    onDirectionalInput?.({ [axis]: false });
  };

  const resetJoystick = (target?: HTMLElement | null, pointerId?: number | null) => {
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
    onJoystickInput?.({ steerX: 0, pitchY: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
    setTouchActive(true);
    updateJoystick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateJoystick(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    resetJoystick(e.currentTarget, e.pointerId);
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
    const curve = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 1.1);

    onJoystickInput?.({
      steerX: Math.abs(normX) > 0.04 ? curve(normX) : 0,
      pitchY: Math.abs(normY) > 0.04 ? curve(normY) : 0,
    });
  };

  const handleFireStart = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
    setIsFiringActive(true);
    onFirePress?.(true);
  };
  const handleFireEnd = (e?: React.PointerEvent<HTMLButtonElement>) => {
    if (e) e.preventDefault();
    setIsFiringActive(false);
    onFirePress?.(false);
  };

  const handleBoostStart = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
    setIsBoostActive(true);
    onBoostPress?.(true);
  };
  const handleBoostEnd = (e?: React.PointerEvent<HTMLButtonElement>) => {
    if (e) e.preventDefault();
    setIsBoostActive(false);
    onBoostPress?.(false);
  };

  const handleShieldStart = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
    setIsShieldActive(true);
    onShieldPress?.(true);
  };
  const handleShieldEnd = (e?: React.PointerEvent<HTMLButtonElement>) => {
    if (e) e.preventDefault();
    setIsShieldActive(false);
    onShieldPress?.(false);
  };

  const isExpanded = telemetry.isRadarExpanded;
  const radarSizeClass = isExpanded
    ? 'w-[208px] h-[208px] sm:w-[256px] sm:h-[256px]'
    : compactControls
    ? 'w-[104px] h-[104px] sm:w-[128px] sm:h-[128px]'
    : 'w-[128px] h-[128px] sm:w-[152px] sm:h-[152px]';
  const radarRadius = isExpanded ? 90 : compactControls ? 40 : 50;

  const stickVectorX = Math.max(-34, Math.min(34, stickPos.x));
  const stickVectorY = Math.max(-34, Math.min(34, stickPos.y));

  return (
    <div className="fixed inset-0 pointer-events-none z-30 select-none font-ui overflow-hidden text-slate-100 safe-pad flex flex-col justify-between p-1.5 sm:p-3 gap-1.5">
      {/* BAND 1: TOP COMMAND VISOR */}
      <div className="w-full flex flex-col gap-1 z-30 shrink-0 pointer-events-none">
        <div className="w-full flex items-center justify-between gap-1.5 sm:gap-2 pointer-events-auto">
          {/* Mode Title & Active Craft */}
          <div
            className={`relative ${
              telemetry.variant === 'HUNTER' ? 'vr-panel-crimson' : 'vr-panel-teal'
            } vr-cut-sm flex items-center gap-2 px-2.5 sm:px-3.5 py-1.5 min-w-0`}
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-0 inset-x-3 h-[1.5px] ${
                telemetry.variant === 'HUNTER'
                  ? 'bg-gradient-to-r from-rose-500 to-cyan-400'
                  : 'bg-gradient-to-r from-teal-400 to-fuchsia-500'
              }`}
            />
            <ShieldAlert
              className={`w-4 h-4 shrink-0 ${telemetry.variant === 'HUNTER' ? 'text-rose-400' : 'text-teal-300'}`}
            />
            <div className="text-left min-w-0">
              <span
                className={`text-[9px] font-mono font-bold block leading-none truncate ${
                  telemetry.variant === 'HUNTER' ? 'text-rose-300' : 'text-teal-300'
                }`}
              >
                CONVOY · {telemetry.variant}
              </span>
              <span className="text-xs font-ui font-bold text-white truncate block max-w-[120px] sm:max-w-none">
                {telemetry.playerShipName}
                <span className="hidden md:inline text-[10px] font-mono text-slate-400 ml-1.5">
                  ({telemetry.playerRoleTitle})
                </span>
              </span>
            </div>
          </div>

          {/* 200,000 KM Route Telemetry */}
          <div className="relative hidden md:flex flex-col items-center max-w-md lg:max-w-lg w-full vr-panel-teal vr-cut-md px-3.5 py-1.5">
            <span aria-hidden="true" className="pointer-events-none absolute top-0 inset-x-6 h-[1.5px] bg-gradient-to-r from-teal-400 via-cyan-300 to-fuchsia-500" />
            <div className="w-full flex items-center justify-between text-[10px] font-mono mb-0.5 gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-amber-300 font-bold truncate">
                  Loc {String(telemetry.locationIndex || telemetry.regionNumber).padStart(3, '0')}/100: {telemetry.locationName || telemetry.regionName}
                </span>
                <span className="text-cyan-300 font-bold shrink-0">
                  · {telemetry.travelDirection === 'RETURN' ? 'Return' : 'Outbound'}
                </span>
                {telemetry.boundaryWarning?.active && (
                  <span className="text-rose-400 font-bold animate-pulse shrink-0">
                    · Edge {telemetry.boundaryWarning.distanceToEdge}m
                  </span>
                )}
              </div>
              <span className="text-teal-300 font-bold shrink-0 tabular-nums">
                {(telemetry.currentRouteKm ?? Math.round((telemetry.routeProgressPercent / 100) * 200000)).toLocaleString()} / 200K km
              </span>
            </div>
            <div className="w-full flex items-center justify-between text-[9px] font-mono text-slate-400 mb-1">
              <span>Sector {telemetry.regionLocalKm.toLocaleString()}/2,000 km</span>
              <span className="text-emerald-300 font-bold tabular-nums">{telemetry.routeProgressPercent}%</span>
            </div>
            <div className="w-full h-2 bg-slate-950 border border-teal-500/30 p-[1px] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-teal-400 via-cyan-400 to-emerald-400 vr-segmented-mask transition-all duration-300"
                style={{ width: `${telemetry.routeProgressPercent}%` }}
              />
            </div>
          </div>

          {/* Compact Location Summary (< md) */}
          <div className="flex md:hidden items-center gap-1.5 vr-panel-teal vr-cut-sm px-2.5 py-1.5 font-mono text-[10px] text-teal-200 shrink-0 tabular-nums">
            <span className="text-amber-300 font-bold">
              L{String(telemetry.locationIndex || telemetry.regionNumber).padStart(2, '0')}
            </span>
            <span className="text-emerald-300 font-bold">{telemetry.routeProgressPercent}%</span>
          </div>

          {/* Right Toolbar */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <div className="vr-panel-amber vr-cut-sm flex items-center gap-1.5 px-2.5 py-1.5 text-amber-300 font-mono text-xs font-bold tabular-nums">
              <Timer className="w-3.5 h-3.5 text-amber-400" />
              <span>{timeFormatted}</span>
            </div>

            {!isSpaciousDesktop && (
              <>
                <button
                  type="button"
                  onClick={() => setShowRadarDrawer(v => !v)}
                  className={`vr-cut-sm min-w-[36px] min-h-[36px] flex items-center justify-center border cursor-pointer ${
                    showRadarDrawer
                      ? 'bg-teal-400/20 border-teal-400 text-teal-200'
                      : 'vr-panel text-slate-400'
                  }`}
                  title="Toggle Tactical Radar"
                >
                  <Radar className="w-4 h-4" />
                </button>
                {telemetry.backupTelemetry && (
                  <button
                    type="button"
                    onClick={() => setShowBackupDrawer(v => !v)}
                    className={`vr-cut-sm min-h-[36px] px-2.5 border text-[10px] font-ui font-bold cursor-pointer ${
                      showBackupDrawer
                        ? 'bg-cyan-400/25 border-cyan-300 text-cyan-100'
                        : 'vr-panel text-cyan-300'
                    }`}
                    title="Toggle Convoy Backup Divisions"
                  >
                    Backup
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowFleetDrawer(v => !v)}
                  className={`vr-cut-sm min-w-[36px] min-h-[36px] flex items-center justify-center border cursor-pointer ${
                    showFleetDrawer
                      ? 'bg-teal-400/20 border-teal-400 text-teal-200'
                      : 'vr-panel text-slate-300'
                  }`}
                  title="Toggle Fleet & Formation Orders"
                >
                  <Users className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onCycleCameraPerspective}
              className="vr-panel-teal vr-cut-sm min-w-[36px] min-h-[36px] px-2 flex items-center justify-center gap-1 text-teal-200 hover:border-teal-300 cursor-pointer"
              title="Change camera perspective"
              aria-label="Change camera perspective"
            >
              <Camera className="w-4 h-4" />
              <span className="hidden lg:inline text-[10px] font-ui font-bold">Cam</span>
            </button>
            <button
              type="button"
              onClick={onCameraZoomIn}
              className="hidden sm:flex vr-panel-teal vr-cut-sm min-w-[36px] min-h-[36px] items-center justify-center text-teal-200 hover:border-teal-300 cursor-pointer"
              title="Zoom camera in"
              aria-label="Zoom camera in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onCameraZoomOut}
              className="hidden sm:flex vr-panel-teal vr-cut-sm min-w-[36px] min-h-[36px] items-center justify-center text-teal-200 hover:border-teal-300 cursor-pointer"
              title="Zoom camera out"
              aria-label="Zoom camera out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              className="vr-panel vr-cut-sm min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-200 hover:text-white hover:border-cyan-400 cursor-pointer"
              title="Pause Match"
              aria-label="Pause Match"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Universal Limited Life Counter */}
        {telemetry.lifeTelemetry && (
          <div className="w-full flex items-center justify-start px-0.5 pointer-events-none">
            <LifeIndicatorHUD
              telemetry={telemetry.lifeTelemetry}
              variant="CONVOY"
              compact={frame.isNarrow || frame.isUltraShort}
            />
          </div>
        )}
      </div>

      {/* BAND 2: MIDDLE TACTICAL RAILS */}
      <div className="flex-1 min-h-0 w-full flex items-start justify-between gap-2 relative overflow-hidden">
        {/* LEFT RAIL: Tactical Radar + Leader Backup Command */}
        <div className="flex flex-col items-start gap-2 max-h-full overflow-y-auto vr-scroll pr-1 pointer-events-none z-20 shrink-0">
          {showRadar && (
            <div className="pointer-events-auto select-none shrink-0">
              <div className={`relative vr-panel-teal vr-cut-md transition-all ${radarSizeClass}`}>
                <div className="absolute top-1.5 inset-x-2 flex items-center justify-between text-[9px] font-mono z-10 pointer-events-auto">
                  <span className="text-teal-300 font-bold flex items-center gap-1 tabular-nums">
                    <Crosshair className="w-3 h-3 text-teal-400" />
                    {telemetry.radarZoom}x
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSetRadarZoom?.(Math.min(2.5, telemetry.radarZoom + 0.5))}
                      className="p-1 bg-black/60 hover:bg-black/90 text-teal-200 cursor-pointer"
                      title="Zoom In"
                    >
                      <ZoomIn className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetRadarZoom?.(Math.max(0.5, telemetry.radarZoom - 0.5))}
                      className="p-1 bg-black/60 hover:bg-black/90 text-teal-200 cursor-pointer"
                      title="Zoom Out"
                    >
                      <ZoomOut className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={onToggleRadarExpanded}
                      className="p-1 bg-black/60 hover:bg-black/90 text-teal-200 cursor-pointer"
                      title={isExpanded ? 'Collapse' : 'Expand'}
                    >
                      {isExpanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
                    </button>
                  </div>
                </div>

                <div className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-auto">
                  <div
                    aria-hidden="true"
                    className="w-[82%] h-[82%] rounded-full pointer-events-none animate-spin-slow opacity-35"
                    style={{
                      background: 'conic-gradient(from 0deg, rgba(45,212,191,0.45) 0deg, transparent 58deg, transparent 360deg)',
                    }}
                  />
                  <div className="absolute w-3/4 h-3/4 rounded-full border border-teal-400/35" />
                  <div className="absolute w-1/2 h-1/2 rounded-full border border-teal-400/45" />
                  <div className="absolute w-1/4 h-1/4 rounded-full border border-cyan-300/55" />
                  <div className="absolute inset-x-0 top-1/2 h-px bg-teal-400/30" />
                  <div className="absolute inset-y-0 left-1/2 w-px bg-teal-400/30" />

                  <div className="relative w-2.5 h-2.5 rounded-full bg-teal-300 z-10 shadow-[0_0_10px_#2dd4bf]">
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 border-l-[3px] border-l-transparent border-r-[3px] border-r-transparent border-b-[6px] border-b-teal-300" />
                  </div>

                  {telemetry.radarContacts.map(contact => {
                    const maxDist = 2000 / telemetry.radarZoom;
                    const normalizedDist = Math.min(1.0, contact.distance / maxDist);
                    const r = normalizedDist * radarRadius;
                    const x = Math.sin(contact.angleRad) * r;
                    const y = -Math.cos(contact.angleRad) * r;
                    const isTargeted = telemetry.lockedTarget?.id === contact.id;

                    return (
                      <button
                        key={contact.id}
                        type="button"
                        onClick={() => onSelectRadarContact?.(contact.id)}
                        style={{
                          transform: `translate(${x}px, ${y}px)`,
                          color: contact.color,
                        }}
                        className={`absolute z-10 -ml-1.5 -mt-1.5 transition-transform p-1 cursor-pointer ${
                          isTargeted ? 'scale-125 ring-1 ring-red-400' : 'scale-100'
                        } ${contact.isLive ? 'opacity-100' : 'opacity-45'}`}
                        title={`${contact.name} (${contact.distance}m)`}
                      >
                        {contact.symbol === 'SQUARE' && <div className="w-2 h-2 bg-current" />}
                        {contact.symbol === 'TRIANGLE' && (
                          <div className="w-0 h-0 border-l-[3px] border-l-transparent border-r-[3px] border-r-transparent border-b-[6px] border-b-current" />
                        )}
                        {contact.symbol === 'DIAMOND' && <div className="w-2 h-2 bg-current rotate-45" />}
                        {contact.symbol === 'HEXAGON' && <Skull className="w-3 h-3 text-current" />}
                        {contact.symbol === 'CIRCLE' && <div className="w-2 h-2 rounded-full border border-current" />}
                        {contact.symbol === 'STAR' && <div className="w-2 h-2 rounded-full bg-cyan-300" />}
                      </button>
                    );
                  })}
                </div>

                <div className="absolute bottom-1 inset-x-2 flex items-center justify-between text-[8px] font-mono text-slate-400 z-10 pointer-events-none tabular-nums">
                  <span>Live {telemetry.radarContacts.filter(c => c.isLive).length}</span>
                  <span>Last {telemetry.radarContacts.filter(c => !c.isLive).length}</span>
                </div>
              </div>
            </div>
          )}

          {/* Leader-Only Convoy Backup Command */}
          {showBackupPanel && telemetry.backupTelemetry && (
            <div className="pointer-events-auto w-[min(270px,calc(100vw-24px))] vr-panel vr-cut-md p-3 shrink-0 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[9px] font-mono font-bold text-cyan-300">Convoy Command</div>
                  <div className="text-xs font-ui font-bold text-white">Backup Divisions</div>
                </div>
                <span
                  className={`text-[9px] font-mono font-bold ${
                    telemetry.backupTelemetry.eligible ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {telemetry.backupTelemetry.eligible ? 'Leader Ready' : 'Leader Only'}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-1">
                {(['D5', 'D4', 'D3', 'D2', 'D1'] as const).map(id => {
                  const cd = telemetry.backupTelemetry!.cooldowns[id];
                  const selected = telemetry.backupTelemetry!.selectedDivision === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectBackupDivision?.(id)}
                      title={`${id} ${
                        ({
                          D5: 'Recruit · Shield',
                          D4: 'Pilot · Test Danger',
                          D3: 'Vanguard · Destroy Asteroids',
                          D2: 'Elite · Destroy Major Hazards',
                          D1: 'Celestial · Destroy Enemy Ships',
                        } as const)[id]
                      }`}
                      className={`vr-cut-sm border min-h-[38px] py-1 text-[10px] font-ui font-bold cursor-pointer ${
                        selected
                          ? 'border-cyan-300 bg-cyan-400 text-[#020611]'
                          : 'border-white/15 bg-black/50 text-slate-200 hover:border-cyan-400/60'
                      }`}
                    >
                      <span className="block leading-none">{id}</span>
                      <span className="block text-[8px] font-mono mt-0.5 tabular-nums">
                        {cd > 0 ? `${Math.ceil(cd)}s` : 'Ready'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {telemetry.backupTelemetry.active ? (
                <div className="vr-cut-sm bg-cyan-950/60 border border-cyan-400/35 p-2">
                  <div className="text-[10px] font-ui font-bold text-cyan-200">
                    {telemetry.backupTelemetry.active.name} Deployed
                  </div>
                  <div className="text-[9px] text-slate-300 mt-0.5">{telemetry.backupTelemetry.active.statusText}</div>
                  <div className="text-[9px] font-mono text-cyan-300 mt-0.5 tabular-nums">
                    Return in {Math.ceil(telemetry.backupTelemetry.active.timeRemaining)}s
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={
                    !telemetry.backupTelemetry.eligible ||
                    !onCallBackup ||
                    telemetry.backupTelemetry.cooldowns[telemetry.backupTelemetry.selectedDivision] > 0
                  }
                  onClick={() => onCallBackup?.(telemetry.backupTelemetry!.selectedDivision)}
                  className="w-full min-h-[38px] vr-cut-sm border border-cyan-400/70 bg-cyan-400/20 hover:bg-cyan-400/30 py-1.5 text-[10px] font-ui font-bold tracking-wider text-cyan-100 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  Request Reinforcement
                </button>
              )}

              {!telemetry.backupTelemetry.eligible && (
                <div className="text-[9px] leading-snug text-amber-200/85">
                  {telemetry.backupTelemetry.reason}
                </div>
              )}
            </div>
          )}
        </div>

        {/* CENTER STACK */}
        <div className="flex-1 min-w-0 max-h-full overflow-y-auto flex flex-col items-center gap-1.5 px-1 pointer-events-none z-20">
          {telemetry.escapeState && telemetry.escapeState.stepIndex >= 1 && (
            <div className="vr-panel-teal vr-cut-md px-4 py-2 text-teal-100 flex items-center gap-2.5 max-w-xl w-full">
              <Radio className="w-4 h-4 text-teal-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] font-ui font-bold text-teal-300 truncate tabular-nums">
                  Parking Dome · Step {String(telemetry.escapeState.stepIndex).padStart(2, '0')}/
                  {telemetry.escapeState.totalSteps}: {telemetry.escapeState.step.replace(/_/g, ' ')}
                </div>
                <div className="text-[10px] font-mono text-slate-200 truncate">{telemetry.escapeState.message}</div>
              </div>
            </div>
          )}

          {telemetry.terminalTelemetry && (
            <div className="pointer-events-auto vr-panel-teal vr-cut-sm px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 max-w-xl w-full">
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-teal-300 font-bold">
                <Navigation className="w-3.5 h-3.5 text-teal-400" />
                <span>{telemetry.terminalTelemetry.currentZone.replace(/_/g, ' ')}</span>
              </div>
              <div className="flex items-center gap-1 text-[9px] font-mono flex-wrap">
                <span className={telemetry.terminalTelemetry.activeGates.find(g => g.id === 'GATE_1_OUTER_ENTRANCE')?.state === 'OPEN' ? 'text-emerald-300 font-bold' : 'text-slate-500'}>G1</span>
                <span className="text-slate-600">&rarr;</span>
                <span className={telemetry.terminalTelemetry.airlockStatus.chamberPressurized ? 'text-teal-300 font-bold' : 'text-slate-500'}>AIR</span>
                <span className="text-slate-600">&rarr;</span>
                <span className={telemetry.terminalTelemetry.activeGates.find(g => g.id === 'GATE_2_AIRLOCK_INNER')?.state === 'OPEN' ? 'text-emerald-300 font-bold' : 'text-slate-500'}>G2</span>
                <span className="text-slate-600">&rarr;</span>
                <span className={telemetry.terminalTelemetry.assignedBay.isClamped ? 'text-emerald-300 font-bold' : telemetry.terminalTelemetry.assignedBay.isReadyToClamp ? 'text-amber-300 font-bold' : 'text-slate-400'}>BAY 01</span>
                <span className="text-slate-600">&rarr;</span>
                <span className={telemetry.terminalTelemetry.activeGates.find(g => g.id === 'GATE_3_ATRIUM_TO_BASEMENT')?.state === 'OPEN' ? 'text-cyan-300 font-bold' : 'text-slate-500'}>G3</span>
                <span className="text-slate-600">&rarr;</span>
                <span className={telemetry.terminalTelemetry.emergencyEscapeActive ? 'text-rose-300 font-bold' : 'text-slate-500'}>G5</span>
              </div>
            </div>
          )}

          {telemetry.bossTelemetry?.hasActiveBoss && (
            <div className="vr-panel-crimson vr-cut-md px-4 py-2 text-slate-100 max-w-xl w-full flex flex-col gap-1.5 pointer-events-auto">
              <div className="flex items-center justify-between text-[11px] font-mono gap-2">
                <span className="text-red-300 font-bold flex items-center gap-1.5 truncate">
                  <Skull className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  {telemetry.bossTelemetry.name}
                </span>
                <span className="text-amber-300 font-semibold truncate hidden sm:inline">
                  {telemetry.bossTelemetry.phaseName}
                </span>
                <span className="text-slate-200 font-bold shrink-0 tabular-nums">
                  {telemetry.bossTelemetry.health} / {telemetry.bossTelemetry.maxHealth} HP
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-950 border border-red-500/35 p-[1px] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-600 via-rose-500 to-amber-400 vr-segmented-mask transition-all duration-150"
                  style={{
                    width: `${Math.max(0, Math.min(100, (telemetry.bossTelemetry.health / telemetry.bossTelemetry.maxHealth) * 100))}%`,
                  }}
                />
              </div>
              {telemetry.bossTelemetry.maxShield > 0 && (
                <div className="w-full h-1.5 bg-slate-950 border border-cyan-500/30 p-[1px] overflow-hidden">
                  <div
                    className="h-full bg-cyan-400 vr-segmented-mask transition-all duration-150"
                    style={{
                      width: `${Math.max(0, Math.min(100, (telemetry.bossTelemetry.shield / telemetry.bossTelemetry.maxShield) * 100))}%`,
                    }}
                  />
                </div>
              )}
              <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-red-500/20">
                <span className="text-[9px] font-mono text-slate-400">Drones:</span>
                {[
                  { id: 'scout', name: 'Scout' },
                  { id: 'striker', name: 'Striker' },
                  { id: 'warden', name: 'Warden' },
                  { id: 'mender', name: 'Mender' },
                  { id: 'jammer', name: 'Jammer' },
                  { id: 'breaker', name: 'Breaker' },
                ].map(d => {
                  const contact = telemetry.radarContacts.find(
                    c => c.name.toLowerCase().includes(d.name.toLowerCase()) || c.id.toLowerCase().includes(d.name.toLowerCase())
                  );
                  const isAlive = contact ? contact.health > 0 : true;
                  const isLocked = telemetry.lockedTarget?.id === contact?.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      disabled={!isAlive}
                      onClick={() => {
                        if (contact) {
                          sound.playTargetLock();
                          onSelectRadarContact?.(contact.id);
                        }
                      }}
                      className={`px-2 py-0.5 text-[9px] font-mono border cursor-pointer ${
                        !isAlive
                          ? 'opacity-30 line-through bg-slate-900 border-slate-800 text-slate-500'
                          : isLocked
                          ? 'bg-red-500/40 border-red-400 text-red-100 font-bold'
                          : 'bg-black/60 border-red-500/30 text-red-200 hover:bg-red-950/40'
                      }`}
                    >
                      {d.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {telemetry.escapeState && telemetry.escapeState.stepIndex >= 4 && (
            <div className="vr-panel-teal vr-cut-md px-4 py-2 text-white flex flex-col md:flex-row items-center gap-2 max-w-2xl w-full pointer-events-auto mt-auto">
              <div className="flex items-center gap-2">
                <Anchor className="w-4 h-4 text-teal-300 shrink-0" />
                <div className="text-xs font-mono tabular-nums">
                  <span className="font-bold text-amber-300 mr-2">Bay 01</span>
                  <span className="text-cyan-300 font-bold">{telemetry.escapeState.distanceToBay ?? 0}m</span>
                  <span className="mx-1.5 text-slate-600">·</span>
                  <span className={(telemetry.escapeState.playerSpeed ?? 0) <= 25 ? 'text-emerald-300 font-bold' : 'text-rose-400 font-bold'}>
                    {telemetry.escapeState.playerSpeed ?? 0} m/s
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap justify-center">
                <button
                  type="button"
                  onClick={onEngageParkingLock}
                  disabled={telemetry.escapeState.locksEngaged || !telemetry.escapeState.canEngageLock}
                  className={`vr-cut-sm min-h-[34px] px-3 py-1 text-[10px] font-ui font-bold flex items-center gap-1 cursor-pointer ${
                    telemetry.escapeState.locksEngaged
                      ? 'bg-emerald-700/60 border border-emerald-400 text-emerald-100'
                      : telemetry.escapeState.canEngageLock
                      ? 'bg-gradient-to-r from-amber-400 to-emerald-400 text-[#020611] border border-white'
                      : 'bg-slate-800/80 border border-white/20 text-slate-400 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <Lock className="w-3 h-3" />
                  <span>{telemetry.escapeState.locksEngaged ? 'Locked' : 'Locks [L]'}</span>
                </button>
                {telemetry.escapeState.locksEngaged && (
                  <button
                    type="button"
                    onClick={() => onIssueCommand?.('RETURN_TO_ORIGIN')}
                    className="vr-cut-sm min-h-[34px] px-3 py-1 bg-gradient-to-r from-teal-400 to-emerald-400 text-[#020611] text-[10px] font-ui font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>Return Origin</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onToggleAssistedParking}
                  className={`vr-cut-sm min-h-[34px] px-2.5 py-1 border text-[10px] font-mono font-bold cursor-pointer ${
                    telemetry.escapeState.assistedParking
                      ? 'bg-cyan-400 text-[#020611] border-cyan-200'
                      : 'vr-panel text-cyan-200'
                  }`}
                >
                  Auto-Dock: {telemetry.escapeState.assistedParking ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={onRepositionPlayer}
                  className="vr-panel vr-cut-sm min-h-[34px] px-2.5 py-1 text-amber-300 text-[10px] font-mono cursor-pointer"
                >
                  Repos
                </button>
                <button
                  type="button"
                  onClick={onTriggerEmergencyEscape}
                  className={`vr-cut-sm min-h-[34px] px-2.5 py-1 border text-[10px] font-mono font-bold cursor-pointer ${
                    telemetry.escapeState.isEmergencyActive
                      ? 'bg-rose-600 text-white border-rose-300'
                      : 'vr-panel-crimson text-rose-200'
                  }`}
                >
                  {telemetry.escapeState.isEmergencyActive ? 'Drill Active' : 'Escape [U]'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT RAIL: Objective, Fleet Roster & Formations */}
        <div className="flex flex-col items-end gap-1.5 max-h-full overflow-y-auto vr-scroll pl-1 pointer-events-none z-20 shrink-0 w-44 sm:w-56">
          {!frame.isUltraShort && (
            <div className="w-full vr-panel-teal vr-cut-sm p-2.5">
              <div className="text-[10px] font-mono text-teal-300 font-bold truncate tabular-nums">
                Event {telemetry.currentEvent.eventNumber}/7 · {telemetry.currentEvent.name}
              </div>
              <div className="text-[10px] text-slate-200 mt-0.5 leading-snug line-clamp-2">
                {telemetry.currentEvent.objectiveDescription}
              </div>
            </div>
          )}

          {showFleetPanel && (
            <>
              {telemetry.variant === 'SAVIOUR' ? (
                <div className="w-full space-y-1.5 pointer-events-auto">
                  <div className="vr-panel vr-cut-sm p-2.5 space-y-1 max-h-36 overflow-y-auto vr-scroll">
                    <div className="text-[10px] font-ui font-bold text-teal-300 tabular-nums">
                      Convoy {telemetry.convoyIntegrityPercent}% · {telemetry.transportsAliveCount}/9
                    </div>
                    {telemetry.transports.map(t => (
                      <div key={t.id} className="text-[9.5px] font-mono flex items-center justify-between gap-1 tabular-nums">
                        <span
                          className={`truncate ${
                            t.isPlayerControlled
                              ? 'text-amber-300 font-bold'
                              : t.isLead
                              ? 'text-teal-300'
                              : 'text-slate-300'
                          }`}
                        >
                          {t.name} {t.isPlayerControlled && '[You]'}
                        </span>
                        <span
                          className={
                            t.status === 'DESTROYED'
                              ? 'text-red-500 line-through'
                              : t.healthPercent < 40
                              ? 'text-red-400 font-bold'
                              : 'text-emerald-300'
                          }
                        >
                          {t.status === 'DESTROYED' ? 'Lost' : `${t.healthPercent}%`}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="vr-panel-teal vr-cut-sm p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[9px] font-ui font-bold text-teal-200">
                      <span className="truncate">{telemetry.activeFormation?.replace(/_/g, ' ') || 'V Formation'}</span>
                      <span className="text-slate-400 font-mono">[6]</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {(
                        [
                          'V_FORMATION',
                          'LINE_FORMATION',
                          'DIAMOND_FORMATION',
                          'DEFENSIVE_FORMATION',
                          'DISPERSED_FORMATION',
                        ] as ConvoyFormationPreset[]
                      ).map(f => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => onSetFormation?.(f)}
                          className={`min-h-[28px] text-[8px] font-mono font-bold cursor-pointer ${
                            telemetry.activeFormation === f
                              ? 'bg-teal-400 text-[#020611]'
                              : 'bg-slate-900/90 border border-white/15 text-slate-300 hover:border-teal-400'
                          }`}
                          title={`Engage ${f.replace(/_/g, ' ')}`}
                        >
                          {f === 'V_FORMATION'
                            ? 'V'
                            : f === 'LINE_FORMATION'
                            ? 'Line'
                            : f === 'DIAMOND_FORMATION'
                            ? 'Dmnd'
                            : f === 'DEFENSIVE_FORMATION'
                            ? 'Def'
                            : 'Disp'}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-[9px] font-ui font-bold text-amber-300 pt-0.5">
                      <span className="truncate">{telemetry.activeFleetCommand?.replace(/_/g, ' ') || 'Follow'}</span>
                      <span className="text-slate-400 font-mono">[7]</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {(['FOLLOW', 'REGROUP', 'DEFEND', 'SPREAD_OUT', 'HOLD_POSITION'] as ConvoyFleetCommand[]).map(c => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => onIssueCommand?.(c)}
                          className={`min-h-[28px] text-[8px] font-mono font-bold cursor-pointer ${
                            telemetry.activeFleetCommand === c
                              ? 'bg-amber-400 text-[#020611]'
                              : 'bg-slate-900/90 border border-white/15 text-slate-300 hover:border-amber-400'
                          }`}
                          title={`Order: ${c.replace(/_/g, ' ')}`}
                        >
                          {c === 'FOLLOW'
                            ? 'Flw'
                            : c === 'REGROUP'
                            ? 'Rgrp'
                            : c === 'DEFEND'
                            ? 'Dfnd'
                            : c === 'SPREAD_OUT'
                            ? 'Sprd'
                            : 'Hold'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="w-full vr-panel-violet vr-cut-sm p-2.5 space-y-1 text-[10px] font-mono tabular-nums">
                  <div className="font-ui font-bold text-fuchsia-300">
                    Hunters: {telemetry.hunterEnemiesAlive} Hostiles
                  </div>
                  <div className="text-slate-300">
                    Boss: <strong className="text-red-400">{telemetry.bossHealth}</strong>/{telemetry.bossMaxHealth}
                  </div>
                  <div className="text-slate-300">Drones: {telemetry.defensiveDronesAlive}/6</div>
                </div>
              )}
            </>
          )}

          {!frame.isCompactHeight &&
            telemetry.notifications.slice(0, 2).map(notif => (
              <div
                key={notif.id}
                className="w-full vr-panel vr-cut-sm px-2.5 py-1 text-[9.5px] font-mono text-slate-200 truncate"
              >
                {notif.text}
              </div>
            ))}
        </div>
      </div>

      {/* CENTER TARGET RETICLE */}
      {telemetry.lockedTarget && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-10">
          <div className="relative w-14 h-14 sm:w-16 sm:h-16 flex flex-col items-center justify-center">
            <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-red-400" />
            <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-red-400" />
            <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-red-400" />
            <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-red-400" />
            <div className="w-1.5 h-1.5 rounded-full bg-red-400" />
            <div className="absolute -bottom-6 vr-panel-crimson vr-cut-sm px-2 py-0.5 text-[9px] font-mono whitespace-nowrap tabular-nums">
              <span className="text-red-300 font-bold">{telemetry.lockedTarget.name}</span>
              <span className="text-slate-200 ml-1.5">{telemetry.lockedTarget.distance}m</span>
            </div>
          </div>
        </div>
      )}

      {/* BAND 3: BOTTOM FLIGHT & COMBAT CONTROLS */}
      <div className="w-full flex items-end justify-between pointer-events-none gap-2 z-30 shrink-0">
        {/* LEFT: Hull/Engine + Vector Joystick & 6-Axis Thrust */}
        <div className="flex flex-col items-start gap-1.5 pointer-events-auto max-w-[50vw] sm:max-w-none">
          <div className="flex flex-wrap items-center gap-1.5">
            <div
              className={`${
                compactControls ? 'w-[min(46vw,200px)] p-2' : 'w-56 sm:w-64 p-2.5'
              } vr-panel-teal vr-cut-md space-y-1 select-none`}
            >
              <div className="flex items-center justify-between text-xs gap-1">
                <span className="font-ui font-bold text-teal-200 flex items-center gap-1.5 truncate">
                  <ShieldAlert className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                  {telemetry.playerShipName}
                </span>
                <span className="font-mono text-[10px] text-slate-200 shrink-0 tabular-nums">
                  {telemetry.playerSpeedKmh} km/h
                </span>
              </div>
              <div className="w-full h-2 bg-slate-950 border border-teal-500/25 p-[1px] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 vr-segmented-mask transition-all duration-150"
                  style={{ width: `${playerHealthPct}%` }}
                />
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-slate-950 border border-cyan-500/25 p-[1px] overflow-hidden">
                  <div
                    className="h-full bg-cyan-400 vr-segmented-mask transition-all duration-150"
                    style={{ width: `${playerShieldPct}%` }}
                  />
                </div>
                <span className="text-[9px] font-mono font-bold text-amber-300 tabular-nums">
                  Bst {telemetry.playerBoost}%
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleEngine}
              className={`vr-cut-sm min-h-[40px] px-3 py-1.5 border flex items-center gap-1.5 text-xs font-ui font-bold cursor-pointer active:scale-95 ${
                telemetry.isEngineOn
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'vr-panel-crimson text-red-300'
              }`}
              title="Toggle Engine [T]"
            >
              <Power className={`w-3.5 h-3.5 ${telemetry.isEngineOn ? 'text-emerald-400' : 'text-red-400'}`} />
              <span>{telemetry.isEngineOn ? 'Eng On' : 'Eng Off'}</span>
            </button>
          </div>

          <div className="flex items-end gap-2">
            {/* Vector Flight Stick */}
            <div className="flex flex-col items-center select-none shrink-0">
              <div
                ref={joystickRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onLostPointerCapture={handlePointerUp}
                className={`relative ${
                  frame.isUltraShort || frame.isUltraNarrow
                    ? 'w-[70px] h-[70px]'
                    : compactControls
                    ? 'w-[78px] h-[78px]'
                    : 'w-[92px] h-[92px] sm:w-[104px] sm:h-[104px]'
                } rounded-full vr-panel-teal flex items-center justify-center touch-none cursor-grab active:cursor-grabbing select-none`}
              >
                <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="43" fill="none" stroke="rgba(20,184,166,0.28)" strokeWidth="1" strokeDasharray="3 3" />
                  <circle cx="50" cy="50" r="24" fill="none" stroke="rgba(20,184,166,0.3)" strokeWidth="0.8" />
                  <line x1="50" y1="7" x2="50" y2="16" stroke="rgba(45,212,191,0.5)" strokeWidth="1.2" />
                  <line x1="50" y1="84" x2="50" y2="93" stroke="rgba(45,212,191,0.4)" strokeWidth="1.1" />
                  <line x1="7" y1="50" x2="16" y2="50" stroke="rgba(45,212,191,0.4)" strokeWidth="1.1" />
                  <line x1="84" y1="50" x2="93" y2="50" stroke="rgba(45,212,191,0.4)" strokeWidth="1.1" />
                  {(stickVectorX !== 0 || stickVectorY !== 0) && (
                    <line
                      x1="50"
                      y1="50"
                      x2={50 + stickVectorX * 0.9}
                      y2={50 + stickVectorY * 0.9}
                      stroke="#2dd4bf"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  )}
                </svg>

                <div
                  className={`absolute ${
                    frame.isUltraShort || frame.isUltraNarrow ? 'w-7 h-7' : 'w-8 h-8 sm:w-9 sm:h-9'
                  } rounded-full border-2 border-teal-200 flex items-center justify-center pointer-events-none will-change-transform ${
                    touchActive
                      ? 'bg-gradient-to-b from-teal-300 to-emerald-500 scale-95'
                      : 'bg-gradient-to-b from-teal-400/85 to-emerald-700/90'
                  }`}
                  style={{
                    transform: `translate3d(${stickPos.x}px, ${stickPos.y}px, 0)`,
                  }}
                >
                  <div className="w-2 h-2 rounded-full bg-white" />
                </div>
              </div>
              {!frame.isUltraShort && (
                <span className="text-[9px] font-mono text-teal-300/85 mt-1">Joystick</span>
              )}
            </div>

            {/* 6-Axis Thrust Matrix */}
            <div className="vr-panel-teal vr-cut-sm flex flex-col items-center gap-1 p-1.5 shrink-0">
              {!frame.isUltraShort && (
                <span className="text-[9px] font-ui font-bold text-teal-300">6-Axis</span>
              )}
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ['up', 'Up'],
                    ['forward', 'Fwd'],
                    ['down', 'Dn'],
                    ['left', 'L'],
                    ['backward', 'Rev'],
                    ['right', 'R'],
                  ] as const
                ).map(([axis, label]) => (
                  <button
                    key={axis}
                    type="button"
                    onPointerDown={e => handleThrustStart(axis, e)}
                    onPointerUp={e => handleThrustEnd(axis, e)}
                    onPointerCancel={e => handleThrustEnd(axis, e)}
                    onLostPointerCapture={() => handleThrustEnd(axis)}
                    className={`${
                      frame.isUltraNarrow || frame.isUltraShort
                        ? 'min-w-[34px] h-[30px] text-[9px]'
                        : 'min-w-[42px] sm:min-w-[46px] h-[34px] text-[10px]'
                    } vr-cut-sm border font-mono font-bold flex items-center justify-center touch-none cursor-pointer transition-colors ${
                      telemetry.directionalThrust?.[axis]
                        ? 'bg-teal-400 text-[#020611] border-white'
                        : 'bg-slate-900/90 border-white/15 text-teal-200 hover:border-teal-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: 5 Abilities + Boost, Shield & Fire Triggers */}
        <div className="flex flex-col items-end gap-1.5 sm:gap-2 pointer-events-auto max-w-[48vw] sm:max-w-none shrink-0">
          <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap justify-end max-w-[48vw] sm:max-w-sm">
            {telemetry.playerAbilities?.map((ab, idx) => {
              const isReady = ab.currentCooldown <= 0;
              const cdSeconds = Math.ceil(ab.currentCooldown);

              return (
                <button
                  key={ab.id}
                  type="button"
                  onClick={() => onTriggerAbility?.(idx)}
                  disabled={!isReady}
                  className={`${
                    frame.isUltraNarrow || frame.isUltraShort
                      ? 'p-1.5 min-w-[46px] h-[44px]'
                      : 'p-1.5 sm:p-2 min-w-[54px] sm:min-w-[68px] h-[50px] sm:h-[56px]'
                  } vr-cut-sm border flex flex-col items-center justify-between transition-colors active:scale-95 cursor-pointer ${
                    ab.isUltimate
                      ? isReady
                        ? 'vr-panel-amber border-amber-400 text-amber-200'
                        : 'bg-black/50 border-white/10 opacity-45'
                      : isReady
                      ? 'vr-panel-teal border-teal-400/70 text-teal-100 hover:border-teal-300'
                      : 'bg-black/50 border-white/10 opacity-45'
                  }`}
                  title={`${ab.name} — ${ab.description}`}
                >
                  <div className="w-full flex items-center justify-between text-[8px] font-mono">
                    <span className={ab.isUltimate ? 'text-amber-300 font-bold' : 'text-teal-300'}>{ab.keyLabel}</span>
                    <Zap className="w-2.5 h-2.5 text-current" />
                  </div>
                  <strong className="text-[8.5px] sm:text-[9.5px] font-ui font-bold truncate max-w-[48px] sm:max-w-[60px] block text-center">
                    {ab.name.replace('ULTIMATE: ', '')}
                  </strong>
                  <span className="text-[8px] font-mono tabular-nums">{isReady ? 'Ready' : `${cdSeconds}s`}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onPointerDown={handleBoostStart}
              onPointerUp={handleBoostEnd}
              onPointerCancel={handleBoostEnd}
              onLostPointerCapture={() => handleBoostEnd()}
              className={`${
                frame.isUltraNarrow || frame.isUltraShort
                  ? 'p-2 min-w-[50px] min-h-[48px]'
                  : 'p-2.5 sm:p-3 min-w-[62px] sm:min-w-[78px] min-h-[56px]'
              } vr-cut-md border flex flex-col items-center justify-center active:scale-95 touch-none select-none cursor-pointer ${
                isBoostActive
                  ? 'bg-amber-400 text-[#020611] border-white'
                  : 'vr-panel-amber border-amber-400/70 text-amber-200 hover:border-amber-300'
              }`}
            >
              <Flame className="w-4 h-4 mb-0.5" />
              <span className="text-[9px] font-ui font-bold">Boost</span>
              <span className="text-[8px] font-mono opacity-80">Shift</span>
            </button>

            <button
              type="button"
              onPointerDown={handleShieldStart}
              onPointerUp={handleShieldEnd}
              onPointerCancel={handleShieldEnd}
              onLostPointerCapture={() => handleShieldEnd()}
              className={`${
                frame.isUltraNarrow || frame.isUltraShort
                  ? 'p-2 min-w-[50px] min-h-[48px]'
                  : 'p-2.5 sm:p-3 min-w-[62px] sm:min-w-[78px] min-h-[56px]'
              } vr-cut-md border flex flex-col items-center justify-center active:scale-95 touch-none select-none cursor-pointer ${
                isShieldActive
                  ? 'bg-cyan-400 text-[#020611] border-white'
                  : 'vr-panel border-cyan-400/60 text-cyan-200 hover:border-cyan-300'
              }`}
            >
              <Shield className="w-4 h-4 mb-0.5" />
              <span className="text-[9px] font-ui font-bold">Shield</span>
              <span className="text-[8px] font-mono opacity-80">C</span>
            </button>

            <button
              type="button"
              onPointerDown={handleFireStart}
              onPointerUp={handleFireEnd}
              onPointerCancel={handleFireEnd}
              onLostPointerCapture={() => handleFireEnd()}
              className={`${
                frame.isUltraNarrow || frame.isUltraShort
                  ? 'p-2.5 min-w-[58px] min-h-[52px]'
                  : 'p-3 sm:p-3.5 min-w-[70px] sm:min-w-[90px] min-h-[60px]'
              } vr-cut-md border-2 flex flex-col items-center justify-center active:scale-95 touch-none select-none cursor-pointer ${
                isFiringActive
                  ? telemetry.variant === 'HUNTER'
                    ? 'vr-trigger-crimson text-white border-white'
                    : 'vr-trigger-cyan text-[#02050d] border-white'
                  : telemetry.variant === 'HUNTER'
                  ? 'vr-panel-crimson border-rose-400 text-rose-100 hover:border-rose-300'
                  : 'vr-panel-teal border-teal-400 text-teal-100 hover:border-teal-300'
              }`}
            >
              <Crosshair className="w-5 h-5 mb-0.5" />
              <span className="text-[10px] font-ui font-black">Fire</span>
              <span className="text-[8px] font-mono opacity-80">Space</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
