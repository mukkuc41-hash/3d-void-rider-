import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  GitBranch,
  Zap,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Lock,
} from 'lucide-react';
import { ActiveJunctionTelemetry, BranchRouteDirection, BranchRouteConfig } from '../game/junctionSystem';
import { sound } from '../game/audio';
import { useViewportFrame } from '../hooks/useViewportFrame';

interface JunctionHUDProps {
  telemetry: ActiveJunctionTelemetry | null;
  onSelectRoute?: (direction: BranchRouteDirection) => void;
  onCommitRoute?: () => void;
}

export const JunctionHUD: React.FC<JunctionHUDProps> = ({
  telemetry,
  onSelectRoute,
  onCommitRoute,
}) => {
  const frame = useViewportFrame();
  if (!telemetry || telemetry.status === 'PASSED') return null;

  const isApproaching = telemetry.status === 'APPROACHING' || telemetry.isApproaching;
  const isFinalCollapseFork = telemetry.junctionId === 'final_collapse_tower_access';
  const selectedRoute = telemetry.availableRoutes.find(r => r.id === telemetry.selectedRouteId);

  if (telemetry.playerInBranch) {
    const currentRoute = selectedRoute || telemetry.availableRoutes[0];
    const progressPct = Math.round((telemetry.branchProgress || telemetry.progressInRoute || 0) * 100);

    return (
      <div
        id="junction-branch-progress"
        className="fixed top-28 sm:top-32 left-1/2 -translate-x-1/2 z-40 pointer-events-none select-none flex flex-col items-center max-w-sm w-full px-4"
      >
        <div className="w-full vr-panel vr-cut-md px-4 py-2.5 flex items-center gap-3">
          <GitBranch className="w-4 h-4 text-cyan-400 shrink-0" />
          <div className="flex flex-col flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
              <span className="text-cyan-300 font-bold truncate">Branch Route</span>
              <span className="text-slate-200 font-semibold truncate">{currentRoute?.name || 'Alternate Path'}</span>
            </div>
            <div className="w-full h-1.5 bg-slate-900 overflow-hidden mt-1.5">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-sky-400 to-amber-400 transition-all duration-75"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
          <span className="text-sm font-mono font-bold text-white tabular-nums">{progressPct}%</span>
        </div>
      </div>
    );
  }

  const getDirectionIcon = (dir: BranchRouteDirection) => {
    switch (dir) {
      case 'LEFT':
        return <ArrowLeft className="w-5 h-5" />;
      case 'RIGHT':
        return <ArrowRight className="w-5 h-5" />;
      case 'SHORTCUT':
        return <Sparkles className="w-5 h-5" />;
      case 'CENTER':
      default:
        return <ArrowUp className="w-5 h-5" />;
    }
  };

  const getDirectionKeyPrompt = (dir: BranchRouteDirection) => {
    switch (dir) {
      case 'LEFT':
        return 'A / Left';
      case 'RIGHT':
      case 'SHORTCUT':
        return 'D / Right';
      case 'CENTER':
      default:
        return 'W / Up';
    }
  };

  const getRiskBadge = (risk: string) => {
    switch (risk) {
      case 'LOW':
        return { label: 'Low Risk', color: 'text-emerald-300' };
      case 'HIGH':
        return { label: 'High Risk', color: 'text-rose-300' };
      case 'MEDIUM':
      default:
        return { label: 'Medium Risk', color: 'text-amber-300' };
    }
  };

  const getRouteTheme = (dir: BranchRouteDirection, isShortcut: boolean) => {
    if (isShortcut || dir === 'SHORTCUT') {
      return {
        border: 'border-amber-400',
        activeBg: 'bg-amber-950/90',
        text: 'text-amber-300',
      };
    }
    if (dir === 'LEFT') {
      return {
        border: 'border-cyan-400',
        activeBg: 'bg-cyan-950/90',
        text: 'text-cyan-300',
      };
    }
    if (dir === 'RIGHT') {
      return {
        border: 'border-fuchsia-400',
        activeBg: 'bg-fuchsia-950/90',
        text: 'text-fuchsia-300',
      };
    }
    return {
      border: 'border-sky-400',
      activeBg: 'bg-sky-950/90',
      text: 'text-sky-300',
    };
  };

  const handleSelect = (dir: BranchRouteDirection, e?: React.SyntheticEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    sound.playRouteSelected();
    onSelectRoute?.(dir);
  };

  const handleCommit = (e?: React.SyntheticEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    sound.playMenuClick();
    onCommitRoute?.();
  };

  const distanceM = Math.round(telemetry.distanceToJunction ?? telemetry.distanceToJunctionMeters ?? 0);

  const isLeftSelected =
    telemetry.selectedRouteDirection === 'LEFT' || selectedRoute?.direction === 'LEFT';
  const isCenterSelected =
    telemetry.selectedRouteDirection === 'CENTER' ||
    selectedRoute?.direction === 'CENTER' ||
    (!telemetry.selectedRouteDirection && !selectedRoute);
  const isRightSelected =
    (!isFinalCollapseFork && (telemetry.selectedRouteDirection === 'SHORTCUT' || selectedRoute?.direction === 'SHORTCUT')) ||
    telemetry.selectedRouteDirection === 'RIGHT' ||
    selectedRoute?.direction === 'RIGHT';
  const isShortcutSelected =
    telemetry.selectedRouteDirection === 'SHORTCUT' ||
    selectedRoute?.direction === 'SHORTCUT' ||
    selectedRoute?.id === 'bh10_haven_route' ||
    selectedRoute?.id === 'bh10_haven04_route';

  const verticalAnchorClass = frame.isCompactHeight
    ? 'top-14 sm:top-16'
    : frame.isNarrow
    ? 'bottom-52'
    : 'bottom-44 sm:bottom-36';

  return (
    <div
      id="junction-switching-hud"
      className={`fixed inset-x-0 ${verticalAnchorClass} z-40 flex flex-col items-center select-none px-2 sm:px-4 pointer-events-none max-h-[55dvh] overflow-y-auto vr-scroll`}
    >
      {/* Top Junction Alert Banner */}
      <div className="flex flex-col items-center mb-1.5 pointer-events-auto">
        <div className={`vr-bevel-frame vr-cut-md`}>
          <div className={`vr-bevel-inner vr-cut-md ${frame.isCompactHeight || frame.isUltraNarrow ? 'px-3 py-1.5' : 'px-5 py-2'} flex items-center gap-2.5`}>
            <GitBranch className="w-4 h-4 text-cyan-400 shrink-0" />
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-ui font-bold text-white">
              <span className="text-cyan-300">
                {isFinalCollapseFork ? 'Junction Approach' : isApproaching ? 'Approaching Junction' : 'Junction Active'}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="font-mono tabular-nums text-cyan-200">{distanceM}m</span>
            </div>
          </div>
        </div>
      </div>

      {/* Route Selection Feedback Banner */}
      {(telemetry.selectedRouteDirection || telemetry.statusMessage) && (
        <div id="junction-route-feedback-banner" className="mb-2">
          <div className="vr-panel vr-cut-sm px-4 py-1.5 flex items-center gap-2 border-cyan-400/70">
            <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="text-xs font-mono font-bold text-white">
              {isFinalCollapseFork ? (
                telemetry.selectedRouteDirection === 'LEFT'
                  ? 'Route Selected: Orbital Launcher'
                  : telemetry.selectedRouteDirection === 'RIGHT'
                  ? 'Route Selected: Emergency Escape'
                  : telemetry.selectedRouteDirection === 'CENTER'
                  ? 'Route Selected: Wormhole Escape'
                  : isShortcutSelected
                  ? 'Route Selected: Route 04 · Haven-04 Shielded Parking'
                  : `Route Selected: ${telemetry.selectedRouteDirection}`
              ) : (
                <>
                  Active Route:{' '}
                  <span className="text-cyan-300">
                    {telemetry.selectedRouteDirection === 'SHORTCUT'
                      ? 'Shortcut (Right)'
                      : telemetry.selectedRouteDirection || 'Center'}
                  </span>
                  {selectedRoute ? ` — ${selectedRoute.name}` : ''}
                </>
              )}
            </span>
          </div>
        </div>
      )}

      {/* Final Collapse Four-Route Controller vs Standard 3-Route Strip */}
      {isFinalCollapseFork ? (
        <>
          <div
            id="final-collapse-four-route-arrow-controller"
            className="w-full max-w-4xl flex flex-wrap sm:flex-nowrap items-stretch justify-center gap-1.5 sm:gap-2 mb-1.5 px-1 pointer-events-auto"
          >
            <button
              type="button"
              onClick={e => handleSelect('LEFT', e)}
              aria-label="Select Route 1 Orbital Launcher"
              className={`flex-1 min-w-[44%] sm:min-w-0 ${frame.isCompactHeight ? 'min-h-[44px] py-1.5' : 'min-h-[56px] sm:min-h-[68px] py-2'} px-2.5 vr-cut-md border font-ui font-bold text-[10px] sm:text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-95 ${
                isLeftSelected
                  ? 'bg-cyan-400 text-[#020611] border-white'
                  : 'vr-panel text-cyan-200 border-cyan-400/60 hover:border-cyan-300'
              }`}
            >
              <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span className="flex flex-col items-start leading-tight">
                <span className="opacity-75 text-[9px] font-mono">Route 01</span>
                <span>Orbital Launcher</span>
              </span>
            </button>

            <button
              type="button"
              onClick={e => handleSelect('CENTER', e)}
              aria-label="Select Route 3 Wormhole Escape"
              className={`flex-1 min-w-[44%] sm:min-w-0 ${frame.isCompactHeight ? 'min-h-[44px] py-1.5' : 'min-h-[56px] sm:min-h-[68px] py-2'} px-2.5 vr-cut-md border font-ui font-bold text-[10px] sm:text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-95 ${
                isCenterSelected
                  ? 'bg-purple-400 text-[#020611] border-white'
                  : 'vr-panel-violet text-purple-200 border-purple-400/60 hover:border-purple-300'
              }`}
            >
              <span className="flex flex-col items-start leading-tight">
                <span className="opacity-75 text-[9px] font-mono">Route 03</span>
                <span>Wormhole Escape</span>
              </span>
              <ArrowUp className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            </button>

            <button
              type="button"
              onClick={e => handleSelect('RIGHT', e)}
              aria-label="Select Route 2 Emergency Escape"
              className={`flex-1 min-w-[44%] sm:min-w-0 ${frame.isCompactHeight ? 'min-h-[44px] py-1.5' : 'min-h-[56px] sm:min-h-[68px] py-2'} px-2.5 vr-cut-md border font-ui font-bold text-[10px] sm:text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-95 ${
                isRightSelected
                  ? 'bg-fuchsia-400 text-[#020611] border-white'
                  : 'vr-panel text-fuchsia-200 border-fuchsia-400/60 hover:border-fuchsia-300'
              }`}
            >
              <span className="flex flex-col items-end leading-tight">
                <span className="opacity-75 text-[9px] font-mono">Route 02</span>
                <span>Emergency Escape</span>
              </span>
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            </button>

            <button
              type="button"
              onClick={e => handleSelect('SHORTCUT', e)}
              aria-label="Select Route 4 Haven-04 Safe Zone"
              className={`flex-1 min-w-[44%] sm:min-w-0 ${frame.isCompactHeight ? 'min-h-[44px] py-1.5' : 'min-h-[56px] sm:min-h-[68px] py-2'} px-2.5 vr-cut-md border font-ui font-bold text-[10px] sm:text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-95 ${
                isShortcutSelected
                  ? 'bg-emerald-400 text-[#020611] border-white'
                  : 'vr-panel-teal text-emerald-200 border-emerald-400/60 hover:border-emerald-300'
              }`}
            >
              <span className="flex flex-col items-start leading-tight">
                <span className="opacity-75 text-[9px] font-mono">Route 04</span>
                <span>Haven-04 Parking</span>
              </span>
            </button>
          </div>
          {!frame.isCompactHeight && (
            <div className="hidden md:block text-[10px] font-mono text-slate-300 vr-panel vr-cut-sm px-3 py-1 mb-1">
              A / Left = R01 · W / Up = R03 · D / Right = R02 · S / Down = R04 (Haven-04)
            </div>
          )}
        </>
      ) : (
        <div
          id="dedicated-route-selection-strip"
          className="w-full max-w-xl flex items-center justify-center gap-1.5 sm:gap-2 mb-1.5 px-1 pointer-events-auto"
        >
          <button
            id="btn-route-select-left"
            type="button"
            onClick={e => handleSelect('LEFT', e)}
            className={`flex-1 min-h-[44px] py-2 px-2 sm:px-4 vr-cut-sm border font-ui font-bold text-xs tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-95 whitespace-nowrap ${
              isLeftSelected
                ? 'bg-cyan-400 text-[#020611] border-white'
                : 'vr-panel text-cyan-200 border-cyan-400/50 hover:border-cyan-300'
            }`}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Left</span>
            <span className="text-[10px] font-mono opacity-75">A</span>
          </button>

          <button
            id="btn-route-select-center"
            type="button"
            onClick={e => handleSelect('CENTER', e)}
            className={`flex-1 min-h-[44px] py-2 px-2 sm:px-4 vr-cut-sm border font-ui font-bold text-xs tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-95 whitespace-nowrap ${
              isCenterSelected
                ? 'bg-sky-400 text-[#020611] border-white'
                : 'vr-panel text-sky-200 border-sky-400/50 hover:border-sky-300'
            }`}
          >
            <ArrowUp className="w-4 h-4 shrink-0" />
            <span>Center</span>
            <span className="text-[10px] font-mono opacity-75">W</span>
          </button>

          <button
            id="btn-route-select-right"
            type="button"
            onClick={e => handleSelect('RIGHT', e)}
            className={`flex-1 min-h-[44px] py-2 px-2 sm:px-4 vr-cut-sm border font-ui font-bold text-xs tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-95 whitespace-nowrap ${
              isRightSelected
                ? 'bg-fuchsia-400 text-[#020611] border-white'
                : 'vr-panel text-fuchsia-200 border-fuchsia-400/50 hover:border-fuchsia-300'
            }`}
          >
            <span>Right</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
            <span className="text-[10px] font-mono opacity-75">D</span>
          </button>

          <button
            id="btn-route-confirm-lock"
            type="button"
            onClick={handleCommit}
            className="min-h-[44px] py-2 px-3 sm:px-4 vr-cut-sm border border-amber-300 bg-gradient-to-r from-amber-400 to-orange-500 text-[#020611] font-ui font-black text-xs tracking-wider flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
          >
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Lock</span>
            <span className="text-[10px] font-mono opacity-80">E</span>
          </button>
        </div>
      )}

      {/* Detailed Route Choice Cards */}
      {!frame.isUltraShort && (
        <div className="flex items-stretch justify-center gap-1.5 sm:gap-2.5 max-w-3xl w-full pointer-events-auto">
          {telemetry.availableRoutes.map((route: BranchRouteConfig) => {
            const isSelected = route.id === telemetry.selectedRouteId;
            const theme = getRouteTheme(route.direction, route.isShortcut || !!route.hasShortcut);
            const isFinalCollapseTerminal = route.id.startsWith('bh10_');
            const riskInfo = getRiskBadge(route.riskLevel || 'MEDIUM');
            const boostPads =
              route.boostPadCount ??
              (route.boostPadFractions?.length || (route.hasBoostPads ? 2 : 0));
            const obstacles =
              route.obstacleCount ??
              (route.obstacleFractions?.length || (route.hasObstacles ? 2 : 0));

            const isShort = route.lengthMultiplier < 0.98;
            const lengthDeltaText = isShort
              ? `-${Math.round((1 - route.lengthMultiplier) * 100)}% Dist`
              : route.lengthMultiplier > 1.02
              ? `+${Math.round((route.lengthMultiplier - 1) * 100)}% Boost`
              : 'Center Lane';

            return (
              <button
                key={route.id}
                id={`junction-route-btn-${route.id}`}
                type="button"
                onPointerDown={e => handleSelect(route.direction, e)}
                onClick={e => handleSelect(route.direction, e)}
                className={`relative flex-1 vr-cut-md border p-2.5 transition-colors duration-150 cursor-pointer flex flex-col items-start text-left active:scale-95 ${
                  isSelected
                    ? `${theme.border} ${theme.activeBg}`
                    : 'vr-panel border-white/15 opacity-90 hover:opacity-100 hover:border-cyan-400/60'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <div className={`p-1 vr-cut-sm border ${theme.border} ${theme.text}`}>
                    {getDirectionIcon(route.direction)}
                  </div>
                  <span className="text-[10px] font-mono text-slate-300">
                    {getDirectionKeyPrompt(route.direction)}
                  </span>
                </div>

                <span className="text-xs font-ui font-bold text-white truncate w-full">
                  {route.name}
                </span>

                <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] font-mono">
                  <span className={isFinalCollapseTerminal ? 'text-fuchsia-200' : riskInfo.color}>
                    {isFinalCollapseTerminal ? 'Dynamic Hazards' : riskInfo.label}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className={isShort ? 'text-amber-300' : 'text-slate-300'}>
                    {lengthDeltaText}
                  </span>
                  {boostPads > 0 && (
                    <>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-cyan-300 inline-flex items-center gap-0.5">
                        <Zap className="w-3 h-3" />
                        {boostPads}
                      </span>
                    </>
                  )}
                  {obstacles > 0 && (
                    <>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-rose-300 inline-flex items-center gap-0.5">
                        <AlertTriangle className="w-3 h-3" />
                        {obstacles}
                      </span>
                    </>
                  )}
                </div>

                <p className="text-[10px] text-slate-400 mt-1 line-clamp-1 w-full font-mono">
                  {route.subtitle || route.detail}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
