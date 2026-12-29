/**
 * VOID-RIDER 3D — PURE-TS COMBAT SIMULATION SYSTEMS
 *
 * Covers Phases 4, 5, 6, 7, 8, 9 with zero DOM / Three.js imports so both client and server
 * can run identical deterministic calculations and unit tests can validate every formula.
 *
 * Systems:
 * - Directional Shields (FRONT / REAR / LEFT / RIGHT) + Layered Armor + Energy Barrier
 * - Reactor Energy Distribution (Weapons / Shields / Engines summing to 100%) + Overheat
 * - Layered Component Damage (hull, armor, reactor, engines, weapons, targeting, sub-parts)
 * - Functional degradation & recovery (auto-regen, repair stations, class repair abilities)
 * - Modular Weapon Slots, Predictive Lead Tracking & Multi-Target Selection
 * - Multi-Stage Transformation State Machine (manual + automatic conditions)
 * - Hybrid 3D Flight Physics Helpers (momentum, drift, barrel roll, evade, boost chain)
 * - Intelligent Anti-Spawn-Camp Spawning Selector
 */

import {
  SpaceshipClassDefinition,
  TransformationStageConfig,
  WeaponSlotType,
} from './juggernautClasses';

export type ShieldArc = 'FRONT' | 'REAR' | 'LEFT' | 'RIGHT';

export interface DirectionalShieldState {
  front: number;
  rear: number;
  left: number;
  right: number;
  maxPerArc: number;
  regenDelayTimer: number;
  barrierActiveRemaining: number;
  emergencyProtectionRemaining: number;
  countermeasuresRemaining: number;
  countermeasureCooldown: number;
  dronesActiveRemaining: number;
  lastHitArc: ShieldArc | null;
}

export interface ReactorDistribution {
  weapons: number; // %
  shields: number; // %
  engines: number; // %
}

export type ReactorPreset = 'BALANCED' | 'WEAPONS' | 'SHIELDS' | 'ENGINES';

export interface ReactorState {
  energy: number;
  maxEnergy: number;
  heat: number;
  maxHeat: number;
  overheated: boolean;
  overheatLockoutTimer: number;
  emergencyPowerActive: boolean;
  emergencyPowerRemaining: number;
  emergencyPowerCooldown: number;
  distribution: ReactorDistribution;
  preset: ReactorPreset;
}

export interface ComponentHealthState {
  hull: number;
  maxHull: number;
  armor: number;
  maxArmor: number;
  reactor: number; // 0-100 integrity %
  engines: number; // 0-100 integrity %
  weapons: number; // 0-100 integrity %
  targeting: number; // 0-100 integrity %
  // Detailed ship components
  leftThruster: number; // 0-100
  rightThruster: number; // 0-100
  mainReactor: number; // 0-100
  sensorArray: number; // 0-100
  primaryMount: number; // 0-100
  shieldEmitter: number; // 0-100
}

export interface TransformationState {
  currentStage: number;
  maxStage: number;
  stageName: string;
  stageCode: string;
  activeRemaining: number;
  transitionCooldown: number;
  isTransforming: boolean;
  transitionProgress: number; // 0..1
  autoTriggeredStages: number[];
}

export interface WeaponSlotRuntime {
  slot: WeaponSlotType;
  ammo: number;
  maxAmmo: number;
  cooldown: number;
  reloadTimer: number;
  isReloading: boolean;
}

export interface FlightRuntimeState {
  boostCharge: number;
  boostMax: number;
  boostChainCount: number;
  boostChainTimer: number;
  isDrifting: boolean;
  isBraking: boolean;
  barrelRollTimer: number;
  barrelRollCooldown: number;
  barrelRollDirection: number; // -1 or +1
  evadeTimer: number;
  evadeCooldown: number;
  cloakRemaining: number;
}

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface LayeredDamageReport {
  shieldAbsorbed: number;
  armorMitigated: number;
  hullDamage: number;
  hitArc: ShieldArc;
  damagedComponent: string | null;
  destroyed: boolean;
  barrierBlocked: boolean;
}

