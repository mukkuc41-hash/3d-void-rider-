import React, { useRef, useState, useMemo } from 'react';
import {
  Compass,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  RotateCcw,
  GitBranch,
} from 'lucide-react';
import { MinimapTelemetry } from '../types';
import { sound } from '../game/audio';

interface InteractiveMinimapProps {
  telemetry?: MinimapTelemetry | null;
  onToggleMode?: () => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onResetZoom?: () => void;
  onToggleExpand?: () => void;
  compact?: boolean;
  className?: string;
}

export const InteractiveMinimap: React.FC<InteractiveMinimapProps> = ({
  telemetry,
  onToggleMode,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onToggleExpand,
  compact = false,
  className = '',
}) => {
  const [internalExpanded, setInternalExpanded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  if (!telemetry || telemetry.trackPoints.length === 0) {
    return null;
  }

  const {
    mode,
    zoom,
    isExpanded: propExpanded,
    playerPos,
    playerHeading,
    trackPoints,
    branches,
    checkpoints,
    finishLine,
    markers,
    activeJunctionName,
    activeRouteDirection,
    sectorName,
    bounds,
  } = telemetry;

  const isExpanded = propExpanded ?? internalExpanded;

  const handleToggleExpand = () => {
    sound.playMenuClick();
    if (onToggleExpand) {
      onToggleExpand();
    } else {
      setInternalExpanded(prev => !prev);
    }
  };

  const svgSize = isExpanded ? 540 : 220;
  const halfSize = svgSize / 2;

  const rangeX = Math.max(10, bounds.maxX - bounds.minX);
  const rangeZ = Math.max(10, bounds.maxZ - bounds.minZ);
  const maxRange = Math.max(rangeX, rangeZ);
  const baseScale = (svgSize * 0.82) / maxRange;
  const currentScale = baseScale * zoom;

  const mapRotationDeg = mode === 'PLAYER_FACING' ? (-playerHeading * 180) / Math.PI + 180 : 0;

  const worldToSvg = (wx: number, wz: number) => {
    if (mode === 'PLAYER_FACING') {
      const dx = (wx - playerPos.x) * currentScale;
      const dz = (wz - playerPos.z) * currentScale;
      return { x: halfSize + dx, y: halfSize + dz };
    }
    const centerX = (bounds.minX + bounds.maxX) / 2;
    const centerZ = (bounds.minZ + bounds.maxZ) / 2;
    const dx = (wx - centerX) * currentScale;
    const dz = (wz - centerZ) * currentScale;
    return { x: halfSize + dx, y: halfSize + dz };
  };

  const trackPathData = useMemo(() => {
    if (trackPoints.length === 0) return '';
    return (
      trackPoints.reduce((acc, pt, idx) => {
        const p = worldToSvg(pt.x, pt.z);
        return idx === 0 ? `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}` : `${acc} L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      }, '') + ' Z'
    );
  }, [trackPoints, currentScale, mode, playerPos.x, playerPos.z, zoom]);

  const playerSvg = worldToSvg(playerPos.x, playerPos.z);
  const finishSvg = worldToSvg(finishLine.x, finishLine.z);

  return (
    <div
      ref={containerRef}
      className={`relative select-none ${className} ${
        isExpanded
          ? 'fixed inset-3 sm:inset-10 z-50 flex flex-col items-center justify-center vr-bevel-frame vr-cut-lg animate-fadeIn'
          : `${compact ? 'w-[74px] sm:w-[92px]' : 'w-[86px] sm:w-[116px] md:w-36'} flex flex-col items-end`
      }`}
    >
      <div
        className={
          isExpanded
            ? 'vr-bevel-inner vr-cut-lg w-full h-full flex flex-col items-center justify-center p-4 sm:p-6 relative'
            : 'w-full flex flex-col items-end'
        }
      >
        {isExpanded && (
          <div className="w-full flex items-center justify-between gap-3 pb-3 mb-4 border-b border-cyan-500/20 text-white">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 vr-panel vr-cut-sm flex items-center justify-center text-cyan-300 shrink-0">
                <Compass className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-ui font-bold uppercase tracking-wider text-white truncate">
                    Tactical Track Radar
                  </h3>
                  <span className="text-xs font-mono text-cyan-300 shrink-0">· {sectorName}</span>
                </div>
                <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {mode === 'PLAYER_FACING' ? 'Player-Facing' : 'North-Up'} · Zoom {zoom.toFixed(2)}x
                </p>
              </div>
            </div>
            <button
              onClick={handleToggleExpand}
              className="vr-panel vr-cut-sm min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-300 hover:text-white hover:border-cyan-400 transition-colors cursor-pointer"
              aria-label="Collapse Radar"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Main Radar Card */}
        <div
          className={`relative vr-panel vr-cut-md overflow-hidden flex flex-col items-center justify-center ${
            isExpanded
              ? 'w-[min(80vw,64dvh,480px)] h-[min(80vw,64dvh,480px)]'
              : compact
              ? 'w-[74px] h-[74px] sm:w-[92px] sm:h-[92px]'
              : 'w-[86px] h-[86px] sm:w-[116px] sm:h-[116px] md:w-36 md:h-36'
          }`}
        >
          {/* Radar Circular Grid */}
          <div className="absolute inset-0 pointer-events-none opacity-30 flex items-center justify-center">
            <div className="w-[86%] h-[86%] rounded-full border border-cyan-400/70 border-dashed" />
            <div className="w-[56%] h-[56%] rounded-full border border-cyan-400/60" />
            <div className="w-[26%] h-[26%] rounded-full border border-cyan-400/40" />
            <div className="absolute w-full h-px bg-cyan-400/35" />
            <div className="absolute h-full w-px bg-cyan-400/35" />
          </div>

          <svg
            viewBox={`0 0 ${svgSize} ${svgSize}`}
            className="w-full h-full p-2 transition-transform duration-75"
            style={{
              transform: `rotate(${mapRotationDeg}deg)`,
              transformOrigin: `${playerSvg.x}px ${playerSvg.y}px`,
            }}
          >
            <defs>
              <filter id="trackGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="targetGlow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <path
              d={trackPathData}
              fill="none"
              stroke="#00f0ff"
              strokeWidth={isExpanded ? 4.5 : 3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#trackGlow)"
              className="opacity-90"
            />

            <path
              d={trackPathData}
              fill="none"
              stroke="#ffffff"
              strokeWidth="0.8"
              strokeDasharray="4,6"
              className="opacity-40"
            />

            {branches.map(b => {
              if (b.points.length < 2) return null;
              const branchPath = b.points.reduce((acc, pt, idx) => {
                const p = worldToSvg(pt.x, pt.z);
                return idx === 0 ? `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}` : `${acc} L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
              }, '');

              return (
                <path
                  key={b.id}
                  d={branchPath}
                  fill="none"
                  stroke={b.isSelected ? '#10b981' : '#d946ef'}
                  strokeWidth={b.isSelected ? 3.8 : 2.4}
                  strokeDasharray={b.direction === 'SHORTCUT' ? '3,3' : undefined}
                  className={b.isSelected ? 'opacity-100' : 'opacity-70'}
                />
              );
            })}

            {checkpoints.map(cp => {
              const p = worldToSvg(cp.x, cp.z);
              return (
                <g key={cp.id} transform={`translate(${p.x}, ${p.y})`}>
                  <circle r={isExpanded ? 3.5 : 2.4} fill="#00f0ff" className="opacity-80" />
                  {isExpanded && (
                    <text y={-5} textAnchor="middle" fill="#00f0ff" fontSize="7" fontFamily="monospace" fontWeight="bold">
                      {cp.id}
                    </text>
                  )}
                </g>
              );
            })}

            <g transform={`translate(${finishSvg.x}, ${finishSvg.y})`}>
              <circle r={isExpanded ? 5 : 3.6} fill="#fbbf24" stroke="#ffffff" strokeWidth="1" />
            </g>

            {markers.map(m => {
              if (m.type === 'PLAYER') return null;
              const p = worldToSvg(m.x, m.z);
              const headingDeg = m.heading ? (m.heading * 180) / Math.PI : 0;

              return (
                <g key={m.id} transform={`translate(${p.x}, ${p.y})`} className="transition-all duration-75">
                  {m.isLockedTarget && (
                    <g filter="url(#targetGlow)">
                      <circle r="9" fill="none" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="3,2" />
                      <line x1="-12" y1="0" x2="-6" y2="0" stroke="#ef4444" strokeWidth="1.5" />
                      <line x1="6" y1="0" x2="12" y2="0" stroke="#ef4444" strokeWidth="1.5" />
                      <line x1="0" y1="-12" x2="0" y2="-6" stroke="#ef4444" strokeWidth="1.5" />
                      <line x1="0" y1="6" x2="0" y2="12" stroke="#ef4444" strokeWidth="1.5" />
                    </g>
                  )}

                  <g transform={`rotate(${headingDeg})`}>
                    <polygon points="0,-4.5 3.5,3.5 -3.5,3.5" fill={m.color} stroke="#ffffff" strokeWidth="0.8" />
                  </g>

                  {isExpanded && (
                    <text y={9} textAnchor="middle" fill={m.color} fontSize="7" fontFamily="monospace" fontWeight="bold">
                      {m.label?.slice(0, 5)}
                    </text>
                  )}
                </g>
              );
            })}

            <g transform={`translate(${playerSvg.x}, ${playerSvg.y})`} className="transition-all duration-75">
              <circle r={isExpanded ? 10 : 7.5} fill="none" stroke="#00f0ff" strokeWidth="1" className="opacity-55" />
              <g transform={mode === 'NORTH_UP' ? `rotate(${(playerHeading * 180) / Math.PI})` : undefined}>
                <polygon
                  points="0,-6.5 5,5 0,2 -5,5"
                  fill="#ffffff"
                  stroke="#00f0ff"
                  strokeWidth="1.6"
                />
              </g>
            </g>
          </svg>

          {activeJunctionName && (
            <div className="absolute top-1 left-1 right-1 flex items-center justify-between px-1.5 py-0.5 vr-cut-sm bg-[#030b1a]/90 border border-cyan-400/50 text-[8.5px] font-mono font-bold text-cyan-200">
              <div className="flex items-center gap-1 min-w-0">
                <GitBranch className="w-3 h-3 text-cyan-400 shrink-0" />
                <span className="truncate">{activeJunctionName}</span>
              </div>
              {activeRouteDirection && (
                <span className="text-amber-300 shrink-0 ml-1">{activeRouteDirection}</span>
              )}
            </div>
          )}

          <div className="absolute bottom-1 inset-x-0 flex items-center justify-between px-2 text-[8px] font-mono font-bold text-cyan-300/85 pointer-events-none tabular-nums">
            <span>{mode === 'PLAYER_FACING' ? 'FACE' : 'NTH'}</span>
            <span>{zoom.toFixed(1)}x</span>
          </div>
        </div>

        {/* Radar Controls */}
        <div className="flex items-center gap-1 mt-1 z-10">
          <button
            onClick={() => {
              sound.playMenuClick();
              onZoomIn?.();
            }}
            className="vr-panel vr-cut-sm min-w-[28px] min-h-[28px] sm:min-w-[32px] sm:min-h-[32px] flex items-center justify-center text-slate-300 hover:text-white hover:border-cyan-400 cursor-pointer"
            title="Zoom In"
            aria-label="Minimap Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              sound.playMenuClick();
              onZoomOut?.();
            }}
            className="vr-panel vr-cut-sm min-w-[28px] min-h-[28px] sm:min-w-[32px] sm:min-h-[32px] flex items-center justify-center text-slate-300 hover:text-white hover:border-cyan-400 cursor-pointer"
            title="Zoom Out"
            aria-label="Minimap Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              sound.playMenuClick();
              onResetZoom?.();
            }}
            className="hidden sm:flex vr-panel vr-cut-sm min-w-[32px] min-h-[32px] items-center justify-center text-slate-300 hover:text-white hover:border-cyan-400 cursor-pointer"
            title="Reset Zoom"
            aria-label="Minimap Reset Zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              sound.playMenuClick();
              onToggleMode?.();
            }}
            className="vr-panel vr-cut-sm min-h-[28px] sm:min-h-[32px] px-2 text-[9px] font-mono font-bold text-cyan-300 hover:text-white hover:border-cyan-400 cursor-pointer whitespace-nowrap"
            title="Toggle Orientation Mode"
          >
            {mode === 'PLAYER_FACING' ? 'FACE' : 'NTH'}
          </button>

          <button
            onClick={handleToggleExpand}
            className="vr-panel vr-cut-sm min-w-[28px] min-h-[28px] sm:min-w-[32px] sm:min-h-[32px] flex items-center justify-center text-slate-300 hover:text-white hover:border-cyan-400 cursor-pointer"
            title={isExpanded ? 'Collapse Map' : 'Expand Map'}
            aria-label={isExpanded ? 'Collapse Minimap' : 'Expand Minimap'}
          >
            {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>

        {isExpanded && (
          <div className="mt-4 p-3 vr-panel vr-cut-sm text-xs font-mono w-full max-w-xl flex flex-wrap items-center justify-around gap-3 text-slate-300">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-white border border-cyan-400" />
              <span>Player</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-pink-500" />
              <span>Rivals</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-rose-500 rounded-full" />
              <span>Locked Target</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-emerald-400" />
              <span>Active Branch</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-amber-400 rounded-full" />
              <span>Finish Gate</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
