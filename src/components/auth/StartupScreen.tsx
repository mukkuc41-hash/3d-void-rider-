import React, { useEffect, useRef, useState } from 'react';
import { Crown, ShieldCheck } from 'lucide-react';

interface StartupScreenProps {
  statusLabel: string;
  progress: number; // 0 to 100
  isReadyToAdvance: boolean;
  onComplete: () => void;
}

export const StartupScreen: React.FC<StartupScreenProps> = ({
  statusLabel,
  progress,
  isReadyToAdvance,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [exiting, setExiting] = useState(false);
  const completedRef = useRef(false);

  // Subtle GPU-friendly star/particle drift that disposes cleanly on unmount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const particleCount = prefersReduced ? 18 : 42;
    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.8 + Math.random() * 1.8,
      vy: -(0.18 + Math.random() * 0.45),
      vx: (Math.random() - 0.5) * 0.16,
      alpha: 0.25 + Math.random() * 0.55,
      cyan: Math.random() > 0.35,
    }));

    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -8) {
            p.y = height + 8;
            p.x = Math.random() * width;
          }
          if (p.x < -8) p.x = width + 8;
          if (p.x > width + 8) p.x = -8;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.cyan
          ? `rgba(56, 189, 248, ${p.alpha})`
          : `rgba(165, 180, 252, ${p.alpha * 0.85})`;
        ctx.fill();
      }
      if (!prefersReduced) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!isReadyToAdvance || progress < 100 || completedRef.current) return;
    const fadeTimer = setTimeout(() => setExiting(true), 240);
    const doneTimer = setTimeout(() => {
      if (completedRef.current) return;
      completedRef.current = true;
      onCompleteRef.current();
    }, 620);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [isReadyToAdvance, progress]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-6 select-none transition-all duration-500 ${
        exiting ? 'opacity-0 scale-[1.02] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{
        background:
          'radial-gradient(85% 65% at 50% 35%, rgba(14, 165, 233, 0.14) 0%, rgba(4, 8, 22, 0.92) 55%, rgba(2, 5, 15, 0.98) 100%)',
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full"
      />

      {/* Orbital Centerpiece */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-md w-full animate-vr-enter">
        <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center mb-7">
          {/* Outer Rotating Sapphire Orbit Ring */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-cyan-400/35 border-t-cyan-300 border-r-sky-400/60 animate-vr-orbit shadow-[0_0_40px_-10px_rgba(56,189,248,0.5)]"
          />
          {/* Inner Counter-Rotating Indigo Ring */}
          <div
            aria-hidden="true"
            className="absolute inset-3 rounded-full border border-indigo-400/25 border-b-indigo-400/70 animate-vr-orbit-reverse"
          />
          {/* Existing VOID-RIDER 3D Delta Emblem */}
          <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-400 via-sky-500 to-indigo-600 p-[1.5px] shadow-[0_14px_38px_-8px_rgba(56,189,248,0.6)]">
            <div className="w-full h-full rounded-[15px] bg-[#060b1c]/95 flex items-center justify-center">
              <svg
                className="w-10 h-10 text-cyan-300 drop-shadow-[0_0_12px_rgba(56,189,248,0.75)]"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M12 2L20 19L12 15.5L4 19L12 2Z"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="11.5" r="2" fill="#38bdf8" />
              </svg>
            </div>
          </div>
        </div>

        {/* Studio Attribution */}
        <div className="flex items-center justify-center gap-2.5 text-[11px] font-sans mb-2.5 text-slate-300">
          <svg
            className="w-4 h-2.5 rounded-[2px] border border-white/25 shrink-0"
            viewBox="0 0 24 16"
            fill="none"
            aria-label="Indian National Flag"
          >
            <rect width="24" height="5.33" fill="#FF9933" />
            <rect y="5.33" width="24" height="5.33" fill="#FFFFFF" />
            <rect y="10.67" width="24" height="5.33" fill="#138808" />
            <circle cx="12" cy="8" r="2.1" stroke="#000080" strokeWidth="0.6" fill="none" />
            <circle cx="12" cy="8" r="0.55" fill="#000080" />
          </svg>
          <span className="font-ui font-semibold tracking-[0.14em] bg-gradient-to-r from-orange-200 via-white to-emerald-200 bg-clip-text text-transparent">
            MADE IN INDIA
          </span>
          <span className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1 font-semibold text-amber-200">
            <Crown className="w-3 h-3 text-amber-400" />
            OWNER: ADITYA
          </span>
        </div>

        {/* Game Title */}
        <h1 className="text-3xl sm:text-4xl font-ui font-black tracking-[0.18em] bg-gradient-to-r from-white via-sky-100 to-cyan-300 bg-clip-text text-transparent">
          VOID-RIDER 3D
        </h1>
        <p className="mt-2 text-xs sm:text-sm font-sans text-slate-300/90 tracking-wide">
          Orbital Hyper-Circuit · 21 Cosmic Flight Modes
        </p>

        {/* Loading Progress Panel */}
        <div className="mt-8 w-full vr-glass-card rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-sky-200 flex items-center gap-1.5 truncate pr-2">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="truncate">{statusLabel}</span>
            </span>
            <span className="text-cyan-300 font-bold tabular-nums shrink-0">
              {Math.min(100, Math.round(progress))}%
            </span>
          </div>

          <div className="h-2 rounded-full bg-white/10 overflow-hidden p-[1px] border border-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-indigo-400 transition-all duration-300"
              style={{ width: `${Math.max(4, Math.min(100, progress))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
