/**
 * VOID-RIDER 3D — SIX-AXIS HYBRID FLIGHT PHYSICS, BOOST, DRIFT, ASSIST & MANOEUVRE ENGINE
 *
 * Pure TypeScript (zero DOM / Three.js imports) so both the 3D engine and automated
 * unit tests execute the exact same frame-rate independent, zero-allocation math.
 *
 * Single authoritative writer for player spaceship velocity, angular velocity,
 * boost/overdrive/heat, drift state, active manoeuvres, and flight assistance.
 */

import {
  ShipFlightProfile,
  SpaceshipClassDefinition,
  TransformationStageConfig,
} from './juggernautClasses';
import {
  EXTENDED_CLASS_FLIGHT_PROFILES,
  ExtendedClassFlightProfile,
  FlightAssistConfig,
  FlightManoeuvreDef,
  FlightManoeuvreId,
  MANOEUVRE_DEFINITIONS,
} from './juggernautFlightConfig';
import {
  ComponentHealthState,
  getComponentPerformanceMultipliers,
  ReactorState,
  TransformationState,
} from './juggernautSystems';

export interface FlightBoostState {
  charge: number;
  maxCharge: number;
  heat: number; // 0..100
  maxHeat: number;
  overheated: boolean;
  overheatTimer: number;
  isBoosting: boolean;
  mode: 'IDLE' | 'STANDARD' | 'BURST' | 'DIRECTIONAL' | 'CHAIN' | 'OVERDRIVE';
  burstTimer: number;
  chainCount: number;
  chainTimer: number;
  overdriveActive: boolean;
  overdriveRemaining: number;
  overdriveCooldown: number;
}

export interface FlightDriftState {
  active: boolean;
  boostAssisted: boolean;
  gauge: number; // 0..100
  slipAngleDeg: number;
  entryVx: number;
  entryVy: number;
  entryVz: number;
}

export interface FlightManoeuvreRuntime {
  activeId: FlightManoeuvreId | null;
  timer: number;
  duration: number;
  directionX: number; // -1, 0, 1
  directionY: number; // -1, 0, 1
  directionZ: number; // -1, 0, 1
  rollSpinRad: number; // current visual barrel-roll spin
  flipPitchRad: number; // current visual reverse-turn flip
  invulnRemaining: number;
  cooldowns: Partial<Record<FlightManoeuvreId, number>>;
}

export interface FlightPhysicsRuntime {
  throttle: number; // -1..1 independent throttle
  targetThrottle: number;
  angVelPitch: number;
  angVelYaw: number;
  angVelRoll: number;
  manualRollOffset: number; // accumulated manual roll when auto-level off
  bankAngle: number;
  boost: FlightBoostState;
  drift: FlightDriftState;
  manoeuvre: FlightManoeuvreRuntime;
  /** Latest flight assistance status flags */
  assistStabilizing: boolean;
  assistAutoLeveling: boolean;
  assistAutoBraking: boolean;
}

export interface SixAxisInputCommand {
  forward: number; // -1..1 (fwd +, rev -)
  strafe: number; // -1..1 (right +, left -)
  vertical: number; // -1..1 (up +, down -)
  yaw: number; // -1..1 (left/CCW +, right/CW -)
  pitch: number; // -1..1 (nose up +, nose down -)
  roll: number; // -1..1 (CCW +, CW -)
  boostHeld: boolean;
  boostBurstPressed: boolean;
  overdrivePressed: boolean;
  driftHeld: boolean;
  brakeHeld: boolean;
  hasMouseAim: boolean;
  mouseYawDelta: number; // rad/s equivalent scaled by sensitivity
  mousePitchDelta: number;
}

export interface EffectiveFlightParams {
  maxSpeed: number;
  reverseMaxSpeed: number;
  acceleration: number;
  deceleration: number;
  brakeDeceleration: number;
  strafeThrust: number;
  verticalThrust: number;
  yawRate: number;
  pitchRate: number;
  rollRate: number;
  angularAccel: number;
  rotationDamping: number;
  linearDamping: number; // per-second decay factor (0..1 retention^dt)
  driftRetention: number;
  driftIntensity: number;
  boostMultiplier: number;
  boostAccelerationMult: number;
  boostDrainPerSec: number;
  boostRegenPerSec: number;
  boostHeatPerSec: number;
  boostCoolPerSec: number;
  boostChainWindowSec: number;
  maxBoostChain: number;
  overdriveSpeedMult: number;
  overdriveDurationSec: number;
  overdriveCooldownSec: number;
  inertiaFactor: number;
  flightSmoothing: number;
  stability: number;
  manoeuvreResponsiveness: number;
  arcadeRatio: number; // 1 = pure arcade, 0 = pure realistic
  realisticRatio: number;
}

export interface LocalBasis {
  fx: number; fy: number; fz: number; // forward
  rx: number; ry: number; rz: number; // right
  ux: number; uy: number; uz: number; // up
}

export interface MutableVec3 {
  x: number;
  y: number;
  z: number;
}

export interface MutableEuler {
  x: number;
  y: number;
  z: number;
}

