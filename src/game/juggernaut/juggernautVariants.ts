/**
 * VOID-RIDER 3D — JUGGERNAUT MATCH VARIANTS, ARENAS & TRAINING REGISTRY
 *
 * Pure TypeScript (zero DOM / Three.js imports) shared by server, client, engine, and tests.
 * Preserves APEX_PREDATOR and SWARM_HUNT as core release modes and adds 5 expandable variants,
 * 5 full-3D space arenas, and 12 optional Training Centre modules.
 */

export type JuggernautVariantId =
  | 'APEX_PREDATOR'
  | 'REVERSE_APEX'
  | 'SWARM_HUNT'
  | 'TITAN_CLASH'
  | 'DOUBLE_THREAT'
  | 'TITAN_DOMINION'
  | 'TRIPLE_FACTION'
  | 'TITAN_SURVIVAL';

export type JuggernautArenaId =
  | 'ORBITAL_WARZONE'
  | 'ASTEROID_GRAVEYARD'
  | 'TITAN_FOUNDRY'
  | 'VOID_FRONTIER'
  | 'COLOSSUS_ARENA';

export type VictoryConditionType =
  | 'TITAN_DEFEAT'
  | 'TEAM_ELIMINATION'
  | 'INDIVIDUAL_ELIMINATION'
  | 'SHARED_TEAM_LIVES'
  | 'SURVIVAL_TIME'
  | 'TIME_EXPIRY_SCORE'
  | 'SUDDEN_DEATH';

export type MatchReleaseStatus = 'RELEASED' | 'VALIDATED';

export interface VariantTeamConfig {
  id: string;
  label: string;
  faction: 'TITAN' | 'SWARM' | 'BOSS' | 'SURVIVORS' | 'ALPHA' | 'BETA' | 'GAMMA' | 'FFA';
  colorHex: string;
  minSlots: number;
  maxSlots: number;
  isTitanTeam: boolean;
  defaultRole: 'JUGGERNAUT' | 'HUNTER' | 'BOSS' | 'SURVIVOR';
  individualLives: number;
  sharedTeamLives: number; // 0 = no shared pool
  spawnDelaySec: number;
  healthScale: number;
  shieldScale: number;
  damageScale: number;
}

export interface JuggernautVariantConfig {
  id: JuggernautVariantId;
  name: string;
  shortTag: string;
  description: string;
  releaseStatus: MatchReleaseStatus;
  legacyMode: 'APEX_PREDATOR' | 'SWARM_HUNT';
  maxPlayers: number;
  minPlayers: number;
  aiFillEnabled: boolean;
  juggernautCanBeAI: boolean;
  allowRanked: boolean;
  allowOvertime: boolean;
  allowSuddenDeath: boolean;
  overtimeSeconds: number;
  defaultDurationSeconds: number;
  recommendedArenaId: JuggernautArenaId;
  allowedArenas: JuggernautArenaId[];
  shrinkingBoundaryDefault: boolean;
  cinematicDestructionSec: number;
  competitiveDestructionSec: number;
  victoryConditions: VictoryConditionType[];
  teams: VariantTeamConfig[];
}