export function createInitialShields(classDef: SpaceshipClassDefinition, shieldScale = 1): DirectionalShieldState {
  const maxPerArc = Math.round((classDef.coreStats.maxShieldTotal * shieldScale) / 4);
  return {
    front: maxPerArc,
    rear: maxPerArc,
    left: maxPerArc,
    right: maxPerArc,
    maxPerArc,
    regenDelayTimer: 0,
    barrierActiveRemaining: 0,
    emergencyProtectionRemaining: 0,
    countermeasuresRemaining: classDef.id === 'DEFENSIVE_FORTRESS' ? 6 : 3,
    countermeasureCooldown: 0,
    dronesActiveRemaining: 0,
    lastHitArc: null,
  };
}

export function createInitialReactor(classDef: SpaceshipClassDefinition): ReactorState {
  return {
    energy: classDef.coreStats.reactorMaxEnergy * 0.85,
    maxEnergy: classDef.coreStats.reactorMaxEnergy,
    heat: 0,
    maxHeat: classDef.coreStats.heatCapacity,
    overheated: false,
    overheatLockoutTimer: 0,
    emergencyPowerActive: false,
    emergencyPowerRemaining: 0,
    emergencyPowerCooldown: 0,
    distribution: { weapons: 34, shields: 33, engines: 33 },
    preset: 'BALANCED',
  };
}

export function createInitialComponents(
  classDef: SpaceshipClassDefinition,
  healthScale = 1,
  upgradeMult = 1
): ComponentHealthState {
  const maxHull = Math.round(classDef.coreStats.maxHull * healthScale * upgradeMult);
  const maxArmor = Math.round(classDef.coreStats.maxArmor * healthScale * upgradeMult);
  return {
    hull: maxHull,
    maxHull,
    armor: maxArmor,
    maxArmor,
    reactor: 100,
    engines: 100,
    weapons: 100,
    targeting: 100,
    leftThruster: 100,
    rightThruster: 100,
    mainReactor: 100,
    sensorArray: 100,
    primaryMount: 100,
    shieldEmitter: 100,
  };
}

export function createInitialTransformation(classDef: SpaceshipClassDefinition): TransformationState {
  const s0 = classDef.transformationStages[0];
  return {
    currentStage: 0,
    maxStage: Math.max(0, classDef.transformationStages.length - 1),
    stageName: s0?.name ?? 'Cruise Configuration',
    stageCode: s0?.code ?? 'STG-0',
    activeRemaining: 0,
    transitionCooldown: 0,
    isTransforming: false,
    transitionProgress: 1,
    autoTriggeredStages: [],
  };
}

export function createInitialWeaponRuntimes(classDef: SpaceshipClassDefinition): Record<WeaponSlotType, WeaponSlotRuntime> {
  const makeSlot = (slot: WeaponSlotType): WeaponSlotRuntime => ({
    slot,
    ammo: classDef.weapons[slot].ammoCapacity,
    maxAmmo: classDef.weapons[slot].ammoCapacity,
    cooldown: 0,
    reloadTimer: 0,
    isReloading: false,
  });
  return {
    PRIMARY: makeSlot('PRIMARY'),
    SECONDARY: makeSlot('SECONDARY'),
    SPECIAL: makeSlot('SPECIAL'),
    SIGNATURE: makeSlot('SIGNATURE'),
  };
}

export function createInitialFlightState(classDef: SpaceshipClassDefinition): FlightRuntimeState {
  return {
    boostCharge: classDef.flightProfile.boostCapacity,
    boostMax: classDef.flightProfile.boostCapacity,
    boostChainCount: 0,
    boostChainTimer: 0,
    isDrifting: false,
    isBraking: false,
    barrelRollTimer: 0,
    barrelRollCooldown: 0,
    barrelRollDirection: 1,
    evadeTimer: 0,
    evadeCooldown: 0,
    cloakRemaining: 0,
  };
}

