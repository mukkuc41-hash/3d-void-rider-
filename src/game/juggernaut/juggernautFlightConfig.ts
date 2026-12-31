/**
 * VOID-RIDER 3D — JUGGERNAUT ADVANCED FLIGHT PROFILES, ASSISTANCE & CONTROL CONFIG
 *
 * Pure TypeScript (zero DOM / Three.js imports) shared by engine, UI, and tests.
 * Covers:
 * - Hybrid Flight Model (0 = pure Arcade .. 100 = pure Realistic)
 * - 10 distinct extended movement profiles (one per spaceship class)
 * - All 10 advanced flight manoeuvres (+ boost chain & directional evade variants)
 * - Granular 9-toggle Flight Assistance System + ASSISTED / HYBRID / MANUAL presets
 * - Conflict-free remappable Desktop, Mobile, and Gamepad control configurations
 */

import { SpaceshipClassId } from './juggernautClasses';

export type FlightAssistPreset = 'ASSISTED' | 'HYBRID' | 'MANUAL';

export type FlightManoeuvreId =
  | 'BARREL_ROLL_LEFT'
  | 'BARREL_ROLL_RIGHT'
  | 'EVASIVE_LEFT'
  | 'EVASIVE_RIGHT'
  | 'VERTICAL_DODGE_UP'
  | 'VERTICAL_DODGE_DOWN'
  | 'COMBAT_DRIFT'
  | 'REVERSE_TURN'
  | 'BOOST_DASH'
  | 'BOOST_CHAIN'
  | 'EMERGENCY_MANOEUVRE'
  | 'VECTOR_CHANGE';

export interface FlightManoeuvreDef {
  id: FlightManoeuvreId;
  label: string;
  shortLabel: string;
  description: string;
  durationSec: number;
  cooldownSec: number;
  energyCost: number;
  boostCost: number;
  invulnSec: number;
  impulseScale: number;
  /** Audio feedback cue type */
  audioCue: 'WHOOSH' | 'DASH' | 'ROLL' | 'EMERGENCY' | 'FLIP';
  /** Allow triggering during normal boost */
  allowDuringBoost: boolean;
}