export interface ManoeuvreTriggerResult {
  triggered: boolean;
  reason?: 'TRANSITION_LOCK' | 'COOLDOWN' | 'LOW_ENERGY' | 'LOW_BOOST' | 'ACTIVE_LOCK' | 'OVERHEATED';
  def?: FlightManoeuvreDef;
  chainCount?: number;
  clearLocks?: boolean;
}

export function createInitialFlightPhysicsRuntime(
  classDef: SpaceshipClassDefinition
): FlightPhysicsRuntime {
  const maxCharge = classDef.flightProfile.boostCapacity;
  return {
    throttle: 0,
    targetThrottle: 0,
    angVelPitch: 0,
    angVelYaw: 0,
    angVelRoll: 0,
    manualRollOffset: 0,
    bankAngle: 0,
    boost: {
      charge: maxCharge,
      maxCharge,
      heat: 0,
      maxHeat: 100,
      overheated: false,
      overheatTimer: 0,
      isBoosting: false,
      mode: 'IDLE',
      burstTimer: 0,
      chainCount: 0,
      chainTimer: 0,
      overdriveActive: false,
      overdriveRemaining: 0,
      overdriveCooldown: 0,
    },
    drift: {
      active: false,
      boostAssisted: false,
      gauge: 100,
      slipAngleDeg: 0,
      entryVx: 0,
      entryVy: 0,
      entryVz: 0,
    },
    manoeuvre: {
      activeId: null,
      timer: 0,
      duration: 0,
      directionX: 0,
      directionY: 0,
      directionZ: 0,
      rollSpinRad: 0,
      flipPitchRad: 0,
      invulnRemaining: 0,
      cooldowns: {},
    },
    assistStabilizing: false,
    assistAutoLeveling: false,
    assistAutoBraking: false,
  };
}

/**
 * Reset transient velocities/commands when pausing, respawning, switching ships, or ending match.
 */
export function resetFlightPhysicsState(rt: FlightPhysicsRuntime, refillResources = false): void {
  rt.throttle = 0;
  rt.targetThrottle = 0;
  rt.angVelPitch = 0;
  rt.angVelYaw = 0;
  rt.angVelRoll = 0;
  rt.bankAngle = 0;
  rt.boost.isBoosting = false;
  rt.boost.mode = 'IDLE';
  rt.boost.burstTimer = 0;
  rt.boost.overdriveActive = false;
  rt.boost.overdriveRemaining = 0;
  rt.drift.active = false;
  rt.drift.boostAssisted = false;
  rt.drift.slipAngleDeg = 0;
  rt.manoeuvre.activeId = null;
  rt.manoeuvre.timer = 0;
  rt.manoeuvre.duration = 0;
  rt.manoeuvre.rollSpinRad = 0;
  rt.manoeuvre.flipPitchRad = 0;
  rt.manoeuvre.invulnRemaining = 0;
  rt.assistStabilizing = false;
  rt.assistAutoLeveling = false;
  rt.assistAutoBraking = false;
  if (refillResources) {
    rt.boost.charge = rt.boost.maxCharge;
    rt.boost.heat = 0;
    rt.boost.overheated = false;
    rt.boost.overheatTimer = 0;
    rt.boost.chainCount = 0;
    rt.boost.chainTimer = 0;
    rt.boost.overdriveCooldown = 0;
    rt.drift.gauge = 100;
    rt.manoeuvre.cooldowns = {};
    rt.manualRollOffset = 0;
  }
}

export function createZeroSixAxisInput(): SixAxisInputCommand {
  return {
    forward: 0,
    strafe: 0,
    vertical: 0,
    yaw: 0,
    pitch: 0,
    roll: 0,
    boostHeld: false,
    boostBurstPressed: false,
    overdrivePressed: false,
    driftHeld: false,
    brakeHeld: false,
    hasMouseAim: false,
    mouseYawDelta: 0,
    mousePitchDelta: 0,
  };
}

/**
 * Blend base class profile + extended profile + transformation + reactor + component integrity
 * + arcade/realistic balance into one effective parameter bundle.
 */