export const JUGGERNAUT_VARIANTS: Record<JuggernautVariantId, JuggernautVariantConfig> = {
  // ── PHASE 1: ORIGINAL PRESERVED CORE MODES (RELEASED) ────────────────────
  APEX_PREDATOR: {
    id: 'APEX_PREDATOR',
    name: 'Apex Predator',
    shortTag: '1v7',
    description: 'One colossal Juggernaut warship faces seven agile Swarm Hunters in open 3D orbital combat.',
    releaseStatus: 'RELEASED',
    legacyMode: 'APEX_PREDATOR',
    maxPlayers: 8,
    minPlayers: 1,
    aiFillEnabled: true,
    juggernautCanBeAI: true,
    allowRanked: true,
    allowOvertime: true,
    allowSuddenDeath: true,
    overtimeSeconds: 30,
    defaultDurationSeconds: 180,
    recommendedArenaId: 'ORBITAL_WARZONE',
    allowedArenas: ['ORBITAL_WARZONE', 'ASTEROID_GRAVEYARD', 'TITAN_FOUNDRY', 'VOID_FRONTIER', 'COLOSSUS_ARENA'],
    shrinkingBoundaryDefault: false,
    cinematicDestructionSec: 1.8,
    competitiveDestructionSec: 0.9,
    victoryConditions: ['TITAN_DEFEAT', 'TEAM_ELIMINATION', 'TIME_EXPIRY_SCORE'],
    teams: [
      {
        id: 'TITAN',
        label: 'Titan Dreadnought',
        faction: 'TITAN',
        colorHex: '#ef4444',
        minSlots: 1,
        maxSlots: 1,
        isTitanTeam: true,
        defaultRole: 'JUGGERNAUT',
        individualLives: 2,
        sharedTeamLives: 0,
        spawnDelaySec: 2.0,
        healthScale: 1.45,
        shieldScale: 1.35,
        damageScale: 1.25,
      },
      {
        id: 'SWARM',
        label: 'Swarm Hunters',
        faction: 'SWARM',
        colorHex: '#00e5ff',
        minSlots: 1,
        maxSlots: 7,
        isTitanTeam: false,
        defaultRole: 'HUNTER',
        individualLives: 3,
        sharedTeamLives: 0,
        spawnDelaySec: 1.8,
        healthScale: 0.9,
        shieldScale: 0.9,
        damageScale: 0.95,
      },
    ],
  },

  // ── MODE 02: 1 HUNTER VS 7 JUGGERNAUTS (8-PLAYER REVERSE ASSAULT) ───────
  REVERSE_APEX: {
    id: 'REVERSE_APEX',
    name: 'Lone Hunter vs 7 Juggernauts',
    shortTag: '1H vs 7J',
    description: 'One agile Hunter spaceship faces seven Juggernaut warships in full 3D orbital combat.',
    releaseStatus: 'RELEASED',
    legacyMode: 'APEX_PREDATOR',
    maxPlayers: 8,
    minPlayers: 1,
    aiFillEnabled: true,
    juggernautCanBeAI: true,
    allowRanked: true,
    allowOvertime: true,
    allowSuddenDeath: true,
    overtimeSeconds: 30,
    defaultDurationSeconds: 180,
    recommendedArenaId: 'TITAN_FOUNDRY',
    allowedArenas: ['ORBITAL_WARZONE', 'ASTEROID_GRAVEYARD', 'TITAN_FOUNDRY', 'VOID_FRONTIER', 'COLOSSUS_ARENA'],
    shrinkingBoundaryDefault: false,
    cinematicDestructionSec: 1.8,
    competitiveDestructionSec: 0.9,
    victoryConditions: ['TITAN_DEFEAT', 'TEAM_ELIMINATION', 'TIME_EXPIRY_SCORE'],
    teams: [
      {
        id: 'SWARM',
        label: 'Lone Hunter',
        faction: 'SWARM',
        colorHex: '#00e5ff',
        minSlots: 1,
        maxSlots: 1,
        isTitanTeam: false,
        defaultRole: 'HUNTER',
        individualLives: 3,
        sharedTeamLives: 0,
        spawnDelaySec: 1.8,
        healthScale: 1.55,
        shieldScale: 1.45,
        damageScale: 1.38,
      },
      {
        id: 'TITAN',
        label: 'Juggernaut Armada',
        faction: 'TITAN',
        colorHex: '#ef4444',
        minSlots: 1,
        maxSlots: 7,
        isTitanTeam: true,
        defaultRole: 'JUGGERNAUT',
        individualLives: 1,
        sharedTeamLives: 0,
        spawnDelaySec: 2.2,
        healthScale: 0.85,
        shieldScale: 0.82,
        damageScale: 0.72,
      },
    ],
  },

  SWARM_HUNT: {
    id: 'SWARM_HUNT',
    name: 'Swarm Hunt',
    shortTag: '7v1',
    description: 'Seven Survivors coordinate maneuvers, repairs, and focus fire to outlast a relentless Boss warship.',
    releaseStatus: 'RELEASED',
    legacyMode: 'SWARM_HUNT',
    maxPlayers: 8,
    minPlayers: 1,
    aiFillEnabled: true,
    juggernautCanBeAI: true,
    allowRanked: true,
    allowOvertime: true,
    allowSuddenDeath: true,
    overtimeSeconds: 30,
    defaultDurationSeconds: 180,
    recommendedArenaId: 'ASTEROID_GRAVEYARD',
    allowedArenas: ['ORBITAL_WARZONE', 'ASTEROID_GRAVEYARD', 'TITAN_FOUNDRY', 'VOID_FRONTIER', 'COLOSSUS_ARENA'],
    shrinkingBoundaryDefault: true,
    cinematicDestructionSec: 1.8,
    competitiveDestructionSec: 0.9,
    victoryConditions: ['TITAN_DEFEAT', 'TEAM_ELIMINATION', 'SURVIVAL_TIME'],
    teams: [
      {
        id: 'BOSS',
        label: 'Nemesis Boss',
        faction: 'BOSS',
        colorHex: '#dc2626',
        minSlots: 1,
        maxSlots: 1,
        isTitanTeam: true,
        defaultRole: 'BOSS',
        individualLives: 1,
        sharedTeamLives: 0,
        spawnDelaySec: 2.0,
        healthScale: 1.75,
        shieldScale: 1.5,
        damageScale: 1.32,
      },
      {
        id: 'SURVIVORS',
        label: 'Survivors',
        faction: 'SURVIVORS',
        colorHex: '#10b981',
        minSlots: 1,
        maxSlots: 7,
        isTitanTeam: false,
        defaultRole: 'SURVIVOR',
        individualLives: 2,
        sharedTeamLives: 0,
        spawnDelaySec: 2.2,
        healthScale: 0.85,
        shieldScale: 0.85,
        damageScale: 0.92,
      },
    ],
  },

  // ── PHASE 2: EXPANDABLE VARIANTS (VALIDATED & TEST-VERIFIED) ─────────────
  TITAN_CLASH: {
    id: 'TITAN_CLASH',
    name: 'Titan Clash',
    shortTag: '1v1',
    description: 'Duel of two super-heavy Juggernaut warships across high-energy orbital cover.',
    releaseStatus: 'VALIDATED',
    legacyMode: 'APEX_PREDATOR',
    maxPlayers: 2,
    minPlayers: 1,
    aiFillEnabled: true,
    juggernautCanBeAI: true,
    allowRanked: true,
    allowOvertime: true,
    allowSuddenDeath: true,
    overtimeSeconds: 45,
    defaultDurationSeconds: 180,
    recommendedArenaId: 'COLOSSUS_ARENA',
    allowedArenas: ['ORBITAL_WARZONE', 'TITAN_FOUNDRY', 'VOID_FRONTIER', 'COLOSSUS_ARENA'],
    shrinkingBoundaryDefault: true,
    cinematicDestructionSec: 1.8,
    competitiveDestructionSec: 0.8,
    victoryConditions: ['TITAN_DEFEAT', 'INDIVIDUAL_ELIMINATION', 'SUDDEN_DEATH'],
    teams: [
      {
        id: 'ALPHA',
        label: 'Alpha Titan',
        faction: 'ALPHA',
        colorHex: '#ef4444',
        minSlots: 1,
        maxSlots: 1,
        isTitanTeam: true,
        defaultRole: 'JUGGERNAUT',
        individualLives: 2,
        sharedTeamLives: 0,
        spawnDelaySec: 2.5,
        healthScale: 1.25,
        shieldScale: 1.2,
        damageScale: 1.15,
      },
      {
        id: 'BETA',
        label: 'Beta Titan',
        faction: 'BETA',
        colorHex: '#38bdf8',
        minSlots: 1,
        maxSlots: 1,
        isTitanTeam: true,
        defaultRole: 'JUGGERNAUT',
        individualLives: 2,
        sharedTeamLives: 0,
        spawnDelaySec: 2.5,
        healthScale: 1.25,
        shieldScale: 1.2,
        damageScale: 1.15,
      },
    ],
  },

  DOUBLE_THREAT: {
    id: 'DOUBLE_THREAT',
    name: 'Double Threat',
    shortTag: '2v6',
    description: 'Two coordinated Juggernauts clash against a six-ship Hunter strike wing with shared team lives.',
    releaseStatus: 'VALIDATED',
    legacyMode: 'APEX_PREDATOR',
    maxPlayers: 8,
    minPlayers: 1,
    aiFillEnabled: true,
    juggernautCanBeAI: true,
    allowRanked: true,
    allowOvertime: true,
    allowSuddenDeath: true,
    overtimeSeconds: 30,
    defaultDurationSeconds: 210,
    recommendedArenaId: 'TITAN_FOUNDRY',
    allowedArenas: ['ORBITAL_WARZONE', 'ASTEROID_GRAVEYARD', 'TITAN_FOUNDRY', 'VOID_FRONTIER', 'COLOSSUS_ARENA'],
    shrinkingBoundaryDefault: false,
    cinematicDestructionSec: 1.6,
    competitiveDestructionSec: 0.9,
    victoryConditions: ['SHARED_TEAM_LIVES', 'TEAM_ELIMINATION', 'TIME_EXPIRY_SCORE'],
    teams: [
      {
        id: 'TITAN',
        label: 'Twin Titans',
        faction: 'TITAN',
        colorHex: '#f97316',
        minSlots: 2,
        maxSlots: 2,
        isTitanTeam: true,
        defaultRole: 'JUGGERNAUT',
        individualLives: 2,
        sharedTeamLives: 4,
        spawnDelaySec: 2.5,
        healthScale: 1.2,
        shieldScale: 1.18,
        damageScale: 1.15,
      },
      {
        id: 'SWARM',
        label: 'Hunter Wing',
        faction: 'SWARM',
        colorHex: '#00e5ff',
        minSlots: 2,
        maxSlots: 6,
        isTitanTeam: false,
        defaultRole: 'HUNTER',
        individualLives: 3,
        sharedTeamLives: 10,
        spawnDelaySec: 2.0,
        healthScale: 0.95,
        shieldScale: 0.95,
        damageScale: 1.0,
      },
    ],
  },

  TITAN_DOMINION: {
    id: 'TITAN_DOMINION',
    name: 'Titan Dominion',
    shortTag: 'FFA',
    description: 'Free-for-all capital ship warzone where every pilot fights for sole dominion.',
    releaseStatus: 'VALIDATED',
    legacyMode: 'APEX_PREDATOR',
    maxPlayers: 8,
    minPlayers: 2,
    aiFillEnabled: true,
    juggernautCanBeAI: true,
    allowRanked: true,
    allowOvertime: true,
    allowSuddenDeath: true,
    overtimeSeconds: 30,
    defaultDurationSeconds: 210,
    recommendedArenaId: 'VOID_FRONTIER',
    allowedArenas: ['ORBITAL_WARZONE', 'ASTEROID_GRAVEYARD', 'TITAN_FOUNDRY', 'VOID_FRONTIER', 'COLOSSUS_ARENA'],
    shrinkingBoundaryDefault: true,
    cinematicDestructionSec: 1.5,
    competitiveDestructionSec: 0.8,
    victoryConditions: ['INDIVIDUAL_ELIMINATION', 'SUDDEN_DEATH', 'TIME_EXPIRY_SCORE'],
    teams: [
      {
        id: 'FFA',
        label: 'Dominion Captains',
        faction: 'FFA',
        colorHex: '#c084fc',
        minSlots: 2,
        maxSlots: 8,
        isTitanTeam: true,
        defaultRole: 'JUGGERNAUT',
        individualLives: 2,
        sharedTeamLives: 0,
        spawnDelaySec: 2.2,
        healthScale: 1.0,
        shieldScale: 1.0,
        damageScale: 1.05,
      },
    ],
  },

  TRIPLE_FACTION: {
    id: 'TRIPLE_FACTION',
    name: 'Triple Faction',
    shortTag: '3v3v2',
    description: 'Three rival space squadrons battle simultaneously for sector control and repair stations.',
    releaseStatus: 'VALIDATED',
    legacyMode: 'APEX_PREDATOR',
    maxPlayers: 8,
    minPlayers: 3,
    aiFillEnabled: true,
    juggernautCanBeAI: true,
    allowRanked: false,
    allowOvertime: true,
    allowSuddenDeath: true,
    overtimeSeconds: 35,
    defaultDurationSeconds: 240,
    recommendedArenaId: 'TITAN_FOUNDRY',
    allowedArenas: ['ORBITAL_WARZONE', 'ASTEROID_GRAVEYARD', 'TITAN_FOUNDRY', 'VOID_FRONTIER', 'COLOSSUS_ARENA'],
    shrinkingBoundaryDefault: false,
    cinematicDestructionSec: 1.5,
    competitiveDestructionSec: 0.9,
    victoryConditions: ['TEAM_ELIMINATION', 'SHARED_TEAM_LIVES', 'TIME_EXPIRY_SCORE'],
    teams: [
      {
        id: 'ALPHA',
        label: 'Crimson Vanguard',
        faction: 'ALPHA',
        colorHex: '#ef4444',
        minSlots: 1,
        maxSlots: 3,
        isTitanTeam: false,
        defaultRole: 'HUNTER',
        individualLives: 2,
        sharedTeamLives: 6,
        spawnDelaySec: 2.0,
        healthScale: 1.05,
        shieldScale: 1.0,
        damageScale: 1.0,
      },
      {
        id: 'BETA',
        label: 'Cobalt Syndicate',
        faction: 'BETA',
        colorHex: '#38bdf8',
        minSlots: 1,
        maxSlots: 3,
        isTitanTeam: false,
        defaultRole: 'HUNTER',
        individualLives: 2,
        sharedTeamLives: 6,
        spawnDelaySec: 2.0,
        healthScale: 1.05,
        shieldScale: 1.0,
        damageScale: 1.0,
      },
      {
        id: 'GAMMA',
        label: 'Emerald Collective',
        faction: 'GAMMA',
        colorHex: '#10b981',
        minSlots: 1,
        maxSlots: 2,
        isTitanTeam: true,
        defaultRole: 'JUGGERNAUT',
        individualLives: 3,
        sharedTeamLives: 6,
        spawnDelaySec: 2.2,
        healthScale: 1.2,
        shieldScale: 1.15,
        damageScale: 1.08,
      },
    ],
  },

  TITAN_SURVIVAL: {
    id: 'TITAN_SURVIVAL',
    name: 'Titan Survival',
    shortTag: 'CO-OP',
    description: 'Player squadron defends orbital space against an unrelenting AI Dreadnought and escorts.',
    releaseStatus: 'VALIDATED',
    legacyMode: 'SWARM_HUNT',
    maxPlayers: 8,
    minPlayers: 1,
    aiFillEnabled: true,
    juggernautCanBeAI: true,
    allowRanked: false,
    allowOvertime: false,
    allowSuddenDeath: false,
    overtimeSeconds: 0,
    defaultDurationSeconds: 210,
    recommendedArenaId: 'COLOSSUS_ARENA',
    allowedArenas: ['ORBITAL_WARZONE', 'ASTEROID_GRAVEYARD', 'TITAN_FOUNDRY', 'VOID_FRONTIER', 'COLOSSUS_ARENA'],
    shrinkingBoundaryDefault: true,
    cinematicDestructionSec: 1.8,
    competitiveDestructionSec: 1.0,
    victoryConditions: ['SURVIVAL_TIME', 'TITAN_DEFEAT', 'SHARED_TEAM_LIVES'],
    teams: [
      {
        id: 'SURVIVORS',
        label: 'Defense Squadron',
        faction: 'SURVIVORS',
        colorHex: '#10b981',
        minSlots: 1,
        maxSlots: 6,
        isTitanTeam: false,
        defaultRole: 'SURVIVOR',
        individualLives: 3,
        sharedTeamLives: 12,
        spawnDelaySec: 2.0,
        healthScale: 1.0,
        shieldScale: 1.0,
        damageScale: 1.0,
      },
      {
        id: 'BOSS',
        label: 'AI Siege Fleet',
        faction: 'BOSS',
        colorHex: '#dc2626',
        minSlots: 2,
        maxSlots: 2,
        isTitanTeam: true,
        defaultRole: 'BOSS',
        individualLives: 2,
        sharedTeamLives: 0,
        spawnDelaySec: 4.0,
        healthScale: 1.45,
        shieldScale: 1.35,
        damageScale: 1.15,
      },
    ],
  },
};