export const MANOEUVRE_DEFINITIONS: Record<FlightManoeuvreId, FlightManoeuvreDef> = {
  BARREL_ROLL_LEFT: {
    id: 'BARREL_ROLL_LEFT',
    label: 'Barrel Roll Left',
    shortLabel: 'Roll L',
    description: '360° counter-clockwise roll with lateral dodge impulse.',
    durationSec: 0.56,
    cooldownSec: 4.0,
    energyCost: 10,
    boostCost: 12,
    invulnSec: 0.24,
    impulseScale: 245,
    audioCue: 'ROLL',
    allowDuringBoost: true,
  },
  BARREL_ROLL_RIGHT: {
    id: 'BARREL_ROLL_RIGHT',
    label: 'Barrel Roll Right',
    shortLabel: 'Roll R',
    description: '360° clockwise roll with lateral dodge impulse.',
    durationSec: 0.56,
    cooldownSec: 4.0,
    energyCost: 10,
    boostCost: 12,
    invulnSec: 0.24,
    impulseScale: 245,
    audioCue: 'ROLL',
    allowDuringBoost: true,
  },
  EVASIVE_LEFT: {
    id: 'EVASIVE_LEFT',
    label: 'Evasive Left',
    shortLabel: 'Evade L',
    description: 'High-G port thruster snap that sheds hostile lock tracking.',
    durationSec: 0.42,
    cooldownSec: 4.5,
    energyCost: 12,
    boostCost: 14,
    invulnSec: 0.3,
    impulseScale: 310,
    audioCue: 'WHOOSH',
    allowDuringBoost: true,
  },
  EVASIVE_RIGHT: {
    id: 'EVASIVE_RIGHT',
    label: 'Evasive Right',
    shortLabel: 'Evade R',
    description: 'High-G starboard thruster snap that sheds hostile lock tracking.',
    durationSec: 0.42,
    cooldownSec: 4.5,
    energyCost: 12,
    boostCost: 14,
    invulnSec: 0.3,
    impulseScale: 310,
    audioCue: 'WHOOSH',
    allowDuringBoost: true,
  },
  VERTICAL_DODGE_UP: {
    id: 'VERTICAL_DODGE_UP',
    label: 'Vertical Dodge Up',
    shortLabel: 'Dodge Up',
    description: 'Burst ventral thruster climb evading incoming horizontal salvos.',
    durationSec: 0.42,
    cooldownSec: 5.0,
    energyCost: 12,
    boostCost: 14,
    invulnSec: 0.26,
    impulseScale: 270,
    audioCue: 'WHOOSH',
    allowDuringBoost: true,
  },
  VERTICAL_DODGE_DOWN: {
    id: 'VERTICAL_DODGE_DOWN',
    label: 'Vertical Dodge Down',
    shortLabel: 'Dodge Dn',
    description: 'Burst dorsal thruster dive dropping sharply under incoming fire.',
    durationSec: 0.42,
    cooldownSec: 5.0,
    energyCost: 12,
    boostCost: 14,
    invulnSec: 0.26,
    impulseScale: 270,
    audioCue: 'WHOOSH',
    allowDuringBoost: true,
  },
  COMBAT_DRIFT: {
    id: 'COMBAT_DRIFT',
    label: 'Combat Drift',
    shortLabel: 'Drift',
    description: 'Decouples heading from velocity vector while keeping directional thrusters active.',
    durationSec: 1.6,
    cooldownSec: 2.0,
    energyCost: 6,
    boostCost: 8,
    invulnSec: 0,
    impulseScale: 120,
    audioCue: 'WHOOSH',
    allowDuringBoost: true,
  },
  REVERSE_TURN: {
    id: 'REVERSE_TURN',
    label: 'Reverse Turn (Flip-Burn)',
    shortLabel: 'Flip 180°',
    description: 'Executes a 180° combat flip while conserving momentum to face pursuers.',
    durationSec: 0.68,
    cooldownSec: 6.5,
    energyCost: 16,
    boostCost: 18,
    invulnSec: 0.2,
    impulseScale: 160,
    audioCue: 'FLIP',
    allowDuringBoost: true,
  },
  BOOST_DASH: {
    id: 'BOOST_DASH',
    label: 'Boost Dash',
    shortLabel: 'Dash',
    description: 'Instantaneous directional afterburner surge along current thrust vector.',
    durationSec: 0.36,
    cooldownSec: 3.5,
    energyCost: 10,
    boostCost: 20,
    invulnSec: 0.16,
    impulseScale: 410,
    audioCue: 'DASH',
    allowDuringBoost: true,
  },
  BOOST_CHAIN: {
    id: 'BOOST_CHAIN',
    label: 'Boost Chain Surge',
    shortLabel: 'Chain',
    description: 'Chained burst activated within the boost window for escalating speed.',
    durationSec: 0.32,
    cooldownSec: 1.4,
    energyCost: 8,
    boostCost: 16,
    invulnSec: 0.14,
    impulseScale: 340,
    audioCue: 'DASH',
    allowDuringBoost: true,
  },
  EMERGENCY_MANOEUVRE: {
    id: 'EMERGENCY_MANOEUVRE',
    label: 'Emergency Manoeuvre',
    shortLabel: 'Emerg',
    description: 'All-thruster panic break: clears locks, brakes vector, and snaps sideways.',
    durationSec: 0.62,
    cooldownSec: 11.0,
    energyCost: 22,
    boostCost: 26,
    invulnSec: 0.45,
    impulseScale: 380,
    audioCue: 'EMERGENCY',
    allowDuringBoost: true,
  },
  VECTOR_CHANGE: {
    id: 'VECTOR_CHANGE',
    label: 'Vector Change',
    shortLabel: 'Vector',
    description: 'Converts current momentum cleanly into the new nose heading.',
    durationSec: 0.3,
    cooldownSec: 3.0,
    energyCost: 8,
    boostCost: 10,
    invulnSec: 0.1,
    impulseScale: 210,
    audioCue: 'DASH',
    allowDuringBoost: true,
  },
};

/**
 * Extended physics parameters complementing each class's base `flightProfile`.
 * Distinct feel for every one of the 10 Juggernaut spaceship classes.
 */
