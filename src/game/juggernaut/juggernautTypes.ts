/**
 * VOID-RIDER 3D — JUGGERNAUT SPACE COMBAT TYPES & CONSTANTS
 * Backward-compatible types extended for:
 * - 7 Match Variants (APEX_PREDATOR, SWARM_HUNT, TITAN_CLASH, DOUBLE_THREAT, TITAN_DOMINION, TRIPLE_FACTION, TITAN_SURVIVAL)
 * - 10 Spaceship Classes & Multi-Stage Transformations
 * - 5 Full-3D Space Arenas & Dynamic Events
 * - Directional Shields, Reactor Energy Distribution, Layered Component Damage
 * - 6 Fair AI Difficulties & Personalities
 * - Spectator Modes, Replay Playback, Training Centre, Ranked Analytics
 */
import * as THREE from 'three';
import { SpaceshipClassId, WeaponSlotType } from './juggernautClasses';
import { JuggernautArenaId, JuggernautTrainingModuleId, JuggernautVariantId } from './juggernautVariants';
import { AIPersonality, JuggernautAIDifficulty } from './juggernautAI';
import {
  ComponentHealthState,
  DirectionalShieldState,
  FlightRuntimeState,
  ReactorPreset,
  ReactorState,
  ShieldArc,
  TransformationState,
  WeaponSlotRuntime,
} from './juggernautSystems';
import { JuggernautReplayData } from './juggernautProgression';
import type {
  AbilityActivationType,
  AbilityExecutionStatus,
  AbilityTargetType,
} from './juggernautAbilities';

export type JuggernautCombatMode = 'APEX_PREDATOR' | 'SWARM_HUNT';
export type JuggernautRole = 'JUGGERNAUT' | 'HUNTER' | 'BOSS' | 'SURVIVOR';
export type JuggernautFaction =
  | 'TITAN'
  | 'SWARM'
  | 'BOSS'
  | 'SURVIVORS'
  | 'ALPHA'
  | 'BETA'
  | 'GAMMA'
  | 'FFA';

export type SpectatorCameraMode = 'NONE' | 'FREE' | 'FOLLOW_PLAYER' | 'FOLLOW_TITAN';
export type CombatCameraMode = 'THIRD_PERSON' | 'COCKPIT' | 'COMBAT' | 'CINEMATIC' | 'FREE' | 'SPECTATOR';
export type FlightAssistMode = 'ASSISTED' | 'HYBRID' | 'MANUAL';
export type HudLayoutMode = 'AUTO' | 'DESKTOP' | 'MOBILE' | 'GAMEPAD';

export interface ClassAbilitySlotState {
  slotIndex: 1 | 2 | 3 | 4 | 5 | 6;
  id: string;
  name: string;
  shortName: string;
  description: string;
  cooldownSeconds: number;
  currentCooldown: number;
  energyCost: number;
  heatCost: number;
  activeRemaining: number;
  isUltimate: boolean;
  ready: boolean;
  iconKey: string;
  accentColor: 'cyan' | 'emerald' | 'amber' | 'purple' | 'red' | 'gold';
  keyLabel: string;
  gamepadLabel: string;
  activationType?: AbilityActivationType;
  targetType?: AbilityTargetType;
  status?: AbilityExecutionStatus;
  statusReason?: string;
  range?: number;
  chargeTimeSeconds?: number;
  chargeProgress?: number;
  interruptible?: boolean;
  requiresTarget?: boolean;
  targetValid?: boolean;
}

export interface TeamScoreEntry {
  faction: JuggernautFaction;
  label: string;
  aliveCount: number;
  totalCount: number;
  kills: number;
  colorHex: string;
  isTitanSide: boolean;
}

export interface CombatAbility {
  id: string;
  name: string;
  description: string;
  cooldownSeconds: number;
  currentCooldown: number;
  durationSeconds?: number;
  activeTimeRemaining?: number;
  keyLabel: string;
  slot?: WeaponSlotType;
  ammo?: number;
  maxAmmo?: number;
}

export interface ShipTransformRig {
  leftWingPivot?: THREE.Object3D;
  rightWingPivot?: THREE.Object3D;
  topFinPivot?: THREE.Object3D;
  podLeft?: THREE.Object3D;
  podRight?: THREE.Object3D;
  reactorCore?: THREE.Mesh;
  reactorRing?: THREE.Object3D;
  engineFlares: THREE.Mesh[];
  emissiveMaterials: THREE.MeshStandardMaterial[];
  plumeMaterials?: THREE.ShaderMaterial[];
  shieldShell?: THREE.Mesh;
  shieldMaterial?: THREE.ShaderMaterial;
  droneGroup?: THREE.Group;
  baseLeftWingRotZ: number;
  baseRightWingRotZ: number;
  basePodOffset: number;
}

