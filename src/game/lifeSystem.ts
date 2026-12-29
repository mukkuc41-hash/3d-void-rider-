/**
 * Universal Limited Life System — Central Configuration Registry & State Manager
 *
 * Pure TypeScript (zero DOM / Three.js / audio imports) so that the exact same
 * authoritative registry and state rules are shared across:
 *   - Racing & 21 Main Game Modes (gameEngine.ts)
 *   - All 10 Black Hole Submodes (gameEngine.ts + modeManager.ts)
 *   - Juggernaut Combat (juggernautCombatManager.ts & juggernautMode.ts)
 *   - Convoy Guardian / Cargo Guardian (convoyDirector.ts)
 *   - Time Trial, Hyperspace Gauntlet, Boss Dreadnought, Custom Track, Story, Free Ride
 *   - Multiplayer WebSocket authoritative server (server.ts)
 *   - Automated verification scripts (scripts/verify_life_system.ts)
 *
 * Core Guarantee:
 *   HEALTH = damage sustained within the CURRENT life (existing health/shield systems untouched)
 *   LIVES  = total remaining attempts / recoveries allowed in the CURRENT session
 */

export type LifeExperienceCategory =
  | 'MAIN_MODE'
  | 'BLACK_HOLE_SUBMODE'
  | 'JUGGERNAUT'
  | 'CONVOY'
  | 'ADDITIONAL'
  | 'MULTIPLAYER';

export interface GameModeLifeConfig {
  modeId: string;
  submodeId?: string;
  experienceName: string;
  submodeName?: string;
  category: LifeExperienceCategory;
  startingLives: number;
  maximumLives: number;
  remainingLives: number;
  respawnEnabled: boolean;
  eliminationEnabled: boolean;
  respawnDelaySec: number;
  invulnerabilitySec: number;
  failureConditions: string[];
  supportsDistance: boolean;
  supportsSpeed: boolean;
  supportsRank: boolean;
  supportsObjectiveFailure: boolean;
}

export interface LifeLossEvent {
  id: string;
  reason: string;
  timestamp: number;
  livesRemaining: number;
  livesConsumed: number;
}

export interface LifeTelemetry {
  isActive: boolean;
  modeId: string;
  submodeId?: string;
  experienceName: string;
  submodeName?: string;
  category: LifeExperienceCategory;
  startingLives: number;
  maximumLives: number;
  remainingLives: number;
  livesConsumed: number;
  respawnEnabled: boolean;
  eliminationEnabled: boolean;
  isEliminated: boolean;
  isCritical: boolean;
  isRespawning: boolean;
  respawnRemainingSec: number;
  lastLossEvent: LifeLossEvent | null;
  lossHistory: LifeLossEvent[];
  objectiveFailedWithoutLifeLoss: boolean;
}

export interface LifeDeductionResult {
  deducted: boolean;
  duplicateBlocked: boolean;
  eliminated: boolean;
  respawnAllowed: boolean;
  remainingLives: number;
  livesConsumed: number;
  eventId: string;
  reason: string;
}

export interface MultiplayerLifeSyncPayload {
  startingLives?: number;
  maxLives?: number;
  lives: number;
  livesConsumed?: number;
  isEliminated?: boolean;
  reason?: string;
  eventId?: string;
  timestamp?: number;
}

type LifeConfigSeed = Omit<GameModeLifeConfig, 'remainingLives'>;

const makeSeed = (seed: LifeConfigSeed): LifeConfigSeed => seed;

/**
 * Easy-to-edit central registry of default life configurations for EVERY
 * playable experience in VOID-RIDER 3D.
 *
 * Developers can tune any mode or submode here, or override at runtime via
 * `lifeSystem.setCustomOverride(modeId, submodeId, { startingLives, maximumLives, ... })`.
 */