export interface ExtendedClassFlightProfile {
  classId: SpaceshipClassId;
  handlingLabel: string;
  massFactor: number; // 0.65 (light) .. 2.2 (capital)
  angularAcceleration: number; // rad/s²
  rotationDamping: number; // higher = crisper stop
  inertiaFactor: number; // 0..1 (higher = heavier drift / slower vector redirection)
  momentumRetention: number; // 0..1 base velocity preservation per tick when coasting
  driftIntensity: number; // 0.5..1.4 multiplier on drift slip & rotation responsiveness
  boostAccelerationMult: number; // boost thrust multiplier
  boostHeatPerSec: number; // heat built during continuous boost
  boostCoolPerSec: number; // heat dissipated when not boosting
  boostBurstCost: number; // energy/charge for short burst
  overdriveSpeedMult: number; // emergency overdrive bonus
  overdriveDurationSec: number;
  overdriveCooldownSec: number;
  flightSmoothing: number; // input smoothing responsiveness (higher = snappier)
  stability: number; // attitude auto-stabilization strength
  manoeuvreResponsiveness: number; // impulse & cooldown multiplier (higher = snappier)
  strafeReverseRatio: number; // reverse speed multiplier relative to forward
  reverseTurnRateMult: number;
}

export const EXTENDED_CLASS_FLIGHT_PROFILES: Record<SpaceshipClassId, ExtendedClassFlightProfile> = {
  HEAVY_ASSAULT: {
    classId: 'HEAVY_ASSAULT',
    handlingLabel: 'Heavy Broadside Dreadnought',
    massFactor: 1.85,
    angularAcceleration: 5.2,
    rotationDamping: 4.4,
    inertiaFactor: 0.72,
    momentumRetention: 0.88,
    driftIntensity: 0.86,
    boostAccelerationMult: 1.65,
    boostHeatPerSec: 18,
    boostCoolPerSec: 22,
    boostBurstCost: 18,
    overdriveSpeedMult: 1.24,
    overdriveDurationSec: 5.0,
    overdriveCooldownSec: 20,
    flightSmoothing: 7.0,
    stability: 1.15,
    manoeuvreResponsiveness: 0.82,
    strafeReverseRatio: 0.5,
    reverseTurnRateMult: 0.88,
  },
  DEFENSIVE_FORTRESS: {
    classId: 'DEFENSIVE_FORTRESS',
    handlingLabel: 'Anchored Shield Bastion',
    massFactor: 2.1,
    angularAcceleration: 4.1,
    rotationDamping: 5.2,
    inertiaFactor: 0.78,
    momentumRetention: 0.82,
    driftIntensity: 0.68,
    boostAccelerationMult: 1.45,
    boostHeatPerSec: 15,
    boostCoolPerSec: 26,
    boostBurstCost: 20,
    overdriveSpeedMult: 1.18,
    overdriveDurationSec: 5.5,
    overdriveCooldownSec: 22,
    flightSmoothing: 6.2,
    stability: 1.38,
    manoeuvreResponsiveness: 0.7,
    strafeReverseRatio: 0.6,
    reverseTurnRateMult: 0.76,
  },
  HIGH_SPEED_INTERCEPTOR: {
    classId: 'HIGH_SPEED_INTERCEPTOR',
    handlingLabel: 'Razor Mach Interceptor',
    massFactor: 0.72,
    angularAcceleration: 13.5,
    rotationDamping: 7.2,
    inertiaFactor: 0.34,
    momentumRetention: 0.92,
    driftIntensity: 1.34,
    boostAccelerationMult: 2.05,
    boostHeatPerSec: 24,
    boostCoolPerSec: 28,
    boostBurstCost: 14,
    overdriveSpeedMult: 1.34,
    overdriveDurationSec: 6.0,
    overdriveCooldownSec: 16,
    flightSmoothing: 14.0,
    stability: 0.95,
    manoeuvreResponsiveness: 1.35,
    strafeReverseRatio: 0.7,
    reverseTurnRateMult: 1.32,
  },
  LONG_RANGE_DESTROYER: {
    classId: 'LONG_RANGE_DESTROYER',
    handlingLabel: 'Stabilized Rail Lancer',
    massFactor: 1.35,
    angularAcceleration: 6.9,
    rotationDamping: 6.2,
    inertiaFactor: 0.56,
    momentumRetention: 0.86,
    driftIntensity: 0.88,
    boostAccelerationMult: 1.72,
    boostHeatPerSec: 19,
    boostCoolPerSec: 24,
    boostBurstCost: 16,
    overdriveSpeedMult: 1.24,
    overdriveDurationSec: 5.0,
    overdriveCooldownSec: 18,
    flightSmoothing: 9.2,
    stability: 1.28,
    manoeuvreResponsiveness: 0.96,
    strafeReverseRatio: 0.65,
    reverseTurnRateMult: 0.98,
  },
  TACTICAL_COMMAND: {
    classId: 'TACTICAL_COMMAND',
    handlingLabel: 'Balanced Command Carrier',
    massFactor: 1.55,
    angularAcceleration: 6.4,
    rotationDamping: 5.6,
    inertiaFactor: 0.62,
    momentumRetention: 0.85,
    driftIntensity: 0.92,
    boostAccelerationMult: 1.68,
    boostHeatPerSec: 17,
    boostCoolPerSec: 25,
    boostBurstCost: 16,
    overdriveSpeedMult: 1.22,
    overdriveDurationSec: 5.5,
    overdriveCooldownSec: 18,
    flightSmoothing: 8.6,
    stability: 1.24,
    manoeuvreResponsiveness: 0.92,
    strafeReverseRatio: 0.62,
    reverseTurnRateMult: 0.95,
  },
  ENERGY_CRUISER: {
    classId: 'ENERGY_CRUISER',
    handlingLabel: 'Responsive Torus Cruiser',
    massFactor: 1.32,
    angularAcceleration: 8.0,
    rotationDamping: 5.8,
    inertiaFactor: 0.52,
    momentumRetention: 0.89,
    driftIntensity: 1.05,
    boostAccelerationMult: 1.88,
    boostHeatPerSec: 16,
    boostCoolPerSec: 32,
    boostBurstCost: 14,
    overdriveSpeedMult: 1.3,
    overdriveDurationSec: 6.0,
    overdriveCooldownSec: 17,
    flightSmoothing: 10.4,
    stability: 1.12,
    manoeuvreResponsiveness: 1.06,
    strafeReverseRatio: 0.62,
    reverseTurnRateMult: 1.08,
  },
  STEALTH_PREDATOR: {
    classId: 'STEALTH_PREDATOR',
    handlingLabel: 'Agile Ghost Raider',
    massFactor: 0.82,
    angularAcceleration: 12.2,
    rotationDamping: 6.8,
    inertiaFactor: 0.38,
    momentumRetention: 0.9,
    driftIntensity: 1.25,
    boostAccelerationMult: 1.98,
    boostHeatPerSec: 18,
    boostCoolPerSec: 29,
    boostBurstCost: 14,
    overdriveSpeedMult: 1.32,
    overdriveDurationSec: 5.5,
    overdriveCooldownSec: 16,
    flightSmoothing: 13.0,
    stability: 1.02,
    manoeuvreResponsiveness: 1.26,
    strafeReverseRatio: 0.68,
    reverseTurnRateMult: 1.26,
  },
  SIEGE_BATTLESHIP: {
    classId: 'SIEGE_BATTLESHIP',
    handlingLabel: 'Colossal Artillery Titan',
    massFactor: 2.25,
    angularAcceleration: 3.6,
    rotationDamping: 4.9,
    inertiaFactor: 0.82,
    momentumRetention: 0.84,
    driftIntensity: 0.64,
    boostAccelerationMult: 1.38,
    boostHeatPerSec: 21,
    boostCoolPerSec: 20,
    boostBurstCost: 22,
    overdriveSpeedMult: 1.16,
    overdriveDurationSec: 5.0,
    overdriveCooldownSec: 24,
    flightSmoothing: 5.4,
    stability: 1.42,
    manoeuvreResponsiveness: 0.66,
    strafeReverseRatio: 0.45,
    reverseTurnRateMult: 0.72,
  },
  ADAPTIVE_COMBAT: {
    classId: 'ADAPTIVE_COMBAT',
    handlingLabel: 'Adaptive Tri-Wing Transformer',
    massFactor: 1.08,
    angularAcceleration: 9.8,
    rotationDamping: 6.3,
    inertiaFactor: 0.45,
    momentumRetention: 0.89,
    driftIntensity: 1.14,
    boostAccelerationMult: 1.88,
    boostHeatPerSec: 19,
    boostCoolPerSec: 27,
    boostBurstCost: 15,
    overdriveSpeedMult: 1.28,
    overdriveDurationSec: 5.5,
    overdriveCooldownSec: 17,
    flightSmoothing: 11.5,
    stability: 1.1,
    manoeuvreResponsiveness: 1.16,
    strafeReverseRatio: 0.66,
    reverseTurnRateMult: 1.18,
  },
  EXPERIMENTAL_PROTOTYPE: {
    classId: 'EXPERIMENTAL_PROTOTYPE',
    handlingLabel: 'Gravimetric Singularity Craft',
    massFactor: 1.15,
    angularAcceleration: 11.4,
    rotationDamping: 6.5,
    inertiaFactor: 0.42,
    momentumRetention: 0.93,
    driftIntensity: 1.32,
    boostAccelerationMult: 2.02,
    boostHeatPerSec: 20,
    boostCoolPerSec: 30,
    boostBurstCost: 15,
    overdriveSpeedMult: 1.36,
    overdriveDurationSec: 6.0,
    overdriveCooldownSec: 16,
    flightSmoothing: 12.6,
    stability: 1.06,
    manoeuvreResponsiveness: 1.28,
    strafeReverseRatio: 0.7,
    reverseTurnRateMult: 1.24,
  },
};

