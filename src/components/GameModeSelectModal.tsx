import React, { useState, useMemo } from 'react';
import {
  Layers,
  X,
  Play,
  Timer,
  Radio,
  Skull,
  Crosshair,
  Compass,
  Orbit,
  Flame,
  Zap,
  Shield,
  Activity,
  Radar,
  Trophy,
  Gauge,
  Sparkles,
  Target,
  AlertTriangle,
  RotateCcw,
  Flag,
  Eye,
} from 'lucide-react';
import { GameMode, TrackId, AIDifficulty, GAME_MODE_CONFIGS, BlackHoleSubmodeId, CameraMode } from '../types';
import { sound } from '../game/audio';
import { BLACK_HOLE_SUBMODES as SUBMODES_DATA } from '../game/blackHoleSubmodes';
import { WholeBlackHoleView } from './WholeBlackHoleView';

export interface ModeLaunchConfig {
  mode: GameMode;
  trackId: TrackId;
  laps: number;
  difficulty: AIDifficulty;
  botCount: number;
  blackHoleSubmode?: BlackHoleSubmodeId;
  initialCameraMode?: CameraMode;
}
export type GameModeConfig = ModeLaunchConfig;

interface GameModeSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectMode?: (mode: GameMode) => void;
  onStartConfiguredRace?: (config: ModeLaunchConfig) => void;
}

interface ProtocolDef {
  id: GameMode;
  num: string;
  title: string;
  subtitle: string;
  desc: string;
  badge: string;
  badgeColor: string;
  category: 'SINGULARITY' | 'CIRCUIT' | 'SURVIVAL' | 'ANOMALY' | 'SPECIAL';
  icon: any;
  defaultBots: number;
  defaultLaps: number;
  defaultTrack: TrackId;
  isBlackHole?: boolean;
}