export const JUGGERNAUT_VARIANT_LIST: JuggernautVariantConfig[] = Object.values(JUGGERNAUT_VARIANTS);

export function getVariantConfig(id: string | undefined): JuggernautVariantConfig {
  if (id && id in JUGGERNAUT_VARIANTS) {
    return JUGGERNAUT_VARIANTS[id as JuggernautVariantId];
  }
  return JUGGERNAUT_VARIANTS.APEX_PREDATOR;
}

// ── PHASE 11: 5 EXPANDABLE 3D SPACE ARENAS ───────────────────────────────────
export interface JuggernautArenaEventDef {
  id: 'SOLAR_SURGE' | 'REACTOR_OVERLOAD' | 'METEOR_SHOWER' | 'SHIELD_DOMES' | 'LOW_GRAV_RIFT';
  name: string;
  description: string;
  intervalSec: number;
  durationSec: number;
}

export interface JuggernautArenaConfig {
  id: JuggernautArenaId;
  name: string;
  subtitle: string;
  description: string;
  platformRadius: number;
  maxAltitude: number;
  minAltitude: number;
  skyTopHex: string;
  fogHex: string;
  fogDensity: number;
  deckColorHex: string;
  accentPrimaryHex: string;
  accentSecondaryHex: string;
  asteroidCount: number;
  destructibleCount: number;
  repairStationCount: number;
  turretCount: number;
  protectionZoneCount: number;
  movingHazardCount: number;
  dynamicEvents: JuggernautArenaEventDef[];
  environmentType: 'ORBITAL' | 'ASTEROID' | 'FOUNDRY' | 'VOID' | 'COLOSSUS';
}