export interface FlightAssistConfig {
  preset: FlightAssistPreset;
  rotationStabilization: boolean;
  autoLevel: boolean;
  directionStabilization: boolean;
  momentumAssistance: boolean;
  driftAssistance: boolean;
  autoBraking: boolean;
  speedAssistance: boolean;
  orientationAssistance: boolean;
  collisionWarning: boolean;
}

export const FLIGHT_ASSIST_PRESETS: Record<FlightAssistPreset, FlightAssistConfig> = {
  ASSISTED: {
    preset: 'ASSISTED',
    rotationStabilization: true,
    autoLevel: true,
    directionStabilization: true,
    momentumAssistance: true,
    driftAssistance: true,
    autoBraking: true,
    speedAssistance: true,
    orientationAssistance: true,
    collisionWarning: true,
  },
  HYBRID: {
    preset: 'HYBRID',
    rotationStabilization: true,
    autoLevel: true,
    directionStabilization: true,
    momentumAssistance: true,
    driftAssistance: true,
    autoBraking: false,
    speedAssistance: false,
    orientationAssistance: false,
    collisionWarning: true,
  },
  MANUAL: {
    preset: 'MANUAL',
    rotationStabilization: false,
    autoLevel: false,
    directionStabilization: false,
    momentumAssistance: false,
    driftAssistance: false,
    autoBraking: false,
    speedAssistance: false,
    orientationAssistance: false,
    collisionWarning: true,
  },
};