export const TWENTY_PROTOCOLS: ProtocolDef[] = [
  {
    id: 'SINGULARITY_RUN',
    num: '01',
    title: 'Singularity Run',
    subtitle: 'The Black-Hole Core Gauntlet',
    desc: 'The only black hole mode. Race around a massive central black hole, execute gravitational slingshots, navigate gravity surges, and reach the emergency escape portal before collapse.',
    badge: 'BLACK HOLE CORE',
    badgeColor: 'border-purple-500/70 bg-purple-950/80 text-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.4)]',
    category: 'SINGULARITY',
    icon: Orbit,
    defaultBots: 4,
    defaultLaps: 2,
    defaultTrack: 'circuit_alpha',
    isBlackHole: true,
  },
  {
    id: 'NEON_CIRCUIT',
    num: '02',
    title: 'Neon Circuit',
    subtitle: 'High-Velocity Megacity Grand Prix',
    desc: 'High-speed 3-lane circuit floating above a neon metropolis. Master sharp banked turns, boost pads, holographic energy gates, and elevated jump ramps.',
    badge: 'CIRCUIT PRO',
    badgeColor: 'border-cyan-500/50 bg-cyan-950/60 text-cyan-300',
    category: 'CIRCUIT',
    icon: Play,
    defaultBots: 4,
    defaultLaps: 3,
    defaultTrack: 'circuit_alpha',
  },
  {
    id: 'ASTEROID_RUN',
    num: '03',
    title: 'Asteroid Run',
    subtitle: 'Deep Mining Field Weaving',
    desc: 'Dense asteroid field with tumbling debris clusters. Weave through narrow gaps or destroy threatening rocks using your ship destruction beam for drift and combat bonuses.',
    badge: 'COMBAT HAZARD',
    badgeColor: 'border-amber-500/50 bg-amber-950/60 text-amber-300',
    category: 'SURVIVAL',
    icon: Target,
    defaultBots: 4,
    defaultLaps: 2,
    defaultTrack: 'asteroid_run',
  },
  {
    id: 'WORMHOLE_EXPRESS',
    num: '04',
    title: 'Wormhole Express',
    subtitle: 'Spatial Teleportation Transit',
    desc: 'Navigate an unstable spatial route linked by 4 sequential wormholes. Choose the correct portals to trigger instantaneous hyperspace jumps without losing velocity.',
    badge: 'WARP TRANSIT',
    badgeColor: 'border-blue-500/50 bg-blue-950/60 text-blue-300',
    category: 'ANOMALY',
    icon: Sparkles,
    defaultBots: 4,
    defaultLaps: 2,
    defaultTrack: 'quantum_highway',
  },
  {
    id: 'SOLAR_STORM',
    num: '05',
    title: 'Solar Storm',
    subtitle: 'Coronal Mass Ejection Race',
    desc: 'Race under violent coronal mass ejections. Watch your ship Heat Meter—overheating locks your boost and cuts engine power. Dive into asteroid shadow zones to cool your core.',
    badge: 'THERMAL CRISIS',
    badgeColor: 'border-orange-500/50 bg-orange-950/60 text-orange-300',
    category: 'ANOMALY',
    icon: Flame,
    defaultBots: 4,
    defaultLaps: 2,
    defaultTrack: 'void_rift',
  },
  {
    id: 'GRAVITY_FREE',
    num: '06',
    title: 'Gravity Free',
    subtitle: 'Zero-G Stunt & Aerobatics Trial',
    desc: 'Zero-gravity acrobatics mode. Perform barrel rolls, 360 spins, and high-altitude flips in 3D space to chain stunt multipliers and build maximum score.',
    badge: 'FREESTYLE',
    badgeColor: 'border-emerald-500/50 bg-emerald-950/60 text-emerald-300',
    category: 'SPECIAL',
    icon: RotateCcw,
    defaultBots: 2,
    defaultLaps: 2,
    defaultTrack: 'circuit_alpha',
  },
  {
    id: 'PLASMA_STORM',
    num: '07',
    title: 'Plasma Storm',
    subtitle: 'Frontier Storm Wall Evacuation',
    desc: 'An advancing lethal plasma storm wall pursues the fleet from behind! Maintain high forward velocity, collect temporary plasma shield bubbles, and escape to extraction.',
    badge: 'EVACUATION',
    badgeColor: 'border-fuchsia-500/50 bg-fuchsia-950/60 text-fuchsia-300',
    category: 'SURVIVAL',
    icon: Zap,
    defaultBots: 4,
    defaultLaps: 2,
    defaultTrack: 'quantum_highway',
  },
  {
    id: 'SKYLINE_RUSH',
    num: '08',
    title: 'Skyline Rush',
    subtitle: 'Orbital Spire Canyon Sprint',
    desc: 'Thread tight skyscraper corridors and vertical rooftop drops above the orbital station. Dodge automated drone traffic and jump between illuminated skyscraper pads.',
    badge: 'VERTICAL RUSH',
    badgeColor: 'border-teal-500/50 bg-teal-950/60 text-teal-300',
    category: 'CIRCUIT',
    icon: Gauge,
    defaultBots: 4,
    defaultLaps: 3,
    defaultTrack: 'circuit_alpha',
  },
  {
    id: 'DEBRIS_SURVIVAL',
    num: '09',
    title: 'Debris Survival',
    subtitle: 'Endless Orbital Junkyard Gauntlet',
    desc: 'Endless procedural debris stream that escalates in speed and obstacle density. Earn survival points for near misses, laser demolitions, and endurance time.',
    badge: 'ENDLESS GAUNTLET',
    badgeColor: 'border-rose-500/50 bg-rose-950/60 text-rose-300',
    category: 'SURVIVAL',
    icon: Radio,
    defaultBots: 3,
    defaultLaps: 99,
    defaultTrack: 'asteroid_run',
  },
  {
    id: 'QUANTUM_TIME_TRIAL',
    num: '10',
    title: 'Quantum Time Trial',
    subtitle: 'Gold / Silver / Bronze Speed Trial',
    desc: 'Solo precision time attack. Shave milliseconds through apex lines, target Gold (45.0s), Silver (52.0s), and Bronze (60.0s) split checkpoints.',
    badge: 'PRECISION TRIAL',
    badgeColor: 'border-yellow-500/50 bg-yellow-950/60 text-yellow-300',
    category: 'CIRCUIT',
    icon: Timer,
    defaultBots: 0,
    defaultLaps: 2,
    defaultTrack: 'circuit_alpha',
  },
  {
    id: 'ENERGY_HEIST',
    num: '11',
    title: 'Energy Heist',
    subtitle: 'Volatile Core Collection & Extraction',
    desc: 'Retrieve 8 energy cores scattered across the track. Each collected core adds mass and aerodynamic drag to your ship—balance speed and cargo to extract before time expires.',
    badge: 'TACTICAL HEIST',
    badgeColor: 'border-lime-500/50 bg-lime-950/60 text-lime-300',
    category: 'SPECIAL',
    icon: Activity,
    defaultBots: 3,
    defaultLaps: 2,
    defaultTrack: 'quantum_highway',
  },
  {
    id: 'DRONE_ASSAULT',
    num: '12',
    title: 'Drone Assault',
    subtitle: 'Autonomous Combat Interception',
    desc: 'Waves of hostile combat drones patrol the circuit. Fire your front destruction beam to blast down drone squadrons while maintaining podium race position.',
    badge: 'ARCADE COMBAT',
    badgeColor: 'border-red-500/50 bg-red-950/60 text-red-300',
    category: 'SURVIVAL',
    icon: Crosshair,
    defaultBots: 4,
    defaultLaps: 2,
    defaultTrack: 'void_rift',
  },
  {
    id: 'COLLAPSING_TRACK',
    num: '13',
    title: 'Collapsing Track',
    subtitle: 'Disintegrating Track Segments',
    desc: 'Track platforms disintegrate into the void behind you. Maintain continuous forward speed and execute emergency boost jumps over disappearing bridges.',
    badge: 'DISINTEGRATION',
    badgeColor: 'border-amber-600/50 bg-amber-950/60 text-amber-300',
    category: 'ANOMALY',
    icon: AlertTriangle,
    defaultBots: 4,
    defaultLaps: 2,
    defaultTrack: 'circuit_alpha',
  },
  {
    id: 'RING_RUNNER',
    num: '14',
    title: 'Ring Runner',
    subtitle: 'Rotating Orbital Accelerator Rings',
    desc: 'Thread 12 colossal rotating orbital rings spinning at high angular velocity. Align your ship with rotating apertures to trigger massive kinetic speed boosts.',
    badge: 'PRECISION RINGS',
    badgeColor: 'border-indigo-500/50 bg-indigo-950/60 text-indigo-300',
    category: 'ANOMALY',
    icon: Shield,
    defaultBots: 3,
    defaultLaps: 2,
    defaultTrack: 'quantum_highway',
  },
  {
    id: 'HYPERSPACE_SPRINT',
    num: '15',
    title: 'Hyperspace Sprint',
    subtitle: '500+ KM/H Warp Corridor',
    desc: 'Extreme straight-line warp velocity mode. Pass through hyperspace gates, hit maximum boost, and experience relativistic star-stretching speed lines.',
    badge: 'EXTREME WARP',
    badgeColor: 'border-sky-500/50 bg-sky-950/60 text-sky-300',
    category: 'CIRCUIT',
    icon: Zap,
    defaultBots: 4,
    defaultLaps: 2,
    defaultTrack: 'void_rift',
  },
  {
    id: 'RIVAL_DUEL',
    num: '16',
    title: 'Rival Duel',
    subtitle: '1v1 Ace Clash vs "Zer0"',
    desc: 'Head-to-head grudge match against legendary ace pilot Zer0. Exploit slipstream drafting, defensive maneuvers, and branching routes in a fierce two-ship battle.',
    badge: '1V1 SHOWDOWN',
    badgeColor: 'border-violet-500/50 bg-violet-950/60 text-violet-300',
    category: 'SPECIAL',
    icon: Crosshair,
    defaultBots: 1,
    defaultLaps: 3,
    defaultTrack: 'circuit_alpha',
  },
  {
    id: 'RELAY_RACE',
    num: '17',
    title: 'Relay Race',
    subtitle: '3-Ship Squad Specialty Swap',
    desc: 'Command a 3-ship squad across 3 legs. Switch automatically between Speed, Handling, and Boost-specialized spacecraft as you cross relay gates.',
    badge: 'TEAM SQUAD',
    badgeColor: 'border-cyan-500/50 bg-cyan-950/60 text-cyan-300',
    category: 'SPECIAL',
    icon: Flag,
    defaultBots: 3,
    defaultLaps: 3,
    defaultTrack: 'circuit_alpha',
  },
  {
    id: 'SURVIVAL_ELIMINATION',
    num: '18',
    title: 'Survival Elimination',
    subtitle: 'Last Place Knockout Clock',
    desc: 'Every 25 seconds, the racer in last place is vaporized by track defense turrets. Fight for track position to be the final surviving pilot.',
    badge: 'KNOCKOUT CLOCK',
    badgeColor: 'border-red-600/60 bg-red-950/70 text-red-300',
    category: 'SURVIVAL',
    icon: Skull,
    defaultBots: 4,
    defaultLaps: 4,
    defaultTrack: 'circuit_alpha',
  },
  {
    id: 'COSMIC_TREASURE_HUNT',
    num: '19',
    title: 'Cosmic Treasure Hunt',
    subtitle: 'Relic Radar Triangulation',
    desc: 'Open orbital sector search. Use the HUD scanner to monitor signal strength, bearing, and distance to discover and extract 3 ancient energy relics.',
    badge: 'RADAR SEARCH',
    badgeColor: 'border-emerald-500/50 bg-emerald-950/60 text-emerald-300',
    category: 'SPECIAL',
    icon: Radar,
    defaultBots: 2,
    defaultLaps: 2,
    defaultTrack: 'asteroid_run',
  },
  {
    id: 'VOID_CHAMPIONSHIP',
    num: '20',
    title: 'Void Championship',
    subtitle: '6-Stage Premier Championship',
    desc: 'The ultimate 6-stage tournament across planetary orbits. Accumulate championship points (25-18-15) and claim the premier Void Trophy.',
    badge: 'PREMIER TROPHY',
    badgeColor: 'border-amber-400/60 bg-amber-950/70 text-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.3)]',
    category: 'SPECIAL',
    icon: Trophy,
    defaultBots: 4,
    defaultLaps: 3,
    defaultTrack: 'circuit_alpha',
  },
  {
    id: 'BLACK_HOLE' as GameMode,
    num: '21',
    title: 'Black Hole',
    subtitle: 'Quantum Launch Pro — THE FINAL COLLAPSE',
    desc: 'Enter the event horizon through Quantum Launch Pro. Choose from ten Black-Hole submodes featuring gravity slingshots, collapsing routes, singularity hazards, alternate escape paths, and THE FINAL COLLAPSE sequence.',
    badge: 'BLACK HOLE',
    badgeColor: 'border-purple-500/70 bg-purple-950/80 text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.45)]',
    category: 'SINGULARITY',
    icon: Orbit,
    defaultBots: 4,
    defaultLaps: 2,
    defaultTrack: 'void_rift',
    isBlackHole: true,
  },
];