export function getTotalShield(shields: DirectionalShieldState): number {
  return shields.front + shields.rear + shields.left + shields.right;
}

export function getMaxTotalShield(shields: DirectionalShieldState): number {
  return shields.maxPerArc * 4;
}

export function normalizeReactorDistribution(weapons: number, shields: number, engines: number): ReactorDistribution {
  const w = Math.max(10, weapons);
  const s = Math.max(10, shields);
  const e = Math.max(10, engines);
  const sum = w + s + e;
  const nw = Math.round((w / sum) * 100);
  const ns = Math.round((s / sum) * 100);
  const ne = Math.max(10, 100 - nw - ns);
  return { weapons: nw, shields: ns, engines: ne };
}

export function setReactorPreset(reactor: ReactorState, preset: ReactorPreset): ReactorDistribution {
  reactor.preset = preset;
  switch (preset) {
    case 'WEAPONS':
      reactor.distribution = { weapons: 56, shields: 22, engines: 22 };
      break;
    case 'SHIELDS':
      reactor.distribution = { weapons: 22, shields: 56, engines: 22 };
      break;
    case 'ENGINES':
      reactor.distribution = { weapons: 22, shields: 22, engines: 56 };
      break;
    default:
      reactor.distribution = { weapons: 34, shields: 33, engines: 33 };
      break;
  }
  return reactor.distribution;
}

export function activateEmergencyPower(reactor: ReactorState): boolean {
  if (reactor.emergencyPowerCooldown > 0 || reactor.emergencyPowerActive) return false;
  reactor.emergencyPowerActive = true;
  reactor.emergencyPowerRemaining = 6.0;
  reactor.emergencyPowerCooldown = 28.0;
  reactor.overheated = false;
  reactor.overheatLockoutTimer = 0;
  reactor.heat = Math.max(0, reactor.heat * 0.25);
  reactor.energy = Math.min(reactor.maxEnergy, reactor.energy + reactor.maxEnergy * 0.4);
  return true;
}

/**
 * Determine which directional shield arc faces an incoming hit vector.
 */
export function resolveShieldArc(
  shipForward: Vec3Like,
  shipRight: Vec3Like,
  incomingFromPos: Vec3Like,
  shipPos: Vec3Like
): ShieldArc {
  const dx = incomingFromPos.x - shipPos.x;
  const dy = incomingFromPos.y - shipPos.y;
  const dz = incomingFromPos.z - shipPos.z;
  const len = Math.hypot(dx, dy, dz) || 1;
  const nx = dx / len;
  const ny = dy / len;
  const nz = dz / len;

  const fwdDot = nx * shipForward.x + ny * shipForward.y + nz * shipForward.z;
  const rightDot = nx * shipRight.x + ny * shipRight.y + nz * shipRight.z;

  if (Math.abs(fwdDot) >= Math.abs(rightDot)) {
    return fwdDot >= 0 ? 'FRONT' : 'REAR';
  }
  return rightDot >= 0 ? 'RIGHT' : 'LEFT';
}

function getArcKey(arc: ShieldArc): 'front' | 'rear' | 'left' | 'right' {
  switch (arc) {
    case 'FRONT':
      return 'front';
    case 'REAR':
      return 'rear';
    case 'LEFT':
      return 'left';
    case 'RIGHT':
      return 'right';
  }
}

/**
 * Apply layered damage: Emergency/Barrier -> Directional Shield -> Armor Mitigation -> Hull + Component Degradation.
 */