export type KeyBindingAction =
  | 'thrustForward'
  | 'thrustReverse'
  | 'strafeLeft'
  | 'strafeRight'
  | 'verticalUp'
  | 'verticalDown'
  | 'rollLeft'
  | 'rollRight'
  | 'boost'
  | 'drift'
  | 'brake'
  | 'cameraSwitch'
  | 'barrelRoll'
  | 'evade'
  | 'reverseTurn'
  | 'vectorChange'
  | 'emergencyManoeuvre'
  | 'transform'
  | 'firePrimary'
  | 'fireSecondary'
  | 'toggleLock'
  | 'cycleTarget'
  | 'autoLevel'
  | 'countermeasure'
  | 'emergencyPower'
  | 'overdrive'
  | 'pause';

export interface KeyBindingMeta {
  action: KeyBindingAction;
  label: string;
  group: 'FLIGHT' | 'MANOEUVRE' | 'COMBAT' | 'SYSTEM';
}

export const KEY_BINDING_META: KeyBindingMeta[] = [
  { action: 'thrustForward', label: 'Forward Thrust', group: 'FLIGHT' },
  { action: 'thrustReverse', label: 'Reverse Thrust', group: 'FLIGHT' },
  { action: 'strafeLeft', label: 'Strafe Left', group: 'FLIGHT' },
  { action: 'strafeRight', label: 'Strafe Right', group: 'FLIGHT' },
  { action: 'verticalUp', label: 'Thrust Up', group: 'FLIGHT' },
  { action: 'verticalDown', label: 'Thrust Down', group: 'FLIGHT' },
  { action: 'rollLeft', label: 'Roll CCW', group: 'FLIGHT' },
  { action: 'rollRight', label: 'Roll CW', group: 'FLIGHT' },
  { action: 'boost', label: 'Afterburner Boost', group: 'FLIGHT' },
  { action: 'drift', label: 'Combat Drift', group: 'MANOEUVRE' },
  { action: 'brake', label: 'Emergency Brake', group: 'MANOEUVRE' },
  { action: 'barrelRoll', label: 'Barrel Roll', group: 'MANOEUVRE' },
  { action: 'evade', label: 'Evasive Dodge', group: 'MANOEUVRE' },
  { action: 'reverseTurn', label: 'Reverse Turn (180°)', group: 'MANOEUVRE' },
  { action: 'vectorChange', label: 'Vector Change', group: 'MANOEUVRE' },
  { action: 'emergencyManoeuvre', label: 'Emergency Break', group: 'MANOEUVRE' },
  { action: 'overdrive', label: 'Boost Overdrive', group: 'MANOEUVRE' },
  { action: 'autoLevel', label: 'Auto-Level', group: 'MANOEUVRE' },
  { action: 'firePrimary', label: 'Primary Fire (alt)', group: 'COMBAT' },
  { action: 'fireSecondary', label: 'Secondary Fire (alt)', group: 'COMBAT' },
  { action: 'toggleLock', label: 'Target Lock', group: 'COMBAT' },
  { action: 'cycleTarget', label: 'Switch Target', group: 'COMBAT' },
  { action: 'countermeasure', label: 'Countermeasures', group: 'COMBAT' },
  { action: 'emergencyPower', label: 'Emergency Power', group: 'COMBAT' },
  { action: 'transform', label: 'Transform Ship', group: 'SYSTEM' },
  { action: 'cameraSwitch', label: 'Switch Camera', group: 'SYSTEM' },
  { action: 'pause', label: 'Pause Match', group: 'SYSTEM' },
];