export const JUGGERNAUT_ARENAS: Record<JuggernautArenaId, JuggernautArenaConfig> = {
  ORBITAL_WARZONE: {
    id: 'ORBITAL_WARZONE',
    name: 'Orbital Warzone',
    subtitle: 'High-Orbit Bastion Deck',
    description: 'Armored orbital combat disk ringed by distant carrier spires, twin repair docks, and destructible relay pylons.',
    platformRadius: 1450,
    maxAltitude: 440,
    minAltitude: -280,
    skyTopHex: '#040916',
    fogHex: '#060c1b',
    fogDensity: 0.00018,
    deckColorHex: '#152033',
    accentPrimaryHex: '#ef4444',
    accentSecondaryHex: '#00e5ff',
    asteroidCount: 36,
    destructibleCount: 8,
    repairStationCount: 2,
    turretCount: 2,
    protectionZoneCount: 2,
    movingHazardCount: 2,
    dynamicEvents: [
      { id: 'SHIELD_DOMES', name: 'Aegis Relay Activation', description: 'Protection domes power online across flanking lanes.', intervalSec: 45, durationSec: 16 },
      { id: 'SOLAR_SURGE', name: 'Orbital Solar Surge', description: 'Reactor regeneration rises by 25% briefly.', intervalSec: 65, durationSec: 14 },
    ],
    environmentType: 'ORBITAL',
  },
  ASTEROID_GRAVEYARD: {
    id: 'ASTEROID_GRAVEYARD',
    name: 'Asteroid Graveyard',
    subtitle: 'Drifting Ore Field',
    description: 'Dense 3D rock clusters and shattered derelicts offering vertical cover, tight drift lines, and ambush pockets.',
    platformRadius: 1520,
    maxAltitude: 520,
    minAltitude: -320,
    skyTopHex: '#07060d',
    fogHex: '#100c18',
    fogDensity: 0.00022,
    deckColorHex: '#241f2a',
    accentPrimaryHex: '#f59e0b',
    accentSecondaryHex: '#38bdf8',
    asteroidCount: 110,
    destructibleCount: 12,
    repairStationCount: 2,
    turretCount: 1,
    protectionZoneCount: 2,
    movingHazardCount: 4,
    dynamicEvents: [
      { id: 'METEOR_SHOWER', name: 'Ore Drift Squall', description: 'High-velocity asteroids sweep across the upper sector.', intervalSec: 40, durationSec: 15 },
      { id: 'LOW_GRAV_RIFT', name: 'Magnetic Drift Rift', description: 'Boost recharge increases across the canyon.', intervalSec: 70, durationSec: 18 },
    ],
    environmentType: 'ASTEROID',
  },
  TITAN_FOUNDRY: {
    id: 'TITAN_FOUNDRY',
    name: 'Titan Foundry',
    subtitle: 'Dreadnought Drydock',
    description: 'Industrial shipyard framed by glowing gantry arcs, moving crane arms, automated repair bays, and plasma vents.',
    platformRadius: 1480,
    maxAltitude: 460,
    minAltitude: -280,
    skyTopHex: '#0c0705',
    fogHex: '#180c08',
    fogDensity: 0.0002,
    deckColorHex: '#262120',
    accentPrimaryHex: '#f97316',
    accentSecondaryHex: '#fbbf24',
    asteroidCount: 24,
    destructibleCount: 10,
    repairStationCount: 3,
    turretCount: 3,
    protectionZoneCount: 2,
    movingHazardCount: 3,
    dynamicEvents: [
      { id: 'REACTOR_OVERLOAD', name: 'Smelter Venting', description: 'Central foundry rings emit high-heat bursts.', intervalSec: 42, durationSec: 14 },
      { id: 'SHIELD_DOMES', name: 'Drydock Containment', description: 'Repair bays pulse emergency hull restoration.', intervalSec: 60, durationSec: 16 },
    ],
    environmentType: 'FOUNDRY',
  },
  VOID_FRONTIER: {
    id: 'VOID_FRONTIER',
    name: 'Void Frontier',
    subtitle: 'Deep-Space Horizon Rift',
    description: 'Wide-open cerulean-violet rift arena with giant rotating warp gates, long railgun sightlines, and sparse floating cover.',
    platformRadius: 1680,
    maxAltitude: 580,
    minAltitude: -360,
    skyTopHex: '#050414',
    fogHex: '#090724',
    fogDensity: 0.00014,
    deckColorHex: '#14132d',
    accentPrimaryHex: '#a855f7',
    accentSecondaryHex: '#22d3ee',
    asteroidCount: 44,
    destructibleCount: 6,
    repairStationCount: 2,
    turretCount: 2,
    protectionZoneCount: 3,
    movingHazardCount: 2,
    dynamicEvents: [
      { id: 'LOW_GRAV_RIFT', name: 'Subspace Slipstream', description: 'All ships receive enhanced boost momentum.', intervalSec: 48, durationSec: 16 },
      { id: 'SOLAR_SURGE', name: 'Nebula Capacitor Wave', description: 'Directional shields regenerate 35% faster.', intervalSec: 68, durationSec: 15 },
    ],
    environmentType: 'VOID',
  },
  COLOSSUS_ARENA: {
    id: 'COLOSSUS_ARENA',
    name: 'Colossus Arena',
    subtitle: 'Championship War Ring',
    description: 'Symmetrical competitive dome surrounded by monumental ring arches, balanced cover pillars, and clean sightlines.',
    platformRadius: 1380,
    maxAltitude: 420,
    minAltitude: -240,
    skyTopHex: '#030812',
    fogHex: '#051020',
    fogDensity: 0.00017,
    deckColorHex: '#111b2c',
    accentPrimaryHex: '#38bdf8',
    accentSecondaryHex: '#10b981',
    asteroidCount: 18,
    destructibleCount: 8,
    repairStationCount: 2,
    turretCount: 2,
    protectionZoneCount: 2,
    movingHazardCount: 2,
    dynamicEvents: [
      { id: 'SHIELD_DOMES', name: 'Arena Shield Cycle', description: 'Symmetrical protection zones ignite near mid-ring.', intervalSec: 45, durationSec: 15 },
      { id: 'REACTOR_OVERLOAD', name: 'Core Overdrive Pulse', description: 'Elevated reactor output sparks competitive clashes.', intervalSec: 65, durationSec: 12 },
    ],
    environmentType: 'COLOSSUS',
  },
};