export interface CombatShipState {
  id: string;
  name: string;
  role: JuggernautRole;
  faction: JuggernautFaction;
  isPlayer: boolean;
  shipDefId: string;
  classId: SpaceshipClassId;
  cosmeticId: string;
  personality: AIPersonality;
  isTitan: boolean;
  upgradeLevel: number;

  // Transform
  position: THREE.Vector3;
  rotation: THREE.Euler;
  velocity: THREE.Vector3;
  forward: THREE.Vector3;
  targetPosition?: THREE.Vector3;
  targetShipId?: string;

  // Legacy Core Stats (synchronized from components/shields for full compatibility)
  health: number;
  maxHealth: number;
  shield: number;
  maxShield: number;
  shieldRegenRate: number;

  // Upgraded Layered Systems
  components: ComponentHealthState;
  shields: DirectionalShieldState;
  reactor: ReactorState;
  transformation: TransformationState;
  flight: FlightRuntimeState;
  weaponSlots: Record<WeaponSlotType, WeaponSlotRuntime>;

  // Lives & Respawning
  livesRemaining: number;
  maxLives: number;
  respawnTimer: number;
  spawnInvulnTimer: number;
  isEliminatedPermanently: boolean;

  // State flags
  isAlive: boolean;
  isDisabled: boolean;
  reviveProgress: number;
  revivingShipId?: string;

  // Flight dynamics
  maxSpeed: number;
  turnSpeed: number;
  acceleration: number;
  boostMultiplier: number;
  isBoosting: boolean;
  boostCharge: number;

  // Combat stats
  primaryDamage: number;
  primaryFireRate: number;
  fireCooldown: number;
  attackRange: number;

  // Abilities
  abilities: Record<string, CombatAbility>;

  // Visuals
  mesh?: THREE.Group;
  rig?: ShipTransformRig;
  trailMesh?: THREE.Line;
  shieldMesh?: THREE.Mesh;
  reviveBeamMesh?: THREE.Line;
  hitFlashTimer: number;
  underFireTimer: number;

  // AI cadence
  aiDecisionTimer: number;
  aiStance: 'ENGAGE' | 'FLANK' | 'RETREAT_REPAIR' | 'KITE' | 'OVERWHELM';
  aiDesiredRange: number;

  // Match telemetry
  kills: number;
  deaths: number;
  damageDealt: number;
  damageTaken: number;
  componentHits: number;
  shotsFired: number;
  shotsHit: number;
  transformationsUsed: number;
  revivesDone: number;
}

export interface CombatProjectile {
  id: string;
  ownerId: string;
  ownerRole: JuggernautRole;
  faction: JuggernautFaction;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  damage: number;
  radius: number;
  lifetime: number;
  color: THREE.Color;
  mesh?: THREE.Mesh;
  isHeavy?: boolean;
  piercing?: boolean;
  homing?: boolean;
  targetId?: string;
  splashRadius?: number;
}

export interface CombatBeamEffect {
  id: string;
  line: THREE.Line;
  lifetime: number;
  maxLifetime: number;
}

export interface DefensiveTrap {
  id: string;
  ownerId: string;
  position: THREE.Vector3;
  radius: number;
  damage: number;
  slowFactor: number;
  duration: number;
  lifetime: number;
  detonated: boolean;
  mesh?: THREE.Group;
}

export interface ShockwaveEffect {
  id: string;
  position: THREE.Vector3;
  currentRadius: number;
  maxRadius: number;
  expansionSpeed: number;
  damage: number;
  force: number;
  faction: JuggernautFaction;
  mesh?: THREE.Mesh;
}

export interface CombatNotification {
  id: string;
  text: string;
  type: 'KILL' | 'REVIVE' | 'ABILITY' | 'WARNING' | 'ALERT' | 'TRANSFORM' | 'REPAIR' | 'EVENT';
  timestamp: number;
  colorClass: string;
}

export interface JuggernautMatchConfig {
  mode: JuggernautCombatMode;
  variantId?: JuggernautVariantId;
  arenaId?: JuggernautArenaId;
  playerRole: JuggernautRole;
  playerShipId: string;
  playerClassId?: SpaceshipClassId;
  playerCosmeticId?: string;
  difficulty: 'STANDARD' | 'VETERAN' | 'ELITE' | JuggernautAIDifficulty;
  matchDurationSeconds: number;
  shrinkingBoundary?: boolean;
  ranked?: boolean;
  trainingModuleId?: JuggernautTrainingModuleId;
  replayData?: JuggernautReplayData;
  customRoomCode?: string;
  isMultiplayer?: boolean;
}