export type KeyBindingsMap = Record<KeyBindingAction, string>;

/** Conflict-free 6-axis desktop defaults matching the overhaul spec. */
export const DEFAULT_KEYBINDINGS_PRO: KeyBindingsMap = {
  thrustForward: 'KeyW',
  thrustReverse: 'KeyS',
  strafeLeft: 'KeyA',
  strafeRight: 'KeyD',
  verticalUp: 'Space',
  verticalDown: 'ControlLeft',
  rollLeft: 'KeyQ',
  rollRight: 'KeyE',
  boost: 'ShiftLeft',
  drift: 'AltLeft',
  brake: 'KeyX',
  cameraSwitch: 'KeyC',
  barrelRoll: 'KeyR',
  evade: 'KeyF',
  reverseTurn: 'KeyZ',
  vectorChange: 'KeyV',
  emergencyManoeuvre: 'KeyH',
  overdrive: 'KeyO',
  transform: 'KeyT',
  firePrimary: 'MouseLeft',
  fireSecondary: 'MouseRight',
  toggleLock: 'KeyL',
  cycleTarget: 'Tab',
  autoLevel: 'KeyY',
  countermeasure: 'KeyG',
  emergencyPower: 'KeyB',
  pause: 'Escape',
};

/** Optional Classic profile preserving older Space=Fire / Q-E=Ability habits. */
export const DEFAULT_KEYBINDINGS_CLASSIC: KeyBindingsMap = {
  ...DEFAULT_KEYBINDINGS_PRO,
  verticalUp: 'KeyU',
  verticalDown: 'KeyJ',
  rollLeft: 'KeyQ',
  rollRight: 'KeyE',
  firePrimary: 'Space',
  fireSecondary: 'KeyF',
  evade: 'KeyV',
  vectorChange: 'KeyH',
  emergencyManoeuvre: 'KeyN',
};

export interface KeyBindingConflict {
  code: string;
  actions: KeyBindingAction[];
}

export function detectBindingConflicts(bindings: KeyBindingsMap): KeyBindingConflict[] {
  const byCode = new Map<string, KeyBindingAction[]>();
  (Object.keys(bindings) as KeyBindingAction[]).forEach((action) => {
    const code = bindings[action];
    if (!code) return;
    const list = byCode.get(code) ?? [];
    list.push(action);
    byCode.set(code, list);
  });
  const conflicts: KeyBindingConflict[] = [];
  byCode.forEach((actions, code) => {
    if (actions.length > 1) conflicts.push({ code, actions });
  });
  return conflicts;
}