export function computeEffectiveFlightParams(
  classDef: SpaceshipClassDefinition,
  stageCfg: TransformationStageConfig,
  reactor: ReactorState,
  components: ComponentHealthState,
  arcadeRealisticBalance: number,
  options?: {
    lowGravRift?: boolean;
    ultimateActive?: boolean;
  }
): EffectiveFlightParams {
  const fp: ShipFlightProfile = classDef.flightProfile;
  const ext: ExtendedClassFlightProfile = EXTENDED_CLASS_FLIGHT_PROFILES[classDef.id];
  const perf = getComponentPerformanceMultipliers(components);

  const realisticRatio = Math.max(0, Math.min(1, arcadeRealisticBalance / 100));
  const arcadeRatio = 1 - realisticRatio;

  const engineAlloc = 0.78 + (reactor.distribution.engines / 100) * 0.65;
  const emergencyBonus = reactor.emergencyPowerActive ? 1.18 : 1.0;
  const ultBonus = options?.ultimateActive ? 1.18 : 1.0;
  const tfSpeed = stageCfg.statMultipliers.maxSpeed;
  const tfAccel = stageCfg.statMultipliers.acceleration;
  const tfTurn = stageCfg.statMultipliers.turnRate;
  const lowGravBoostRegen = options?.lowGravRift ? 1.45 : 1.0;

  // Arcade = stronger damping & snappier accel; Realistic = higher inertia & momentum retention
  const retentionBase = ext.momentumRetention;
  const linearRetention = retentionBase * (0.68 + realisticRatio * 0.31); // ~0.68*base .. 0.99*base
  const accelBlend = 0.88 + arcadeRatio * 0.28; // snappier in arcade
  const dampingBlend = 0.72 + arcadeRatio * 0.55; // faster rotation stop in arcade

  const maxSpeed = fp.maxSpeed * tfSpeed * perf.speedMult * engineAlloc * emergencyBonus * ultBonus;

  return {
    maxSpeed,
    reverseMaxSpeed: maxSpeed * Math.max(fp.reverseSpeedRatio, ext.strafeReverseRatio),
    acceleration: fp.acceleration * tfAccel * perf.speedMult * engineAlloc * accelBlend,
    deceleration: fp.deceleration * (0.85 + arcadeRatio * 0.45),
    brakeDeceleration: fp.brakeDeceleration * (0.9 + arcadeRatio * 0.28),
    strafeThrust: fp.strafeThrust * tfAccel * perf.speedMult * (0.86 + arcadeRatio * 0.24),
    verticalThrust: fp.verticalThrust * tfAccel * perf.speedMult * (0.86 + arcadeRatio * 0.24),
    yawRate: fp.yawRate * tfTurn * perf.turnMult,
    pitchRate: fp.pitchRate * tfTurn * perf.turnMult,
    rollRate: fp.rollRate * tfTurn * perf.turnMult,
    angularAccel: ext.angularAcceleration * tfTurn * perf.turnMult * (0.85 + arcadeRatio * 0.3),
    rotationDamping: ext.rotationDamping * dampingBlend,
    linearDamping: Math.max(0.28, Math.min(0.985, linearRetention)),
    driftRetention: Math.max(0.82, Math.min(0.992, fp.driftRetention * (0.96 + realisticRatio * 0.04))),
    driftIntensity: ext.driftIntensity,
    boostMultiplier: fp.boostMultiplier,
    boostAccelerationMult: ext.boostAccelerationMult,
    boostDrainPerSec: fp.boostDrainPerSec,
    boostRegenPerSec: fp.boostRegenPerSec * lowGravBoostRegen,
    boostHeatPerSec: ext.boostHeatPerSec,
    boostCoolPerSec: ext.boostCoolPerSec,
    boostChainWindowSec: fp.boostChainWindowSec,
    maxBoostChain: fp.maxBoostChain,
    overdriveSpeedMult: ext.overdriveSpeedMult,
    overdriveDurationSec: ext.overdriveDurationSec,
    overdriveCooldownSec: ext.overdriveCooldownSec,
    inertiaFactor: ext.inertiaFactor * (0.55 + realisticRatio * 0.65),
    flightSmoothing: ext.flightSmoothing * (0.78 + arcadeRatio * 0.45),
    stability: ext.stability,
    manoeuvreResponsiveness: ext.manoeuvreResponsiveness * tfTurn,
    arcadeRatio,
    realisticRatio,
  };
}

/**
 * Trigger Emergency Boost Overdrive (reactor-assisted high-speed surge).
 */
export function tryActivateBoostOverdrive(
  rt: FlightPhysicsRuntime,
  reactor: ReactorState,
  params: EffectiveFlightParams,
  transformation: TransformationState,
  infiniteEnergy = false
): boolean {
  if (transformation.isTransforming) return false;
  if (rt.boost.overdriveActive || rt.boost.overdriveCooldown > 0) return false;
  const energyCost = infiniteEnergy ? 0 : 22;
  if (reactor.energy < energyCost) return false;
  reactor.energy = Math.max(0, reactor.energy - energyCost);
  rt.boost.overdriveActive = true;
  rt.boost.overdriveRemaining = params.overdriveDurationSec;
  rt.boost.overdriveCooldown = params.overdriveCooldownSec;
  rt.boost.overheated = false;
  rt.boost.overheatTimer = 0;
  rt.boost.heat = Math.max(0, rt.boost.heat * 0.35);
  rt.boost.charge = Math.max(rt.boost.charge, rt.boost.maxCharge * 0.65);
  rt.boost.mode = 'OVERDRIVE';
  return true;
}

/**
 * Validate and trigger any of the 12 flight manoeuvres with class-specific responsiveness,
 * transformation transition lock, cooldowns, energy/boost checks, and instant physics impulse.
 */
