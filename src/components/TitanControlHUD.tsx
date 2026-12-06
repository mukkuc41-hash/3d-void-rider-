import React, { useRef } from 'react';
import { useViewportFrame } from '../hooks/useViewportFrame';

type Direction = 'forward' | 'backward' | 'left' | 'right' | 'up' | 'down';
type Props = {
  onDirectionalInput: (input: Partial<Record<Direction, boolean>>) => void;
  onPause: () => void;
  onAbility: (id: 'drone' | 'swarm' | 'heavy' | 'shield') => void;
};

const controls: { label: string; direction: Direction; glyph: string }[] = [
  { label: 'FORWARD', direction: 'forward', glyph: '↑' },
  { label: 'LEFT', direction: 'left', glyph: '←' },
  { label: 'RIGHT', direction: 'right', glyph: '→' },
  { label: 'REVERSE', direction: 'backward', glyph: '↓' },
  { label: 'THRUST UP', direction: 'up', glyph: '⬆' },
  { label: 'THRUST DOWN', direction: 'down', glyph: '⬇' },
];

export function TitanControlHUD({ onDirectionalInput, onPause, onAbility }: Props) {
  const frame = useViewportFrame();
  const held = useRef<Set<Direction>>(new Set());

  const set = (direction: Direction, pressed: boolean) => {
    if (pressed) held.current.add(direction);
    else held.current.delete(direction);
    onDirectionalInput({ [direction]: pressed });
  };

  const compact = frame.isCompactHeight || frame.isUltraNarrow;

  return (
    <div className="fixed inset-0 z-[80] pointer-events-none select-none text-white safe-pad flex flex-col justify-between p-2 sm:p-4">
      {/* Top Bar */}
      <div className="w-full flex items-start justify-between gap-2">
        <div className={`rounded-xl border border-orange-400/60 bg-slate-950/85 ${compact ? 'px-3 py-1.5' : 'px-4 py-2.5'} text-left shadow-lg shadow-orange-950/40 pointer-events-auto`}>
          <div className="text-[10px] sm:text-xs font-black tracking-[0.22em] text-orange-300">
            TITAN COLOSSUS PRIME
          </div>
          {!frame.isUltraShort && (
            <div className="mt-0.5 text-[8.5px] sm:text-[10px] tracking-widest text-cyan-200">
              CIRCULAR COMBAT PLATFORM · SIX-AXIS FLIGHT
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onPause}
          className="pointer-events-auto rounded-xl border border-white/30 bg-slate-950/85 px-3 py-1.5 text-[10px] font-bold tracking-widest hover:bg-white/10 active:scale-95 cursor-pointer shrink-0"
        >
          PAUSE / MENU
        </button>
      </div>

      {/* Bottom Controls Row: Left D-Pad + Right Abilities & Vertical Thrust */}
      <div className="w-full flex items-end justify-between gap-2">
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
          {controls.slice(0, 4).map((c) => (
            <button
              key={c.direction}
              type="button"
              aria-label={c.label}
              title={c.label}
              onPointerDown={(e) => {
                e.preventDefault();
                try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
                set(c.direction, true);
              }}
              onPointerUp={() => set(c.direction, false)}
              onPointerCancel={() => set(c.direction, false)}
              onLostPointerCapture={() => set(c.direction, false)}
              className={`${
                compact ? 'h-11 w-11 text-base' : 'h-13 w-13 sm:h-14 sm:w-14 text-xl'
              } rounded-xl border border-cyan-300/50 bg-slate-950/80 font-black active:bg-cyan-500/50 touch-none cursor-pointer ${
                c.direction === 'forward'
                  ? 'col-start-2'
                  : c.direction === 'left'
                  ? 'col-start-1'
                  : c.direction === 'right'
                  ? 'col-start-3'
                  : 'col-start-2'
              }`}
            >
              <span>{c.glyph}</span>
              <span className="block text-[6.5px] tracking-wider">{c.label}</span>
            </button>
          ))}
        </div>

        <div className="hidden md:block rounded bg-black/70 px-3 py-1 text-center text-[9px] tracking-wider text-white/75">
          W/S MOVE · A/D STRAFE · T/G VERTICAL · 1 DRONES · 2 SWARM · 3 HEAVY · 4 SHIELD
        </div>

        <div className="flex flex-col items-end gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
          <div className="grid grid-cols-2 gap-1 sm:flex sm:flex-col sm:gap-1.5">
            {[
              { id: 'drone' as const, label: 'DRONE', key: '1', color: 'border-cyan-300 text-cyan-100' },
              { id: 'swarm' as const, label: 'SWARM', key: '2', color: 'border-fuchsia-300 text-fuchsia-100' },
              { id: 'heavy' as const, label: 'HEAVY', key: '3', color: 'border-orange-300 text-orange-100' },
              { id: 'shield' as const, label: 'SHIELD', key: '4', color: 'border-blue-300 text-blue-100' },
            ].map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => onAbility(a.id)}
                className={`rounded-lg border bg-slate-950/90 ${
                  compact ? 'px-2 py-1.5 text-[8px]' : 'px-3 py-2 text-[9px]'
                } text-left font-black tracking-wider shadow-lg active:scale-95 cursor-pointer ${a.color}`}
              >
                <span className="mr-1.5 rounded bg-white/10 px-1 py-0.5">{a.key}</span>
                {a.label}
              </button>
            ))}
          </div>

          <div className="flex gap-1.5 sm:flex-col sm:gap-2">
            {controls.slice(4).map((c) => (
              <button
                key={c.direction}
                type="button"
                aria-label={c.label}
                title={c.label}
                onPointerDown={(e) => {
                  e.preventDefault();
                  try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
                  set(c.direction, true);
                }}
                onPointerUp={() => set(c.direction, false)}
                onPointerCancel={() => set(c.direction, false)}
                onLostPointerCapture={() => set(c.direction, false)}
                className={`${
                  compact ? 'h-11 w-14 text-base' : 'h-13 w-15 sm:h-14 sm:w-16 text-xl'
                } rounded-xl border border-orange-300/60 bg-slate-950/85 font-black active:bg-orange-500/50 touch-none cursor-pointer`}
              >
                {c.glyph}
                <span className="block text-[6.5px] tracking-wider">{c.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
