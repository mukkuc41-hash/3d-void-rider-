/**
 * VOID-RIDER 3D — JUGGERNAUT SPACE COMBAT HUD (Orbital Avionics Edition)
 */
import React, { useRef, useState, useEffect } from 'react';
import {
  ShieldAlert,
  Skull,
  Timer,
  Zap,
  Crosshair,
  AlertTriangle,
  Pause,
  Flame,
  Users,
  X,
} from 'lucide-react';
import { JuggernautCombatTelemetry, CombatAbility } from '../../game/juggernaut/juggernautTypes';
import { useViewportFrame } from '../../hooks/useViewportFrame';

interface JuggernautHUDProps {
  telemetry: JuggernautCombatTelemetry;
  onTriggerAbility: (abilityId: string) => void;
  onTogglePause: () => void;
  onJoystickInput?: (input: { steerX: number; pitchY: number }) => void;
  onFirePress?: (isFiring: boolean) => void;
  onBoostPress?: (isBoosting: boolean) => void;
  onDirectionalInput?: (input: {
    forward?: boolean;
    backward?: boolean;
    left?: boolean;
    right?: boolean;
    up?: boolean;
    down?: boolean;
  }) => void;
}

export const JuggernautHUD: React.FC<JuggernautHUDProps> = ({
  telemetry,
  onTriggerAbility,
  onTogglePause,
  onJoystickInput,
  onFirePress,
  onBoostPress,
  onDirectionalInput,
}) => {
  const frame = useViewportFrame();
  const [stickPos, setStickPos] = useState({ x: 0, y: 0 });
  const [touchActive, setTouchActive] = useState(false);
  const [isFiringActive, setIsFiringActive] = useState(false);
  const [isBoostActive, setIsBoostActive] = useState(false);
  const [showFleetDrawer, setShowFleetDrawer] = useState(false);
  const [activeThrust, setActiveThrust] = useState<Record<string, boolean>>({});
  const joystickRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);

  const callbacksRef = useRef({
    onJoystickInput,
    onFirePress,
    onBoostPress,
    onDirectionalInput,
  });
  callbacksRef.current = {
    onJoystickInput,
    onFirePress,
    onBoostPress,
    onDirectionalInput,
  };

  useEffect(() => {
    return () => {
      callbacksRef.current.onJoystickInput?.({ steerX: 0, pitchY: 0 });
      callbacksRef.current.onFirePress?.(false);
      callbacksRef.current.onBoostPress?.(false);
      callbacksRef.current.onDirectionalInput?.({
        forward: false,
        backward: false,
        left: false,
        right: false,
        up: false,
        down: false,
      });
    };
  }, []);

  if (!telemetry.isActive) return null;

  const minutes = Math.floor(telemetry.timeRemainingSeconds / 60);
  const seconds = telemetry.timeRemainingSeconds % 60;
  const timeFormatted = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  const isApex = telemetry.mode === 'APEX_PREDATOR';
  const showDesktopFleet = frame.width >= 1024 && !frame.isCompactHeight;
  const compactControls = frame.isCompactHeight || frame.isNarrow;

  const healthPercent = Math.max(0, Math.min(100, (telemetry.playerHealth / telemetry.playerMaxHealth) * 100));
  const shieldPercent = Math.max(0, Math.min(100, (telemetry.playerShield / telemetry.playerMaxShield) * 100));

  const bossShip = telemetry.bossOrTitanShip;
  const bossHealthPercent = bossShip ? Math.max(0, Math.min(100, (bossShip.health / bossShip.maxHealth) * 100)) : 0;
  const bossShieldPercent = bossShip ? Math.max(0, Math.min(100, (bossShip.shield / bossShip.maxShield) * 100)) : 0;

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
      steerX: Math.abs(normX) > 0.05 ? curve(normX) : 0,
      pitchY: Math.abs(normY) > 0.05 ? curve(normY) : 0,
    });
  };

  const handleThrustSet = (
    axis: 'forward' | 'backward' | 'left' | 'right' | 'up' | 'down',
    pressed: boolean,
    e?: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (e) {
      e.preventDefault();
      if (pressed) {
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
      }
    }
    setActiveThrust(prev => ({ ...prev, [axis]: pressed }));
    onDirectionalInput?.({ [axis]: pressed });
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

  const stickVectorX = Math.max(-34, Math.min(34, stickPos.x));
  const stickVectorY = Math.max(-34, Math.min(34, stickPos.y));

  const fleetListCard = (
    <div className="space-y-1.5 overflow-y-auto vr-scroll pr-1">
      {telemetry.allShips.map(ship => {
        const shipHpPct = Math.max(0, Math.min(100, (ship.health / ship.maxHealth) * 100));
        const isTitan = ship.role === 'JUGGERNAUT' || ship.role === 'BOSS';

        return (
          <div
            key={ship.id}
            className={`p-2 vr-cut-sm border text-[10px] ${
              ship.isPlayer
                ? 'vr-panel-amber border-amber-400/70'
                : ship.isDisabled
                ? 'vr-panel-amber border-yellow-400/60 animate-pulse'
                : !ship.isAlive
                ? 'bg-black/40 border-white/5 opacity-45 line-through'
                : isTitan
                ? 'vr-panel-crimson border-red-400/45'
                : 'vr-panel border-white/10'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5 tabular-nums">
              <span
                className={`font-ui font-bold truncate max-w-[92px] ${
                  ship.isPlayer ? 'text-amber-300' : isTitan ? 'text-red-300' : 'text-cyan-300'
                }`}
              >
                {ship.name.replace(' (YOU)', '').replace(' (AI)', '')}
              </span>
              <span className="font-mono text-[9px] text-slate-300 shrink-0">
                {ship.isDisabled ? 'Revive' : !ship.isAlive ? 'Offline' : `${ship.health} HP`}
              </span>
            </div>

            <div className="w-full h-1 bg-slate-900 overflow-hidden mt-1">
              <div
                className={`h-full transition-all ${
                  ship.isDisabled ? 'bg-yellow-400' : isTitan ? 'bg-red-500' : 'bg-cyan-400'
                }`}
                style={{ width: `${shipHpPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="fixed inset-0 pointer-events-none z-30 select-none font-ui overflow-hidden text-slate-100 safe-pad flex flex-col justify-between p-2 sm:p-3">
      {telemetry.playerDamageFlash && (
        <div className="absolute inset-0 bg-red-600/20 pointer-events-none transition-opacity duration-150" />
      )}

      {/* PLATFORM EDGE & OUT-OF-BOUNDS WARNING */}
      {(telemetry.isNearPlatformEdge ||
        telemetry.isNearBoundary ||
        telemetry.isFallingOffPlatform ||
        telemetry.isOutOfBounds) && (
        <div className={`fixed ${frame.isCompactHeight ? 'top-14' : 'top-24'} inset-x-0 flex items-center justify-center pointer-events-none z-40 px-4`}>
          <div
            className={`vr-cut-md px-4 py-2 border-2 flex items-center gap-2.5 animate-pulse ${
              telemetry.isFallingOffPlatform || telemetry.isOutOfBounds
                ? 'vr-panel-crimson border-red-400 text-red-100'
                : 'vr-panel-amber border-amber-400 text-amber-100'
            }`}
          >
            <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <div>
              <div className="text-xs font-ui font-bold">
                {telemetry.isFallingOffPlatform
                  ? 'Critical: Off-Platform Void Drop'
                  : telemetry.isOutOfBounds
                  ? 'Warning: Beyond Arena Forcefield'
                  : 'Approaching Platform Rim'}
              </div>
              <div className="text-[10px] font-mono opacity-90 tabular-nums">
                {telemetry.isFallingOffPlatform
                  ? 'Emergency repulsors active'
                  : telemetry.isOutOfBounds
                  ? 'Return to combat deck'
                  : `Distance to rim: ${Math.max(0, telemetry.distanceToPlatformEdge)}m`}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOP BAR */}
      <div className="w-full flex flex-col items-center gap-1.5 z-20 shrink-0">
        <div className="w-full max-w-6xl flex items-center justify-between gap-2">
          <div className="vr-panel vr-cut-sm flex items-center gap-2 px-3 py-1.5 min-w-0">
            <ShieldAlert className={`w-4 h-4 shrink-0 ${isApex ? 'text-red-400' : 'text-emerald-400'}`} />
            <span className="text-xs font-ui font-bold text-slate-100 truncate">
              {isApex ? 'Apex Predator' : 'Swarm Hunt'}
            </span>
            <span className="hidden md:inline text-[10px] text-slate-400 font-mono shrink-0">
              · 8 Ships Combat
            </span>
          </div>

          <div className="vr-panel-amber vr-cut-sm flex items-center gap-1.5 px-3 py-1.5 shrink-0 tabular-nums">
            <Timer className="w-4 h-4 text-amber-400" />
            <span className="font-mono text-sm sm:text-base font-black text-amber-300">{timeFormatted}</span>
          </div>

          <div className="flex items-center gap-1.5 pointer-events-auto shrink-0">
            {!showDesktopFleet && (
              <button
                type="button"
                onClick={() => setShowFleetDrawer(prev => !prev)}
                className={`vr-cut-sm min-h-[38px] px-3 flex items-center gap-1.5 border text-xs font-ui font-bold cursor-pointer ${
                  showFleetDrawer
                    ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                    : 'vr-panel text-slate-200 hover:border-cyan-400'
                }`}
                title="Toggle Fleet Status Roster"
              >
                <Users className="w-4 h-4" />
                <span className="hidden sm:inline">Fleet</span>
              </button>
            )}
            <button
              type="button"
              onClick={onTogglePause}
              className="vr-panel vr-cut-sm min-w-[38px] min-h-[38px] flex items-center justify-center text-slate-200 hover:text-white hover:border-cyan-400 cursor-pointer"
              title="Pause Match"
              aria-label="Pause Match"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Master Boss / Titan Health Bar */}
        {bossShip && (
          <div className={`relative w-full max-w-[min(94vw,36rem)] vr-panel-crimson vr-cut-md ${frame.isUltraShort ? 'p-2' : 'p-3'} space-y-1.5`}>
            <span aria-hidden="true" className="pointer-events-none absolute top-0 inset-x-5 h-[1.5px] bg-gradient-to-r from-red-500 via-amber-400 to-red-500" />
            <div className="flex items-center justify-between text-xs gap-2 tabular-nums">
              <span className="font-ui font-bold text-red-300 flex items-center gap-1.5 truncate">
                <Skull className="w-3.5 h-3.5 shrink-0" />
                {bossShip.name}
              </span>
              <span className="font-mono text-[11px] text-slate-200 shrink-0">
                HP <strong className="text-red-300">{bossShip.health}</strong>/{bossShip.maxHealth}
                {' · '}
                SHD <strong className="text-cyan-300">{bossShip.shield}</strong>
              </span>
            </div>

            <div className="relative w-full h-2.5 bg-slate-950 border border-red-500/35 p-[1px] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-600 via-orange-500 to-amber-400 vr-segmented-mask transition-all duration-200"
                style={{ width: `${bossHealthPercent}%` }}
              />
              {bossShip.shield > 0 && (
                <div
                  className="absolute inset-y-0 left-0 bg-cyan-400/55 border-r-2 border-cyan-300 transition-all duration-200"
                  style={{ width: `${bossShieldPercent}%` }}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* LEFT: Fleet Telemetry */}
      {(showDesktopFleet || showFleetDrawer) && (
        <div
          className={`fixed left-2 sm:left-4 ${
            frame.isCompactHeight ? 'top-20 max-h-[42dvh]' : 'top-24 max-h-[48dvh]'
          } w-48 flex flex-col justify-start gap-1.5 pointer-events-auto z-35 vr-panel vr-cut-md p-2`}
        >
          <div className="text-[10px] font-ui font-bold text-slate-300 px-1 flex items-center justify-between">
            <span>Fleet Telemetry</span>
            {!showDesktopFleet && (
              <button
                type="button"
                onClick={() => setShowFleetDrawer(false)}
                className="text-cyan-300 hover:text-white p-1 cursor-pointer"
                aria-label="Close Fleet Panel"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {fleetListCard}
        </div>
      )}

      {/* CENTER TARGET RETICLE */}
      {telemetry.lockedTarget && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-10">
          <div className="relative w-14 h-14 sm:w-16 sm:h-16 flex flex-col items-center justify-center">
            <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-red-400" />
            <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-red-400" />
            <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-red-400" />
            <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-red-400" />
            <div className="w-1.5 h-1.5 rounded-full bg-red-400" />

            <div className="absolute -bottom-6 vr-panel-crimson vr-cut-sm px-2.5 py-0.5 text-[9.5px] font-mono whitespace-nowrap tabular-nums">
              <span className="text-red-300 font-bold">{telemetry.lockedTarget.name}</span>
              <span className="text-slate-200 ml-1.5">{telemetry.lockedTarget.distance}m</span>
            </div>
          </div>
        </div>
      )}

      {/* RIGHT: Combat Notification Feed */}
      {!frame.isUltraShort && (
        <div className="fixed right-2 sm:right-3 top-22 w-44 sm:w-56 space-y-1 pointer-events-none z-20">
          {telemetry.notifications.slice(0, frame.isCompactHeight ? 2 : 3).map(notif => (
            <div
              key={notif.id}
              className="vr-panel vr-cut-sm px-2.5 py-1 text-[9.5px] font-mono truncate"
            >
              <span className={notif.colorClass}>{notif.text}</span>
            </div>
          ))}
        </div>
      )}

      {/* BOTTOM CONTROL & TELEMETRY DECK */}
      <div className="w-full flex items-end justify-between pointer-events-none gap-2 z-30 shrink-0">
        {/* LEFT COLUMN */}
        <div className="flex flex-col items-start gap-1.5 pointer-events-auto max-w-[50vw] sm:max-w-none">
          <div
            className={`${
              compactControls ? 'w-[min(46vw,210px)] p-2' : 'w-56 md:w-64 p-2.5'
            } vr-panel vr-cut-md space-y-1 select-none`}
          >
            <div className="flex items-center justify-between text-xs gap-1 tabular-nums">
              <span className="font-ui font-bold text-amber-300 flex items-center gap-1.5 truncate">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                {telemetry.playerRole}
              </span>
              <span className="font-mono text-[10px] text-slate-200 shrink-0">
                {telemetry.playerSpeedKmh} km/h
              </span>
            </div>

            {!frame.isUltraShort && (
              <div className="flex items-center justify-between px-2 py-0.5 bg-[#030816]/85 border border-cyan-500/20 text-[9.5px] font-mono tabular-nums">
                <span className="text-cyan-300 font-bold">Alt {telemetry.playerAltitude}m</span>
                <span className="text-amber-300">Rim {Math.max(0, telemetry.distanceToPlatformEdge)}m</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-1.5 text-[9px] font-mono tabular-nums">
              <div className="flex items-center gap-1.5">
                <span className="text-cyan-300 font-bold w-8 shrink-0">SHD</span>
                <div className="flex-1 h-2 bg-slate-950 border border-cyan-500/25 p-[1px] overflow-hidden">
                  <div className="h-full bg-cyan-400 vr-segmented-mask transition-all duration-150" style={{ width: `${shieldPercent}%` }} />
                </div>
                <span className="text-slate-200 w-8 text-right">{telemetry.playerShield}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-red-300 font-bold w-8 shrink-0">HULL</span>
                <div className="flex-1 h-2 bg-slate-950 border border-red-500/25 p-[1px] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-red-600 to-amber-400 vr-segmented-mask transition-all duration-150"
                    style={{ width: `${healthPercent}%` }}
                  />
                </div>
                <span className="text-slate-200 w-8 text-right">{telemetry.playerHealth}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-amber-300 font-bold w-8 shrink-0">BST</span>
                <div className="flex-1 h-1.5 bg-slate-950 border border-amber-500/25 p-[1px] overflow-hidden">
                  <div
                    className="h-full bg-amber-400 vr-segmented-mask transition-all duration-100"
                    style={{ width: `${telemetry.playerBoostCharge}%` }}
                  />
                </div>
                <span className="text-slate-200 w-8 text-right">{telemetry.playerBoostCharge}%</span>
              </div>
            </div>
          </div>

          <div className="flex items-end gap-2">
            {/* Vector Flight Joystick */}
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
                    ? 'w-[80px] h-[80px]'
                    : 'w-[96px] h-[96px] sm:w-[110px] sm:h-[110px]'
                } rounded-full vr-panel flex items-center justify-center touch-none cursor-grab active:cursor-grabbing select-none`}
              >
                <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="43" fill="none" stroke="rgba(0,240,255,0.24)" strokeWidth="1" strokeDasharray="3 3" />
                  <circle cx="50" cy="50" r="24" fill="none" stroke="rgba(0,240,255,0.28)" strokeWidth="0.9" />
                  <line x1="50" y1="7" x2="50" y2="16" stroke="rgba(0,240,255,0.5)" strokeWidth="1.2" />
                  <line x1="50" y1="84" x2="50" y2="93" stroke="rgba(0,240,255,0.4)" strokeWidth="1.1" />
                  <line x1="7" y1="50" x2="16" y2="50" stroke="rgba(0,240,255,0.4)" strokeWidth="1.1" />
                  <line x1="84" y1="50" x2="93" y2="50" stroke="rgba(0,240,255,0.4)" strokeWidth="1.1" />
                  {(stickVectorX !== 0 || stickVectorY !== 0) && (
                    <line
                      x1="50"
                      y1="50"
                      x2={50 + stickVectorX * 0.9}
                      y2={50 + stickVectorY * 0.9}
                      stroke="#00f0ff"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  )}
                </svg>

                <div
                  className={`absolute ${
                    frame.isUltraShort || frame.isUltraNarrow ? 'w-7 h-7' : 'w-9 h-9 sm:w-10 sm:h-10'
                  } rounded-full border-2 border-cyan-200 flex items-center justify-center pointer-events-none will-change-transform ${
                    touchActive
                      ? 'bg-gradient-to-b from-cyan-300 to-sky-500 scale-95'
                      : 'bg-gradient-to-b from-cyan-400/85 to-sky-700/90'
                  }`}
                  style={{
                    transform: `translate3d(${stickPos.x}px, ${stickPos.y}px, 0)`,
                  }}
                >
                  <div className="w-2 h-2 rounded-full bg-white" />
                </div>
              </div>
              {!frame.isUltraShort && (
                <span className="text-[9px] font-mono text-cyan-300/85 mt-1">Flight Stick</span>
              )}
            </div>

            {/* 6-Axis Thrust Matrix */}
            <div className="vr-panel vr-cut-sm flex flex-col items-center gap-1 p-1.5 pointer-events-auto shrink-0">
              {!frame.isUltraShort && <span className="text-[9px] font-ui font-bold text-cyan-300">6-Axis</span>}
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
                    onPointerDown={e => handleThrustSet(axis, true, e)}
                    onPointerUp={e => handleThrustSet(axis, false, e)}
                    onPointerCancel={e => handleThrustSet(axis, false, e)}
                    onLostPointerCapture={() => handleThrustSet(axis, false)}
                    className={`${
                      frame.isUltraNarrow || frame.isUltraShort
                        ? 'min-w-[34px] h-[30px] text-[9px]'
                        : 'min-w-[42px] sm:min-w-[46px] h-[34px] text-[10px]'
                    } vr-cut-sm border font-mono font-bold touch-none select-none cursor-pointer transition-colors ${
                      activeThrust[axis]
                        ? 'border-white bg-cyan-400 text-[#020611]'
                        : 'border-cyan-400/40 bg-slate-900/90 text-cyan-100 hover:border-cyan-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex flex-col items-end gap-1.5 sm:gap-2 pointer-events-auto max-w-[48vw] sm:max-w-none shrink-0">
          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
            {(Object.values(telemetry.playerAbilities) as CombatAbility[]).map(ability => {
              const isReady = ability.currentCooldown <= 0;
              const cdPct = ability.cooldownSeconds ? Math.max(0, (ability.currentCooldown / ability.cooldownSeconds) * 100) : 0;

              return (
                <button
                  key={ability.id}
                  type="button"
                  onClick={() => onTriggerAbility(ability.id)}
                  disabled={!isReady}
                  className={`relative group ${
                    frame.isUltraNarrow || frame.isUltraShort
                      ? 'p-1.5 min-w-[46px] h-[46px]'
                      : 'p-2 min-w-[58px] sm:min-w-[72px] h-[54px]'
                  } vr-cut-sm border flex flex-col items-center justify-center transition-colors active:scale-95 cursor-pointer overflow-hidden ${
                    isReady
                      ? 'vr-panel-amber border-amber-400/75 hover:border-amber-300'
                      : 'bg-black/45 border-white/10 opacity-50 cursor-not-allowed'
                  }`}
                >
                  {!isReady && (
                    <div
                      className="absolute inset-x-0 bottom-0 bg-red-950/75 transition-all pointer-events-none"
                      style={{ height: `${cdPct}%` }}
                    />
                  )}
                  <Zap className={`w-3.5 h-3.5 mb-0.5 relative z-10 ${isReady ? 'text-amber-300' : 'text-slate-500'}`} />
                  <span className="text-[9px] font-ui font-bold text-slate-100 relative z-10 truncate max-w-[56px]">
                    {ability.name.split(' ')[0]}
                  </span>
                  <span className="text-[8px] font-mono text-amber-300 relative z-10 tabular-nums">
                    {isReady ? ability.keyLabel : `${Math.ceil(ability.currentCooldown)}s`}
                  </span>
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
                  ? 'p-2 min-w-[56px] min-h-[50px]'
                  : 'p-2.5 sm:p-3 min-w-[68px] sm:min-w-[82px] min-h-[58px]'
              } vr-cut-md border flex flex-col items-center justify-center active:scale-95 touch-none select-none cursor-pointer ${
                isBoostActive
                  ? 'bg-amber-400 text-[#020611] border-white'
                  : 'vr-panel-amber border-amber-400/70 text-amber-200 hover:border-amber-300'
              }`}
            >
              <Flame className="w-4 h-4 mb-0.5" />
              <span className="text-[9.5px] font-ui font-bold">Boost</span>
              <span className="text-[8px] font-mono opacity-80">Shift</span>
            </button>

            <button
              type="button"
              onPointerDown={handleFireStart}
              onPointerUp={handleFireEnd}
              onPointerCancel={handleFireEnd}
              onLostPointerCapture={() => handleFireEnd()}
              className={`${
                frame.isUltraNarrow || frame.isUltraShort
                  ? 'p-2.5 min-w-[64px] min-h-[52px]'
                  : 'p-3 sm:p-3.5 min-w-[76px] sm:min-w-[94px] min-h-[62px]'
              } vr-cut-md border-2 flex flex-col items-center justify-center active:scale-95 touch-none select-none cursor-pointer ${
                isFiringActive
                  ? 'vr-trigger-crimson text-white border-white'
                  : 'vr-panel-crimson border-red-400 text-red-100 hover:border-red-300'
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