export const LIFE_CONFIG_SEEDS: Record<string, LifeConfigSeed> = {
  // ── 21 MAIN GAME MODES ──────────────────────────────────────────────────
  SINGULARITY_RUN: makeSeed({
    modeId: 'SINGULARITY_RUN',
    experienceName: 'Singularity Run',
    category: 'MAIN_MODE',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Event horizon pull capture', 'Hull breach (0 HP)', 'Fatal hazard impact'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  NEON_CIRCUIT: makeSeed({
    modeId: 'NEON_CIRCUIT',
    experienceName: 'Neon Circuit',
    category: 'MAIN_MODE',
    startingLives: 5,
    maximumLives: 5,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.6,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Track void drop', 'Fatal obstacle collision'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  ASTEROID_RUN: makeSeed({
    modeId: 'ASTEROID_RUN',
    experienceName: 'Asteroid Run',
    category: 'MAIN_MODE',
    startingLives: 4,
    maximumLives: 4,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'High-velocity asteroid impact', 'Void fall'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  WORMHOLE_EXPRESS: makeSeed({
    modeId: 'WORMHOLE_EXPRESS',
    experienceName: 'Wormhole Express',
    category: 'MAIN_MODE',
    startingLives: 4,
    maximumLives: 4,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Portal shear failure', 'Fatal collision'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  SOLAR_STORM: makeSeed({
    modeId: 'SOLAR_STORM',
    experienceName: 'Solar Storm',
    category: 'MAIN_MODE',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Thermal core meltdown', 'Solar flare impact'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  GRAVITY_FREE: makeSeed({
    modeId: 'GRAVITY_FREE',
    experienceName: 'Gravity Free',
    category: 'MAIN_MODE',
    startingLives: 5,
    maximumLives: 5,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.6,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Unrecoverable drift out of bounds'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  PLASMA_STORM: makeSeed({
    modeId: 'PLASMA_STORM',
    experienceName: 'Plasma Storm',
    category: 'MAIN_MODE',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Plasma wall incineration', 'Hull breach (0 HP)', 'Fatal shock'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  SKYLINE_RUSH: makeSeed({
    modeId: 'SKYLINE_RUSH',
    experienceName: 'Skyline Rush',
    category: 'MAIN_MODE',
    startingLives: 4,
    maximumLives: 4,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Skyline barrier impact', 'Void fall'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  DEBRIS_SURVIVAL: makeSeed({
    modeId: 'DEBRIS_SURVIVAL',
    experienceName: 'Debris Survival',
    category: 'MAIN_MODE',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Debris field destruction'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: false,
    supportsObjectiveFailure: false,
  }),
  QUANTUM_TIME_TRIAL: makeSeed({
    modeId: 'QUANTUM_TIME_TRIAL',
    experienceName: 'Quantum Time Trial',
    category: 'MAIN_MODE',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.6,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Fatal hazard collision', 'Void drop'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: false,
    supportsObjectiveFailure: false,
  }),
  ENERGY_HEIST: makeSeed({
    modeId: 'ENERGY_HEIST',
    experienceName: 'Energy Heist',
    category: 'MAIN_MODE',
    startingLives: 4,
    maximumLives: 4,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Reactor depletion timeout', 'Hull breach (0 HP)', 'Fatal collision'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  DRONE_ASSAULT: makeSeed({
    modeId: 'DRONE_ASSAULT',
    experienceName: 'Drone Assault',
    category: 'MAIN_MODE',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.8,
    failureConditions: ['Hostile drone destruction', 'Hull breach (0 HP)'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  COLLAPSING_TRACK: makeSeed({
    modeId: 'COLLAPSING_TRACK',
    experienceName: 'Collapsing Track',
    category: 'MAIN_MODE',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Collapsed track void drop', 'Hull breach (0 HP)'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  RING_RUNNER: makeSeed({
    modeId: 'RING_RUNNER',
    experienceName: 'Ring Runner',
    category: 'MAIN_MODE',
    startingLives: 5,
    maximumLives: 5,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.6,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Fatal ring pylon collision'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  HYPERSPACE_SPRINT: makeSeed({
    modeId: 'HYPERSPACE_SPRINT',
    experienceName: 'Hyperspace Sprint',
    category: 'MAIN_MODE',
    startingLives: 4,
    maximumLives: 4,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.6,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Hyperspace barrier strike'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  RIVAL_DUEL: makeSeed({
    modeId: 'RIVAL_DUEL',
    experienceName: 'Rival Duel',
    category: 'MAIN_MODE',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Rival takedown impact'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  RELAY_RACE: makeSeed({
    modeId: 'RELAY_RACE',
    experienceName: 'Relay Race',
    category: 'MAIN_MODE',
    startingLives: 4,
    maximumLives: 4,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Fatal sector crash'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  SURVIVAL_ELIMINATION: makeSeed({
    modeId: 'SURVIVAL_ELIMINATION',
    experienceName: 'Survival Elimination',
    category: 'MAIN_MODE',
    startingLives: 1,
    maximumLives: 1,
    respawnEnabled: false,
    eliminationEnabled: true,
    respawnDelaySec: 0,
    invulnerabilitySec: 0,
    failureConditions: ['Orbital elimination cannon', 'Hull breach (0 HP)', 'Instant knockout'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  COSMIC_TREASURE_HUNT: makeSeed({
    modeId: 'COSMIC_TREASURE_HUNT',
    experienceName: 'Cosmic Treasure Hunt',
    category: 'MAIN_MODE',
    startingLives: 4,
    maximumLives: 4,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Fatal relic guard hazard'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  VOID_CHAMPIONSHIP: makeSeed({
    modeId: 'VOID_CHAMPIONSHIP',
    experienceName: 'Void Championship',
    category: 'MAIN_MODE',
    startingLives: 4,
    maximumLives: 4,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Fatal circuit collision'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  BLACK_HOLE: makeSeed({
    modeId: 'BLACK_HOLE',
    experienceName: 'Black Hole',
    category: 'MAIN_MODE',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Event horizon collapse', 'Hull breach (0 HP)', 'Gravitational shear'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),

  // ── 10 BLACK HOLE SUBMODES (INDEPENDENT CONFIGURATIONS) ──────────────────
  'BLACK_HOLE::SINGULARITY_DESCENT': makeSeed({
    modeId: 'BLACK_HOLE',
    submodeId: 'SINGULARITY_DESCENT',
    experienceName: 'Black Hole',
    submodeName: 'Singularity Descent',
    category: 'BLACK_HOLE_SUBMODE',
    startingLives: 4,
    maximumLives: 4,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Event horizon pull capture', 'Hull breach (0 HP)'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  'BLACK_HOLE::GRAVITY_SLINGSHOT': makeSeed({
    modeId: 'BLACK_HOLE',
    submodeId: 'GRAVITY_SLINGSHOT',
    experienceName: 'Black Hole',
    submodeName: 'Gravity Slingshot',
    category: 'BLACK_HOLE_SUBMODE',
    startingLives: 4,
    maximumLives: 4,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Slingshot derailment', 'Hull breach (0 HP)'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  'BLACK_HOLE::BLACK_HOLE_STORM': makeSeed({
    modeId: 'BLACK_HOLE',
    submodeId: 'BLACK_HOLE_STORM',
    experienceName: 'Black Hole',
    submodeName: 'Black Hole Storm',
    category: 'BLACK_HOLE_SUBMODE',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Accretion storm breach', 'Hull breach (0 HP)'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  'BLACK_HOLE::COLLAPSING_ORBIT': makeSeed({
    modeId: 'BLACK_HOLE',
    submodeId: 'COLLAPSING_ORBIT',
    experienceName: 'Black Hole',
    submodeName: 'Collapsing Orbit',
    category: 'BLACK_HOLE_SUBMODE',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Orbital ring collapse drop', 'Hull breach (0 HP)'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  'BLACK_HOLE::BLACK_HOLE_TREASURE_HUNT': makeSeed({
    modeId: 'BLACK_HOLE',
    submodeId: 'BLACK_HOLE_TREASURE_HUNT',
    experienceName: 'Black Hole',
    submodeName: 'Black Hole Treasure Hunt',
    category: 'BLACK_HOLE_SUBMODE',
    startingLives: 4,
    maximumLives: 4,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Singularity drift capture'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  'BLACK_HOLE::BLACK_HOLE_WARZONE': makeSeed({
    modeId: 'BLACK_HOLE',
    submodeId: 'BLACK_HOLE_WARZONE',
    experienceName: 'Black Hole',
    submodeName: 'Black Hole Warzone',
    category: 'BLACK_HOLE_SUBMODE',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.8,
    failureConditions: ['Hostile warzone strike', 'Hull breach (0 HP)'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  'BLACK_HOLE::EVENT_HORIZON_RUN': makeSeed({
    modeId: 'BLACK_HOLE',
    submodeId: 'EVENT_HORIZON_RUN',
    experienceName: 'Black Hole',
    submodeName: 'Event Horizon Run',
    category: 'BLACK_HOLE_SUBMODE',
    startingLives: 2,
    maximumLives: 2,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.2,
    failureConditions: ['Horizon boundary breach', 'Hull breach (0 HP)'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  'BLACK_HOLE::BLACK_HOLE_MAZE': makeSeed({
    modeId: 'BLACK_HOLE',
    submodeId: 'BLACK_HOLE_MAZE',
    experienceName: 'Black Hole',
    submodeName: 'Black Hole Maze',
    category: 'BLACK_HOLE_SUBMODE',
    startingLives: 4,
    maximumLives: 4,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Maze wall impact', 'Hull breach (0 HP)'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  'BLACK_HOLE::SINGULARITY_RIVAL': makeSeed({
    modeId: 'BLACK_HOLE',
    submodeId: 'SINGULARITY_RIVAL',
    experienceName: 'Black Hole',
    submodeName: 'Singularity Rival',
    category: 'BLACK_HOLE_SUBMODE',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Rival takedown impact', 'Event horizon fall', 'Hull breach (0 HP)'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  'BLACK_HOLE::FINAL_COLLAPSE': makeSeed({
    modeId: 'BLACK_HOLE',
    submodeId: 'FINAL_COLLAPSE',
    experienceName: 'Black Hole',
    submodeName: 'The Final Collapse',
    category: 'BLACK_HOLE_SUBMODE',
    startingLives: 2,
    maximumLives: 2,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Post-deadline collapse failure', 'Critical hull breach after 00:00'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),

  // ── JUGGERNAUT COMBAT VARIANTS & ROLES ──────────────────────────────────
  JUGGERNAUT_APEX_JUGGERNAUT: makeSeed({
    modeId: 'JUGGERNAUT_COMBAT',
    submodeId: 'APEX_PREDATOR::JUGGERNAUT',
    experienceName: 'Juggernaut Combat',
    submodeName: 'Apex Predator · Titan',
    category: 'JUGGERNAUT',
    startingLives: 2,
    maximumLives: 2,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 2.0,
    invulnerabilitySec: 3.0,
    failureConditions: ['Titan hull destroyed (0 HP)', 'Overwhelmed by Swarm Hunters'],
    supportsDistance: false,
    supportsSpeed: false,
    supportsRank: false,
    supportsObjectiveFailure: false,
  }),
  JUGGERNAUT_APEX_HUNTER: makeSeed({
    modeId: 'JUGGERNAUT_COMBAT',
    submodeId: 'APEX_PREDATOR::HUNTER',
    experienceName: 'Juggernaut Combat',
    submodeName: 'Apex Predator · Hunter',
    category: 'JUGGERNAUT',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hunter hull destroyed (0 HP)', 'Titan weapon strike'],
    supportsDistance: false,
    supportsSpeed: false,
    supportsRank: false,
    supportsObjectiveFailure: false,
  }),
  JUGGERNAUT_SWARM_BOSS: makeSeed({
    modeId: 'JUGGERNAUT_COMBAT',
    submodeId: 'SWARM_HUNT::BOSS',
    experienceName: 'Juggernaut Combat',
    submodeName: 'Swarm Hunt · Boss',
    category: 'JUGGERNAUT',
    startingLives: 2,
    maximumLives: 2,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 2.0,
    invulnerabilitySec: 3.0,
    failureConditions: ['Boss dreadnought destroyed (0 HP)'],
    supportsDistance: false,
    supportsSpeed: false,
    supportsRank: false,
    supportsObjectiveFailure: false,
  }),
  JUGGERNAUT_SWARM_SURVIVOR: makeSeed({
    modeId: 'JUGGERNAUT_COMBAT',
    submodeId: 'SWARM_HUNT::SURVIVOR',
    experienceName: 'Juggernaut Combat',
    submodeName: 'Swarm Hunt · Survivor',
    category: 'JUGGERNAUT',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Fatal destruction after disabled state'],
    supportsDistance: false,
    supportsSpeed: false,
    supportsRank: false,
    supportsObjectiveFailure: false,
  }),
  JUGGERNAUT_LEGACY: makeSeed({
    modeId: 'JUGGERNAUT_LEGACY',
    experienceName: 'Juggernaut Showdown',
    category: 'JUGGERNAUT',
    startingLives: 2,
    maximumLives: 2,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 2.0,
    invulnerabilitySec: 2.5,
    failureConditions: ['Juggernaut hull destroyed (0 HP)'],
    supportsDistance: false,
    supportsSpeed: true,
    supportsRank: false,
    supportsObjectiveFailure: false,
  }),
  JUGGERNAUT_TITAN_CLASH: makeSeed({
    modeId: 'JUGGERNAUT_COMBAT',
    submodeId: 'TITAN_CLASH',
    experienceName: 'Juggernaut Combat',
    submodeName: 'Titan Clash · 1v1',
    category: 'JUGGERNAUT',
    startingLives: 2,
    maximumLives: 2,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 2.5,
    invulnerabilitySec: 3.0,
    failureConditions: ['Titan hull destroyed (0 HP)'],
    supportsDistance: false,
    supportsSpeed: false,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  JUGGERNAUT_DOUBLE_THREAT: makeSeed({
    modeId: 'JUGGERNAUT_COMBAT',
    submodeId: 'DOUBLE_THREAT',
    experienceName: 'Juggernaut Combat',
    submodeName: 'Double Threat · 2v6',
    category: 'JUGGERNAUT',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 2.0,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull destroyed (0 HP)', 'Shared team life pool depleted'],
    supportsDistance: false,
    supportsSpeed: false,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  JUGGERNAUT_TITAN_DOMINION: makeSeed({
    modeId: 'JUGGERNAUT_COMBAT',
    submodeId: 'TITAN_DOMINION',
    experienceName: 'Juggernaut Combat',
    submodeName: 'Titan Dominion · FFA',
    category: 'JUGGERNAUT',
    startingLives: 2,
    maximumLives: 2,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 2.2,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull destroyed (0 HP)', 'Eliminated in FFA arena'],
    supportsDistance: false,
    supportsSpeed: false,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  JUGGERNAUT_TRIPLE_FACTION: makeSeed({
    modeId: 'JUGGERNAUT_COMBAT',
    submodeId: 'TRIPLE_FACTION',
    experienceName: 'Juggernaut Combat',
    submodeName: 'Triple Faction · 3v3v2',
    category: 'JUGGERNAUT',
    startingLives: 2,
    maximumLives: 2,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 2.0,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull destroyed (0 HP)', 'Faction lives depleted'],
    supportsDistance: false,
    supportsSpeed: false,
    supportsRank: false,
    supportsObjectiveFailure: false,
  }),
  JUGGERNAUT_TITAN_SURVIVAL: makeSeed({
    modeId: 'JUGGERNAUT_COMBAT',
    submodeId: 'TITAN_SURVIVAL',
    experienceName: 'Juggernaut Combat',
    submodeName: 'Titan Survival · Co-Op',
    category: 'JUGGERNAUT',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 2.0,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull destroyed (0 HP)', 'Squadron eliminated by AI Siege Fleet'],
    supportsDistance: false,
    supportsSpeed: false,
    supportsRank: false,
    supportsObjectiveFailure: false,
  }),

  // ── CONVOY GUARDIAN / CARGO GUARDIAN ────────────────────────────────────
  CONVOY_SAVIOUR: makeSeed({
    modeId: 'CONVOY_GUARDIAN',
    submodeId: 'SAVIOUR',
    experienceName: 'Convoy Guardian',
    submodeName: 'Saviour Escort',
    category: 'CONVOY',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 2.0,
    invulnerabilitySec: 3.5,
    failureConditions: ['Player escort vessel destroyed (0 HP)'],
    supportsDistance: true,
    supportsSpeed: false,
    supportsRank: false,
    supportsObjectiveFailure: true,
  }),
  CONVOY_HUNTERS: makeSeed({
    modeId: 'CONVOY_GUARDIAN',
    submodeId: 'HUNTERS',
    experienceName: 'Convoy Guardian',
    submodeName: 'Hunter Intercept',
    category: 'CONVOY',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 2.0,
    invulnerabilitySec: 3.5,
    failureConditions: ['Player hunter vessel destroyed (0 HP)'],
    supportsDistance: true,
    supportsSpeed: false,
    supportsRank: false,
    supportsObjectiveFailure: true,
  }),

  // ── ADDITIONAL PLAYABLE EXPERIENCES ─────────────────────────────────────
  HYPERSPACE_GAUNTLET: makeSeed({
    modeId: 'HYPERSPACE_GAUNTLET',
    experienceName: 'Hyperspace Gauntlet',
    category: 'ADDITIONAL',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.6,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Gauntlet hazard impact'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: false,
    supportsObjectiveFailure: false,
  }),
  BOSS_DREADNOUGHT: makeSeed({
    modeId: 'BOSS_DREADNOUGHT',
    experienceName: 'Boss Dreadnought',
    category: 'ADDITIONAL',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 2.0,
    invulnerabilitySec: 3.0,
    failureConditions: ['Dreadnought beam/cannon strike', 'Hull breach (0 HP)'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: false,
    supportsObjectiveFailure: false,
  }),
  CUSTOM_TRACK: makeSeed({
    modeId: 'CUSTOM_TRACK',
    experienceName: 'Custom Track Test Drive',
    category: 'ADDITIONAL',
    startingLives: 5,
    maximumLives: 5,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.5,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Out of track bounds'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  STORY_MISSION: makeSeed({
    modeId: 'STORY_MISSION',
    experienceName: 'Story Universe Mission',
    category: 'ADDITIONAL',
    startingLives: 4,
    maximumLives: 4,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Mission hazard destruction'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  MULTIPLAYER_RACE: makeSeed({
    modeId: 'MULTIPLAYER_RACE',
    experienceName: 'Multiplayer Race',
    category: 'MULTIPLAYER',
    startingLives: 3,
    maximumLives: 3,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.8,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Fatal collision', 'Void drop'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: true,
    supportsObjectiveFailure: false,
  }),
  FREE_RIDE: makeSeed({
    modeId: 'FREE_RIDE',
    experienceName: 'Free Ride',
    category: 'ADDITIONAL',
    startingLives: 5,
    maximumLives: 5,
    respawnEnabled: true,
    eliminationEnabled: true,
    respawnDelaySec: 1.5,
    invulnerabilitySec: 2.5,
    failureConditions: ['Hull breach (0 HP)', 'Fatal impact'],
    supportsDistance: true,
    supportsSpeed: true,
    supportsRank: false,
    supportsObjectiveFailure: false,
  }),
};

/**
 * Backward-compatibility mode alias mappings so legacy mode names resolve to
 * the canonical registry entry without creating duplicate/inconsistent rules.
 */
export const MODE_ALIAS_TO_LIFE_KEY: Record<string, string> = {
  STANDARD: 'NEON_CIRCUIT',
  GRAND_PRIX: 'VOID_CHAMPIONSHIP',
  TIME_TRIAL: 'QUANTUM_TIME_TRIAL',
  SURVIVAL: 'DEBRIS_SURVIVAL',
  ELIMINATION: 'SURVIVAL_ELIMINATION',
  ELIMINATOR: 'SURVIVAL_ELIMINATION',
  ENDURANCE: 'SOLAR_STORM',
  DUEL: 'RIVAL_DUEL',
  CHALLENGE: 'DRONE_ASSAULT',
  FREE_RIDE: 'FREE_RIDE',
  JUGGERNAUT_COMBAT: 'JUGGERNAUT_APEX_HUNTER',
  CONVOY_GUARDIAN: 'CONVOY_SAVIOUR',
  HUNTER: 'CONVOY_HUNTERS',
};

export const BLACK_HOLE_SUBMODE_NUMBER_TO_ID: Record<number, string> = {
  1: 'SINGULARITY_DESCENT',
  2: 'GRAVITY_SLINGSHOT',
  3: 'BLACK_HOLE_STORM',
  4: 'COLLAPSING_ORBIT',
  5: 'BLACK_HOLE_TREASURE_HUNT',
  6: 'BLACK_HOLE_WARZONE',
  7: 'EVENT_HORIZON_RUN',
  8: 'BLACK_HOLE_MAZE',
  9: 'SINGULARITY_RIVAL',
  10: 'FINAL_COLLAPSE',
};

export function resolveLifeRegistryKey(modeId: string, submodeId?: string | number): string {
  const normalizedMode = (modeId || 'NEON_CIRCUIT').toUpperCase();

  if (normalizedMode === 'BLACK_HOLE' && submodeId !== undefined && submodeId !== null) {
    const resolvedSub =
      typeof submodeId === 'number'
        ? BLACK_HOLE_SUBMODE_NUMBER_TO_ID[submodeId]
        : String(submodeId).toUpperCase();
    if (resolvedSub && LIFE_CONFIG_SEEDS[`BLACK_HOLE::${resolvedSub}`]) {
      return `BLACK_HOLE::${resolvedSub}`;
    }
  }

  if (normalizedMode === 'JUGGERNAUT_COMBAT' && submodeId) {
    const sub = String(submodeId).toUpperCase();
    if (sub === 'APEX_PREDATOR::JUGGERNAUT' || sub === 'JUGGERNAUT_APEX_JUGGERNAUT') {
      return 'JUGGERNAUT_APEX_JUGGERNAUT';
    }
    if (sub === 'APEX_PREDATOR::HUNTER' || sub === 'JUGGERNAUT_APEX_HUNTER') {
      return 'JUGGERNAUT_APEX_HUNTER';
    }
    if (sub === 'SWARM_HUNT::BOSS' || sub === 'JUGGERNAUT_SWARM_BOSS') {
      return 'JUGGERNAUT_SWARM_BOSS';
    }
    if (sub === 'SWARM_HUNT::SURVIVOR' || sub === 'JUGGERNAUT_SWARM_SURVIVOR') {
      return 'JUGGERNAUT_SWARM_SURVIVOR';
    }
    if (sub.includes('TITAN_CLASH')) return 'JUGGERNAUT_TITAN_CLASH';
    if (sub.includes('DOUBLE_THREAT')) return 'JUGGERNAUT_DOUBLE_THREAT';
    if (sub.includes('TITAN_DOMINION')) return 'JUGGERNAUT_TITAN_DOMINION';
    if (sub.includes('TRIPLE_FACTION')) return 'JUGGERNAUT_TRIPLE_FACTION';
    if (sub.includes('TITAN_SURVIVAL')) return 'JUGGERNAUT_TITAN_SURVIVAL';
  }

  if (normalizedMode === 'CONVOY_GUARDIAN' && submodeId) {
    const sub = String(submodeId).toUpperCase();
    if (sub === 'HUNTERS' || sub === 'HUNTER' || sub === 'CONVOY_HUNTERS') {
      return 'CONVOY_HUNTERS';
    }
    return 'CONVOY_SAVIOUR';
  }

  if (LIFE_CONFIG_SEEDS[normalizedMode]) return normalizedMode;
  const alias = MODE_ALIAS_TO_LIFE_KEY[normalizedMode];
  if (alias && LIFE_CONFIG_SEEDS[alias]) return alias;
  return 'NEON_CIRCUIT';
}

export function getLifeConfigSeed(modeId: string, submodeId?: string | number): LifeConfigSeed {
  const key = resolveLifeRegistryKey(modeId, submodeId);
  return LIFE_CONFIG_SEEDS[key] || LIFE_CONFIG_SEEDS.NEON_CIRCUIT;
}

export function getAllRegisteredLifeConfigs(): LifeConfigSeed[] {
  return Object.values(LIFE_CONFIG_SEEDS).map((c) => ({ ...c, failureConditions: [...c.failureConditions] }));
}

export class LimitedLifeManager {
  private activeConfig: GameModeLifeConfig;
  private isSessionActive = false;
  private isEliminatedFlag = false;
  private isRespawningFlag = false;
  private respawnRemainingSec = 0;
  private livesConsumedCount = 0;
  private deductionLock = false;
  private objectiveFailedWithoutLifeLoss = false;
  private processedEventIds: Set<string> = new Set();
  private lossHistory: LifeLossEvent[] = [];
  private lastLossEvent: LifeLossEvent | null = null;
  private customOverrides: Map<string, Partial<LifeConfigSeed>> = new Map();
  private eventSeq = 0;

  constructor(defaultModeId: string = 'NEON_CIRCUIT') {
    const seed = getLifeConfigSeed(defaultModeId);
    this.activeConfig = {
      ...seed,
      failureConditions: [...seed.failureConditions],
      remainingLives: seed.startingLives,
    };
  }

  public setCustomOverride(
    modeId: string,
    submodeId: string | number | undefined,
    override: Partial<LifeConfigSeed>
  ): void {
    const key = resolveLifeRegistryKey(modeId, submodeId);
    const existing = this.customOverrides.get(key) || {};
    this.customOverrides.set(key, { ...existing, ...override });
  }

  public clearCustomOverrides(): void {
    this.customOverrides.clear();
  }

  public getConfig(modeId?: string, submodeId?: string | number): GameModeLifeConfig {
    if (!modeId) {
      return { ...this.activeConfig, failureConditions: [...this.activeConfig.failureConditions] };
    }
    const key = resolveLifeRegistryKey(modeId, submodeId);
    const base = LIFE_CONFIG_SEEDS[key] || LIFE_CONFIG_SEEDS.NEON_CIRCUIT;
    const override = this.customOverrides.get(key);
    const merged: LifeConfigSeed = override ? { ...base, ...override } : base;
    const clampedMax = Math.max(1, Math.floor(merged.maximumLives));
    const clampedStart = Math.max(1, Math.min(clampedMax, Math.floor(merged.startingLives)));
    return {
      ...merged,
      startingLives: clampedStart,
      maximumLives: clampedMax,
      failureConditions: [...merged.failureConditions],
      remainingLives: clampedStart,
    };
  }

  public initSession(
    modeId: string,
    submodeId?: string | number,
    overrides?: Partial<LifeConfigSeed>
  ): LifeTelemetry {
    const base = this.getConfig(modeId, submodeId);
    const merged: GameModeLifeConfig = overrides
      ? {
          ...base,
          ...overrides,
          failureConditions: overrides.failureConditions
            ? [...overrides.failureConditions]
            : [...base.failureConditions],
        }
      : base;

    const maxLives = Math.max(1, Math.floor(merged.maximumLives));
    const startLives = Math.max(1, Math.min(maxLives, Math.floor(merged.startingLives)));

    this.activeConfig = {
      ...merged,
      startingLives: startLives,
      maximumLives: maxLives,
      remainingLives: startLives,
    };

    this.isSessionActive = true;
    this.isEliminatedFlag = false;
    this.isRespawningFlag = false;
    this.respawnRemainingSec = 0;
    this.livesConsumedCount = 0;
    this.deductionLock = false;
    this.objectiveFailedWithoutLifeLoss = false;
    this.processedEventIds.clear();
    this.lossHistory = [];
    this.lastLossEvent = null;
    this.eventSeq = 0;

    return this.getTelemetry();
  }

  /**
   * Restores the configured starting lives for the currently active experience
   * and clears all transient destruction / deduction locks (used on RETRY).
   */
  public resetSession(): LifeTelemetry {
    this.activeConfig.remainingLives = this.activeConfig.startingLives;
    this.isSessionActive = true;
    this.isEliminatedFlag = false;
    this.isRespawningFlag = false;
    this.respawnRemainingSec = 0;
    this.livesConsumedCount = 0;
    this.deductionLock = false;
    this.objectiveFailedWithoutLifeLoss = false;
    this.processedEventIds.clear();
    this.lossHistory = [];
    this.lastLossEvent = null;
    this.eventSeq = 0;
    return this.getTelemetry();
  }

  /**
   * Cleanly closes the current life session when returning to Main Menu.
   * Prevents any life count leakage into subsequent experiences.
   */
  public stopSession(): LifeTelemetry {
    this.isSessionActive = false;
    this.isRespawningFlag = false;
    this.respawnRemainingSec = 0;
    this.deductionLock = false;
    return this.getTelemetry();
  }

  /**
   * Atomically deducts exactly 1 life for a qualifying destruction event.
   * Prevents:
   *  - duplicate deductions from the same destruction event (`eventId`)
   *  - multiple deductions while already respawning (`deductionLock`)
   *  - negative life counts
   *  - deductions after player is already permanently eliminated
   */
  public deductLife(reason: string = 'HULL BREACHED', eventId?: string): LifeDeductionResult {
    const resolvedEventId =
      eventId ||
      `${this.activeConfig.modeId}-${this.activeConfig.submodeId || 'base'}-${Date.now()}-${++this.eventSeq}`;

    if (!this.isSessionActive) {
      return {
        deducted: false,
        duplicateBlocked: false,
        eliminated: this.isEliminatedFlag,
        respawnAllowed: false,
        remainingLives: this.activeConfig.remainingLives,
        livesConsumed: this.livesConsumedCount,
        eventId: resolvedEventId,
        reason,
      };
    }

    if (this.processedEventIds.has(resolvedEventId) || this.deductionLock) {
      return {
        deducted: false,
        duplicateBlocked: true,
        eliminated: this.isEliminatedFlag,
        respawnAllowed: false,
        remainingLives: this.activeConfig.remainingLives,
        livesConsumed: this.livesConsumedCount,
        eventId: resolvedEventId,
        reason,
      };
    }

    if (this.isEliminatedFlag || this.activeConfig.remainingLives <= 0) {
      this.activeConfig.remainingLives = 0;
      this.isEliminatedFlag = true;
      return {
        deducted: false,
        duplicateBlocked: false,
        eliminated: true,
        respawnAllowed: false,
        remainingLives: 0,
        livesConsumed: this.livesConsumedCount,
        eventId: resolvedEventId,
        reason,
      };
    }

    this.processedEventIds.add(resolvedEventId);
    if (this.processedEventIds.size > 256) {
      const oldest = this.processedEventIds.values().next().value;
      if (oldest) this.processedEventIds.delete(oldest);
    }

    this.activeConfig.remainingLives = Math.max(0, this.activeConfig.remainingLives - 1);
    this.livesConsumedCount += 1;

    const lossEvent: LifeLossEvent = {
      id: resolvedEventId,
      reason,
      timestamp: Date.now(),
      livesRemaining: this.activeConfig.remainingLives,
      livesConsumed: this.livesConsumedCount,
    };
    this.lastLossEvent = lossEvent;
    this.lossHistory.push(lossEvent);
    if (this.lossHistory.length > 20) {
      this.lossHistory.shift();
    }

    const eliminated =
      this.activeConfig.eliminationEnabled && this.activeConfig.remainingLives <= 0;
    const respawnAllowed = !eliminated && this.activeConfig.respawnEnabled && this.activeConfig.remainingLives > 0;

    if (eliminated) {
      this.isEliminatedFlag = true;
      this.isRespawningFlag = false;
      this.respawnRemainingSec = 0;
      this.deductionLock = true;
    } else if (respawnAllowed) {
      this.isRespawningFlag = true;
      this.respawnRemainingSec = Math.max(0, this.activeConfig.respawnDelaySec);
      this.deductionLock = true;
    } else {
      // No respawn enabled and still >0 lives (edge config) -> keep safe lock cleared
      this.isEliminatedFlag = true;
      this.isRespawningFlag = false;
      this.respawnRemainingSec = 0;
      this.deductionLock = true;
    }

    return {
      deducted: true,
      duplicateBlocked: false,
      eliminated,
      respawnAllowed,
      remainingLives: this.activeConfig.remainingLives,
      livesConsumed: this.livesConsumedCount,
      eventId: resolvedEventId,
      reason,
    };
  }

  /**
   * Marks an objective failure (e.g., Convoy Lead Flagship lost) WITHOUT
   * deducting a player life. Preserves the distinction in telemetry and
   * Losing Menu reporting.
   */
  public markObjectiveFailureWithoutLifeLoss(): LifeTelemetry {
    this.objectiveFailedWithoutLifeLoss = true;
    this.isRespawningFlag = false;
    this.respawnRemainingSec = 0;
    this.deductionLock = false;
    return this.getTelemetry();
  }

  public tickRespawn(dt: number): void {
    if (this.isRespawningFlag && this.respawnRemainingSec > 0) {
      this.respawnRemainingSec = Math.max(0, this.respawnRemainingSec - dt);
    }
  }

  public completeRespawn(): LifeTelemetry {
    if (this.isEliminatedFlag) return this.getTelemetry();
    this.isRespawningFlag = false;
    this.respawnRemainingSec = 0;
    this.deductionLock = false;
    return this.getTelemetry();
  }

  /**
   * Reconciles client life state with the authoritative multiplayer server snapshot.
   */
  public syncFromServer(payload: MultiplayerLifeSyncPayload): LifeTelemetry {
    if (payload.eventId && this.processedEventIds.has(payload.eventId)) {
      return this.getTelemetry();
    }
    if (payload.eventId) {
      this.processedEventIds.add(payload.eventId);
    }
    if (typeof payload.maxLives === 'number' && payload.maxLives >= 1) {
      this.activeConfig.maximumLives = Math.floor(payload.maxLives);
    }
    if (typeof payload.startingLives === 'number' && payload.startingLives >= 1) {
      this.activeConfig.startingLives = Math.min(
        this.activeConfig.maximumLives,
        Math.floor(payload.startingLives)
      );
    }

    const nextLives = Math.max(0, Math.min(this.activeConfig.maximumLives, Math.floor(payload.lives)));
    const prevLives = this.activeConfig.remainingLives;
    this.activeConfig.remainingLives = nextLives;

    if (typeof payload.livesConsumed === 'number' && payload.livesConsumed >= 0) {
      this.livesConsumedCount = Math.floor(payload.livesConsumed);
    } else if (nextLives < prevLives) {
      this.livesConsumedCount += prevLives - nextLives;
    }

    if (payload.reason && nextLives < prevLives) {
      const ev: LifeLossEvent = {
        id: payload.eventId || `srv-${Date.now()}-${++this.eventSeq}`,
        reason: payload.reason,
        timestamp: payload.timestamp || Date.now(),
        livesRemaining: nextLives,
        livesConsumed: this.livesConsumedCount,
      };
      this.lastLossEvent = ev;
      this.lossHistory.push(ev);
      if (this.lossHistory.length > 20) this.lossHistory.shift();
    }

    this.isEliminatedFlag = Boolean(payload.isEliminated || nextLives <= 0);
    if (this.isEliminatedFlag) {
      this.isRespawningFlag = false;
      this.respawnRemainingSec = 0;
      this.deductionLock = true;
    }

    return this.getTelemetry();
  }

  public isActive(): boolean {
    return this.isSessionActive;
  }

  public isEliminated(): boolean {
    return this.isEliminatedFlag;
  }

  public getRemainingLives(): number {
    return this.activeConfig.remainingLives;
  }

  public getTelemetry(): LifeTelemetry {
    const remaining = this.activeConfig.remainingLives;
    return {
      isActive: this.isSessionActive,
      modeId: this.activeConfig.modeId,
      submodeId: this.activeConfig.submodeId,
      experienceName: this.activeConfig.experienceName,
      submodeName: this.activeConfig.submodeName,
      category: this.activeConfig.category,
      startingLives: this.activeConfig.startingLives,
      maximumLives: this.activeConfig.maximumLives,
      remainingLives: remaining,
      livesConsumed: this.livesConsumedCount,
      respawnEnabled: this.activeConfig.respawnEnabled,
      eliminationEnabled: this.activeConfig.eliminationEnabled,
      isEliminated: this.isEliminatedFlag,
      isCritical: this.isSessionActive && !this.isEliminatedFlag && remaining === 1,
      isRespawning: this.isRespawningFlag,
      respawnRemainingSec: this.respawnRemainingSec,
      lastLossEvent: this.lastLossEvent ? { ...this.lastLossEvent } : null,
      lossHistory: this.lossHistory.map((e) => ({ ...e })),
      objectiveFailedWithoutLifeLoss: this.objectiveFailedWithoutLifeLoss,
    };
  }
}

export const lifeSystem = new LimitedLifeManager('NEON_CIRCUIT');