export function applyLayeredDamage(
  rawDamage: number,
  hitArc: ShieldArc,
  components: ComponentHealthState,
  shields: DirectionalShieldState,
  classDef: SpaceshipClassDefinition,
  transformStage: TransformationStageConfig,
  options?: { piercing?: boolean; componentFocusBias?: 'RANDOM' | 'ENGINES' | 'WEAPONS' | 'REACTOR' | 'TARGETING'; rng?: () => number }
): LayeredDamageReport {
  const rng = options?.rng ?? Math.random;
  let remaining = Math.max(0, rawDamage);
  let barrierBlocked = false;

  if (shields.emergencyProtectionRemaining > 0) {
    remaining *= 0.25;
    barrierBlocked = true;
  }
  if (shields.barrierActiveRemaining > 0) {
    remaining *= 0.35;
    barrierBlocked = true;
  }

  shields.lastHitArc = hitArc;
  shields.regenDelayTimer = classDef.coreStats.shieldRegenDelaySec;

  const arcKey = getArcKey(hitArc);
  const currentArc = shields[arcKey];
  const shieldBypass = options?.piercing ? 0.35 : 0.0;
  const shieldTargetDmg = remaining * (1 - shieldBypass);
  const shieldAbsorbed = Math.min(currentArc, shieldTargetDmg);
  shields[arcKey] = Math.max(0, currentArc - shieldAbsorbed);
  remaining -= shieldAbsorbed;

  let armorMitigated = 0;
  let hullDamage = 0;
  let damagedComponent: string | null = null;

  if (remaining > 0) {
    const mitigation = Math.min(
      0.72,
      classDef.coreStats.armorMitigation * transformStage.statMultipliers.armorMitigation
    );
    if (components.armor > 0) {
      const reduced = remaining * (1 - mitigation);
      armorMitigated = remaining - reduced;
      const armorDmg = Math.min(components.armor, reduced * 0.72);
      components.armor = Math.max(0, components.armor - armorDmg);
      hullDamage = Math.max(0, reduced - armorDmg * 0.45);
    } else {
      hullDamage = remaining;
    }

    components.hull = Math.max(0, components.hull - hullDamage);

    // Component damage proportional to unshielded hit intensity
    const compDmg = Math.min(28, hullDamage * 0.42);
    if (compDmg > 1.5) {
      const bias = options?.componentFocusBias ?? 'RANDOM';
      if (bias === 'ENGINES' || (bias === 'RANDOM' && hitArc === 'REAR' && rng() < 0.6)) {
        components.engines = Math.max(15, components.engines - compDmg);
        if (rng() < 0.5) components.leftThruster = Math.max(15, components.leftThruster - compDmg);
        else components.rightThruster = Math.max(15, components.rightThruster - compDmg);
        damagedComponent = 'ENGINES';
      } else if (bias === 'WEAPONS' || (bias === 'RANDOM' && hitArc === 'FRONT' && rng() < 0.45)) {
        components.weapons = Math.max(20, components.weapons - compDmg);
        components.primaryMount = Math.max(20, components.primaryMount - compDmg * 0.9);
        damagedComponent = 'WEAPONS';
      } else if (bias === 'TARGETING' || (bias === 'RANDOM' && (hitArc === 'LEFT' || hitArc === 'RIGHT') && rng() < 0.42)) {
        components.targeting = Math.max(20, components.targeting - compDmg);
        components.sensorArray = Math.max(20, components.sensorArray - compDmg);
        damagedComponent = 'TARGETING';
      } else if (bias === 'REACTOR' || (bias === 'RANDOM' && rng() < 0.3)) {
        components.reactor = Math.max(20, components.reactor - compDmg * 0.85);
        components.mainReactor = Math.max(20, components.mainReactor - compDmg * 0.85);
        damagedComponent = 'REACTOR';
      } else {
        components.shieldEmitter = Math.max(20, components.shieldEmitter - compDmg * 0.7);
        damagedComponent = 'SHIELD_EMITTER';
      }
    }
  }

  return {
    shieldAbsorbed,
    armorMitigated,
    hullDamage,
    hitArc,
    damagedComponent,
    destroyed: components.hull <= 0,
    barrierBlocked,
  };
}

/**
 * Functional multipliers directly derived from component integrity.
 * Damaged engines slow the ship; damaged weapons lower cadence/damage;
 * damaged reactor penalizes energy regen; damaged targeting reduces lock range.
 */
