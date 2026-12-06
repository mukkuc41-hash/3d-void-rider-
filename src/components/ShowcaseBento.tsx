import React from 'react';
import { Users, Orbit, Gamepad2, ShieldAlert, Smartphone, Check, Zap, Sparkles } from 'lucide-react';

export const ShowcaseBento: React.FC = () => {
  return (
    <div className="w-full max-w-6xl mx-auto select-none">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Panel 1: Multiplayer Racing */}
        <div className="vr-glass-tile rounded-2xl p-4 flex flex-col justify-between transition-all duration-150">
          <div>
            <div className="flex items-center gap-2 mb-2 text-xs text-sky-300 font-medium">
              <Users className="h-4 w-4 text-sky-300 shrink-0" />
              <span>Multiplayer</span>
            </div>
            <h3 className="text-sm font-ui font-bold text-white">
              Multiplayer Racing
            </h3>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              Race with friends or pilots worldwide in real-time circuits.
            </p>
          </div>

          <div className="my-3 h-24 rounded-xl bg-white/[0.04] border border-white/10 relative overflow-hidden flex items-center justify-center">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.16)_0%,transparent_72%)]" />
            <div className="relative flex items-center gap-4 z-10">
              <div className="flex flex-col items-center">
                <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-400/50 flex items-center justify-center">
                  <Zap className="h-4 w-4 text-sky-300" />
                </div>
                <span className="text-[10px] font-mono text-sky-300 mt-1">P1</span>
              </div>
              <div className="text-xs font-mono text-slate-400 font-bold">VS</div>
              <div className="flex flex-col items-center">
                <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-400/50 flex items-center justify-center">
                  <Sparkles className="h-4 w-4 text-amber-300" />
                </div>
                <span className="text-[10px] font-mono text-amber-300 mt-1">RIVAL</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
            <span className="text-sky-300">2–8 Racers</span>
            <span aria-hidden="true">·</span>
            <span>AI Grid Ready</span>
          </div>
        </div>

        {/* Panel 2: Dynamic Space Environment */}
        <div className="vr-glass-tile rounded-2xl p-4 flex flex-col justify-between transition-all duration-150">
          <div>
            <div className="flex items-center gap-2 mb-2 text-xs text-cyan-300 font-medium">
              <Orbit className="h-4 w-4 text-cyan-300 shrink-0" />
              <span>Cosmic Hazards</span>
            </div>
            <h3 className="text-sm font-ui font-bold text-white">
              Dynamic Environments
            </h3>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              Asteroids, singularities, wormholes, and energy barriers.
            </p>
          </div>

          <div className="my-3 grid grid-cols-2 gap-1.5 h-24">
            <div className="rounded-lg bg-purple-950/35 border border-purple-400/25 p-2 flex flex-col justify-between">
              <span className="text-[10px] font-mono text-purple-300">Wormhole</span>
              <div className="h-5 w-5 mx-auto rounded-full border border-purple-400/70 border-dashed" />
            </div>
            <div className="rounded-lg bg-cyan-950/35 border border-cyan-400/25 p-2 flex flex-col justify-between">
              <span className="text-[10px] font-mono text-cyan-300">Energy Gate</span>
              <div className="h-1 w-full rounded-full my-auto bg-cyan-400/80" />
            </div>
            <div className="rounded-lg bg-amber-950/35 border border-amber-400/25 p-2 flex flex-col justify-between">
              <span className="text-[10px] font-mono text-amber-300">Asteroids</span>
              <div className="h-4 w-4 mx-auto rounded bg-amber-500/40 border border-amber-400/70 rotate-12" />
            </div>
            <div className="rounded-lg bg-sky-950/35 border border-sky-400/25 p-2 flex flex-col justify-between">
              <span className="text-[10px] font-mono text-sky-300">Warp Rift</span>
              <div className="h-1.5 w-full rounded-full my-auto bg-sky-400/80" />
            </div>
          </div>

          <div className="text-[11px] font-mono text-slate-400">
            Procedural Track Anomalies
          </div>
        </div>

        {/* Panel 3: Flight Controls */}
        <div className="vr-glass-tile rounded-2xl p-4 flex flex-col justify-between transition-all duration-150">
          <div>
            <div className="flex items-center gap-2 mb-2 text-xs text-indigo-300 font-medium">
              <Gamepad2 className="h-4 w-4 text-indigo-300 shrink-0" />
              <span>Dual Inputs</span>
            </div>
            <h3 className="text-sm font-ui font-bold text-white">
              Precision Controls
            </h3>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              Ergonomic touch vector stick and crisp desktop keybinds.
            </p>
          </div>

          <div className="my-3 h-24 rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2 flex flex-col justify-around text-[11px] font-mono">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Steer</span>
              <span className="text-sky-300 font-semibold">W A S D / Arrows</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Boost</span>
              <span className="text-amber-300 font-semibold">Space</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Drift</span>
              <span className="text-indigo-300 font-semibold">Shift</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Touch</span>
              <span className="text-emerald-300 font-semibold">Vector Stick</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
            <span className="text-emerald-300">Touch Ready</span>
            <span aria-hidden="true">·</span>
            <span>Keyboard Ready</span>
          </div>
        </div>

        {/* Panel 4: Hull & Hazard Defense */}
        <div className="vr-glass-tile rounded-2xl p-4 flex flex-col justify-between transition-all duration-150">
          <div>
            <div className="flex items-center gap-2 mb-2 text-xs text-rose-300 font-medium">
              <ShieldAlert className="h-4 w-4 text-rose-300 shrink-0" />
              <span>Combat &amp; Survival</span>
            </div>
            <h3 className="text-sm font-ui font-bold text-white">
              Hazard Defense
            </h3>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              Monitor hull stress and deploy phase shields under pressure.
            </p>
          </div>

          <div className="my-3 h-24 rounded-xl bg-rose-950/30 border border-rose-400/25 p-2.5 flex flex-col items-center justify-center text-center">
            <ShieldAlert className="h-6 w-6 text-rose-300 mb-1" />
            <div className="text-[11px] font-ui font-bold text-rose-200">
              Hull Breach Protocol
            </div>
            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
              Shield or Evade Impact
            </div>
          </div>

          <div className="text-[11px] font-mono text-rose-300 font-semibold">
            Emergency Recovery Ready
          </div>
        </div>

        {/* Panel 5: Adaptive Performance */}
        <div className="vr-glass-tile rounded-2xl p-4 flex flex-col justify-between transition-all duration-150">
          <div>
            <div className="flex items-center gap-2 mb-2 text-xs text-emerald-300 font-medium">
              <Smartphone className="h-4 w-4 text-emerald-300 shrink-0" />
              <span>Web &amp; Mobile</span>
            </div>
            <h3 className="text-sm font-ui font-bold text-white">
              Frame-Adaptive Engine
            </h3>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              Hardware-accelerated WebGL tuned for desktop and mobile.
            </p>
          </div>

          <div className="my-3 h-24 rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2 flex flex-col justify-around text-[11px] font-mono text-slate-200">
            <div className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span>60 FPS Renderer</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span>Instanced Asteroids</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span>Responsive Controls</span>
            </div>
          </div>

          <div className="text-[11px] font-mono text-emerald-300 font-semibold">
            Hardware Accelerated
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-sans text-slate-400">
        <div className="flex items-center gap-2.5">
          <span className="text-sky-300 font-semibold">Faster</span>
          <span aria-hidden="true">·</span>
          <span className="text-white font-semibold">Smarter</span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-300 font-semibold">Together</span>
        </div>
        <div className="text-sky-300 font-ui font-bold tracking-wider">
          VOID-RIDER 3D
        </div>
      </div>
    </div>
  );
};