export const BLACK_HOLE_SUBMODES = [
  {
    id: 'SINGULARITY_DESCENT',
    num: '01',
    title: 'Singularity Descent',
    subtitle: 'Controlled descent into the event horizon',
    icon: Orbit,
  },
  {
    id: 'GRAVITY_SLINGSHOT',
    num: '02',
    title: 'Gravity Slingshot',
    subtitle: 'Use extreme gravity to accelerate around the singularity',
    icon: Zap,
  },
  {
    id: 'BLACK_HOLE_STORM',
    num: '03',
    title: 'Black-Hole Storm',
    subtitle: 'Survive violent singularity pulses and gravity storms',
    icon: Activity,
  },
  {
    id: 'COLLAPSING_ORBIT',
    num: '04',
    title: 'Collapsing Orbit',
    subtitle: 'Race while orbital track sections collapse',
    icon: AlertTriangle,
  },
  {
    id: 'BLACK_HOLE_TREASURE_HUNT',
    num: '05',
    title: 'Black-Hole Treasure Hunt',
    subtitle: 'Locate and extract valuable relics near the singularity',
    icon: Radar,
  },
  {
    id: 'BLACK_HOLE_WARZONE',
    num: '06',
    title: 'Black-Hole Warzone',
    subtitle: 'Combat race through a hostile black-hole sector',
    icon: Crosshair,
  },
  {
    id: 'EVENT_HORIZON_RUN',
    num: '07',
    title: 'Event Horizon Run',
    subtitle: 'Push the limit along the edge of the event horizon',
    icon: Flame,
  },
  {
    id: 'BLACK_HOLE_MAZE',
    num: '08',
    title: 'The Black-Hole Maze',
    subtitle: 'Navigate branching routes through distorted space',
    icon: Compass,
  },
  {
    id: 'SINGULARITY_RIVAL',
    num: '09',
    title: 'Singularity Rival',
    subtitle: 'Race a rival pilot through the singularity zone',
    icon: Target,
  },
  {
    id: 'FINAL_COLLAPSE',
    num: '10',
    title: 'The Final Collapse',
    subtitle: '5 MINUTES UNTIL THE VOID — survive the final collapse',
    icon: Skull,
  },
];