export function getComponentPerformanceMultipliers(components: ComponentHealthState) {
  const thrusterAvg = (components.leftThruster + components.rightThruster) * 0.5;
  const engineIntegrity = (components.engines * 0.65 + thrusterAvg * 0.35) / 100;
  const weaponIntegrity = (components.weapons * 0.65 + components.primaryMount * 0.35) / 100;
  const reactorIntegrity = (components.reactor * 0.65 + components.mainReactor * 0.35) / 100;
  const targetingIntegrity = (components.targeting * 0.6 + components.sensorArray * 0.4) / 100;
  const shieldIntegrity = components.shieldEmitter / 100;

  return {
    speedMult: 0.55 + engineIntegrity * 0.45,
    turnMult: 0.62 + engineIntegrity * 0.38,
    fireRateMult: 0.58 + weaponIntegrity * 0.42,
    spreadPenaltyRad: (1 - weaponIntegrity) * 0.08,
    reactorRegenMult: 0.45 + reactorIntegrity * 0.55,
    lockRangeMult: 0.48 + targetingIntegrity * 0.52,
    shieldRegenMult: 0.45 + shieldIntegrity * 0.55,
  };
}

/**
 * Update reactor energy, cooling, overheat recovery, and directional shield recharge.
 */
export function tickReactorAndShields(
  dt: number,
  reactor: ReactorState,
  shields: DirectionalShieldState,
  components: ComponentHealthState,
  classDef: SpaceshipClassDefinition,
  transformStage: TransformationStageConfig,
  inRepairStation: boolean,
  arenaSolarSurgeActive: boolean
) {
  const perf = getComponentPerformanceMultipliers(components);

  // Reactor heat dissipation
  const emergencyBonus = reactor.emergencyPowerActive ? 1.45 : 1.0;
  const coolingRate = classDef.coreStats.heatDissipationPerSec * emergencyBonus;
  reactor.heat = Math.max(0, reactor.heat - coolingRate * dt);

  if (reactor.overheatLockoutTimer > 0) {
    reactor.overheatLockoutTimer = Math.max(0, reactor.overheatLockoutTimer - dt);
    if (reactor.overheatLockoutTimer === 0 && reactor.heat < reactor.maxHeat * 0.45) {
      reactor.overheated = false;
    }
  }

  if (reactor.emergencyPowerRemaining > 0) {
    reactor.emergencyPowerRemaining = Math.max(0, reactor.emergencyPowerRemaining - dt);
    if (reactor.emergencyPowerRemaining === 0) reactor.emergencyPowerActive = false;
  }
  if (reactor.emergencyPowerCooldown > 0) {
    reactor.emergencyPowerCooldown = Math.max(0, reactor.emergencyPowerCooldown - dt);
  }

  // Reactor energy recharge
  const surgeMult = arenaSolarSurgeActive ? 1.25 : 1.0;
  const energyRegen =
    classDef.coreStats.reactorRegenPerSec *
    transformStage.statMultipliers.reactorRegen *
    perf.reactorRegenMult *
    surgeMult *
    emergencyBonus;
  reactor.energy = Math.min(reactor.maxEnergy, reactor.energy + energyRegen * dt);

  // Timers on defensive systems
  shields.regenDelayTimer = Math.max(0, shields.regenDelayTimer - dt);
  shields.barrierActiveRemaining = Math.max(0, shields.barrierActiveRemaining - dt);
  shields.emergencyProtectionRemaining = Math.max(0, shields.emergencyProtectionRemaining - dt);
  shields.countermeasureCooldown = Math.max(0, shields.countermeasureCooldown - dt);
  shields.dronesActiveRemaining = Math.max(0, shields.dronesActiveRemaining - dt);

  // Directional shield recharge driven by reactor shield allocation
  const shieldAllocFactor = 0.55 + (reactor.distribution.shields / 100) * 1.35;
  const totalRegen =
    classDef.coreStats.shieldRegenRate *
    transformStage.statMultipliers.shieldRegen *
    perf.shieldRegenMult *
    shieldAllocFactor *
    (shields.dronesActiveRemaining > 0 ? 1.35 : 1.0);

  if (shields.regenDelayTimer <= 0 || shields.dronesActiveRemaining > 0 || inRepairStation) {
    const perArcRegen = (totalRegen / 4) * dt * (inRepairStation ? 2.2 : 1.0);
    shields.front = Math.min(shields.maxPerArc, shields.front + perArcRegen);
    shields.rear = Math.min(shields.maxPerArc, shields.rear + perArcRegen);
    shields.left = Math.min(shields.maxPerArc, shields.left + perArcRegen);
    shields.right = Math.min(shields.maxPerArc, shields.right + perArcRegen);
  }

  // Slow passive component recovery & rapid repair station restoration
  const repairRate = inRepairStation ? 18.0 : shields.dronesActiveRemaining > 0 ? 7.5 : 1.25;
  components.reactor = Math.min(100, components.reactor + repairRate * dt);
  components.engines = Math.min(100, components.engines + repairRate * dt);
  components.weapons = Math.min(100, components.weapons + repairRate * dt);
  components.targeting = Math.min(100, components.targeting + repairRate * dt);
  components.leftThruster = Math.min(100, components.leftThruster + repairRate * dt);
  components.rightThruster = Math.min(100, components.rightThruster + repairRate * dt);
  components.mainReactor = Math.min(100, components.mainReactor + repairRate * dt);
  components.sensorArray = Math.min(100, components.sensorArray + repairRate * dt);
  components.primaryMount = Math.min(100, components.primaryMount + repairRate * dt);
  components.shieldEmitter = Math.min(100, components.shieldEmitter + repairRate * dt);

  if (inRepairStation || shields.dronesActiveRemaining > 0) {
    const hullHeal = inRepairStation ? components.maxHull * 0.12 : components.maxHull * 0.04;
    const armorHeal = inRepairStation ? components.maxArmor * 0.15 : components.maxArmor * 0.05;
    components.hull = Math.min(components.maxHull, components.hull + hullHeal * dt);
    components.armor = Math.min(components.maxArmor, components.armor + armorHeal * dt);
  }
}