export interface JuggernautMatchStats {
  matchId?: string;
  mode: JuggernautCombatMode;
  variantId?: JuggernautVariantId;
  arenaId?: JuggernautArenaId;
  playerClassId?: SpaceshipClassId;
  playerRole: JuggernautRole;
  winningFaction: JuggernautFaction;
  victory: boolean;
  reason: string;
  matchTimeSeconds: number;
  totalDamageDealt: number;
  totalDamageTaken: number;
  shipsEliminated: number;
  shipsRemaining: number;
  revivesCompleted: number;
  accuracyPercent: number;
  creditsEarned: number;
  xpEarned: number;
  eloDelta?: number;
  newElo?: number;
  componentHits?: number;
  transformationsUsed?: number;
  deaths?: number;
  ranked?: boolean;
  startingLives?: number;
  maxLives?: number;
  livesConsumed?: number;
  remainingLives?: number;
  eliminatedByLives?: boolean;
  replayId?: string;
  factionSummary?: Array<{
    faction: string;
    kills: number;
    damage: number;
    alive: number;
    sharedLives: number;
  }>;
}

export interface JuggernautCombatTelemetry {
  isActive: boolean;
  isPaused: boolean;
  mode: JuggernautCombatMode;
  variantId: JuggernautVariantId;
  arenaId: JuggernautArenaId;
  arenaName: string;
  difficulty: JuggernautAIDifficulty;
  ranked: boolean;
  isOvertime: boolean;
  isTraining: boolean;
  trainingModuleId?: JuggernautTrainingModuleId;
  trainingObjectiveHint?: string;
  activeArenaEvent?: { name: string; description: string; remainingSec: number } | null;

  playerRole: JuggernautRole;
  playerFaction: JuggernautFaction;
  playerClassId: SpaceshipClassId;
  timeRemainingSeconds: number;
  totalMatchSeconds: number;

  // Player Core & Layered State
  playerHealth: number;
  playerMaxHealth: number;
  playerShield: number;
  playerMaxShield: number;
  playerSpeedKmh: number;
  playerIsAlive: boolean;
  playerIsDisabled: boolean;
  playerReviveProgress: number;
  playerBoostCharge: number;
  playerBoostMax: number;
  playerBoostChain: number;
  playerIsDrifting: boolean;
  playerIsBraking: boolean;
  playerCloaked: boolean;
  playerInRepairStation: boolean;
  playerAbilities: Record<string, CombatAbility>;

  // Upgraded Systems Telemetry
  playerDirectionalShields: {
    front: number;
    rear: number;
    left: number;
    right: number;
    maxPerArc: number;
    lastHitArc: ShieldArc | null;
    barrierActive: boolean;
    emergencyActive: boolean;
    dronesActive: boolean;
    countermeasures: number;
  };
  playerComponents: ComponentHealthState;
  playerReactor: {
    energy: number;
    maxEnergy: number;
    heat: number;
    maxHeat: number;
    overheated: boolean;
    emergencyPowerActive: boolean;
    emergencyPowerCooldown: number;
    distribution: { weapons: number; shields: number; engines: number };
    preset: ReactorPreset;
  };
  playerTransformation: TransformationState;

  // Boss / Titan Master bar
  bossOrTitanShip?: {
    id: string;
    name: string;
    role: JuggernautRole;
    health: number;
    maxHealth: number;
    shield: number;
    maxShield: number;
    isEnraged?: boolean;
    stage?: number;
    isChargingAreaAttack?: boolean;
    areaAttackChargePercent?: number;
  };

  // Fleet state & team summary
  allShips: Array<{
    id: string;
    name: string;
    role: JuggernautRole;
    faction: JuggernautFaction;
    classId: SpaceshipClassId;
    isPlayer: boolean;
    isTitan: boolean;
    health: number;
    maxHealth: number;
    shield: number;
    maxShield: number;
    livesRemaining: number;
    maxLives: number;
    stage: number;
    isAlive: boolean;
    isDisabled: boolean;
    distanceToPlayer: number;
    relX: number; // radar normalized -1..1
    relZ: number;
  }>;
  sharedTeamLives: Record<string, number>;