interface SectorDef {
  id: TrackId;
  name: string;
  subtitle: string;
  difficulty: 'STANDARD' | 'EXPERT';
}

const SECTORS: SectorDef[] = [
  {
    id: 'circuit_alpha',
    name: 'Neon Orbit',
    subtitle: 'Ringed Gas Giant & Megacity Spire',
    difficulty: 'STANDARD',
  },
  {
    id: 'asteroid_run',
    name: 'Asteroid Belt',
    subtitle: 'Deep Mining Field & Fractured Clusters',
    difficulty: 'EXPERT',
  },
  {
    id: 'void_rift',
    name: 'Solar Flare / Void Rift',
    subtitle: 'Blistering Stellar Proximity & Plasma Arcs',
    difficulty: 'EXPERT',
  },
  {
    id: 'quantum_highway',
    name: 'Quantum Realm / Highway',
    subtitle: 'Sub-Atomic Warp Tunnels & Dimensional Rifts',
    difficulty: 'STANDARD',
  },
];

export const GameModeSelectModal: React.FC<GameModeSelectModalProps> = ({
  isOpen,
  onClose,
  onSelectMode,
  onStartConfiguredRace,
}) => {
  const [selectedMode, setSelectedMode] = useState<GameMode>('SINGULARITY_RUN');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [selectedSector, setSelectedSector] = useState<TrackId>('circuit_alpha');
  const [lapCount, setLapCount] = useState<number>(2);
  const [difficulty, setDifficulty] = useState<AIDifficulty>('STANDARD');
  const [showBlackHoleSelector, setShowBlackHoleSelector] = useState<boolean>(false);
  const [showWholeBlackHoleCam, setShowWholeBlackHoleCam] = useState<boolean>(false);
  const [selectedBlackHoleSubmode, setSelectedBlackHoleSubmode] = useState<BlackHoleSubmodeId>(
    'FINAL_COLLAPSE'
  );

  const filteredProtocols = useMemo(() => {
    if (filterCategory === 'ALL') return TWENTY_PROTOCOLS;
    return TWENTY_PROTOCOLS.filter(p => p.category === filterCategory);
  }, [filterCategory]);

  if (!isOpen) return null;

  const activeDef = TWENTY_PROTOCOLS.find(p => p.id === selectedMode) || TWENTY_PROTOCOLS[0];

  const handleLaunch = (overrideCamera?: CameraMode) => {
    sound.playMenuClick();
    if (onStartConfiguredRace) {
      onStartConfiguredRace({
        mode: selectedMode,
        trackId: selectedSector,
        laps: selectedMode === 'DEBRIS_SURVIVAL' ? 99 : lapCount,
        difficulty,
        botCount: activeDef.defaultBots,
        ...(selectedMode === ('BLACK_HOLE' as GameMode)
          ? {
              blackHoleSubmode: selectedBlackHoleSubmode,
              initialCameraMode: overrideCamera || (showWholeBlackHoleCam ? 'WHOLE_BLACK_HOLE' : undefined),
            }
          : {}),
      });
    } else if (onSelectMode) {
      onSelectMode(selectedMode);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#020611]/86 backdrop-blur-md animate-fadeIn select-none">
      <div className="vr-bevel-frame vr-cut-lg w-full max-w-5xl max-h-[92vh] shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
        <div className="vr-bevel-inner vr-cut-lg vr-grid-backdrop p-4 sm:p-6 flex flex-col max-h-[92vh] overflow-hidden">
          {/* Modal Header */}
          <div className="flex items-start justify-between pb-3.5 border-b border-cyan-500/20 shrink-0 gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 vr-cut-sm bg-cyan-500/15 border border-cyan-400/60 flex items-center justify-center text-cyan-300 shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-ui font-black uppercase tracking-wider text-white">
                    VOID-RIDER 3D — 21 GAME MODES
                  </h2>
                  <span className="px-2.5 py-0.5 vr-cut-sm bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 text-[10px] font-mono font-bold tabular-nums">
                    21 PROTOCOLS
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                  Modes 01–20 + Mode 21 Black Hole / Quantum Launch Pro (10 Submodes).
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                sound.playMenuClick();
                onClose();
              }}
              className="min-w-[40px] min-h-[40px] p-2 vr-cut-sm vr-panel text-slate-300 hover:text-white hover:border-cyan-400/60 transition-colors cursor-pointer flex items-center justify-center shrink-0"
              aria-label="Close Modes"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Category Filter Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto vr-scroll py-2.5 shrink-0 border-b border-cyan-500/15">
            {[
              { id: 'ALL', label: 'ALL MODES (21)' },
              { id: 'SINGULARITY', label: 'BLACK HOLE (2)' },
              { id: 'CIRCUIT', label: 'CIRCUIT & SPEED (4)' },
              { id: 'SURVIVAL', label: 'COMBAT & SURVIVAL (5)' },
              { id: 'ANOMALY', label: 'ANOMALY HAZARDS (4)' },
              { id: 'SPECIAL', label: 'SPECIALTY & HEIST (6)' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => {
                  sound.playMenuClick();
                  setFilterCategory(tab.id);
                }}
                className={`min-h-[36px] px-3 py-1.5 vr-cut-sm text-[11px] font-mono font-bold tracking-wider transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  filterCategory === tab.id
                    ? 'bg-cyan-400 text-[#020611]'
                    : 'bg-[#040a18]/80 text-slate-400 border border-slate-800 hover:border-cyan-500/40 hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

        {/* Dedicated Mode 21 — Black Hole / Quantum Launch Pro Selector */}
        {showBlackHoleSelector && selectedMode === ('BLACK_HOLE' as GameMode) ? (
          <div className="my-3 flex-1 overflow-y-auto vr-scroll pr-1">
            <div className="vr-cut-md vr-panel-violet p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <div className="text-[10px] font-mono font-black tracking-[0.22em] text-purple-300">
                    MODE 21 — BLACK HOLE
                  </div>
                  <h3 className="text-lg sm:text-xl font-ui font-black uppercase tracking-wider text-white mt-0.5">
                    QUANTUM LAUNCH PRO
                  </h3>
                  <p className="text-[11px] text-purple-200/80 font-mono mt-0.5">
                    Select one of the 10 Black-Hole submodes.
                  </p>
                </div>

                <button
                  onClick={() => {
                    sound.playMenuClick();
                    setShowBlackHoleSelector(false);
                  }}
                  className="self-start sm:self-auto min-h-[38px] px-3.5 py-1.5 vr-cut-sm vr-panel text-xs font-mono font-bold text-slate-200 hover:text-white hover:border-cyan-400/60 transition-colors cursor-pointer whitespace-nowrap"
                >
                  ← BACK TO 21 MODES
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {BLACK_HOLE_SUBMODES.map(submode => {
                  const SubmodeIcon = submode.icon;
                  const isSelected = selectedBlackHoleSubmode === submode.id;

                  return (
                    <button
                      key={submode.id}
                      onClick={() => {
                        sound.playMenuClick();
                        setSelectedBlackHoleSubmode(submode.id as BlackHoleSubmodeId);
                      }}
                      className={`text-left p-3 vr-cut-sm border transition-all min-h-[106px] cursor-pointer ${
                        isSelected
                          ? 'bg-purple-900/45 border-purple-400 shadow-[0_0_18px_rgba(168,85,247,0.3)]'
                          : 'bg-[#040a18]/85 border-slate-800 hover:border-purple-500/50 hover:bg-purple-950/20'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`text-[10px] font-mono font-black tabular-nums ${
                            isSelected ? 'text-purple-300' : 'text-slate-500'
                          }`}
                        >
                          {submode.num}
                        </span>
                        <SubmodeIcon
                          className={`w-4 h-4 ${isSelected ? 'text-purple-300' : 'text-slate-500'}`}
                        />
                      </div>

                      <div className="mt-2">
                        <div className="text-[11px] font-ui font-black uppercase tracking-wide text-white leading-tight">
                          {submode.title}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono leading-snug mt-1">
                          {submode.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 vr-cut-md vr-panel p-4">
                  <div className="text-[10px] font-mono font-black text-purple-300 tracking-wider">
                    SELECTED SUBMODE
                  </div>

                  {(() => {
                    const selectedSubmode =
                      BLACK_HOLE_SUBMODES.find(submode => submode.id === selectedBlackHoleSubmode) ||
                      BLACK_HOLE_SUBMODES[0];
                    const SelectedIcon = selectedSubmode.icon;

                    return (
                      <div className="mt-2 flex items-start gap-3">
                        <div className="w-11 h-11 vr-cut-sm bg-purple-900/60 border border-purple-400/60 flex items-center justify-center shrink-0">
                          <SelectedIcon className="w-5 h-5 text-purple-200" />
                        </div>
                        <div>
                          <div className="text-[10px] font-mono font-black text-purple-300 tabular-nums">
                            SUBMODE {selectedSubmode.num} / 10
                          </div>
                          <h4 className="text-base font-ui font-black uppercase tracking-wide text-white mt-0.5">
                            {selectedSubmode.title}
                          </h4>
                          <p className="text-[11px] text-slate-400 font-mono mt-1">
                            {selectedSubmode.subtitle}
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="mt-3 p-3 vr-cut-sm bg-purple-950/30 border border-purple-500/30 text-[11px] text-purple-200 font-mono leading-relaxed space-y-1.5">
                    <div className="text-cyan-300 font-bold flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-cyan-400 rotate-45" />
                      <span>QUANTUM LAUNCH PRO EXPANSION</span>
                    </div>
                    <div>
                      • <strong className="text-white">Expanded Routes:</strong> 3 connected branches (Orbital Accelerator, Accretion Chasm, Megastructure Hyper-Tunnel).
                    </div>
                    <div>
                      • <strong className="text-white">Dynamic Environments:</strong> 4 Cosmic Biomes with in-race biome toggle [E].
                    </div>
                    <div>
                      • <strong className="text-white">Quantum Countdown:</strong> Millisecond countdown dial, audible danger alerts, and holographic track gantries.
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      setShowWholeBlackHoleCam(prev => !prev);
                    }}
                    className={`w-full min-h-[40px] mt-3 py-2 px-3 vr-cut-sm border flex items-center justify-center gap-2 font-mono text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      showWholeBlackHoleCam
                        ? 'bg-purple-600/40 border-purple-400 text-purple-100'
                        : 'bg-purple-950/40 border-purple-500/40 text-purple-200 hover:border-purple-400 hover:text-white'
                    }`}
                  >
                    <Eye className="w-4 h-4 text-purple-300 shrink-0" />
                    <span>
                      {showWholeBlackHoleCam ? 'HIDE WHOLE BLACK HOLE VIEW' : 'CAMERA VIEW OF WHOLE BLACK HOLE'}
                    </span>
                  </button>
                </div>

                <div className="lg:col-span-5 vr-cut-md vr-panel p-4 flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-mono font-black text-cyan-300 mb-2.5 tracking-wider">
                      SUBMODE CONFIGURATION
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block mb-1">
                          ORBITAL SECTOR
                        </label>
                        <select
                          value={selectedSector}
                          onChange={e => setSelectedSector(e.target.value as TrackId)}
                          className="w-full min-h-[38px] bg-[#040a18] border border-cyan-500/35 vr-cut-sm px-3 py-1.5 text-xs text-white font-mono focus:border-cyan-400 focus:outline-none"
                        >
                          {SECTORS.map(sec => (
                            <option key={sec.id} value={sec.id}>
                              {sec.name} ({sec.difficulty})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block mb-1">
                            DIFFICULTY
                          </label>
                          <select
                            value={difficulty}
                            onChange={e => setDifficulty(e.target.value as AIDifficulty)}
                            className="w-full min-h-[38px] bg-[#040a18] border border-cyan-500/35 vr-cut-sm px-2.5 py-1.5 text-xs text-white font-mono focus:border-cyan-400 focus:outline-none"
                          >
                            <option value="RECRUIT">RECRUIT</option>
                            <option value="STANDARD">STANDARD</option>
                            <option value="ACE">ACE</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block mb-1">
                            LAPS
                          </label>
                          <select
                            value={lapCount}
                            onChange={e => setLapCount(Number(e.target.value))}
                            className="w-full min-h-[38px] bg-[#040a18] border border-cyan-500/35 vr-cut-sm px-2.5 py-1.5 text-xs text-white font-mono focus:border-cyan-400 focus:outline-none"
                          >
                            <option value="1">1 LAP (SPRINT)</option>
                            <option value="2">2 LAPS (STANDARD)</option>
                            <option value="3">3 LAPS (CHAMPIONSHIP)</option>
                            <option value="5">5 LAPS (ENDURANCE)</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    <button
                      onClick={() => handleLaunch()}
                      className="w-full min-h-[44px] py-2.5 px-4 vr-cut-sm bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white font-ui font-black uppercase tracking-wider text-xs flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-4 h-4 fill-current shrink-0" />
                      <span>LAUNCH BLACK HOLE</span>
                    </button>

                    <button
                      onClick={() => handleLaunch('WHOLE_BLACK_HOLE')}
                      className="w-full min-h-[40px] py-2 px-3 vr-cut-sm bg-purple-950/70 border border-purple-400/60 hover:bg-purple-900/60 text-purple-200 text-xs font-mono font-bold flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                      <span>LAUNCH WHOLE BLACK HOLE CAM</span>
                    </button>
                  </div>
                </div>
              </div>

              {showWholeBlackHoleCam && (
                <div className="mt-3">
                  {(() => {
                    const cfg =
                      SUBMODES_DATA.find(s => s.id === selectedBlackHoleSubmode) || SUBMODES_DATA[0];
                    return (
                      <WholeBlackHoleView
                        submode={cfg}
                        isInline={true}
                        onClose={() => setShowWholeBlackHoleCam(false)}
                        onLaunchRace={useWholeCam =>
                          handleLaunch(useWholeCam ? 'WHOLE_BLACK_HOLE' : undefined)
                        }
                      />
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Main Content Area: Split 2-Column on Desktop */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 my-3 flex-1 overflow-y-auto vr-scroll pr-1">
            {/* Left Column: Scrollable List of Modes */}
            <div className="lg:col-span-7 space-y-2 max-h-[54vh] lg:max-h-[60vh] overflow-y-auto vr-scroll pr-1">
              {filteredProtocols.map(proto => {
                const Icon = proto.icon;
                const isSelected = selectedMode === proto.id;

                return (
                  <div
                    key={proto.id}
                    onClick={() => {
                      sound.playMenuClick();
                      setSelectedMode(proto.id);
                      setSelectedSector(proto.defaultTrack);
                      setLapCount(proto.defaultLaps);
                      if (proto.id === ('BLACK_HOLE' as GameMode)) {
                        setShowBlackHoleSelector(true);
                      } else {
                        setShowBlackHoleSelector(false);
                      }
                    }}
                    className={`p-3 vr-cut-sm border transition-all cursor-pointer text-left ${
                      isSelected
                        ? proto.isBlackHole
                          ? 'bg-purple-950/45 border-purple-400 shadow-[0_0_20px_rgba(168,85,247,0.28)]'
                          : 'bg-cyan-950/35 border-cyan-400 shadow-[0_0_18px_rgba(0,240,255,0.22)]'
                        : 'bg-[#040a18]/80 border-slate-800/90 hover:border-cyan-500/40 hover:bg-[#071124]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div
                          className={`w-9 h-9 vr-cut-sm flex items-center justify-center shrink-0 mt-0.5 ${
                            isSelected
                              ? proto.isBlackHole
                                ? 'bg-purple-900/80 border border-purple-400 text-purple-200'
                                : 'bg-cyan-500/20 border border-cyan-400 text-cyan-300'
                              : 'bg-slate-900 border border-slate-800 text-slate-400'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-mono font-black text-cyan-400 tabular-nums">
                              {proto.num}
                            </span>
                            <h3 className="text-sm font-ui font-black uppercase tracking-wide text-white truncate">
                              {proto.title}
                            </h3>
                          </div>
                          <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                            {proto.subtitle}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 vr-cut-sm text-[9px] font-mono font-bold tracking-wider shrink-0 border ${proto.badgeColor}`}
                      >
                        {proto.badge}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right Column: Active Mode Details & Launch Configuration */}
            <div className="lg:col-span-5 vr-panel vr-cut-md p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-black text-cyan-400 tabular-nums">
                    MODE {activeDef.num}
                  </span>
                  <span
                    className={`px-2 py-0.5 vr-cut-sm text-[9px] font-mono font-bold border ${activeDef.badgeColor}`}
                  >
                    {activeDef.badge}
                  </span>
                </div>
                <h3 className="text-base font-ui font-black uppercase tracking-wider text-white mt-1">
                  {activeDef.title}
                </h3>
                <p className="text-[11px] text-cyan-300/85 font-mono mt-0.5">{activeDef.subtitle}</p>

                <div className="mt-2.5 p-3 vr-cut-sm bg-[#040a18]/80 border border-slate-800 text-[11px] text-slate-300 leading-relaxed">
                  {activeDef.desc}
                </div>

                {activeDef.isBlackHole && (
                  <div className="mt-2.5 p-2.5 vr-cut-sm bg-purple-950/35 border border-purple-500/40 text-[10px] font-mono text-purple-200 leading-snug">
                    ★ EXCLUSIVE BLACK HOLE CORE: Accretion Disk, Event Horizon Danger Zone, Slingshot Boost Physics & Escape Portal active.
                  </div>
                )}

                {(() => {
                  const config = GAME_MODE_CONFIGS[selectedMode];
                  if (!config) return null;
                  return (
                    <div className="mt-2.5 space-y-1.5 p-2.5 vr-cut-sm bg-[#040a18]/85 border border-cyan-500/20 text-[10px] font-mono">
                      <div>
                        <span className="text-cyan-400 font-bold">OBJECTIVE: </span>
                        <span className="text-slate-200">{config.objective}</span>
                      </div>
                      <div>
                        <span className="text-emerald-400 font-bold">WIN: </span>
                        <span className="text-slate-300">{config.winCondition}</span>
                      </div>
                      <div>
                        <span className="text-rose-400 font-bold">LOSS: </span>
                        <span className="text-slate-300">{config.lossCondition}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1 pt-1">
                        <span className="text-amber-400 font-bold mr-1">HAZARDS:</span>
                        {config.hazards.map((h, i) => (
                          <span
                            key={i}
                            className="px-1.5 py-0.5 vr-cut-sm bg-amber-950/60 border border-amber-600/40 text-[9px] text-amber-200"
                          >
                            {h}
                          </span>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-1 pt-0.5">
                        <span className="text-cyan-400 font-bold mr-1">MECHANICS:</span>
                        {config.mechanics.map((m, i) => (
                          <span
                            key={i}
                            className="px-1.5 py-0.5 vr-cut-sm bg-cyan-950/60 border border-cyan-500/40 text-[9px] text-cyan-200"
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Race Settings */}
                <div className="mt-3.5 space-y-2.5">
                  <div>
                    <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      ORBITAL SECTOR
                    </label>
                    <select
                      value={selectedSector}
                      onChange={e => setSelectedSector(e.target.value as TrackId)}
                      className="w-full min-h-[38px] bg-[#040a18] border border-cyan-500/35 vr-cut-sm px-3 py-1.5 text-xs text-white font-mono focus:border-cyan-400 focus:outline-none"
                    >
                      {SECTORS.map(sec => (
                        <option key={sec.id} value={sec.id}>
                          {sec.name} ({sec.difficulty})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block mb-1">
                        DIFFICULTY
                      </label>
                      <select
                        value={difficulty}
                        onChange={e => setDifficulty(e.target.value as AIDifficulty)}
                        className="w-full min-h-[38px] bg-[#040a18] border border-cyan-500/35 vr-cut-sm px-2.5 py-1.5 text-xs text-white font-mono focus:border-cyan-400 focus:outline-none"
                      >
                        <option value="RECRUIT">RECRUIT</option>
                        <option value="STANDARD">STANDARD</option>
                        <option value="ACE">ACE</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block mb-1">
                        CIRCUIT LAPS
                      </label>
                      <select
                        value={lapCount}
                        onChange={e => setLapCount(Number(e.target.value))}
                        className="w-full min-h-[38px] bg-[#040a18] border border-cyan-500/35 vr-cut-sm px-2.5 py-1.5 text-xs text-white font-mono focus:border-cyan-400 focus:outline-none"
                      >
                        <option value="1">1 LAP (SPRINT)</option>
                        <option value="2">2 LAPS (STANDARD)</option>
                        <option value="3">3 LAPS (CHAMPIONSHIP)</option>
                        <option value="5">5 LAPS (ENDURANCE)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-cyan-500/15">
                <button
                  onClick={() => handleLaunch()}
                  className={`w-full min-h-[44px] py-2.5 px-4 vr-cut-sm font-ui font-black uppercase tracking-wider text-xs flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                    activeDef.isBlackHole
                      ? 'bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white'
                      : 'bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-cyan-300 hover:to-sky-400 text-[#020611]'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>LAUNCH {activeDef.title.toUpperCase()}</span>
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