export function addReactorHeat(reactor: ReactorState, heatAmount: number): boolean {
  reactor.heat = Math.min(reactor.maxHeat, reactor.heat + heatAmount);
  if (reactor.heat >= reactor.maxHeat && !reactor.overheated) {
    reactor.overheated = true;
    reactor.overheatLockoutTimer = 2.6;
    return true;
  }
  return false;
}

/**
 * Multi-stage transformation state machine (manual + automatic condition triggers).
 */
export function tryAdvanceTransformation(
  state: TransformationState,
  classDef: SpaceshipClassDefinition,
  reactor: ReactorState,
  targetStage?: number
): { changed: boolean; newStage: number; config: TransformationStageConfig } {
  const maxStage = Math.max(0, classDef.transformationStages.length - 1);
  if (state.transitionCooldown > 0 || maxStage === 0) {
    return {
      changed: false,
      newStage: state.currentStage,
      config: classDef.transformationStages[state.currentStage] ?? classDef.transformationStages[0],
    };
  }

  let next = targetStage !== undefined
    ? Math.max(0, Math.min(maxStage, targetStage))
    : state.currentStage >= maxStage
    ? 0
    : state.currentStage + 1;

  if (next === state.currentStage) {
    return {
      changed: false,
      newStage: state.currentStage,
      config: classDef.transformationStages[state.currentStage],
    };
  }

  const nextCfg = classDef.transformationStages[next];
  const energyPercent = (reactor.energy / Math.max(1, reactor.maxEnergy)) * 100;
  if (next > 0 && energyPercent < nextCfg.minEnergyRequired) {
    return {
      changed: false,
      newStage: state.currentStage,
      config: classDef.transformationStages[state.currentStage],
    };
  }

  state.currentStage = next;
  state.stageName = nextCfg.name;
  state.stageCode = nextCfg.code;
  state.activeRemaining = nextCfg.durationSeconds;
  state.transitionCooldown = 1.2;
  state.isTransforming = true;
  state.transitionProgress = 0;

  return { changed: true, newStage: next, config: nextCfg };
}

