import React from 'react';
import { getShipDefinition } from '../../game/shipCatalog';

export interface AvatarPresetDef {
  id: string;
  label: string;
  from: string;
  to: string;
  accent: string;
  shape: 'delta' | 'orbit' | 'star' | 'visor' | 'hex' | 'phoenix' | 'bolt' | 'shield';
}

export const AVATAR_PRESETS: AvatarPresetDef[] = [
  { id: 'preset:vanguard', label: 'Vanguard', from: '#0ea5e9', to: '#1e1b4b', accent: '#38bdf8', shape: 'delta' },
  { id: 'preset:nova', label: 'Nova Core', from: '#06b6d4', to: '#581c87', accent: '#22d3ee', shape: 'star' },
  { id: 'preset:singularity', label: 'Singularity', from: '#9333ea', to: '#090d1e', accent: '#c084fc', shape: 'orbit' },
  { id: 'preset:spectre', label: 'Spectre', from: '#334155', to: '#020617', accent: '#38bdf8', shape: 'visor' },
  { id: 'preset:quantum', label: 'Quantum', from: '#2563eb', to: '#0f172a', accent: '#60a5fa', shape: 'hex' },
  { id: 'preset:solaris', label: 'Solaris', from: '#d97706', to: '#451a03', accent: '#fbbf24', shape: 'phoenix' },
  { id: 'preset:apex', label: 'Apex Surge', from: '#059669', to: '#022c22', accent: '#34d399', shape: 'bolt' },
  { id: 'preset:titan', label: 'Aegis', from: '#e11d48', to: '#31102f', accent: '#fb7185', shape: 'shield' },
];

export interface AvatarBadgeProps {
  avatarUrl?: string | null;
  username?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  isOnline?: boolean;
  showOnlineDot?: boolean;
  className?: string;
}

const SIZE_MAP: Record<NonNullable<AvatarBadgeProps['size']>, string> = {
  xs: 'w-7 h-7 text-xs rounded-lg',
  sm: 'w-9 h-9 text-sm rounded-xl',
  md: 'w-12 h-12 text-base rounded-2xl',
  lg: 'w-16 h-16 text-xl rounded-2xl',
  xl: 'w-20 h-20 text-2xl rounded-3xl',
};

