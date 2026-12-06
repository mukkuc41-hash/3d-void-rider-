import React from 'react';
import { CameraMode, ShipDamageZones } from '../types';

interface CockpitOverlayProps {
  cameraMode: CameraMode;
  speed: number;
  boost: number;
  hullHealth: number;
  coreTemperature: number;
  steerInput: number; // -1 to 1 (or stick px offset)
  throttleInput: number; // 0 to 1
  isBoosting: boolean;
  damageZones?: ShipDamageZones;
}

export const CockpitOverlay: React.FC<CockpitOverlayProps> = ({
  cameraMode,
  speed,
  boost,
  hullHealth,
  coreTemperature,
  steerInput,
  throttleInput,
  isBoosting,
}) => {
  if (cameraMode !== 'COCKPIT') return null;

  const normSteer = Math.max(-1, Math.min(1, Math.abs(steerInput) > 1.2 ? steerInput / 40 : steerInput));
  const gForce = (1.0 + (speed / 300) * (isBoosting ? 2.8 : 1.2) + Math.abs(normSteer) * 1.4).toFixed(1);
  const pitchAngle = throttleInput * 6 - 3;
  const rollAngle = normSteer * -18;
  const isHullCritical = hullHealth < 30;
  const isRedline = speed > 360 || isBoosting;
  const tempRatio = Math.max(0, Math.min(1, (coreTemperature - 200) / 800));
  const tempDashOffset = 138 * (1 - tempRatio);
  const mach = (Math.abs(speed) / 340).toFixed(2);

  return (
    <div className="absolute inset-0 z-15 pointer-events-none select-none overflow-hidden">
      {/* Critical Hull Damage Perimeter Vignette */}
      {isHullCritical && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 50% 50%, transparent 52%, rgba(239, 68, 68, 0.28) 100%)',
          }}
        />
      )}

      {/* Angled Heavy Carbon Canopy Struts */}
      <div className="absolute inset-0 flex justify-between">
        <div
          className="w-16 sm:w-28 lg:w-32 h-full bg-gradient-to-r from-[#02050d] via-[#050c1d]/75 to-transparent border-r-2 border-cyan-400/35 relative shadow-[4px_0_24px_rgba(0,0,0,0.85)]"
          style={{ transform: 'skewX(-7deg)' }}
        >
          <div className="hidden sm:flex absolute top-1/4 left-3 flex-col gap-1 font-mono text-[9px] text-cyan-300/85 tabular-nums">
            <span className="text-cyan-400 font-bold">CANOPY SEAL</span>
            <span>PRESS 1.01 ATM</span>
            <span>O2 99.4%</span>
            <span className="text-rose-400 font-bold">MACH {mach}</span>
          </div>
        </div>

        <div
          className="w-16 sm:w-28 lg:w-32 h-full bg-gradient-to-l from-[#02050d] via-[#050c1d]/75 to-transparent border-l-2 border-cyan-400/35 relative shadow-[-4px_0_24px_rgba(0,0,0,0.85)]"
          style={{ transform: 'skewX(7deg)' }}
        >
          <div className="hidden sm:flex absolute top-1/4 right-3 text-right flex-col gap-1 font-mono text-[9px] text-cyan-300/85 tabular-nums">
            <span className="text-amber-300 font-bold">NAV LOCK</span>
            <span>MAG VECTOR</span>
            <span>SCANNER 360°</span>
            <span className={isRedline ? 'text-amber-300 font-bold' : 'text-emerald-300'}>
              {isRedline ? 'AFTERBURN' : 'CRUISE'}
            </span>
          </div>
        </div>
      </div>

      {/* Left Fighter HUD Speed Tape & Right Boost/Energy Tape */}
      <div className="hidden md:flex absolute inset-y-0 left-28 lg:left-36 items-center pointer-events-none opacity-65">
        <div className="flex flex-col items-end gap-1.5 border-r-2 border-cyan-400/60 pr-2 py-3 font-mono text-[9px] text-cyan-300 tabular-nums">
          <span>{Math.max(0, Math.round(speed + 80))}</span>
          <span className="w-2 h-px bg-cyan-400/60" />
          <span className="text-white font-black text-[11px] bg-cyan-400/20 border border-cyan-400/60 px-1.5 py-0.5">
            {Math.round(speed)}
          </span>
          <span className="w-2 h-px bg-cyan-400/60" />
          <span>{Math.max(0, Math.round(speed - 80))}</span>
        </div>
      </div>

      <div className="hidden md:flex absolute inset-y-0 right-28 lg:right-36 items-center pointer-events-none opacity-65">
        <div className="flex flex-col items-start gap-1.5 border-l-2 border-amber-400/60 pl-2 py-3 font-mono text-[9px] text-amber-300 tabular-nums">
          <span>BST</span>
          <span className="w-2 h-px bg-amber-400/60" />
          <span className="text-white font-black text-[11px] bg-amber-400/20 border border-amber-400/60 px-1.5 py-0.5">
            {Math.round(boost)}%
          </span>
          <span className="w-2 h-px bg-amber-400/60" />
          <span className={hullHealth < 35 ? 'text-rose-400 font-bold' : 'text-emerald-300'}>
            HULL {Math.round(hullHealth)}%
          </span>
        </div>
      </div>

      {/* Central Holographic Combat Pitch Ladder & Gunsight */}
      <div className="hidden md:flex absolute inset-0 items-center justify-center opacity-60">
        <svg className="w-64 h-64 text-cyan-300" viewBox="0 0 220 220" fill="none">
          <path d="M 38 72 L 24 72 L 24 148 L 38 148" stroke="#00f0ff" strokeWidth="1.5" opacity="0.75" />
          <path d="M 182 72 L 196 72 L 196 148 L 182 148" stroke="#00f0ff" strokeWidth="1.5" opacity="0.75" />
          <circle cx="110" cy="110" r="68" stroke="rgba(0,240,255,0.22)" strokeWidth="0.9" strokeDasharray="4 8" />
          <g style={{ transform: `rotate(${rollAngle}deg) translateY(${pitchAngle}px)`, transformOrigin: '110px 110px' }}>
            <line x1="68" y1="84" x2="94" y2="84" stroke="currentColor" strokeWidth="1.3" />
            <line x1="126" y1="84" x2="152" y2="84" stroke="currentColor" strokeWidth="1.3" />
            <text x="58" y="87" fill="#00f0ff" fontSize="6" fontFamily="monospace">+10</text>
            <line x1="56" y1="110" x2="90" y2="110" stroke="#00f0ff" strokeWidth="1.9" />
            <line x1="130" y1="110" x2="164" y2="110" stroke="#00f0ff" strokeWidth="1.9" />
            <line x1="68" y1="136" x2="94" y2="136" stroke="rgba(244,63,94,0.85)" strokeWidth="1.3" strokeDasharray="3 3" />
            <line x1="126" y1="136" x2="152" y2="136" stroke="rgba(244,63,94,0.85)" strokeWidth="1.3" strokeDasharray="3 3" />
            <text x="58" y="139" fill="#fb7185" fontSize="6" fontFamily="monospace">-10</text>
          </g>
          <path d="M 102 110 L 110 102 L 118 110" stroke="#f59e0b" strokeWidth="2" />
          <circle cx="110" cy="110" r="2" fill="#f43f5e" />
        </svg>
      </div>

      {/* Canopy Glass Fracture Overlay at Critical Hull */}
      {isHullCritical && (
        <div
          className="absolute inset-0 opacity-55 mix-blend-screen pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle at 45% 40%, transparent 60px, rgba(255,255,255,0.75) 61px, transparent 63px)`,
          }}
        >
          <div className="absolute top-1/3 left-1/4 w-52 h-px bg-white/80 rotate-45" />
          <div className="absolute top-1/3 left-1/4 w-40 h-px bg-rose-300/75 -rotate-12" />
          <div className="absolute top-2/5 right-1/3 w-64 h-[1.5px] bg-rose-500/85 rotate-135 animate-pulse" />
        </div>
      )}

      {/* Lower Armored Cockpit Avionics Deck */}
      <div className="absolute bottom-0 inset-x-0 h-28 sm:h-36 bg-gradient-to-t from-[#02050d] via-[#040a18]/92 to-transparent border-t-2 border-cyan-400/35 flex items-end justify-center gap-6 sm:gap-14 px-6 pb-2.5">
        {/* Attitude Gyro */}
        <div className="hidden sm:flex flex-col items-center">
          <div className="w-20 h-20 rounded-full border-2 border-cyan-400/60 bg-[#02050d]/95 backdrop-blur-md relative overflow-hidden flex items-center justify-center shadow-[0_0_22px_rgba(0,240,255,0.28)]">
            <div
              className="absolute inset-0 flex items-center justify-center transition-transform duration-75"
              style={{ transform: `rotate(${rollAngle}deg) translateY(${pitchAngle}px)` }}
            >
              <div className="w-full h-[2px] bg-cyan-400 shadow-[0_0_8px_#00f0ff]" />
              <div className="absolute -top-3 w-8 h-px bg-cyan-300/70" />
              <div className="absolute top-3 w-8 h-px bg-rose-400/70" />
            </div>
            <div className="absolute w-3.5 h-3.5 border-t-2 border-amber-400 -translate-y-1" />
            <div className="absolute w-1.5 h-1.5 bg-amber-400 rounded-full" />
            <span className="absolute bottom-1 text-[8px] font-mono text-cyan-300 font-bold">HORIZON</span>
          </div>
          <span className="text-[9px] font-mono text-slate-400 mt-1">Attitude Gyro</span>
        </div>

        {/* Center Flight Yoke & G-Load */}
        <div className="flex flex-col items-center mb-1">
          <div className="w-32 h-8 border-t-2 border-cyan-400/50 bg-[#040a18]/95 vr-cut-sm flex items-center justify-center relative shadow-[0_0_16px_rgba(0,240,255,0.2)]">
            <div
              className="w-16 h-3 vr-cut-sm bg-gradient-to-r from-cyan-400 via-white to-rose-400 shadow-[0_0_14px_rgba(0,240,255,0.65)] transition-transform duration-75"
              style={{
                transform: `translateX(${normSteer * 16}px) rotate(${normSteer * 10}deg)`,
              }}
            />
          </div>

          <div className="flex items-center gap-2.5 mt-1 px-3 py-1 vr-panel vr-cut-sm text-xs font-mono tabular-nums">
            <span className="text-[10px] text-slate-400">G-Load</span>
            <span className={`font-black ${Number(gForce) > 4.0 ? 'text-rose-400 animate-pulse' : 'text-cyan-300'}`}>
              {gForce} G
            </span>
          </div>
        </div>

        {/* Curved Reactor Core Arc */}
        <div className="hidden sm:flex flex-col items-center">
          <div className="w-20 h-20 rounded-full border-2 border-amber-400/50 bg-[#02050d]/95 backdrop-blur-md relative flex flex-col items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.2)]">
            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 56 56">
              <circle cx="28" cy="28" r="22" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
              <circle
                cx="28"
                cy="28"
                r="22"
                fill="none"
                stroke={coreTemperature > 850 ? '#ef4444' : '#f59e0b'}
                strokeWidth="4"
                strokeDasharray="138"
                strokeDashoffset={tempDashOffset}
                strokeLinecap="round"
              />
            </svg>
            <span className="text-[8px] font-mono text-slate-400">CORE</span>
            <span className={`text-xs font-mono font-black tabular-nums ${coreTemperature > 850 ? 'text-rose-400 animate-pulse' : 'text-amber-300'}`}>
              {Math.round(coreTemperature)}°C
            </span>
          </div>
          <span className="text-[9px] font-mono text-slate-400 mt-1">Reactor Thermal</span>
        </div>
      </div>
    </div>
  );
};