  // Targeting (with predictive lead & multi-target)
  lockedTarget?: {
    id: string;
    name: string;
    health: number;
    maxHealth: number;
    shield: number;
    maxShield: number;
    distance: number;
    screenX?: number; // 0..1 projected
    screenY?: number;
    leadScreenX?: number;
    leadScreenY?: number;
  };
  multiLockCount: number;
  maxMultiTargets: number;

  // Arena & Boundary & Platform Deck
  arenaRadius: number;
  platformRadius: number;
  deckElevation: number;
  playerAltitude: number;
  distanceFromCenter: number;
  distanceToPlatformEdge: number;
  isNearBoundary: boolean;
  isNearPlatformEdge: boolean;
  isFallingOffPlatform: boolean;
  isOutOfBounds: boolean;

  // Spectator & Replay
  spectatorMode: SpectatorCameraMode;
  spectatorTargetName?: string;
  isReplayMode: boolean;
  replayTimeSec?: number;
  replayDurationSec?: number;
  replayPlaying?: boolean;
  replaySpeed?: number;

  // Feed & Events
  notifications: CombatNotification[];
  playerDamageFlash: boolean;

  // Limited Life System
  lifeTelemetry?: import('../lifeSystem').LifeTelemetry;

  // Unified HUD: EXACT 5-Ability Loadout (3 ACTIVE + 1 PASSIVE + 1 ULTIMATE), Camera, Flight Assist, Scores
  classAbilities?: ClassAbilitySlotState[];
  playerShipDefId?: string;
  playerShipName?: string;
  playerShipClassLabel?: string;
  shipHasEmp?: boolean;
  shipHasShieldAbility?: boolean;
  passiveAbility?: {
    id?: string;
    name: string;
    description: string;
    triggerCondition?: string;
    iconKey?: string;
    active: boolean;
  };
  ultimateCharge?: number; // 0..100
  ultimateActiveRemaining?: number;
  cameraMode?: CombatCameraMode;
  cameraZoom?: number;
  flightAssistMode?: FlightAssistMode;
  driftGauge?: number; // 0..100
  throttlePct?: number; // 0..100
  pitchDeg?: number;
  yawDeg?: number;
  rollDeg?: number;
  headingDeg?: number;
  strafeX?: number;
  verticalY?: number;
  teamScores?: TeamScoreEntry[];
  collisionWarning?: { active: boolean; distance: number; source: 'OBSTACLE' | 'BOUNDARY' | 'FLOOR' } | null;
  targetLocked?: boolean;
  connectionLabel?: string;
  gamepadConnected?: boolean;
  playerClassName?: string;
  playerClassCodename?: string;
  totalPlayers?: number;
  alivePlayers?: number;
  hasDefensiveDrones?: boolean;
  hasRepairAbility?: boolean;
  hasCloak?: boolean;
  activeWeaponName?: string;
  secondaryAmmo?: number;
  secondaryMaxAmmo?: number;
  secondaryCooldown?: number;
  transformEnergyNeeded?: number;
  transformMaxStage?: number;
  precisionLockActive?: boolean;
  overchargeWeaponsActive?: boolean;

  // Extended 6-Axis Flight Physics, Boost Heat/Overdrive & Manoeuvre Telemetry
  playerMaxSpeedKmh?: number;
  boostHeatPct?: number;
  boostOverheated?: boolean;
  boostMode?: 'IDLE' | 'STANDARD' | 'BURST' | 'DIRECTIONAL' | 'CHAIN' | 'OVERDRIVE';
  overdriveActive?: boolean;
  overdriveRemaining?: number;
  overdriveCooldown?: number;
  driftSlipAngleDeg?: number;
  driftBoostAssisted?: boolean;
  activeManoeuvre?: string | null;
  activeManoeuvreLabel?: string | null;
  manoeuvreCooldowns?: Record<string, number>;
  arcadeRealisticBalance?: number;
  forwardInput?: number;
  assistStabilizing?: boolean;
  assistAutoLeveling?: boolean;
  assistAutoBraking?: boolean;
  isTransforming?: boolean;

  // Extended Universal Ability Pipeline & Class 06–10 Active States
  markedTargetId?: string | null;
  silentApproachActive?: boolean;
  colossusModeActive?: boolean;
  artilleryProtocolActive?: boolean;
  reactiveArmourActive?: boolean;
  temporalAccelActive?: boolean;
  infiniteReactorActive?: boolean;
  abilityChargingSlot?: number | null;
  abilityChargingProgress?: number;
  abilityTargetFeedback?: string | null;

  // Match Finished
  isMatchOver: boolean;
  finalStats: JuggernautMatchStats | null;
}