export const JUGGERNAUT_ARENA_LIST: JuggernautArenaConfig[] = Object.values(JUGGERNAUT_ARENAS);

export function getArenaConfig(id: string | undefined): JuggernautArenaConfig {
  if (id && id in JUGGERNAUT_ARENAS) {
    return JUGGERNAUT_ARENAS[id as JuggernautArenaId];
  }
  return JUGGERNAUT_ARENAS.ORBITAL_WARZONE;
}

// ── PHASE 15: 12 OPTIONAL TRAINING CENTRE MODULES ────────────────────────────
export type JuggernautTrainingModuleId =
  | 'BASIC_FLIGHT'
  | 'BOOST_DRIFT'
  | 'EVASIVE_MANEUVERS'
  | 'WEAPON_MASTERY'
  | 'TARGET_LOCK_LEAD'
  | 'DEFENSIVE_SHIELDS'
  | 'REACTOR_ENERGY'
  | 'COMPONENT_DAMAGE'
  | 'TRANSFORMATIONS'
  | 'CLASS_PRACTICE'
  | 'AI_DUEL'
  | 'SWARM_SANDBOX';

export interface TrainingModuleDefinition {
  id: JuggernautTrainingModuleId;
  title: string;
  category: 'FLIGHT' | 'COMBAT' | 'SYSTEMS' | 'PRACTICE';
  durationHint: string;
  description: string;
  objectiveHint: string;
  enemyCount: number;
  infiniteEnergy?: boolean;
  startDamagedComponents?: boolean;
  recommendedArena: JuggernautArenaId;
}