export function formatKeyCode(code: string): string {
  if (!code) return 'Unbound';
  if (code === 'MouseLeft') return 'LMB';
  if (code === 'MouseRight') return 'RMB';
  if (code === 'MouseMiddle') return 'MMB';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  const map: Record<string, string> = {
    Space: 'SPACE',
    ShiftLeft: 'SHIFT',
    ShiftRight: 'R-SHIFT',
    ControlLeft: 'CTRL',
    ControlRight: 'R-CTRL',
    AltLeft: 'ALT',
    AltRight: 'R-ALT',
    Escape: 'ESC',
    Tab: 'TAB',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
  };
  return map[code] || code.toUpperCase();
}

export interface MobileControlLayoutConfig {
  leftStickScale: number; // 0.7..1.35
  rightStickScale: number; // 0.7..1.35
  buttonScale: number; // 0.75..1.35
  opacity: number; // 0.45..1.0
  joystickSensitivity: number; // 0.5..2.0
  leftStickOffsetX: number; // -40..80 px
  leftStickOffsetY: number; // -80..20 px
  rightStickOffsetX: number; // -80..40 px
  rightStickOffsetY: number; // -80..20 px
  showVerticalControls: boolean;
  showRollControls: boolean;
  showManoeuvreRow: boolean;
}

export const DEFAULT_MOBILE_LAYOUT: MobileControlLayoutConfig = {
  leftStickScale: 1.0,
  rightStickScale: 1.0,
  buttonScale: 1.0,
  opacity: 0.92,
  joystickSensitivity: 1.0,
  leftStickOffsetX: 0,
  leftStickOffsetY: 0,
  rightStickOffsetX: 0,
  rightStickOffsetY: 0,
  showVerticalControls: true,
  showRollControls: true,
  showManoeuvreRow: true,
};

export interface GamepadButtonMap {
  firePrimary: number;
  fireSecondary: number;
  boost: number;
  drift: number;
  brake: number;
  rollLeft: number;
  rollRight: number;
  transform: number;
  barrelRoll: number;
  evade: number;
  reverseTurn: number;
  cameraSwitch: number;
  targetLock: number;
  cycleTarget: number;
  specialSlot1: number;
}

export const DEFAULT_GAMEPAD_BUTTONS: GamepadButtonMap = {
  firePrimary: 7, // RT
  fireSecondary: 6, // LT
  boost: 5, // RB
  drift: 4, // LB
  brake: 1, // B / Circle
  rollLeft: 14, // D-pad Left
  rollRight: 15, // D-pad Right
  transform: 3, // Y / Triangle
  barrelRoll: 2, // X / Square
  evade: 12, // D-pad Up
  reverseTurn: 13, // D-pad Down
  cameraSwitch: 8, // Select / View
  targetLock: 11, // R3
  cycleTarget: 10, // L3
  specialSlot1: 0, // A / Cross
};

export interface GamepadControlConfig {
  deadzone: number; // 0.05..0.35
  lookSensitivity: number; // 0.5..2.2
  invertPitch: boolean;
  invertYaw: boolean;
  vibrationEnabled: boolean;
  buttons: GamepadButtonMap;
}

export const DEFAULT_GAMEPAD_CONFIG: GamepadControlConfig = {
  deadzone: 0.14,
  lookSensitivity: 1.15,
  invertPitch: false,
  invertYaw: false,
  vibrationEnabled: true,
  buttons: { ...DEFAULT_GAMEPAD_BUTTONS },
};

export interface FlightSettingsProfile {
  name: string;
  /** 0 = pure Arcade (snappy, strong damping), 100 = pure Realistic (heavy inertia, drift) */
  arcadeRealisticBalance: number;
  mouseSensitivity: number; // 0.3..2.5
  flightSensitivity: number; // 0.5..2.0
  cameraSensitivity: number; // 0.5..2.0
  invertPitch: boolean;
  invertYaw: boolean;
  invertStrafe: boolean;
  boostHoldMode: boolean; // true = hold, false = toggle
  driftHoldMode: boolean; // true = hold, false = toggle
  brakeHoldMode: boolean; // true = hold, false = toggle
  pointerLockEnabled: boolean;
  bindingPreset: 'PRO' | 'CLASSIC' | 'CUSTOM';
  assist: FlightAssistConfig;
  bindings: KeyBindingsMap;
  mobile: MobileControlLayoutConfig;
  gamepad: GamepadControlConfig;
}