function renderPresetGlyph(shape: AvatarPresetDef['shape'], accent: string) {
  switch (shape) {
    case 'orbit':
      return (
        <svg viewBox="0 0 32 32" className="w-[58%] h-[58%]" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="5" fill={accent} fillOpacity="0.9" />
          <ellipse cx="16" cy="16" rx="12" ry="5.5" transform="rotate(-24 16 16)" stroke={accent} strokeWidth="2" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 32 32" className="w-[58%] h-[58%]" fill="none" aria-hidden="true">
          <path d="M16 3L19.5 12.5L29 16L19.5 19.5L16 29L12.5 19.5L3 16L12.5 12.5L16 3Z" fill={accent} fillOpacity="0.88" />
        </svg>
      );
    case 'visor':
      return (
        <svg viewBox="0 0 32 32" className="w-[58%] h-[58%]" fill="none" aria-hidden="true">
          <path d="M5 13C5 9 10 6 16 6C22 6 27 9 27 13V19C27 23 22 26 16 26C10 26 5 23 5 19V13Z" stroke={accent} strokeWidth="2" />
          <path d="M8 14.5H24L21.5 19.5H10.5L8 14.5Z" fill={accent} fillOpacity="0.85" />
        </svg>
      );
    case 'hex':
      return (
        <svg viewBox="0 0 32 32" className="w-[58%] h-[58%]" fill="none" aria-hidden="true">
          <polygon points="16,4 26,10 26,22 16,28 6,22 6,10" stroke={accent} strokeWidth="2.2" fill={accent} fillOpacity="0.16" />
          <circle cx="16" cy="16" r="3.5" fill={accent} />
        </svg>
      );
    case 'phoenix':
      return (
        <svg viewBox="0 0 32 32" className="w-[58%] h-[58%]" fill="none" aria-hidden="true">
          <path d="M4 11L16 16L28 11L22 22L16 19L10 22L4 11Z" fill={accent} fillOpacity="0.88" />
          <path d="M16 5L19 13H13L16 5Z" fill="#fff" fillOpacity="0.85" />
        </svg>
      );
    case 'bolt':
      return (
        <svg viewBox="0 0 32 32" className="w-[58%] h-[58%]" fill="none" aria-hidden="true">
          <path d="M18 4L8 18H15L14 28L24 14H17L18 4Z" fill={accent} />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 32 32" className="w-[58%] h-[58%]" fill="none" aria-hidden="true">
          <path d="M16 4L26 8V15.5C26 21.5 21.5 26 16 28C10.5 26 6 21.5 6 15.5V8L16 4Z" stroke={accent} strokeWidth="2.2" fill={accent} fillOpacity="0.2" />
          <path d="M16 10V21M11.5 15.5H20.5" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'delta':
    default:
      return (
        <svg viewBox="0 0 32 32" className="w-[58%] h-[58%]" fill="none" aria-hidden="true">
          <path d="M16 4L26 26L16 21.5L6 26L16 4Z" stroke={accent} strokeWidth="2" fill={accent} fillOpacity="0.25" strokeLinejoin="round" />
          <circle cx="16" cy="15.5" r="2.2" fill="#ffffff" />
        </svg>
      );
  }
}

export const AvatarBadge: React.FC<AvatarBadgeProps> = ({
  avatarUrl,
  username = 'Pilot',
  size = 'md',
  isOnline = false,
  showOnlineDot = false,
  className = '',
}) => {
  const isCustomImage = typeof avatarUrl === 'string' && avatarUrl.startsWith('data:image/');
  const preset = AVATAR_PRESETS.find(p => p.id === avatarUrl) || AVATAR_PRESETS[0];
  const sizeClass = SIZE_MAP[size];

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className={`${sizeClass} relative overflow-hidden border border-cyan-400/40 shadow-[0_6px_20px_-6px_rgba(34,211,238,0.45)] flex items-center justify-center`}
        style={
          isCustomImage
            ? { background: '#071024' }
            : { background: `linear-gradient(135deg, ${preset.from}, ${preset.to})` }
        }
      >
        {isCustomImage ? (
          <img
            src={avatarUrl as string}
            alt={`${username} avatar`}
            className="w-full h-full object-cover"
          />
        ) : (
          renderPresetGlyph(preset.shape, preset.accent)
        )}
      </div>

      {showOnlineDot && (
        <span
          title={isOnline ? 'Online' : 'Offline'}
          className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#050b1a] ${
            isOnline ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]' : 'bg-slate-500'
          }`}
        />
      )}
    </div>
  );
};

export interface GameModeMeta {
  id: string;
  num: string;
  title: string;
  category: 'SINGULARITY' | 'CIRCUIT' | 'SURVIVAL' | 'ANOMALY' | 'SPECIAL';
}

export const ALL_GAME_MODES_CATALOG: GameModeMeta[] = [
  { id: 'SINGULARITY_RUN', num: '01', title: 'Singularity Run', category: 'SINGULARITY' },
  { id: 'NEON_CIRCUIT', num: '02', title: 'Neon Circuit', category: 'CIRCUIT' },
  { id: 'ASTEROID_RUN', num: '03', title: 'Asteroid Run', category: 'SURVIVAL' },
  { id: 'WORMHOLE_EXPRESS', num: '04', title: 'Wormhole Express', category: 'ANOMALY' },
  { id: 'SOLAR_STORM', num: '05', title: 'Solar Storm', category: 'ANOMALY' },
  { id: 'GRAVITY_FREE', num: '06', title: 'Gravity Free', category: 'SPECIAL' },
  { id: 'PLASMA_STORM', num: '07', title: 'Plasma Storm', category: 'SURVIVAL' },
  { id: 'SKYLINE_RUSH', num: '08', title: 'Skyline Rush', category: 'CIRCUIT' },
  { id: 'DEBRIS_SURVIVAL', num: '09', title: 'Debris Survival', category: 'SURVIVAL' },
  { id: 'QUANTUM_TIME_TRIAL', num: '10', title: 'Quantum Time Trial', category: 'CIRCUIT' },
  { id: 'ENERGY_HEIST', num: '11', title: 'Energy Heist', category: 'SPECIAL' },
  { id: 'DRONE_ASSAULT', num: '12', title: 'Drone Assault', category: 'SURVIVAL' },
  { id: 'COLLAPSING_TRACK', num: '13', title: 'Collapsing Track', category: 'ANOMALY' },
  { id: 'RING_RUNNER', num: '14', title: 'Ring Runner', category: 'ANOMALY' },
  { id: 'HYPERSPACE_SPRINT', num: '15', title: 'Hyperspace Sprint', category: 'CIRCUIT' },
  { id: 'RIVAL_DUEL', num: '16', title: 'Rival Duel', category: 'SPECIAL' },
  { id: 'RELAY_RACE', num: '17', title: 'Relay Race', category: 'SPECIAL' },
  { id: 'SURVIVAL_ELIMINATION', num: '18', title: 'Survival Elimination', category: 'SURVIVAL' },
  { id: 'COSMIC_TREASURE_HUNT', num: '19', title: 'Cosmic Treasure Hunt', category: 'SPECIAL' },
  { id: 'VOID_CHAMPIONSHIP', num: '20', title: 'Void Championship', category: 'SPECIAL' },
  { id: 'BLACK_HOLE', num: '21', title: 'Black Hole', category: 'SINGULARITY' },
  { id: 'CONVOY_GUARDIAN', num: 'EX-1', title: 'Convoy Guardian', category: 'SPECIAL' },
  { id: 'JUGGERNAUT_COMBAT', num: 'EX-2', title: 'Juggernaut Combat', category: 'SPECIAL' },
];

export function formatModeLabel(modeId: string): string {
  const key = (modeId || '').toUpperCase();
  const found = ALL_GAME_MODES_CATALOG.find(m => m.id === key);
  if (found) return found.title;
  return key
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, c => c.toUpperCase());
}

export function formatTrackLabel(trackId: string): string {
  return (trackId || 'circuit_alpha')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, c => c.toUpperCase());
}

export function resolveShipName(shipId: string): string {
  try {
    return getShipDefinition(shipId).name;
  } catch {
    return shipId;
  }
}

export function formatPlayTime(totalSeconds?: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds || 0));
  if (sec === 0) return '0m';
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const remSec = sec % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${remSec}s`;
  return `${remSec}s`;
}

export function formatRaceTime(ms?: number | null): string {
  if (!ms || ms <= 0) return '—';
  const totalSec = ms / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const millis = Math.floor(ms % 1000);
  if (mins > 0) {
    return `${mins}:${String(secs).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
  }
  return `${secs}.${String(millis).padStart(3, '0')}s`;
}

export function formatDateShort(ts?: number | null): string {
  if (!ts) return '—';
  try {
    return new Date(ts).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '—';
  }
}

export function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose a PNG, JPEG, or WebP image file.'));
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      reject(new Error('Source image is larger than 6 MB. Choose a smaller image.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        let dataUrl = canvas.toDataURL('image/webp', 0.85);
        if (!dataUrl.startsWith('data:image/webp') || dataUrl.length > 140000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        }
        if (dataUrl.length > 175000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.65);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