export const TRAINING_MODULES: TrainingModuleDefinition[] = [
  { id: 'BASIC_FLIGHT', title: '3D Flight Fundamentals', category: 'FLIGHT', durationHint: '2 min', description: 'Master acceleration, inertia, vertical thrusters, pitch/yaw/roll, and braking.', objectiveHint: 'Pilot through the orbital airspace and test reverse thrust.', enemyCount: 0, recommendedArena: 'ORBITAL_WARZONE' },
  { id: 'BOOST_DRIFT', title: 'Boost Chains & Drift', category: 'FLIGHT', durationHint: '2 min', description: 'Chain boost surges with lateral drift turns while preserving momentum.', objectiveHint: 'Build a 3x boost chain around the mid-ring.', enemyCount: 1, recommendedArena: 'COLOSSUS_ARENA' },
  { id: 'EVASIVE_MANEUVERS', title: 'Barrel Rolls & Evasion', category: 'FLIGHT', durationHint: '2 min', description: 'Break incoming target locks with timed barrel rolls and evade dashes.', objectiveHint: 'Evade incoming shots from a slow sparring drone.', enemyCount: 2, recommendedArena: 'ASTEROID_GRAVEYARD' },
  { id: 'WEAPON_MASTERY', title: 'Modular Weapons Lab', category: 'COMBAT', durationHint: '3 min', description: 'Practice Primary, Secondary, Special, and Signature weapon slots and heat.', objectiveHint: 'Fire all 4 weapon slots against training hulks.', enemyCount: 3, recommendedArena: 'ORBITAL_WARZONE' },
  { id: 'TARGET_LOCK_LEAD', title: 'Predictive Lead & Multi-Lock', category: 'COMBAT', durationHint: '3 min', description: 'Aim using the predictive lead reticle and cycle targets cleanly.', objectiveHint: 'Engage moving targets with predictive fire.', enemyCount: 3, recommendedArena: 'VOID_FRONTIER' },
  { id: 'DEFENSIVE_SHIELDS', title: 'Directional Shield Arcs', category: 'SYSTEMS', durationHint: '3 min', description: 'Rotate intact shield arcs toward fire and deploy countermeasures/barriers.', objectiveHint: 'Block incoming attacks across front, flank, and rear arcs.', enemyCount: 2, recommendedArena: 'COLOSSUS_ARENA' },
  { id: 'REACTOR_ENERGY', title: 'Reactor Routing & Heat', category: 'SYSTEMS', durationHint: '2 min', description: 'Shift energy live between Weapons, Shields, and Engines (keys 1–4).', objectiveHint: 'Test balanced, attack, shield, and speed presets without overheating.', enemyCount: 2, infiniteEnergy: false, recommendedArena: 'TITAN_FOUNDRY' },
  { id: 'COMPONENT_DAMAGE', title: 'Component Recovery & Repair', category: 'SYSTEMS', durationHint: '3 min', description: 'Experience damaged engine/weapon/sensor penalties and visit a repair station.', objectiveHint: 'Fly into a glowing green repair bay to restore damaged systems.', enemyCount: 1, startDamagedComponents: true, recommendedArena: 'TITAN_FOUNDRY' },
  { id: 'TRANSFORMATIONS', title: 'Multi-Stage Transformations', category: 'SYSTEMS', durationHint: '2 min', description: 'Toggle ship transformations (T) to inspect geometry shifts and stat boosts.', objectiveHint: 'Trigger Stage 1 and Apex Stage 2 transformation.', enemyCount: 1, infiniteEnergy: true, recommendedArena: 'VOID_FRONTIER' },
  { id: 'CLASS_PRACTICE', title: '10-Class Test Flight', category: 'PRACTICE', durationHint: 'Open', description: 'Freely test any of the 10 spaceship classes in an open live firing range.', objectiveHint: 'Test flight feel, weapons, and transformation.', enemyCount: 2, infiniteEnergy: true, recommendedArena: 'COLOSSUS_ARENA' },
  { id: 'AI_DUEL', title: '1v1 AI Duel', category: 'PRACTICE', durationHint: '3 min', description: 'Spar against a single tactical AI opponent at your chosen difficulty.', objectiveHint: 'Defeat the AI duel ship using full layered combat.', enemyCount: 1, recommendedArena: 'COLOSSUS_ARENA' },
  { id: 'SWARM_SANDBOX', title: 'Swarm Combat Sandbox', category: 'PRACTICE', durationHint: 'Open', description: 'Fight multiple AI hunters to drill crowd control and energy management.', objectiveHint: 'Eliminate incoming wave ships.', enemyCount: 4, recommendedArena: 'ASTEROID_GRAVEYARD' },
];