export function tickTransformation(
  dt: number,
  state: TransformationState,
  classDef: SpaceshipClassDefinition,
  reactor: ReactorState,
  components: ComponentHealthState,
  infiniteEnergy = false
): { autoChanged: boolean; config: TransformationStageConfig } {
  state.transitionCooldown = Math.max(0, state.transitionCooldown - dt);
  if (state.isTransforming) {
    state.transitionProgress = Math.min(1, state.transitionProgress + dt * 2.2);
    if (state.transitionProgress >= 1) state.isTransforming = false;
  }

  const hullPct = (components.hull / Math.max(1, components.maxHull)) * 100;
  const energyPct = (reactor.energy / Math.max(1, reactor.maxEnergy)) * 100;

  // Check automatic transformation triggers if currently below the trigger stage
  let autoChanged = false;
  for (const cfg of classDef.transformationStages) {
    if (cfg.stage <= state.currentStage) continue;
    if (state.autoTriggeredStages.includes(cfg.stage)) continue;

    if (
      cfg.trigger === 'AUTO_LOW_HULL' &&
      cfg.hullThresholdPercent !== undefined &&
      hullPct > 0 &&
      hullPct <= cfg.hullThresholdPercent
    ) {
      state.autoTriggeredStages.push(cfg.stage);
      state.currentStage = cfg.stage;
      state.stageName = cfg.name;
      state.stageCode = cfg.code;
      state.activeRemaining = cfg.durationSeconds;
      state.isTransforming = true;
      state.transitionProgress = 0;
      autoChanged = true;
      break;
    }

    if (cfg.trigger === 'AUTO_ENERGY_FULL' && energyPct >= cfg.minEnergyRequired && state.currentStage >= 1) {
      state.autoTriggeredStages.push(cfg.stage);
      state.currentStage = cfg.stage;
      state.stageName = cfg.name;
      state.stageCode = cfg.code;
      state.activeRemaining = cfg.durationSeconds;
      state.isTransforming = true;
      state.transitionProgress = 0;
      autoChanged = true;
      break;
    }
  }

  const currentCfg = classDef.transformationStages[state.currentStage] ?? classDef.transformationStages[0];

  if (state.currentStage > 0) {
    if (!infiniteEnergy && currentCfg.energyDrainPerSec > 0) {
      reactor.energy = Math.max(0, reactor.energy - currentCfg.energyDrainPerSec * dt);
    }
    if (state.activeRemaining > 0) {
      state.activeRemaining = Math.max(0, state.activeRemaining - dt);
    }
    const depleted = !infiniteEnergy && reactor.energy <= 1;
    const expired = currentCfg.durationSeconds > 0 && state.activeRemaining <= 0;
    if (depleted || expired) {
      const s0 = classDef.transformationStages[0];
      state.currentStage = 0;
      state.stageName = s0.name;
      state.stageCode = s0.code;
      state.activeRemaining = 0;
      state.isTransforming = true;
      state.transitionProgress = 0;
      autoChanged = true;
    }
  }

  return {
    autoChanged,
    config: classDef.transformationStages[state.currentStage] ?? classDef.transformationStages[0],
  };
}

/**
 * Predictive Lead Calculation for moving target interception.
 */
export function computePredictiveLeadPoint(
  shooterPos: Vec3Like,
  targetPos: Vec3Like,
  targetVel: Vec3Like,
  projectileSpeed: number
): Vec3Like {
  if (projectileSpeed <= 0) {
    return { x: targetPos.x, y: targetPos.y, z: targetPos.z };
  }
  const dx = targetPos.x - shooterPos.x;
  const dy = targetPos.y - shooterPos.y;
  const dz = targetPos.z - shooterPos.z;
  const dist = Math.hypot(dx, dy, dz);
  const t = Math.min(2.2, dist / projectileSpeed);
  return {
    x: targetPos.x + targetVel.x * t,
    y: targetPos.y + targetVel.y * t,
    z: targetPos.z + targetVel.z * t,
  };
}