export const DEFAULT_FLIGHT_SETTINGS: FlightSettingsProfile = {
  name: '6-Axis Pro',
  arcadeRealisticBalance: 45,
  mouseSensitivity: 1.0,
  flightSensitivity: 1.0,
  cameraSensitivity: 1.0,
  invertPitch: false,
  invertYaw: false,
  invertStrafe: false,
  boostHoldMode: true,
  driftHoldMode: false,
  brakeHoldMode: true,
  pointerLockEnabled: false,
  bindingPreset: 'PRO',
  assist: { ...FLIGHT_ASSIST_PRESETS.HYBRID },
  bindings: { ...DEFAULT_KEYBINDINGS_PRO },
  mobile: { ...DEFAULT_MOBILE_LAYOUT },
  gamepad: {
    ...DEFAULT_GAMEPAD_CONFIG,
    buttons: { ...DEFAULT_GAMEPAD_BUTTONS },
  },
};

const FLIGHT_SETTINGS_KEY = 'vr_juggernaut_flight_settings_v1';
const CUSTOM_PROFILES_KEY = 'vr_juggernaut_flight_profiles_v1';

export function loadFlightSettings(): FlightSettingsProfile {
  try {
    if (typeof localStorage === 'undefined') return cloneFlightSettings(DEFAULT_FLIGHT_SETTINGS);
    const raw = localStorage.getItem(FLIGHT_SETTINGS_KEY);
    if (!raw) return cloneFlightSettings(DEFAULT_FLIGHT_SETTINGS);
    const parsed = JSON.parse(raw);
    return mergeFlightSettings(parsed);
  } catch {
    return cloneFlightSettings(DEFAULT_FLIGHT_SETTINGS);
  }
}

export function saveFlightSettings(settings: FlightSettingsProfile): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(FLIGHT_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedFlightProfiles(): FlightSettingsProfile[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(CUSTOM_PROFILES_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.slice(0, 6).map(mergeFlightSettings);
  } catch {
    return [];
  }
}

export function saveCustomFlightProfile(profile: FlightSettingsProfile): FlightSettingsProfile[] {
  const cleanName = (profile.name || 'Custom').trim().slice(0, 28) || 'Custom';
  const entry = { ...cloneFlightSettings(profile), name: cleanName };
  const list = loadSavedFlightProfiles().filter((p) => p.name !== cleanName);
  const next = [entry, ...list].slice(0, 6);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CUSTOM_PROFILES_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore
  }
  return next;
}

export function cloneFlightSettings(s: FlightSettingsProfile): FlightSettingsProfile {
  return {
    ...s,
    assist: { ...s.assist },
    bindings: { ...s.bindings },
    mobile: { ...s.mobile },
    gamepad: { ...s.gamepad, buttons: { ...s.gamepad.buttons } },
  };
}

function mergeFlightSettings(partial: Partial<FlightSettingsProfile> | null | undefined): FlightSettingsProfile {
  const d = DEFAULT_FLIGHT_SETTINGS;
  const p = partial || {};
  return {
    ...d,
    ...p,
    arcadeRealisticBalance: Math.max(0, Math.min(100, Number(p.arcadeRealisticBalance ?? d.arcadeRealisticBalance))),
    mouseSensitivity: Math.max(0.3, Math.min(2.5, Number(p.mouseSensitivity ?? d.mouseSensitivity))),
    flightSensitivity: Math.max(0.5, Math.min(2.0, Number(p.flightSensitivity ?? d.flightSensitivity))),
    cameraSensitivity: Math.max(0.5, Math.min(2.0, Number(p.cameraSensitivity ?? d.cameraSensitivity))),
    assist: { ...d.assist, ...(p.assist || {}) },
    bindings: { ...d.bindings, ...(p.bindings || {}) },
    mobile: { ...d.mobile, ...(p.mobile || {}) },
    gamepad: {
      ...d.gamepad,
      ...(p.gamepad || {}),
      buttons: { ...d.gamepad.buttons, ...(p.gamepad?.buttons || {}) },
    },
  };
}