export function tryTriggerManoeuvre(
  id: FlightManoeuvreId,
  rt: FlightPhysicsRuntime,
  classDef: SpaceshipClassDefinition,
  reactor: ReactorState,
  transformation: TransformationState,
  params: EffectiveFlightParams,
  velocity: MutableVec3,
  basis: LocalBasis,
  infiniteEnergy = false
): ManoeuvreTriggerResult {
  // Guard: block manoeuvres during active transformation geometry shift
  if (transformation.isTransforming && transformation.transitionProgress < 0.72) {
    return { triggered: false, reason: 'TRANSITION_LOCK' };
  }

  const def = MANOEUVRE_DEFINITIONS[id];
  const ext = EXTENDED_CLASS_FLIGHT_PROFILES[classDef.id];
  const cdLeft = rt.manoeuvre.cooldowns[id] ?? 0;
  if (cdLeft > 0) return { triggered: false, reason: 'COOLDOWN', def };

  // Allow chaining a boost chain or emergency manoeuvre even mid-manoeuvre
  if (
    rt.manoeuvre.activeId &&
    id !== 'EMERGENCY_MANOEUVRE' &&
    id !== 'BOOST_CHAIN'
  ) {
    return { triggered: false, reason: 'ACTIVE_LOCK', def };
  }

  if (rt.boost.overheated && (id === 'BOOST_DASH' || id === 'BOOST_CHAIN')) {
    return { triggered: false, reason: 'OVERHEATED', def };
  }

  const energyCost = infiniteEnergy ? 0 : def.energyCost;
  const boostCost = infiniteEnergy ? 0 : def.boostCost;
  if (reactor.energy < energyCost) return { triggered: false, reason: 'LOW_ENERGY', def };
  if (rt.boost.charge < boostCost && id !== 'COMBAT_DRIFT' && id !== 'EMERGENCY_MANOEUVRE') {
    return { triggered: false, reason: 'LOW_BOOST', def };
  }

  // Commit costs & class-scaled cooldown
  reactor.energy = Math.max(0, reactor.energy - energyCost);
  rt.boost.charge = Math.max(0, rt.boost.charge - boostCost);
  const cdScale = 1 / Math.max(0.6, Math.min(1.45, params.manoeuvreResponsiveness));
  rt.manoeuvre.cooldowns[id] = Number((def.cooldownSec * cdScale).toFixed(2));
  rt.manoeuvre.activeId = id;
  rt.manoeuvre.timer = def.durationSec;
  rt.manoeuvre.duration = def.durationSec;
  rt.manoeuvre.invulnRemaining = Math.max(rt.manoeuvre.invulnRemaining, def.invulnSec);
  rt.manoeuvre.rollSpinRad = 0;
  rt.manoeuvre.flipPitchRad = 0;

  const impulse = def.impulseScale * params.manoeuvreResponsiveness;
  let clearLocks = false;

  switch (id) {
    case 'BARREL_ROLL_LEFT':
      rt.manoeuvre.directionX = -1;
      rt.manoeuvre.directionY = 0;
      rt.manoeuvre.directionZ = 0;
      velocity.x -= basis.rx * impulse;
      velocity.y -= basis.ry * impulse;
      velocity.z -= basis.rz * impulse;
      break;
    case 'BARREL_ROLL_RIGHT':
      rt.manoeuvre.directionX = 1;
      rt.manoeuvre.directionY = 0;
      rt.manoeuvre.directionZ = 0;
      velocity.x += basis.rx * impulse;
      velocity.y += basis.ry * impulse;
      velocity.z += basis.rz * impulse;
      break;
    case 'EVASIVE_LEFT':
      rt.manoeuvre.directionX = -1;
      rt.manoeuvre.directionY = 0;
      rt.manoeuvre.directionZ = 0;
      velocity.x -= basis.rx * impulse;
      velocity.y -= basis.ry * impulse;
      velocity.z -= basis.rz * impulse;
      clearLocks = true;
      break;
    case 'EVASIVE_RIGHT':
      rt.manoeuvre.directionX = 1;
      rt.manoeuvre.directionY = 0;
      rt.manoeuvre.directionZ = 0;
      velocity.x += basis.rx * impulse;
      velocity.y += basis.ry * impulse;
      velocity.z += basis.rz * impulse;
      clearLocks = true;
      break;
    case 'VERTICAL_DODGE_UP':
      rt.manoeuvre.directionX = 0;
      rt.manoeuvre.directionY = 1;
      rt.manoeuvre.directionZ = 0;
      velocity.y += impulse;
      clearLocks = true;
      break;
    case 'VERTICAL_DODGE_DOWN':
      rt.manoeuvre.directionX = 0;
      rt.manoeuvre.directionY = -1;
      rt.manoeuvre.directionZ = 0;
      velocity.y -= impulse;
      clearLocks = true;
      break;
    case 'COMBAT_DRIFT':
      rt.drift.active = true;
      rt.drift.entryVx = velocity.x;
      rt.drift.entryVy = velocity.y;
      rt.drift.entryVz = velocity.z;
      velocity.x += basis.fx * impulse * ext.driftIntensity;
      velocity.y += basis.fy * impulse * ext.driftIntensity;
      velocity.z += basis.fz * impulse * ext.driftIntensity;
      break;
    case 'REVERSE_TURN':
      rt.manoeuvre.directionX = 0;
      rt.manoeuvre.directionY = 0;
      rt.manoeuvre.directionZ = -1;
      // Conserve momentum while setting up 180° flip
      velocity.x += basis.fx * -impulse * 0.4;
      velocity.z += basis.fz * -impulse * 0.4;
      rt.angVelYaw += 3.8 * ext.reverseTurnRateMult;
      break;
    case 'BOOST_DASH': {
      rt.boost.burstTimer = 0.35;
      rt.boost.heat = Math.min(rt.boost.maxHeat, rt.boost.heat + 12);
      if (rt.boost.chainTimer > 0) {
        rt.boost.chainCount = Math.min(params.maxBoostChain, rt.boost.chainCount + 1);
        rt.boost.mode = 'CHAIN';
      } else {
        rt.boost.chainCount = 1;
        rt.boost.mode = 'BURST';
      }
      rt.boost.chainTimer = params.boostChainWindowSec;
      const chainMult = 1 + (rt.boost.chainCount - 1) * 0.1;
      velocity.x += basis.fx * impulse * chainMult;
      velocity.y += basis.fy * impulse * chainMult;
      velocity.z += basis.fz * impulse * chainMult;
      break;
    }
    case 'BOOST_CHAIN': {
      rt.boost.chainCount = Math.min(params.maxBoostChain, rt.boost.chainCount + 1);
      rt.boost.chainTimer = params.boostChainWindowSec;
      rt.boost.burstTimer = 0.32;
      rt.boost.mode = 'CHAIN';
      rt.boost.heat = Math.min(rt.boost.maxHeat, rt.boost.heat + 10);
      const chainMult = 1 + rt.boost.chainCount * 0.11;
      velocity.x += basis.fx * impulse * chainMult;
      velocity.y += basis.fy * impulse * chainMult;
      velocity.z += basis.fz * impulse * chainMult;
      break;
    }
    case 'EMERGENCY_MANOEUVRE':
      // Panic brake + violent side dodge + lock break
      velocity.x *= 0.25;
      velocity.y *= 0.25;
      velocity.z *= 0.25;
      velocity.x += basis.rx * impulse * (rt.angVelYaw >= 0 ? 1 : -1);
      velocity.y += impulse * 0.4;
      velocity.z += basis.rz * impulse * (rt.angVelYaw >= 0 ? 1 : -1);
      clearLocks = true;
      break;
    case 'VECTOR_CHANGE': {
      // Redirect current momentum cleanly along nose heading
      const speed = Math.hypot(velocity.x, velocity.y, velocity.z);
      const targetSpd = Math.max(speed, impulse);
      velocity.x = basis.fx * targetSpd;
      velocity.y = basis.fy * targetSpd;
      velocity.z = basis.fz * targetSpd;
      break;
    }
  }

  return {
    triggered: true,
    def,
    chainCount: rt.boost.chainCount,
    clearLocks,
  };
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Step the complete six-axis flight simulation by delta-time `dt` seconds.
 * Writes directly into `rotation`, `velocity`, and `rt` with zero allocations.
 */
export function stepSixAxisFlight(
  dt: number,
  input: SixAxisInputCommand,
  rotation: MutableEuler,
  velocity: MutableVec3,
  basis: LocalBasis,
  rt: FlightPhysicsRuntime,
  params: EffectiveFlightParams,
  assist: FlightAssistConfig,
  transformation: TransformationState,
  reactor: ReactorState,
  infiniteEnergy = false
): {
  activeMaxSpeed: number;
  overheatedNow: boolean;
  speed: number;
  manoeuvreCompleted: FlightManoeuvreId | null;
} {
  const safeDt = Math.max(0.0005, Math.min(0.05, dt));
  const transforming = transformation.isTransforming && transformation.transitionProgress < 0.72;

  // 1. Tick manoeuvre cooldowns & active manoeuvre animation state
  let manoeuvreCompleted: FlightManoeuvreId | null = null;
  const cdKeys = Object.keys(rt.manoeuvre.cooldowns) as FlightManoeuvreId[];
  for (let i = 0; i < cdKeys.length; i++) {
    const k = cdKeys[i];
    const left = rt.manoeuvre.cooldowns[k] ?? 0;
    if (left > 0) {
      rt.manoeuvre.cooldowns[k] = Math.max(0, left - safeDt);
    }
  }
  rt.manoeuvre.invulnRemaining = Math.max(0, rt.manoeuvre.invulnRemaining - safeDt);

  if (rt.manoeuvre.activeId) {
    rt.manoeuvre.timer = Math.max(0, rt.manoeuvre.timer - safeDt);
    const ratio = rt.manoeuvre.duration > 0 ? 1 - rt.manoeuvre.timer / rt.manoeuvre.duration : 1;
    if (rt.manoeuvre.activeId === 'BARREL_ROLL_LEFT') {
      rt.manoeuvre.rollSpinRad = ratio * Math.PI * 2;
    } else if (rt.manoeuvre.activeId === 'BARREL_ROLL_RIGHT') {
      rt.manoeuvre.rollSpinRad = -ratio * Math.PI * 2;
    } else if (rt.manoeuvre.activeId === 'REVERSE_TURN') {
      rt.manoeuvre.flipPitchRad = Math.sin(ratio * Math.PI) * 0.45;
      // Rotate smoothly toward 180° reverse heading
      rotation.y += (Math.PI / Math.max(0.25, rt.manoeuvre.duration)) * safeDt * 0.7;
    }
    if (rt.manoeuvre.timer <= 0) {
      manoeuvreCompleted = rt.manoeuvre.activeId;
      rt.manoeuvre.activeId = null;
      rt.manoeuvre.rollSpinRad = 0;
      rt.manoeuvre.flipPitchRad = 0;
    }
  }

  // 2. Rotation Controller (angular acceleration, momentum, damping, assist)
  const hasYawInput = Math.abs(input.yaw) > 0.02 || Math.abs(input.mouseYawDelta) > 0.0005;
  const hasPitchInput = Math.abs(input.pitch) > 0.02 || Math.abs(input.mousePitchDelta) > 0.0005;
  const hasRollInput = Math.abs(input.roll) > 0.02;

  const targetAngYaw = input.yaw * params.yawRate + input.mouseYawDelta;
  const targetAngPitch = input.pitch * params.pitchRate + input.mousePitchDelta;
  const targetAngRoll = input.roll * params.rollRate;

  const yawLambda = hasYawInput ? params.angularAccel : params.rotationDamping * (assist.rotationStabilization ? 1.35 : 0.45);
  const pitchLambda = hasPitchInput ? params.angularAccel : params.rotationDamping * (assist.rotationStabilization ? 1.35 : 0.45);
  const rollLambda = hasRollInput ? params.angularAccel : params.rotationDamping * (assist.rotationStabilization ? 1.45 : 0.5);

  rt.angVelYaw = damp(rt.angVelYaw, hasYawInput ? targetAngYaw : 0, yawLambda, safeDt);
  rt.angVelPitch = damp(rt.angVelPitch, hasPitchInput ? targetAngPitch : 0, pitchLambda, safeDt);
  rt.angVelRoll = damp(rt.angVelRoll, hasRollInput ? targetAngRoll : 0, rollLambda, safeDt);

  rt.assistStabilizing = assist.rotationStabilization && !hasYawInput && !hasPitchInput && !hasRollInput;

  rotation.y += rt.angVelYaw * safeDt;
  rotation.x = clamp(rotation.x + rt.angVelPitch * safeDt, -1.05, 1.05);

  // Manual roll + gentle banking on yaw/strafe; auto-level never fights player input
  const bankStrength = assist.orientationAssistance ? 0.34 : 0.48;
  const desiredBank = (input.yaw * 0.24 - input.strafe * 0.22) * bankStrength;
  if (hasRollInput) {
    rt.manualRollOffset = clamp(rt.manualRollOffset - rt.angVelRoll * safeDt, -Math.PI, Math.PI);
    rt.assistAutoLeveling = false;
  } else if (assist.autoLevel) {
    const levelRate = (assist.orientationAssistance ? 4.2 : 2.1) * params.stability;
    rt.manualRollOffset = damp(rt.manualRollOffset, 0, levelRate, safeDt);
    if (!hasPitchInput) {
      rotation.x = damp(rotation.x, 0, levelRate * 0.65, safeDt);
    }
    rt.assistAutoLeveling = Math.abs(rt.manualRollOffset) > 0.02 || Math.abs(rotation.x) > 0.02;
  } else {
    rt.assistAutoLeveling = false;
  }
  rt.bankAngle = damp(rt.bankAngle, desiredBank, params.flightSmoothing * 0.7, safeDt);
  rotation.z = rt.manualRollOffset + rt.bankAngle;

  // 3. Boost Controller (standard, continuous, burst, directional, chain, overdrive, heat)
  let overheatedNow = false;
  rt.boost.burstTimer = Math.max(0, rt.boost.burstTimer - safeDt);
  rt.boost.overdriveCooldown = Math.max(0, rt.boost.overdriveCooldown - safeDt);
  if (rt.boost.chainTimer > 0) {
    rt.boost.chainTimer = Math.max(0, rt.boost.chainTimer - safeDt);
    if (rt.boost.chainTimer === 0) rt.boost.chainCount = 0;
  }
  if (rt.boost.overdriveRemaining > 0) {
    rt.boost.overdriveRemaining = Math.max(0, rt.boost.overdriveRemaining - safeDt);
    if (rt.boost.overdriveRemaining === 0) {
      rt.boost.overdriveActive = false;
    }
  }
  if (rt.boost.overheatTimer > 0) {
    rt.boost.overheatTimer = Math.max(0, rt.boost.overheatTimer - safeDt);
    if (rt.boost.overheatTimer === 0 && rt.boost.heat < rt.boost.maxHeat * 0.4) {
      rt.boost.overheated = false;
    }
  }

  const wantsBoost =
    !transforming &&
    !input.brakeHeld &&
    !rt.boost.overheated &&
    (input.boostHeld || rt.boost.burstTimer > 0 || rt.boost.overdriveActive) &&
    (rt.boost.charge > 2 || infiniteEnergy || rt.boost.overdriveActive);

  if (wantsBoost && !rt.boost.isBoosting && !rt.boost.overdriveActive) {
    if (rt.boost.chainTimer > 0) {
      rt.boost.chainCount = Math.min(params.maxBoostChain, rt.boost.chainCount + 1);
    } else {
      rt.boost.chainCount = 1;
    }
    rt.boost.chainTimer = params.boostChainWindowSec;
  }

  rt.boost.isBoosting = wantsBoost;
  if (wantsBoost) {
    const hasSideInput = Math.abs(input.strafe) > 0.25 || Math.abs(input.vertical) > 0.25;
    rt.boost.mode = rt.boost.overdriveActive
      ? 'OVERDRIVE'
      : rt.boost.chainCount > 1
      ? 'CHAIN'
      : rt.boost.burstTimer > 0
      ? 'BURST'
      : hasSideInput
      ? 'DIRECTIONAL'
      : 'STANDARD';

    if (!infiniteEnergy && !rt.boost.overdriveActive) {
      rt.boost.charge = Math.max(0, rt.boost.charge - params.boostDrainPerSec * safeDt);
      rt.boost.heat = Math.min(rt.boost.maxHeat, rt.boost.heat + params.boostHeatPerSec * safeDt);
      // Light reactor coupling while boosting
      reactor.energy = Math.max(0, reactor.energy - 1.5 * safeDt);
      if (rt.boost.heat >= rt.boost.maxHeat && !rt.boost.overheated) {
        rt.boost.overheated = true;
        rt.boost.overheatTimer = 2.4;
        overheatedNow = true;
      }
    }
  } else {
    rt.boost.mode = 'IDLE';
    const regenRate = params.boostRegenPerSec * (rt.drift.active ? 1.15 : 1.0);
    rt.boost.charge = Math.min(rt.boost.maxCharge, rt.boost.charge + regenRate * safeDt);
    rt.boost.heat = Math.max(0, rt.boost.heat - params.boostCoolPerSec * safeDt);
  }

  // 4. Drift Controller (manual, directional, boost-assisted, momentum preservation)
  const driftAllowed = !transforming && (rt.drift.gauge > 2 || rt.drift.active);
  const nextDrift = driftAllowed && input.driftHeld && !input.brakeHeld;
  if (nextDrift && !rt.drift.active) {
    rt.drift.entryVx = velocity.x;
    rt.drift.entryVy = velocity.y;
    rt.drift.entryVz = velocity.z;
  }
  rt.drift.active = nextDrift;
  rt.drift.boostAssisted = nextDrift && wantsBoost;
  if (rt.drift.active) {
    const drain = rt.drift.boostAssisted ? 12 : 18;
    rt.drift.gauge = Math.max(0, rt.drift.gauge - drain * safeDt);
    if (rt.drift.gauge <= 0) rt.drift.active = false;
  } else {
    rt.drift.gauge = Math.min(100, rt.drift.gauge + 22 * safeDt);
  }

  // 5. Throttle & 6-Axis Linear Acceleration
  rt.targetThrottle = input.brakeHeld
    ? 0
    : clamp(input.forward + (wantsBoost && Math.abs(input.forward) < 0.1 ? 1 : 0), -1, 1);
  rt.throttle = damp(rt.throttle, rt.targetThrottle, params.flightSmoothing, safeDt);

  const chainBonus = wantsBoost ? 1 + Math.max(0, rt.boost.chainCount - 1) * 0.07 : 1;
  const overdriveBonus = rt.boost.overdriveActive ? params.overdriveSpeedMult : 1;
  const boostSpeedMult = wantsBoost ? params.boostMultiplier * chainBonus * overdriveBonus : 1;
  const activeMaxSpeed = params.maxSpeed * boostSpeedMult;

  const boostAccelFactor = wantsBoost ? params.boostAccelerationMult * (rt.boost.overdriveActive ? 1.25 : 1) : 1;
  const driftThrustScale = rt.drift.active ? 0.72 * params.driftIntensity : 1.0;

  if (!input.brakeHeld) {
    // Forward / Reverse thrust along local forward vector
    if (rt.throttle > 0.01) {
      const accel = params.acceleration * boostAccelFactor * rt.throttle * driftThrustScale;
      velocity.x += basis.fx * accel * safeDt;
      velocity.y += basis.fy * accel * safeDt;
      velocity.z += basis.fz * accel * safeDt;
    } else if (rt.throttle < -0.01) {
      const revAccel = params.acceleration * 0.72 * (-rt.throttle);
      velocity.x -= basis.fx * revAccel * safeDt;
      velocity.y -= basis.fy * revAccel * safeDt;
      velocity.z -= basis.fz * revAccel * safeDt;
    }

    // Strafe Left / Right along local right vector
    if (Math.abs(input.strafe) > 0.01) {
      const strafeBoost = wantsBoost ? 1.25 : 1.0;
      const sAccel = params.strafeThrust * input.strafe * strafeBoost * (rt.drift.active ? 1.15 : 1.0);
      velocity.x += basis.rx * sAccel * safeDt;
      velocity.y += basis.ry * sAccel * safeDt;
      velocity.z += basis.rz * sAccel * safeDt;
    }

    // Vertical Thrust Up / Down along local up vector (blended with world Y for intuitive flight)
    if (Math.abs(input.vertical) > 0.01) {
      const vertBoost = wantsBoost ? 1.2 : 1.0;
      const vAccel = params.verticalThrust * input.vertical * vertBoost;
      velocity.x += (basis.ux * 0.35) * vAccel * safeDt;
      velocity.y += (basis.uy * 0.35 + 0.65) * vAccel * safeDt;
      velocity.z += (basis.uz * 0.35) * vAccel * safeDt;
    }
  }

  // 6. Flight Assistance: Direction Stabilization, Momentum Assist & Auto-Braking
  const curSpeed = Math.hypot(velocity.x, velocity.y, velocity.z);
  const noLinearInput =
    Math.abs(input.forward) < 0.05 &&
    Math.abs(input.strafe) < 0.05 &&
    Math.abs(input.vertical) < 0.05 &&
    !wantsBoost;

  if (assist.directionStabilization && !rt.drift.active && curSpeed > 8) {
    // Gently pull lateral slip back toward nose heading when not actively strafing
    if (Math.abs(input.strafe) < 0.05) {
      const latVel = velocity.x * basis.rx + velocity.y * basis.ry + velocity.z * basis.rz;
      const dampLat = latVel * (1 - Math.exp(-(2.4 * params.stability * params.arcadeRatio + 1.0) * safeDt));
      velocity.x -= basis.rx * dampLat;
      velocity.y -= basis.ry * dampLat;
      velocity.z -= basis.rz * dampLat;
    }
  }

  if (assist.driftAssistance && rt.drift.active && curSpeed > 10) {
    // Keep drift controllable by softly curbing extreme sideways runaway
    const blend = 1 - Math.exp(-0.9 * safeDt);
    velocity.x = damp(velocity.x, basis.fx * curSpeed, blend * 1.4, safeDt);
    velocity.y = damp(velocity.y, basis.fy * curSpeed, blend * 1.4, safeDt);
    velocity.z = damp(velocity.z, basis.fz * curSpeed, blend * 1.4, safeDt);
  }

  // 7. Linear Damping / Braking / Auto-Braking
  if (input.brakeHeld) {
    rt.assistAutoBraking = false;
    const decel = params.brakeDeceleration * safeDt;
    if (curSpeed <= decel) {
      velocity.x = 0;
      velocity.y = 0;
      velocity.z = 0;
    } else {
      const scale = (curSpeed - decel) / curSpeed;
      velocity.x *= scale;
      velocity.y *= scale;
      velocity.z *= scale;
    }
  } else if (assist.autoBraking && noLinearInput && !rt.drift.active && curSpeed > 1) {
    rt.assistAutoBraking = true;
    const decel = params.deceleration * 1.25 * safeDt;
    if (curSpeed <= decel) {
      velocity.x = 0;
      velocity.y = 0;
      velocity.z = 0;
    } else {
      const scale = (curSpeed - decel) / curSpeed;
      velocity.x *= scale;
      velocity.y *= scale;
      velocity.z *= scale;
    }
  } else {
    rt.assistAutoBraking = false;
    const baseRetention = rt.drift.active
      ? params.driftRetention
      : assist.momentumAssistance
      ? Math.max(0.58, params.linearDamping * 0.92)
      : params.linearDamping;
    const decay = Math.pow(baseRetention, safeDt * 1.85);
    velocity.x *= decay;
    velocity.y *= decay;
    velocity.z *= decay;
  }

  // 8. Speed Clamp (plus gentle speed-assist cap when not boosting)
  const postSpeed = Math.hypot(velocity.x, velocity.y, velocity.z);
  const effectiveCap =
    assist.speedAssistance && !wantsBoost && !rt.manoeuvre.activeId
      ? activeMaxSpeed * 0.88
      : activeMaxSpeed;

  if (postSpeed > effectiveCap && postSpeed > 0.001) {
    // Allow manoeuvre impulses to briefly bleed down smoothly instead of hard snapping
    const targetSpeed = rt.manoeuvre.activeId ? damp(postSpeed, effectiveCap * 1.25, 4.5, safeDt) : effectiveCap;
    const s = targetSpeed / postSpeed;
    velocity.x *= s;
    velocity.y *= s;
    velocity.z *= s;
  }

  // Compute slip angle for drift telemetry
  const finalSpeed = Math.hypot(velocity.x, velocity.y, velocity.z);
  if (finalSpeed > 12) {
    const dot = clamp((velocity.x * basis.fx + velocity.y * basis.fy + velocity.z * basis.fz) / finalSpeed, -1, 1);
    rt.drift.slipAngleDeg = Math.round((Math.acos(dot) * 180) / Math.PI);
  } else {
    rt.drift.slipAngleDeg = 0;
  }

  return {
    activeMaxSpeed,
    overheatedNow,
    speed: finalSpeed,
    manoeuvreCompleted,
  };
}