/**
 * Multi-target selector ordered by threat/range inside lock cone.
 */
export function selectMultiTargets<T extends { id: string; position: Vec3Like; isAlive: boolean; faction: string }>(
  shooterId: string,
  shooterFaction: string,
  shooterPos: Vec3Like,
  shooterForward: Vec3Like,
  candidates: T[],
  lockRange: number,
  maxTargets: number,
  isFFA: boolean
): T[] {
  const scored: Array<{ target: T; score: number }> = [];
  for (const c of candidates) {
    if (!c.isAlive || c.id === shooterId) continue;
    if (!isFFA && c.faction === shooterFaction) continue;
    const dx = c.position.x - shooterPos.x;
    const dy = c.position.y - shooterPos.y;
    const dz = c.position.z - shooterPos.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist > lockRange || dist < 1) continue;
    const dot = (dx * shooterForward.x + dy * shooterForward.y + dz * shooterForward.z) / dist;
    if (dot < 0.25) continue;
    scored.push({ target: c, score: dot * 2.0 - dist / lockRange });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, Math.max(1, maxTargets)).map((s) => s.target);
}

/**
 * Intelligent anti-spawn-camp selector: picks candidate furthest from living enemies.
 */
export function pickSafeSpawnPosition(
  candidates: Vec3Like[],
  enemyPositions: Vec3Like[],
  minClearance = 220
): Vec3Like {
  if (candidates.length === 0) return { x: 0, y: 40, z: 0 };
  if (enemyPositions.length === 0) return candidates[0];

  let best = candidates[0];
  let bestMinDist = -1;

  for (const cand of candidates) {
    let minDist = Infinity;
    for (const enemy of enemyPositions) {
      const d = Math.hypot(cand.x - enemy.x, cand.y - enemy.y, cand.z - enemy.z);
      if (d < minDist) minDist = d;
    }
    if (minDist > bestMinDist) {
      bestMinDist = minDist;
      best = cand;
    }
  }

  // Push outward slightly if all candidates are closer than minClearance
  if (bestMinDist < minClearance) {
    const len = Math.hypot(best.x, best.z) || 1;
    return {
      x: best.x + (best.x / len) * (minClearance - bestMinDist),
      y: best.y + 45,
      z: best.z + (best.z / len) * (minClearance - bestMinDist),
    };
  }
  return best;
}

/**
 * Compute effective weapon multiplier from reactor allocation & transformation.
 */
export function getWeaponPowerMultiplier(
  reactor: ReactorState,
  transformStage: TransformationStageConfig
): { damageMult: number; fireRateMult: number } {
  const allocBonus = 0.72 + (reactor.distribution.weapons / 100) * 0.85;
  const emergencyMult = reactor.emergencyPowerActive ? 1.18 : 1.0;
  return {
    damageMult: transformStage.statMultipliers.primaryDamage * allocBonus * emergencyMult,
    fireRateMult: transformStage.statMultipliers.fireRate * (0.8 + (reactor.distribution.weapons / 100) * 0.55),
  };
}

/**
 * Compute effective engine flight modifiers from reactor allocation, boost chains, transformation, and engine damage.
 */
export function getFlightSpeedMultiplier(
  reactor: ReactorState,
  flight: FlightRuntimeState,
  components: ComponentHealthState,
  transformStage: TransformationStageConfig,
  isBoosting: boolean,
  boostBaseMult: number
): number {
  const perf = getComponentPerformanceMultipliers(components);
  const allocBonus = 0.78 + (reactor.distribution.engines / 100) * 0.65;
  const chainBonus = isBoosting ? 1 + Math.min(4, flight.boostChainCount) * 0.06 : 1;
  const boostMult = isBoosting ? boostBaseMult * chainBonus : 1;
  return (
    transformStage.statMultipliers.maxSpeed *
    perf.speedMult *
    allocBonus *
    boostMult
  );
}
