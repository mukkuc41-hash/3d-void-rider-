/**
 * VOID-RIDER 3D — VECTOR SPACESHIP SILHOUETTE PREVIEW
 * Renders a crisp, domain-authentic spaceship top-down SVG matching each class archetype.
 * Zero robots, mechs, or humanoid figures — spaceships ONLY.
 */
import React from 'react';
import { SpaceshipClassId } from '../../game/juggernaut/juggernautClasses';

interface JuggernautShipIconProps {
  classId: SpaceshipClassId;
  className?: string;
}

export const JuggernautShipIcon: React.FC<JuggernautShipIconProps> = ({ classId, className = 'h-12 w-16' }) => {
  switch (classId) {
    case 'DEFENSIVE_FORTRESS':
      return (
        <svg viewBox="0 0 80 60" className={className} aria-label="Defensive Fortress Ship">
          <polygon points="40,6 64,18 68,42 40,54 12,42 16,18" fill="#0f2942" stroke="#10b981" strokeWidth="2" />
          <polygon points="40,14 54,23 54,37 40,46 26,37 26,23" fill="#134e4a" stroke="#38bdf8" strokeWidth="1.5" />
          <circle cx="40" cy="30" r="6" fill="#34d399" />
          <rect x="26" y="48" width="8" height="6" rx="2" fill="#0ea5e9" />
          <rect x="46" y="48" width="8" height="6" rx="2" fill="#0ea5e9" />
        </svg>
      );
    case 'HIGH_SPEED_INTERCEPTOR':
      return (
        <svg viewBox="0 0 80 60" className={className} aria-label="High-Speed Interceptor">
          <polygon points="40,4 48,26 70,44 50,42 44,54 36,54 30,42 10,44 32,26" fill="#0c1f3d" stroke="#00e5ff" strokeWidth="2" />
          <polygon points="40,10 44,28 40,46 36,28" fill="#38bdf8" />
          <rect x="37" y="49" width="6" height="7" rx="2" fill="#00e5ff" />
        </svg>
      );
    case 'LONG_RANGE_DESTROYER':
      return (
        <svg viewBox="0 0 80 60" className={className} aria-label="Long-Range Destroyer">
          <line x1="36" y1="4" x2="36" y2="30" stroke="#60a5fa" strokeWidth="2.5" />
          <line x1="44" y1="4" x2="44" y2="30" stroke="#60a5fa" strokeWidth="2.5" />
          <polygon points="34,20 46,20 56,42 46,52 34,52 24,42" fill="#0f2342" stroke="#38bdf8" strokeWidth="2" />
          <circle cx="40" cy="36" r="4.5" fill="#60a5fa" />
        </svg>
      );
    case 'TACTICAL_COMMAND':
      return (
        <svg viewBox="0 0 80 60" className={className} aria-label="Tactical Command Ship">
          <polygon points="40,8 56,22 72,30 62,48 40,52 18,48 8,30 24,22" fill="#10253a" stroke="#2dd4bf" strokeWidth="2" />
          <rect x="32" y="18" width="16" height="24" rx="3" fill="#0f3d47" stroke="#38bdf8" strokeWidth="1.2" />
          <circle cx="40" cy="30" r="4" fill="#2dd4bf" />
        </svg>
      );
    case 'ENERGY_CRUISER':
      return (
        <svg viewBox="0 0 80 60" className={className} aria-label="Energy Cruiser">
          <circle cx="40" cy="30" r="17" fill="none" stroke="#fbbf24" strokeWidth="3.2" />
          <polygon points="40,6 48,30 40,54 32,30" fill="#14294a" stroke="#38bdf8" strokeWidth="1.8" />
          <circle cx="40" cy="30" r="5" fill="#38bdf8" />
        </svg>
      );
    case 'STEALTH_PREDATOR':
      return (
        <svg viewBox="0 0 80 60" className={className} aria-label="Stealth Predator Ship">
          <polygon points="40,6 74,46 52,40 40,52 28,40 6,46" fill="#18122b" stroke="#a855f7" strokeWidth="2" />
          <polygon points="40,14 52,38 40,42 28,38" fill="#2e1065" stroke="#c084fc" strokeWidth="1.2" />
        </svg>
      );
    case 'SIEGE_BATTLESHIP':
      return (
        <svg viewBox="0 0 80 60" className={className} aria-label="Siege Battleship">
          <rect x="16" y="10" width="16" height="40" rx="3" fill="#271a16" stroke="#f97316" strokeWidth="2" />
          <rect x="48" y="10" width="16" height="40" rx="3" fill="#271a16" stroke="#f97316" strokeWidth="2" />
          <rect x="28" y="24" width="24" height="16" rx="2" fill="#3f1d1d" stroke="#ef4444" strokeWidth="1.8" />
          <circle cx="40" cy="32" r="4" fill="#fbbf24" />
        </svg>
      );
    case 'ADAPTIVE_COMBAT':
      return (
        <svg viewBox="0 0 80 60" className={className} aria-label="Adaptive Combat Ship">
          <polygon points="40,5 50,24 72,34 52,42 40,55 28,42 8,34 30,24" fill="#10213d" stroke="#38bdf8" strokeWidth="2" />
          <polygon points="40,16 49,33 40,44 31,33" fill="#1e3a8a" stroke="#a855f7" strokeWidth="1.5" />
        </svg>
      );
    case 'EXPERIMENTAL_PROTOTYPE':
      return (
        <svg viewBox="0 0 80 60" className={className} aria-label="Experimental Prototype">
          <ellipse cx="40" cy="30" rx="26" ry="12" fill="none" stroke="#c084fc" strokeWidth="2.4" />
          <polygon points="40,6 52,30 40,54 28,30" fill="#171230" stroke="#38bdf8" strokeWidth="1.8" />
          <circle cx="40" cy="30" r="6" fill="#fbbf24" />
        </svg>
      );
    case 'HEAVY_ASSAULT':
    default:
      return (
        <svg viewBox="0 0 80 60" className={className} aria-label="Heavy Assault Battleship">
          <polygon points="40,6 52,18 68,26 64,46 48,48 44,54 36,54 32,48 16,46 12,26 28,18" fill="#132642" stroke="#38bdf8" strokeWidth="2" />
          <polygon points="40,12 48,22 50,44 40,48 30,44 32,22" fill="#1e3a5f" stroke="#ef4444" strokeWidth="1.4" />
          <rect x="20" y="45" width="7" height="6" rx="1.5" fill="#00e5ff" />
          <rect x="36.5" y="49" width="7" height="6" rx="1.5" fill="#00e5ff" />
          <rect x="53" y="45" width="7" height="6" rx="1.5" fill="#00e5ff" />
          <circle cx="40" cy="28" r="3.8" fill="#f97316" />
        </svg>
      );
  }
};
