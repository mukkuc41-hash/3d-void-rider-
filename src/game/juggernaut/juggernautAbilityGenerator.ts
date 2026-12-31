/**
 * VOID-RIDER 3D — AUTOMATIC ROSTER-WIDE 5-ABILITY GENERATOR & REGISTRY
 *
 * Pure TypeScript (zero DOM / Three.js imports) shared by combat engine, AI, HUD, hangar, and tests.
 *
 * Strict Structure for EVERY existing playable spaceship (all 1,000 catalog spacecraft
 * in CENTRAL_SHIP_CATALOG AND all 10 Juggernaut combat chassis frames):
 *   - EXACTLY 3 ACTIVE abilities   (slotIndex: 1 | 2 | 3)
 *   - EXACTLY 1 PASSIVE ability    (automatic, zero activation button)
 *   - EXACTLY 1 ULTIMATE ability   (slotIndex: 4, charge-gated 0..100%, capped duration)
 *   - TOTAL: EXACTLY 5 ABILITIES PER SPACESHIP
 *
 * Zero fixed 10-class assumption. Zero 6th ability slot. Zero extra passives or ultimates.
 * Every ability is derived independently from each spaceship's actual characteristics:
 * class, silhouette/role, speed, acceleration, handling, armor, shield, boost, drift,
 * energy, recharge, beam power/range/cooling, stability, rarity, seed, and transformations.
 */

import { CENTRAL_SHIP_CATALOG, ShipClass, ShipDefinition, getShipDefinition } from '../shipCatalog';
import {
  SPACESHIP_CLASSES,
  SpaceshipClassDefinition,
  SpaceshipClassId,
  getShipClassDef,
} from './juggernautClasses';
import type {
  AbilityActivationType,
  AbilityEffectType,
  AbilityExecutionStatus,
  AbilityIconKey,
  AbilityTargetType,
} from './juggernautAbilities';

export type ShipAbilityPassiveKind =
  | 'ARMOR_PLATING'
  | 'BASTION_REGEN'
  | 'SLIPSTREAM_CHAIN'
  | 'RAIL_CAPACITOR'
  | 'FLEET_LINK'
  | 'REACTOR_FLOW'
  | 'LOW_SIGNATURE'
  | 'SIEGE_STABILIZER'
  | 'ADAPTIVE_CORE'
  | 'SINGULARITY_SIPHON';

export interface GeneratedActiveAbility {
  slotIndex: 1 | 2 | 3;
  id: string;
  name: string;
  shortName: string;
  description: string;
  cooldownSeconds: number;
  energyCost: number;
  heatCost: number;
  durationSeconds?: number;
  effectType: AbilityEffectType;
  activationType: AbilityActivationType;
  targetType: AbilityTargetType;
  range?: number;
  chargeTimeSeconds?: number;
  effectStrength: number;
  requiresTarget?: boolean;
  interruptible?: boolean;
  iconKey: AbilityIconKey;
  accentColor: 'cyan' | 'emerald' | 'amber' | 'purple' | 'red' | 'gold';
  defaultKeyLabel: '1' | '2' | '3';
  gamepadLabel: 'X' | 'Y' | 'LB';
}

export interface GeneratedPassiveAbility {
  id: string;
  name: string;
  description: string;
  triggerCondition: string;
  effectKind: ShipAbilityPassiveKind;
  iconKey: AbilityIconKey;
  accentColor: 'cyan' | 'emerald' | 'amber' | 'purple';
  strength: number;
}

export interface GeneratedUltimateAbility {
  slotIndex: 4;
  id: string;
  name: string;
  shortName: string;
  description: string;
  chargeRateMultiplier: number; // Scales base ultimate charge gain
  durationSeconds: number;
  heatCost: number;
  energyCost: number; // Optional activation drain (0 when fully charge-gated)
  effectType: 'ULTIMATE_OVERDRIVE';
  activationType: 'TRANSFORMATION' | 'AREA' | 'INSTANT';
  targetType: AbilityTargetType;
  range?: number;
  effectStrength: number;
  iconKey: AbilityIconKey;
  accentColor: 'gold';
  isUltimate: true;
  defaultKeyLabel: '4';
  gamepadLabel: 'L3+R3';
}

/**
 * Complete, strictly validated 5-ability loadout for one spaceship.
 */
export interface ShipFiveAbilityLoadout {
  shipId: string;
  shipName: string;
  shipClassLabel: string;
  source: 'CATALOG' | 'CHASSIS';
  recommendedChassisId: SpaceshipClassId;
  actives: [GeneratedActiveAbility, GeneratedActiveAbility, GeneratedActiveAbility];
  passive: GeneratedPassiveAbility;
  ultimate: GeneratedUltimateAbility;
  hasEmp: boolean;
  hasShieldAbility: boolean;
}

export interface DerivedShipFlightTuning {
  maxSpeedMult: number;
  accelMult: number;
  turnMult: number;
  driftMult: number;
  boostCapMult: number;
  boostEfficiencyMult: number;
  hullMult: number;
  armorMult: number;
  shieldMult: number;
  energyMult: number;
  energyRegenMult: number;
  coolingMult: number;
}

function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededUnit(seed: number, salt: number): number {
  let t = (seed + Math.imul(salt, 0x9e3779b1)) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function shortenLabel(name: string, max = 14): string {
  if (name.length <= max) return name;
  const words = name.split(' ');
  if (words.length >= 2) {
    const abbr = `${words[0].slice(0, Math.max(4, max - words[words.length - 1].length - 2))}. ${words[words.length - 1]}`;
    if (abbr.length <= max) return abbr;
  }
  return `${name.slice(0, max - 1)}…`;
}

/**
 * Maps any of the 20 catalog ShipClasses cleanly onto its closest structural Juggernaut chassis
 * (for 3D geometry & weapon baseline) while preserving the ship's unique catalog stats & abilities.
 */
export function mapCatalogClassToChassisId(shipClass: ShipClass): SpaceshipClassId {
  switch (shipClass) {
    case 'Light Racer':
    case 'Interceptor':
    case 'Scout':
      return 'HIGH_SPEED_INTERCEPTOR';
    case 'Heavy Racer':
    case 'Freighter':
    case 'Hauler':
      return 'DEFENSIVE_FORTRESS';
    case 'Assault Craft':
      return 'HEAVY_ASSAULT';
    case 'Fighter':
    case 'Strike Craft':
      return 'ADAPTIVE_COMBAT';
    case 'Explorer':
    case 'Orbital Craft':
    case 'Wormhole Craft':
      return 'LONG_RANGE_DESTROYER';
    case 'Stealth Craft':
      return 'STEALTH_PREDATOR';
    case 'Drone Ship':
      return 'TACTICAL_COMMAND';
    case 'Plasma Craft':
    case 'Solar Craft':
      return 'ENERGY_CRUISER';
    case 'Gravity Craft':
      return 'SIEGE_BATTLESHIP';
    case 'Quantum Craft':
    case 'Void Craft':
    case 'Championship Craft':
    default:
      return 'EXPERIMENTAL_PROTOTYPE';
  }
}

/**
 * Computes individual flight & combat stat multipliers from a catalog ship's real baseStats.
 * Ensures two different spacecraft never handle identically in Juggernaut Mode.
 */
export function deriveCatalogFlightTuning(shipDef: ShipDefinition): DerivedShipFlightTuning {
  const s = shipDef.baseStats;
  return {
    maxSpeedMult: clamp(s.maxSpeed / 335, 0.78, 1.38),
    accelMult: clamp(s.acceleration / 100, 0.75, 1.38),
    turnMult: clamp(s.handling / 96, 0.76, 1.36),
    driftMult: clamp(s.drift / 90, 0.78, 1.32),
    boostCapMult: clamp(s.boost / 105, 0.78, 1.42),
    boostEfficiencyMult: clamp(s.boostEfficiency / 80, 0.78, 1.3),
    hullMult: clamp(s.armor / 95, 0.72, 1.42),
    armorMult: clamp((s.armor * 0.65 + s.stability * 0.35) / 96, 0.72, 1.45),
    shieldMult: clamp(s.shield / 95, 0.72, 1.42),
    energyMult: clamp(s.energy / 120, 0.8, 1.48),
    energyRegenMult: clamp(s.energyRecharge / 92, 0.76, 1.45),
    coolingMult: clamp(s.beamCooling / 90, 0.76, 1.45),
  };
}

interface EffectTemplate {
  effectType: AbilityEffectType;
  activationType: AbilityActivationType;
  targetType: AbilityTargetType;
  iconKey: AbilityIconKey;
  accentColor: 'cyan' | 'emerald' | 'amber' | 'purple' | 'red';
  requiresTarget?: boolean;
  interruptible?: boolean;
  baseCd: number;
  baseEnergy: number;
  baseHeat: number;
  baseDuration?: number;
  baseRange?: number;
  baseStrength: number;
  chargeTimeSeconds?: number;
  rolePrefixes: string[];
  roleNouns: string[];
  descTemplate: (shipName: string, strength: number, range?: number) => string;
}

const EFFECT_TEMPLATES: Record<string, EffectTemplate> = {
  DASH: {
    effectType: 'DASH',
    activationType: 'INSTANT',
    targetType: 'DIRECTIONAL',
    iconKey: 'dash',
    accentColor: 'cyan',
    baseCd: 6.5,
    baseEnergy: 16,
    baseHeat: 6,
    baseDuration: 0.55,
    baseStrength: 450,
    rolePrefixes: ['Vector', 'Slipstream', 'Mach', 'Phase', 'Impulse', 'Kinetic', 'Razor', 'Jet'],
    roleNouns: ['Surge', 'Thrust', 'Lunge', 'Vault', 'Burst', 'Dart', 'Snap', 'Jump'],
    descTemplate: (n, s) => `Fires ${n}'s forward verniers for an instant ${Math.round(s)} m/s evasion dash that breaks incoming locks.`,
  },
  VECTOR_BREAK: {
    effectType: 'VECTOR_BREAK',
    activationType: 'INSTANT',
    targetType: 'DIRECTIONAL',
    iconKey: 'orbit',
    accentColor: 'emerald',
    baseCd: 9,
    baseEnergy: 16,
    baseHeat: 6,
    baseStrength: 1.0,
    rolePrefixes: ['Apex', 'Gyro', 'Drift', 'Pivot', 'Tangent', 'Inertial', 'Kepler', 'Helix'],
    roleNouns: ['Break', 'Cut', 'Flip', 'Redirect', 'Reversal', 'Twist', 'Turn', 'Snap'],
    descTemplate: () => `Snaps lateral momentum cleanly into the current nose heading without bleeding forward speed.`,
  },
  HYPERDRIVE_CHAIN: {
    effectType: 'HYPERDRIVE_CHAIN',
    activationType: 'HOLD',
    targetType: 'SELF',
    iconKey: 'zap',
    accentColor: 'amber',
    baseCd: 11,
    baseEnergy: 18,
    baseHeat: 8,
    baseDuration: 4,
    baseStrength: 1.25,
    rolePrefixes: ['Cascade', 'Chained', 'Afterburn', 'Pulse', 'Overrun', 'Relay', 'Staged', 'Relay'],
    roleNouns: ['Ignition', 'Drive', 'Chain', 'Burn', 'Cycle', 'Spike', 'Link', 'Stride'],
    descTemplate: () => `Refills boost capacitors and extends the consecutive boost-chain window for aggressive pursuit.`,
  },
  VELOCITY_OVERDRIVE: {
    effectType: 'VELOCITY_OVERDRIVE',
    activationType: 'INSTANT',
    targetType: 'SELF',
    iconKey: 'flame',
    accentColor: 'cyan',
    baseCd: 13,
    baseEnergy: 22,
    baseHeat: 10,
    baseDuration: 6,
    baseStrength: 1.24,
    rolePrefixes: ['Redline', 'Hyper', 'Supersonic', 'Mach', 'Nitro', 'Limiter', 'Turbo', 'Gale'],
    roleNouns: ['Overdrive', 'Flow', 'Push', 'Window', 'Sprint', 'Rush', 'Cycle', 'Surge'],
    descTemplate: (n) => `Temporarily uncorks ${n}'s thruster output, raising top speed, acceleration, and fire cadence.`,
  },
  BARRIER: {
    effectType: 'BARRIER',
    activationType: 'TOGGLE',
    targetType: 'SELF',
    iconKey: 'shield',
    accentColor: 'emerald',
    interruptible: true,
    baseCd: 12.5,
    baseEnergy: 24,
    baseHeat: 6,
    baseDuration: 6.5,
    baseStrength: 0.48,
    rolePrefixes: ['Aegis', 'Bastion', 'Polar', 'Hex', 'Phase', 'Kinetic', 'Thermal', 'Vanguard'],
    roleNouns: ['Barrier', 'Shell', 'Wall', 'Screen', 'Canopy', 'Screen', 'Ward', 'Field'],
    descTemplate: (_n, s) => `Reinforces all four directional shield arcs and boosts energy mitigation by ${Math.round(s * 100)}%.`,
  },
  FORTRESS_MODE: {
    effectType: 'FORTRESS_MODE',
    activationType: 'TRANSFORMATION',
    targetType: 'SELF',
    iconKey: 'layers',
    accentColor: 'cyan',
    interruptible: true,
    baseCd: 15,
    baseEnergy: 24,
    baseHeat: 5,
    baseDuration: 6.5,
    baseStrength: 0.35,
    rolePrefixes: ['Citadel', 'Anchor', 'Bulkhead', 'Iron', 'Brace', 'Lock', 'Redoubt', 'Wall'],
    roleNouns: ['Brace', 'Stance', 'Clamp', 'Matrix', 'Profile', 'Lockdown', 'Guard', 'Trim'],
    descTemplate: () => `Trades excess cruise speed for reinforced directional shields and heavy hull armor plating.`,
  },
  REACTIVE_ARMOUR: {
    effectType: 'REACTIVE_ARMOUR',
    activationType: 'TOGGLE',
    targetType: 'SELF',
    iconKey: 'shield',
    accentColor: 'emerald',
    interruptible: true,
    baseCd: 14,
    baseEnergy: 22,
    baseHeat: 4,
    baseDuration: 6,
    baseStrength: 0.3,
    rolePrefixes: ['Reactive', 'Carbon', 'Ablative', 'Alloy', 'Plate', 'Hardened', 'Dynamic', 'Tempered'],
    roleNouns: ['Weave', 'Plating', 'Skin', 'Layer', 'Mesh', 'Seal', 'Mantle', 'Buffer'],
    descTemplate: () => `Charges hull plating to shave incoming kinetic damage while restoring chipped armor.`,
  },
  SHIELD_REFLECT: {
    effectType: 'SHIELD_REFLECT',
    activationType: 'AREA',
    targetType: 'AREA',
    iconKey: 'emp',
    accentColor: 'purple',
    interruptible: true,
    baseCd: 14,
    baseEnergy: 25,
    baseHeat: 10,
    baseDuration: 5,
    baseRange: 250,
    baseStrength: 36,
    rolePrefixes: ['Mirror', 'Deflect', 'Counter', 'Echo', 'Recoil', 'Prism', 'Polarity', 'Feedback'],
    roleNouns: ['Pulse', 'Arc', 'Wave', 'Burst', 'Rebound', 'Spike', 'Discharge', 'Ring'],
    descTemplate: (_n, s, r) => `Discharges overloaded shield arcs across ${r}m, damaging and pushing back close-range attackers.`,
  },
  OVERCHARGE_WEAPONS: {
    effectType: 'OVERCHARGE_WEAPONS',
    activationType: 'INSTANT',
    targetType: 'SELF',
    iconKey: 'flame',
    accentColor: 'amber',
    baseCd: 12.5,
    baseEnergy: 22,
    baseHeat: 8,
    baseDuration: 6.5,
    baseStrength: 1.25,
    rolePrefixes: ['Solar', 'Thermal', 'Hotwire', 'Amplified', 'Prime', 'Focused', 'Charged', 'Core'],
    roleNouns: ['Salvo', 'Output', 'Feed', 'Surge', 'Loop', 'Boost', 'Focus', 'Peak'],
    descTemplate: () => `Routes surplus reactor voltage straight into weapon banks for higher damage and fire rate.`,
  },
  RAIL_SNIPE: {
    effectType: 'RAIL_SNIPE',
    activationType: 'CHARGED',
    targetType: 'DIRECTIONAL',
    iconKey: 'rail',
    accentColor: 'amber',
    interruptible: true,
    chargeTimeSeconds: 0.7,
    baseCd: 13.5,
    baseEnergy: 28,
    baseHeat: 18,
    baseRange: 1020,
    baseStrength: 112,
    rolePrefixes: ['Spinal', 'Gauss', 'Horizon', 'Lance', 'Needle', 'Sabot', 'Piercing', 'Longbow'],
    roleNouns: ['Shot', 'Bolt', 'Lance', 'Strike', 'Slug', 'Skewer', 'Ray', 'Pierce'],
    descTemplate: (_n, s, r) => `Charges and fires a piercing rail slug up to ${r}m dealing ${Math.round(s)} high-velocity damage.`,
  },
  PLASMA_NOVA: {
    effectType: 'PLASMA_NOVA',
    activationType: 'AREA',
    targetType: 'AREA',
    iconKey: 'nova',
    accentColor: 'purple',
    baseCd: 14.5,
    baseEnergy: 28,
    baseHeat: 20,
    baseRange: 295,
    baseStrength: 80,
    rolePrefixes: ['Corona', 'Star', 'Radial', 'Supernova', 'Flare', 'Thermal', 'Ion', 'Fusion'],
    roleNouns: ['Nova', 'Bloom', 'Blast', 'Shock', 'Burst', 'Sphere', 'Pulse', 'Ring'],
    descTemplate: (_n, s, r) => `Releases an expanding ${r}m plasma shockwave dealing ${Math.round(s)} damage and knocking ships back.`,
  },
  SIEGE_BARRAGE: {
    effectType: 'SIEGE_BARRAGE',
    activationType: 'CHANNELLED',
    targetType: 'DIRECTIONAL',
    iconKey: 'missile',
    accentColor: 'amber',
    baseCd: 13,
    baseEnergy: 26,
    baseHeat: 16,
    baseRange: 640,
    baseStrength: 1.2,
    rolePrefixes: ['Broadside', 'Cluster', 'Heavy', 'Ordnance', 'Saturation', 'Hammer', 'Iron', 'Storm'],
    roleNouns: ['Barrage', 'Volley', 'Rain', 'Spread', 'Salvo', 'Pattern', 'Sweep', 'Strike'],
    descTemplate: () => `Launches a coordinated burst of heavy ordnance and tracking missiles across the forward arc.`,
  },
  ARMOR_BREAKER: {
    effectType: 'ARMOR_BREAKER',
    activationType: 'TARGETED',
    targetType: 'ENEMY',
    iconKey: 'rail',
    accentColor: 'red',
    requiresTarget: true,
    baseCd: 13,
    baseEnergy: 24,
    baseHeat: 12,
    baseRange: 590,
    baseStrength: 0.28,
    rolePrefixes: ['Armor', 'Plate', 'Hull', 'Seam', 'Bunker', 'Kinetic', 'Crack', 'Fracture'],
    roleNouns: ['Breaker', 'Shred', 'Rivet', 'Sunder', 'Split', 'Disruptor', 'Ripper', 'Drill'],
    descTemplate: (_n, s) => `Strips ${Math.round(s * 100)}% armor plating from the locked hostile and opens it to hull fire.`,
  },
  EMP_PULSE: {
    effectType: 'EMP_PULSE',
    activationType: 'AREA',
    targetType: 'AREA',
    iconKey: 'emp',
    accentColor: 'purple',
    baseCd: 13.5,
    baseEnergy: 24,
    baseHeat: 14,
    baseRange: 270,
    baseStrength: 42,
    rolePrefixes: ['Static', 'EMP', 'Arc', 'Flux', 'Capacitor', 'Ion', 'Volt', 'Disrupt'],
    roleNouns: ['Discharge', 'Burst', 'Pulse', 'Surge', 'Wave', 'Crack', 'Field', 'Shock'],
    descTemplate: (_n, _s, r) => `Overloads hostile electronics inside ${r}m, draining shields and interrupting lock tracking.`,
  },
  ENERGY_SIPHON: {
    effectType: 'ENERGY_SIPHON',
    activationType: 'TARGETED',
    targetType: 'ENEMY',
    iconKey: 'emp',
    accentColor: 'purple',
    requiresTarget: true,
    baseCd: 13.5,
    baseEnergy: 14,
    baseHeat: 8,
    baseRange: 520,
    baseStrength: 28,
    rolePrefixes: ['Arc', 'Vampire', 'Parasite', 'Flux', 'Core', 'Siphon', 'Drain', 'Conduit'],
    roleNouns: ['Siphon', 'Tap', 'Draw', 'Link', 'Leech', 'Transfer', 'Pull', 'Harvest'],
    descTemplate: (_n, s) => `Pulls ${Math.round(s)} shield energy from a locked target directly back into your ship's reactor.`,
  },
  REACTOR_SURGE: {
    effectType: 'REACTOR_SURGE',
    activationType: 'INSTANT',
    targetType: 'SELF',
    iconKey: 'zap',
    accentColor: 'amber',
    baseCd: 16,
    baseEnergy: 0,
    baseHeat: 6,
    baseDuration: 6,
    baseStrength: 0.58,
    rolePrefixes: ['Core', 'Fusion', 'Plasma', 'Reactor', 'Output', 'Helion', 'Dynamo', 'Nova'],
    roleNouns: ['Surge', 'Flush', 'Injection', 'Peak', 'Reserve', 'Boost', 'Charge', 'Vent'],
    descTemplate: (_n, s) => `Instantly restores ${Math.round(s * 100)}% reactor energy, vents heat buildup, and steadies capacitor output.`,
  },
  PRECISION_LOCK: {
    effectType: 'PRECISION_LOCK',
    activationType: 'TOGGLE',
    targetType: 'SELF',
    iconKey: 'crosshair',
    accentColor: 'cyan',
    interruptible: true,
    baseCd: 11,
    baseEnergy: 16,
    baseHeat: 0,
    baseDuration: 7,
    baseStrength: 1.0,
    rolePrefixes: ['Quantum', 'Optic', 'Lead', 'Parallax', 'Range', 'Lock', 'Zero', 'Laser'],
    roleNouns: ['Focus', 'Gimbal', 'Sight', 'Calib', 'Solution', 'Vector', 'Line', 'Array'],
    descTemplate: () => `Tightens firing convergence, vents barrel heat, and sharpens predictive lead tracking.`,
  },
  SENSOR_SCAN: {
    effectType: 'SENSOR_SCAN',
    activationType: 'AREA',
    targetType: 'AREA',
    iconKey: 'drone',
    accentColor: 'emerald',
    baseCd: 12,
    baseEnergy: 16,
    baseHeat: 4,
    baseDuration: 6,
    baseRange: 1150,
    baseStrength: 1.0,
    rolePrefixes: ['Horizon', 'Deep', 'Wide', 'Fleet', 'Sector', 'Radar', 'Array', 'Pulse'],
    roleNouns: ['Scan', 'Sweep', 'Ping', 'Telemetry', 'Map', 'Probe', 'Readout', 'Uplink'],
    descTemplate: (_n, _s, r) => `Sweeps ${r}m to expose hostile positions and snap target lock onto the highest threat.`,
  },
  TARGET_ANALYSIS: {
    effectType: 'TARGET_ANALYSIS',
    activationType: 'TARGETED',
    targetType: 'ENEMY',
    iconKey: 'crosshair',
    accentColor: 'purple',
    requiresTarget: true,
    baseCd: 13,
    baseEnergy: 18,
    baseHeat: 6,
    baseDuration: 6,
    baseRange: 860,
    baseStrength: 0.28,
    rolePrefixes: ['Harmonic', 'Shield', 'Fault', 'Tactical', 'Weakspot', 'Spectral', 'Scan', 'Vector'],
    roleNouns: ['Analysis', 'Audit', 'Probe', 'Breaker', 'Read', 'Lock', 'Trace', 'Disrupt'],
    descTemplate: () => `Evaluates target shield frequency and strips defensive arc integrity for follow-up fire.`,
  },
  FLEET_SHIELD: {
    effectType: 'FLEET_SHIELD',
    activationType: 'AREA',
    targetType: 'ALLY',
    iconKey: 'shield',
    accentColor: 'emerald',
    baseCd: 13.5,
    baseEnergy: 24,
    baseHeat: 8,
    baseRange: 420,
    baseStrength: 0.5,
    rolePrefixes: ['Guardian', 'Squad', 'Wing', 'Relay', 'Link', 'Escort', 'Shared', 'Band'],
    roleNouns: ['Network', 'Aegis', 'Uplink', 'Pulse', 'Share', 'Dome', 'Weave', 'Screen'],
    descTemplate: (_n, _s, r) => `Projects a shared shield recharge pulse to friendly ships flying within ${r}m.`,
  },
  SQUADRON_COMMAND: {
    effectType: 'SQUADRON_COMMAND',
    activationType: 'AREA',
    targetType: 'ALLY',
    iconKey: 'missile',
    accentColor: 'amber',
    baseCd: 14,
    baseEnergy: 24,
    baseHeat: 6,
    baseDuration: 7,
    baseRange: 460,
    baseStrength: 0.28,
    rolePrefixes: ['Squadron', 'Wing', 'Fleet', 'Command', 'Alpha', 'Rally', 'Vector', 'Lead'],
    roleNouns: ['Command', 'Order', 'Call', 'Sync', 'Boost', 'Drive', 'Brief', 'Cue'],
    descTemplate: (_n, _s, r) => `Coordinates nearby allies inside ${r}m, replenishing shields, hull plating, and reactor reserves.`,
  },
  DEPLOY_DRONES: {
    effectType: 'DEPLOY_DRONES',
    activationType: 'INSTANT',
    targetType: 'SELF',
    iconKey: 'drone',
    accentColor: 'cyan',
    baseCd: 17.5,
    baseEnergy: 28,
    baseHeat: 8,
    baseDuration: 9,
    baseStrength: 1.0,
    rolePrefixes: ['Escort', 'Micro', 'Orbit', 'Wing', 'Sentinel', 'Nexus', 'Hive', 'Defense'],
    roleNouns: ['Drones', 'Screen', 'Pod', 'Formation', 'Flock', 'Array', 'Ring', 'Unit'],
    descTemplate: () => `Launches autonomous defense drones that intercept nearby threats and stabilize hull integrity.`,
  },
  REPAIR_PULSE: {
    effectType: 'REPAIR_PULSE',
    activationType: 'CHANNELLED',
    targetType: 'SELF',
    iconKey: 'repair',
    accentColor: 'emerald',
    baseCd: 17.5,
    baseEnergy: 28,
    baseHeat: 5,
    baseStrength: 0.26,
    rolePrefixes: ['Nanite', 'Hull', 'Field', 'Quick', 'Emergency', 'Alloy', 'Core', 'Patch'],
    roleNouns: ['Matrix', 'Mend', 'Repair', 'Pulse', 'Cycle', 'Stitch', 'Weld', 'Recovery'],
    descTemplate: () => `Dispatches internal repair drones to restore hull, armor plating, engines, and targeting rigs.`,
  },
  CLOAK: {
    effectType: 'CLOAK',
    activationType: 'TOGGLE',
    targetType: 'SELF',
    iconKey: 'cloak',
    accentColor: 'purple',
    interruptible: true,
    baseCd: 15,
    baseEnergy: 24,
    baseHeat: 4,
    baseDuration: 6,
    baseStrength: 1.0,
    rolePrefixes: ['Phantom', 'Optical', 'Null', 'Shadow', 'Ghost', 'Void', 'Veil', 'Eclipse'],
    roleNouns: ['Cloak', 'Shroud', 'Mask', 'Veil', 'Screen', 'Fade', 'Blanket', 'Shift'],
    descTemplate: () => `Drops radar visibility and breaks active hostile locks for stealth flanking runs.`,
  },
  SILENT_APPROACH: {
    effectType: 'SILENT_APPROACH',
    activationType: 'INSTANT',
    targetType: 'SELF',
    iconKey: 'dash',
    accentColor: 'cyan',
    baseCd: 12,
    baseEnergy: 16,
    baseHeat: 0,
    baseDuration: 6.5,
    baseStrength: 1.0,
    rolePrefixes: ['Silent', 'Cold', 'Whisper', 'Hushed', 'Low', 'Dark', 'Muted', 'Still'],
    roleNouns: ['Run', 'Glide', 'Approach', 'Drift', 'Trim', 'Pass', 'Vector', 'Line'],
    descTemplate: () => `Cuts thermal plume output and vents reactor heat while preserving ambush closing speed.`,
  },
  SHADOW_DECOYS: {
    effectType: 'SHADOW_DECOYS',
    activationType: 'INSTANT',
    targetType: 'SELF',
    iconKey: 'decoys',
    accentColor: 'purple',
    baseCd: 12.5,
    baseEnergy: 18,
    baseHeat: 4,
    baseDuration: 4.5,
    baseStrength: 1.0,
    rolePrefixes: ['Mirror', 'Afterimage', 'Holo', 'Chaff', 'Ghost', 'Echo', 'Phantom', 'Split'],
    roleNouns: ['Decoys', 'Flare', 'Swarm', 'Doubles', 'Image', 'Shells', 'Signals', 'Trail'],
    descTemplate: () => `Scatters holographic sensor decoys that spoof missile locks and mask your true vector.`,
  },
  PREDATOR_MARK: {
    effectType: 'PREDATOR_MARK',
    activationType: 'TARGETED',
    targetType: 'ENEMY',
    iconKey: 'crosshair',
    accentColor: 'red',
    requiresTarget: true,
    baseCd: 13,
    baseEnergy: 18,
    baseHeat: 4,
    baseDuration: 8,
    baseRange: 760,
    baseStrength: 0.2,
    rolePrefixes: ['Predator', 'Hunter', 'Stalker', 'Target', 'Beacon', 'Kill', 'Apex', 'Tracker'],
    roleNouns: ['Mark', 'Paint', 'Tag', 'Lock', 'Brand', 'Trace', 'Ping', 'Signal'],
    descTemplate: (_n, s) => `Paints a locked enemy with tracking telemetry, exposing it to +${Math.round(s * 100)}% follow-up damage.`,
  },
  GRAVITY_ANCHOR: {
    effectType: 'GRAVITY_ANCHOR',
    activationType: 'AREA',
    targetType: 'AREA',
    iconKey: 'orbit',
    accentColor: 'purple',
    baseCd: 14.5,
    baseEnergy: 26,
    baseHeat: 16,
    baseRange: 320,
    baseStrength: 56,
    rolePrefixes: ['Gravity', 'Tidal', 'Mass', 'Well', 'Pulsar', 'Orbital', 'Anchor', 'Singul'],
    roleNouns: ['Anchor', 'Well', 'Snare', 'Drag', 'Field', 'Grip', 'Bind', 'Pull'],
    descTemplate: (_n, _s, r) => `Deploys a ${r}m gravity well that drags nearby enemy ships inward and destabilizes their drift.`,
  },
  BREACH_PULSE: {
    effectType: 'BREACH_PULSE',
    activationType: 'AREA',
    targetType: 'AREA',
    iconKey: 'nova',
    accentColor: 'red',
    baseCd: 15,
    baseEnergy: 28,
    baseHeat: 18,
    baseRange: 300,
    baseStrength: 48,
    rolePrefixes: ['Breach', 'Shatter', 'Siege', 'Crack', 'Shock', 'Rend', 'Rupture', 'Impact'],
    roleNouns: ['Pulse', 'Wave', 'Burst', 'Charge', 'Ring', 'Blast', 'Strike', 'Hammer'],
    descTemplate: (_n, _s, r) => `Releases a concentrated breach shockwave across ${r}m that strips shields and cracks armor.`,
  },
  QUANTUM_SHIFT: {
    effectType: 'QUANTUM_SHIFT',
    activationType: 'INSTANT',
    targetType: 'DIRECTIONAL',
    iconKey: 'dash',
    accentColor: 'purple',
    baseCd: 10.5,
    baseEnergy: 22,
    baseHeat: 8,
    baseRange: 175,
    baseStrength: 175,
    rolePrefixes: ['Quantum', 'Fold', 'Warp', 'Rift', 'Blink', 'Wormhole', 'Transit', 'Phase'],
    roleNouns: ['Shift', 'Step', 'Hop', 'Fold', 'Slip', 'Jump', 'Skip', 'Tunnel'],
    descTemplate: (_n, s) => `Translates the ship ${Math.round(s)}m forward along its nose vector inside arena bounds, dropping locks.`,
  },
  TEMPORAL_ACCELERATION: {
    effectType: 'TEMPORAL_ACCELERATION',
    activationType: 'INSTANT',
    targetType: 'SELF',
    iconKey: 'zap',
    accentColor: 'cyan',
    baseCd: 14.5,
    baseEnergy: 24,
    baseHeat: 10,
    baseDuration: 5.5,
    baseStrength: 1.32,
    rolePrefixes: ['Chrono', 'Tachyon', 'Temporal', 'Time', 'Rapid', 'Phase', 'Zero', 'Flux'],
    roleNouns: ['Boost', 'Dilate', 'Cycle', 'Pulse', 'Surge', 'Tempo', 'Window', 'Rush'],
    descTemplate: () => `Accelerates local actuator response, turn speed, and weapon cycling without shifting the match clock.`,
  },
  SINGULARITY_FIELD: {
    effectType: 'SINGULARITY_FIELD',
    activationType: 'CHARGED',
    targetType: 'AREA',
    iconKey: 'orbit',
    accentColor: 'purple',
    interruptible: true,
    chargeTimeSeconds: 0.6,
    baseCd: 15,
    baseEnergy: 28,
    baseHeat: 16,
    baseRange: 310,
    baseStrength: 62,
    rolePrefixes: ['Event', 'Void', 'Abyss', 'Singularity', 'Dark', 'Null', 'Horizon', 'Core'],
    roleNouns: ['Field', 'Well', 'Sphere', 'Vortex', 'Bloom', 'Pull', 'Eye', 'Pocket'],
    descTemplate: (_n, s, r) => `Charges and fires a ${r}m spatial vortex that pulls and damages nearby hostile spacecraft.`,
  },
  COMBAT_RECALIBRATION: {
    effectType: 'COMBAT_RECALIBRATION',
    activationType: 'INSTANT',
    targetType: 'SELF',
    iconKey: 'repair',
    accentColor: 'cyan',
    baseCd: 14,
    baseEnergy: 20,
    baseHeat: 0,
    baseStrength: 1.0,
    rolePrefixes: ['System', 'Trim', 'Combat', 'Balance', 'Auto', 'Omni', 'Core', 'Dynamic'],
    roleNouns: ['Recalib', 'Reset', 'Sync', 'Tune', 'Trim', 'Balance', 'Sweep', 'Align'],
    descTemplate: () => `Flushes accumulated thermal heat while balancing weapons, shields, and propulsion reserves.`,
  },
  POWER_REDISTRIBUTION: {
    effectType: 'POWER_REDISTRIBUTION',
    activationType: 'TOGGLE',
    targetType: 'SELF',
    iconKey: 'layers',
    accentColor: 'cyan',
    baseCd: 6,
    baseEnergy: 8,
    baseHeat: 0,
    baseStrength: 1.0,
    rolePrefixes: ['Bus', 'Grid', 'Power', 'Flow', 'Load', 'Conduit', 'Circuit', 'Node'],
    roleNouns: ['Shift', 'Cycle', 'Route', 'Balance', 'Split', 'Switch', 'Swing', 'Trim'],
    descTemplate: () => `Cycles live reactor allocation between Weapons, Shields, and Engines on the move.`,
  },
};

const PASSIVE_TEMPLATES: Record<
  ShipAbilityPassiveKind,
  { names: string[]; desc: string; trigger: string; iconKey: AbilityIconKey; accent: 'cyan' | 'emerald' | 'amber' | 'purple' }
> = {
  ARMOR_PLATING: {
    names: ['Reinforced Composite Hull', 'Reactive Plate Seal', 'Hardened Keel Plating', 'Self-Sealing Bulkhead'],
    desc: 'Slowly restores chipped armor plating whenever the hull escapes sustained heavy fire.',
    trigger: 'Out of heavy fire',
    iconKey: 'shield',
    accent: 'amber',
  },
  BASTION_REGEN: {
    names: ['Shield Harmonic Balance', 'Bastion Arc Recovery', 'Fortress Capacitor Link', 'Layered Shield Loop'],
    desc: 'Accelerates directional shield regeneration while armor integrity remains above 50%.',
    trigger: 'Armor > 50%',
    iconKey: 'shield',
    accent: 'emerald',
  },
  SLIPSTREAM_CHAIN: {
    names: ['Slipstream Thruster Trim', 'Kinetic Drift Recovery', 'Boost-Chain Efficiency', 'Aero-Vector Recovery'],
    desc: 'Refills boost reserves noticeably faster while drifting or chaining consecutive boosts.',
    trigger: 'Drifting / chaining',
    iconKey: 'dash',
    accent: 'cyan',
  },
  RAIL_CAPACITOR: {
    names: ['Long-Range Capacitor', 'Optical Coil Efficiency', 'Stand-Off Reactor Trickle', 'Rail Line Trickle'],
    desc: 'Trickle-charges reactor energy continuously to sustain long-range cannon fire.',
    trigger: 'Always active',
    iconKey: 'crosshair',
    accent: 'cyan',
  },
  FLEET_LINK: {
    names: ['Squadron Telemetry Link', 'Escort Resonance Bus', 'Wingman Energy Share', 'Formation Uplink'],
    desc: 'Accelerates reactor recovery whenever friendly spacecraft fly inside sensor range.',
    trigger: 'Ally within 420m',
    iconKey: 'drone',
    accent: 'emerald',
  },
  REACTOR_FLOW: {
    names: ['Thermal Regulation Core', 'Liquid-Ion Cooling Loop', 'Radiator Fin Sync', 'Cool-Core Dissipation'],
    desc: 'Continuously accelerates reactor heat dissipation across every flight and weapon mode.',
    trigger: 'Always active',
    iconKey: 'zap',
    accent: 'amber',
  },
  LOW_SIGNATURE: {
    names: ['Low-Emission Profile', 'Muted Exhaust Geometry', 'Stealth Recovery Cycle', 'Cold-Plume Attitude'],
    desc: 'Lowers thermal visibility and speeds up evasive manoeuvre cooldown recovery.',
    trigger: 'Always active',
    iconKey: 'cloak',
    accent: 'purple',
  },
  SIEGE_STABILIZER: {
    names: ['Heavy Gyro Stabilizer', 'Artillery Recoil Lock', 'Capital Mass Damping', 'Siege Plating Trim'],
    desc: 'Maintains heavy weapon stability and steadily patches minor armor wear under fire.',
    trigger: 'Always active',
    iconKey: 'layers',
    accent: 'amber',
  },
  ADAPTIVE_CORE: {
    names: ['Adaptive Subsystem Sync', 'Omni-Trim Maintenance', 'Balanced Core Logic', 'Dynamic Rig Repair'],
    desc: 'Gradually stabilizes engine output and weapon calibration during extended dogfights.',
    trigger: 'Always active',
    iconKey: 'orbit',
    accent: 'cyan',
  },
  SINGULARITY_SIPHON: {
    names: ['Ambient Energy Siphon', 'Void-Core Collector', 'Zero-Point Trickle', 'Quantum Field Tap'],
    desc: 'Harvests ambient arena energy back into forward shields and reactor capacitors.',
    trigger: 'Always active',
    iconKey: 'orbit',
    accent: 'purple',
  },
};

/**
 * Class-authentic hand-crafted EXACT 5-ability loadouts (3 ACTIVE + 1 PASSIVE + 1 ULTIMATE)
 * for all 10 Juggernaut combat chassis frames. Zero 6th slot. Zero extra passives.
 */
const CHASSIS_FIVE_LOADOUTS: Record<SpaceshipClassId, ShipFiveAbilityLoadout> = {
  HEAVY_ASSAULT: {
    shipId: 'HEAVY_ASSAULT',
    shipName: 'Heavy Assault Battleship',
    shipClassLabel: 'Capital Dreadnought',
    source: 'CHASSIS',
    recommendedChassisId: 'HEAVY_ASSAULT',
    hasEmp: false,
    hasShieldAbility: true,
    actives: [
      { slotIndex: 1, id: 'ha_siege_od', name: 'Siege Overdrive', shortName: 'Siege OD', description: 'Supercharges heavy broadside plasma output, firing rate, and thruster stability.', cooldownSeconds: 12, energyCost: 22, heatCost: 8, durationSeconds: 6.5, effectType: 'OVERCHARGE_WEAPONS', activationType: 'INSTANT', targetType: 'SELF', effectStrength: 1.25, iconKey: 'flame', accentColor: 'amber', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'ha_dev_wave', name: 'Devastation Wave', shortName: 'Dev. Wave', description: 'Emits a radial kinetic shockwave damaging and blasting back nearby attackers.', cooldownSeconds: 14, energyCost: 28, heatCost: 20, effectType: 'PLASMA_NOVA', activationType: 'AREA', targetType: 'AREA', range: 290, effectStrength: 82, iconKey: 'nova', accentColor: 'purple', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'ha_armor_brk', name: 'Armour Breaker', shortName: 'Armour Brk', description: 'Fires an armor-shredding broadside salvo stripping plating from the locked hostile.', cooldownSeconds: 13, energyCost: 24, heatCost: 12, effectType: 'ARMOR_BREAKER', activationType: 'TARGETED', targetType: 'ENEMY', range: 580, requiresTarget: true, effectStrength: 0.28, iconKey: 'rail', accentColor: 'red', defaultKeyLabel: '3', gamepadLabel: 'LB' },
    ],
    passive: { id: 'ha_pass', name: 'Reinforced Hull', description: 'Slowly restores chipped armor plating whenever out of heavy fire for 3s.', triggerCondition: 'Out of heavy fire', effectKind: 'ARMOR_PLATING', iconKey: 'shield', accentColor: 'amber', strength: 3.5 },
    ultimate: { slotIndex: 4, id: 'ha_ult', name: 'Titan Awakening', shortName: 'Titan Awake', description: 'Restores shields, vents heat, triggers apex broadside transformation, and overclocks every cannon.', chargeRateMultiplier: 1.0, durationSeconds: 12, heatCost: 0, energyCost: 0, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'SELF', effectStrength: 1.45, iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '4', gamepadLabel: 'L3+R3' },
  },

  DEFENSIVE_FORTRESS: {
    shipId: 'DEFENSIVE_FORTRESS',
    shipName: 'Defensive Fortress Ship',
    shipClassLabel: 'Capital Bastion',
    source: 'CHASSIS',
    recommendedChassisId: 'DEFENSIVE_FORTRESS',
    hasEmp: true,
    hasShieldAbility: true,
    actives: [
      { slotIndex: 1, id: 'df_abs_barrier', name: 'Absolute Barrier', shortName: 'Barrier', description: 'Fortifies all four directional shield arcs and blocks incoming heavy fire.', cooldownSeconds: 12, energyCost: 24, heatCost: 6, durationSeconds: 7, effectType: 'BARRIER', activationType: 'TOGGLE', targetType: 'SELF', interruptible: true, effectStrength: 0.5, iconKey: 'shield', accentColor: 'emerald', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'df_repair_mat', name: 'Repair Matrix', shortName: 'Repair', description: 'Deploys hull drones to patch armor, hull, engines, and targeting hardware.', cooldownSeconds: 17, energyCost: 28, heatCost: 5, effectType: 'REPAIR_PULSE', activationType: 'CHANNELLED', targetType: 'SELF', effectStrength: 0.28, iconKey: 'repair', accentColor: 'emerald', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'df_shield_ref', name: 'Shield Reflection', shortName: 'Reflect', description: 'Discharges shield capacitor energy to damage and repel close-range attackers.', cooldownSeconds: 14, energyCost: 25, heatCost: 10, durationSeconds: 5, effectType: 'SHIELD_REFLECT', activationType: 'AREA', targetType: 'AREA', range: 240, interruptible: true, effectStrength: 36, iconKey: 'emp', accentColor: 'purple', defaultKeyLabel: '3', gamepadLabel: 'LB' },
    ],
    passive: { id: 'df_pass', name: 'Bastion Shield Loop', description: 'Accelerates directional shield regeneration while armor exceeds 50%.', triggerCondition: 'Armor > 50%', effectKind: 'BASTION_REGEN', iconKey: 'shield', accentColor: 'emerald', strength: 2.5 },
    ultimate: { slotIndex: 4, id: 'df_ult', name: 'Impregnable Domain', shortName: 'Domain', description: 'Projects a sanctuary overdrive across the bastion, restoring shields and maxing defensive geometry.', chargeRateMultiplier: 1.0, durationSeconds: 12, heatCost: 0, energyCost: 0, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'ALLY', range: 460, effectStrength: 1.4, iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '4', gamepadLabel: 'L3+R3' },
  },

  HIGH_SPEED_INTERCEPTOR: {
    shipId: 'HIGH_SPEED_INTERCEPTOR',
    shipName: 'High-Speed Interceptor',
    shipClassLabel: 'Light Interceptor',
    source: 'CHASSIS',
    recommendedChassisId: 'HIGH_SPEED_INTERCEPTOR',
    hasEmp: false,
    hasShieldAbility: false,
    actives: [
      { slotIndex: 1, id: 'hi_phantom_dash', name: 'Phantom Dash', shortName: 'Phantom', description: 'Fires forward impulse jets for a blistering reposition dash that breaks enemy locks.', cooldownSeconds: 6, energyCost: 16, heatCost: 6, durationSeconds: 0.5, effectType: 'DASH', activationType: 'INSTANT', targetType: 'DIRECTIONAL', effectStrength: 470, iconKey: 'dash', accentColor: 'cyan', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'hi_vel_od', name: 'Velocity Overdrive', shortName: 'Velocity', description: 'Raises top cruise speed, thruster punch, and ion repeater cadence.', cooldownSeconds: 13, energyCost: 22, heatCost: 10, durationSeconds: 6, effectType: 'VELOCITY_OVERDRIVE', activationType: 'INSTANT', targetType: 'SELF', effectStrength: 1.25, iconKey: 'flame', accentColor: 'cyan', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'hi_afterimage', name: 'Afterimage', shortName: 'Afterimage', description: 'Deploys sensor decoys and masks your signature while breaking homing missiles.', cooldownSeconds: 12, energyCost: 18, heatCost: 4, durationSeconds: 4.5, effectType: 'SHADOW_DECOYS', activationType: 'INSTANT', targetType: 'SELF', effectStrength: 1.0, iconKey: 'decoys', accentColor: 'purple', defaultKeyLabel: '3', gamepadLabel: 'LB' },
    ],
    passive: { id: 'hi_pass', name: 'Thruster Efficiency', description: 'Boost energy recharges rapidly while drifting or chaining boosts.', triggerCondition: 'Drifting / chaining', effectKind: 'SLIPSTREAM_CHAIN', iconKey: 'dash', accentColor: 'cyan', strength: 8.5 },
    ultimate: { slotIndex: 4, id: 'hi_ult', name: 'Phantom Supremacy', shortName: 'Supremacy', description: 'Engages peak hyper-slipstream flight with max boost capacitors and amplified fire rate.', chargeRateMultiplier: 1.08, durationSeconds: 10, heatCost: 0, energyCost: 0, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'SELF', effectStrength: 1.38, iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '4', gamepadLabel: 'L3+R3' },
  },

  LONG_RANGE_DESTROYER: {
    shipId: 'LONG_RANGE_DESTROYER',
    shipName: 'Long-Range Destroyer',
    shipClassLabel: 'Precision Destroyer',
    source: 'CHASSIS',
    recommendedChassisId: 'LONG_RANGE_DESTROYER',
    hasEmp: true,
    hasShieldAbility: false,
    actives: [
      { slotIndex: 1, id: 'lr_q_focus', name: 'Quantum Focus', shortName: 'Q. Focus', description: 'Stabilizes targeting sightlines, locks lead tracking, and vents spinal coil heat.', cooldownSeconds: 11, energyCost: 16, heatCost: 0, durationSeconds: 7, effectType: 'PRECISION_LOCK', activationType: 'TOGGLE', targetType: 'SELF', interruptible: true, effectStrength: 1.0, iconKey: 'crosshair', accentColor: 'cyan', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'lr_sing_rail', name: 'Charged Singularity', shortName: 'Singul. Rail', description: 'Charges and launches a piercing high-velocity slug down the targeting vector.', cooldownSeconds: 14, energyCost: 30, heatCost: 20, effectType: 'RAIL_SNIPE', activationType: 'CHARGED', targetType: 'DIRECTIONAL', range: 1100, chargeTimeSeconds: 0.75, interruptible: true, effectStrength: 122, iconKey: 'rail', accentColor: 'amber', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'lr_tgt_anal', name: 'Target Analysis', shortName: 'Analysis', description: 'Probes hostile shield harmonics to strip arc strength for follow-up rail shots.', cooldownSeconds: 13, energyCost: 20, heatCost: 6, durationSeconds: 6, effectType: 'TARGET_ANALYSIS', activationType: 'TARGETED', targetType: 'ENEMY', range: 900, requiresTarget: true, effectStrength: 0.28, iconKey: 'emp', accentColor: 'purple', defaultKeyLabel: '3', gamepadLabel: 'LB' },
    ],
    passive: { id: 'lr_pass', name: 'Long-Range Efficiency', description: 'Steady trickle-recharge into reactor banks while lining up distant shots.', triggerCondition: 'Always active', effectKind: 'RAIL_CAPACITOR', iconKey: 'crosshair', accentColor: 'cyan', strength: 3.4 },
    ultimate: { slotIndex: 4, id: 'lr_ult', name: 'Event Horizon', shortName: 'Horizon', description: 'Deploys accelerator rails with instant cooling, full shields, and max piercing output.', chargeRateMultiplier: 1.0, durationSeconds: 11, heatCost: 0, energyCost: 0, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'SELF', effectStrength: 1.48, iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '4', gamepadLabel: 'L3+R3' },
  },

  TACTICAL_COMMAND: {
    shipId: 'TACTICAL_COMMAND',
    shipName: 'Tactical Command Ship',
    shipClassLabel: 'Fleet Carrier',
    source: 'CHASSIS',
    recommendedChassisId: 'TACTICAL_COMMAND',
    hasEmp: false,
    hasShieldAbility: true,
    actives: [
      { slotIndex: 1, id: 'tc_squad_cmd', name: 'Squadron Command', shortName: 'Squad Cmd', description: 'Coordinates friendly ships within 460m, boosting shields, hull, and reactor energy.', cooldownSeconds: 14, energyCost: 24, heatCost: 6, durationSeconds: 7, effectType: 'SQUADRON_COMMAND', activationType: 'AREA', targetType: 'ALLY', range: 460, effectStrength: 0.28, iconKey: 'missile', accentColor: 'amber', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'tc_tac_uplink', name: 'Tactical Uplink', shortName: 'Uplink', description: 'Projects a shared shield pulse across all allied ships inside 420m.', cooldownSeconds: 13, energyCost: 24, heatCost: 8, effectType: 'FLEET_SHIELD', activationType: 'AREA', targetType: 'ALLY', range: 420, effectStrength: 0.52, iconKey: 'shield', accentColor: 'emerald', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'tc_form_proto', name: 'Formation Protocol', shortName: 'Drones', description: 'Launches autonomous escort drones that reinforce shields and intercept threats.', cooldownSeconds: 18, energyCost: 28, heatCost: 8, durationSeconds: 9, effectType: 'DEPLOY_DRONES', activationType: 'INSTANT', targetType: 'SELF', effectStrength: 1.0, iconKey: 'drone', accentColor: 'cyan', defaultKeyLabel: '3', gamepadLabel: 'LB' },
    ],
    passive: { id: 'tc_pass', name: 'Command Network', description: 'Boosts reactor energy regeneration when allied spacecraft fly within 420m.', triggerCondition: 'Ally within 420m', effectKind: 'FLEET_LINK', iconKey: 'drone', accentColor: 'emerald', strength: 5.0 },
    ultimate: { slotIndex: 4, id: 'tc_ult', name: 'Total Battlefield Control', shortName: 'Total Ctrl', description: 'Activates full command uplink array, refilling allied shields and deploying peak overdrive.', chargeRateMultiplier: 1.02, durationSeconds: 12, heatCost: 0, energyCost: 0, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'ALLY', range: 520, effectStrength: 1.38, iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '4', gamepadLabel: 'L3+R3' },
  },

  ENERGY_CRUISER: {
    shipId: 'ENERGY_CRUISER',
    shipName: 'Energy Cruiser',
    shipClassLabel: 'Plasma Cruiser',
    source: 'CHASSIS',
    recommendedChassisId: 'ENERGY_CRUISER',
    hasEmp: true,
    hasShieldAbility: true,
    actives: [
      { slotIndex: 1, id: 'ec_reactor_srg', name: 'Reactor Surge', shortName: 'Surge', description: 'Restores reactor energy, flushes excess heat, and stabilizes weapon voltage.', cooldownSeconds: 15, energyCost: 0, heatCost: 4, durationSeconds: 6, effectType: 'REACTOR_SURGE', activationType: 'INSTANT', targetType: 'SELF', effectStrength: 0.6, iconKey: 'zap', accentColor: 'amber', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'ec_siphon', name: 'Energy Siphon', shortName: 'Siphon', description: 'Drains shield energy from a locked target directly back into your reactor torus.', cooldownSeconds: 14, energyCost: 14, heatCost: 8, effectType: 'ENERGY_SIPHON', activationType: 'TARGETED', targetType: 'ENEMY', range: 520, requiresTarget: true, effectStrength: 28, iconKey: 'emp', accentColor: 'purple', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'ec_power_shift', name: 'Power Redistribution', shortName: 'Power Shift', description: 'Cycles live reactor allocation between Weapons, Shields, and Engines.', cooldownSeconds: 6, energyCost: 8, heatCost: 0, effectType: 'POWER_REDISTRIBUTION', activationType: 'TOGGLE', targetType: 'SELF', effectStrength: 1.0, iconKey: 'layers', accentColor: 'cyan', defaultKeyLabel: '3', gamepadLabel: 'LB' },
    ],
    passive: { id: 'ec_pass', name: 'Thermal Regulation', description: 'Accelerates reactor heat dissipation across all flight and beam modes.', triggerCondition: 'Always active', effectKind: 'REACTOR_FLOW', iconKey: 'zap', accentColor: 'amber', strength: 7.0 },
    ultimate: { slotIndex: 4, id: 'ec_ult', name: 'Resonance Overdrive', shortName: 'Resonance', description: 'Expands the torus reactor for high-output cooling and beam overdrive for a capped 10s.', chargeRateMultiplier: 1.04, durationSeconds: 10, heatCost: 0, energyCost: 0, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'SELF', effectStrength: 1.42, iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '4', gamepadLabel: 'L3+R3' },
  },

  STEALTH_PREDATOR: {
    shipId: 'STEALTH_PREDATOR',
    shipName: 'Stealth Predator Ship',
    shipClassLabel: 'Stealth Raider',
    source: 'CHASSIS',
    recommendedChassisId: 'STEALTH_PREDATOR',
    hasEmp: false,
    hasShieldAbility: false,
    actives: [
      { slotIndex: 1, id: 'sp_cloak', name: 'Phantom Cloak', shortName: 'Cloak', description: 'Conceals ship radar signature and snaps off active hostile locks.', cooldownSeconds: 15, energyCost: 24, heatCost: 4, durationSeconds: 6, effectType: 'CLOAK', activationType: 'TOGGLE', targetType: 'SELF', interruptible: true, effectStrength: 1.0, iconKey: 'cloak', accentColor: 'purple', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'sp_pred_mark', name: 'Predator Mark', shortName: 'Mark', description: 'Tags a locked target with tracking telemetry, exposing it to +20% ambush damage.', cooldownSeconds: 13, energyCost: 18, heatCost: 4, durationSeconds: 8, effectType: 'PREDATOR_MARK', activationType: 'TARGETED', targetType: 'ENEMY', range: 760, requiresTarget: true, effectStrength: 0.2, iconKey: 'crosshair', accentColor: 'red', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'sp_decoys', name: 'Shadow Decoys', shortName: 'Decoys', description: 'Scatters holographic decoys disrupting missile guidance and hostile lock cones.', cooldownSeconds: 13, energyCost: 18, heatCost: 4, durationSeconds: 4.5, effectType: 'SHADOW_DECOYS', activationType: 'INSTANT', targetType: 'SELF', effectStrength: 1.0, iconKey: 'decoys', accentColor: 'purple', defaultKeyLabel: '3', gamepadLabel: 'LB' },
    ],
    passive: { id: 'sp_pass', name: 'Reduced Detection Signature', description: 'Lowers thermal profile and hastens evasion manoeuvre recovery.', triggerCondition: 'Always active', effectKind: 'LOW_SIGNATURE', iconKey: 'cloak', accentColor: 'purple', strength: 0.5 },
    ultimate: { slotIndex: 4, id: 'sp_ult', name: 'Ghost Protocol', shortName: 'Ghost', description: 'Shifts into Wraith ambush geometry with peak cloak uptime and high-alpha strike power.', chargeRateMultiplier: 1.05, durationSeconds: 10, heatCost: 0, energyCost: 0, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'SELF', effectStrength: 1.44, iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '4', gamepadLabel: 'L3+R3' },
  },

  SIEGE_BATTLESHIP: {
    shipId: 'SIEGE_BATTLESHIP',
    shipName: 'Siege Battleship',
    shipClassLabel: 'Catamaran Artillery',
    source: 'CHASSIS',
    recommendedChassisId: 'SIEGE_BATTLESHIP',
    hasEmp: true,
    hasShieldAbility: true,
    actives: [
      { slotIndex: 1, id: 'sb_grav_anc', name: 'Gravity Anchor', shortName: 'Grav. Anchor', description: 'Deploys a 320m gravity well pulling nearby hostile ships inward and disrupting drift.', cooldownSeconds: 15, energyCost: 28, heatCost: 16, effectType: 'GRAVITY_ANCHOR', activationType: 'AREA', targetType: 'AREA', range: 320, effectStrength: 58, iconKey: 'orbit', accentColor: 'purple', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'sb_breach', name: 'Breach Pulse', shortName: 'Breach', description: 'Detonates a concentrated breach pulse shattering shields and armor in 300m.', cooldownSeconds: 15, energyCost: 28, heatCost: 18, effectType: 'BREACH_PULSE', activationType: 'AREA', targetType: 'AREA', range: 300, effectStrength: 50, iconKey: 'nova', accentColor: 'red', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'sb_barrier', name: 'Siege Barrier', shortName: 'Barrier', description: 'Deploys heavy directional barriers around both catamaran hulls.', cooldownSeconds: 14, energyCost: 26, heatCost: 6, durationSeconds: 6.5, effectType: 'BARRIER', activationType: 'TOGGLE', targetType: 'SELF', interruptible: true, effectStrength: 0.48, iconKey: 'shield', accentColor: 'cyan', defaultKeyLabel: '3', gamepadLabel: 'LB' },
    ],
    passive: { id: 'sb_pass', name: 'Siege Weapon Stability', description: 'Maintains mortar stability and slow hull armor regeneration under bombardment.', triggerCondition: 'Always active', effectKind: 'SIEGE_STABILIZER', iconKey: 'layers', accentColor: 'amber', strength: 2.2 },
    ultimate: { slotIndex: 4, id: 'sb_ult', name: 'Colossus Ascendant', shortName: 'Colossus', description: 'Separates dual artillery sponsons for maximum splash bombardment and fortified armor.', chargeRateMultiplier: 0.98, durationSeconds: 12, heatCost: 0, energyCost: 0, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'SELF', effectStrength: 1.5, iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '4', gamepadLabel: 'L3+R3' },
  },

  ADAPTIVE_COMBAT: {
    shipId: 'ADAPTIVE_COMBAT',
    shipName: 'Adaptive Combat Ship',
    shipClassLabel: 'Tri-Wing Multi-Role',
    source: 'CHASSIS',
    recommendedChassisId: 'ADAPTIVE_COMBAT',
    hasEmp: true,
    hasShieldAbility: true,
    actives: [
      { slotIndex: 1, id: 'ac_react_arm', name: 'Reactive Armour', shortName: 'React. Armor', description: 'Reinforces hull mitigation by 30% while replenishing chipped armor plating.', cooldownSeconds: 14, energyCost: 22, heatCost: 4, durationSeconds: 6, effectType: 'REACTIVE_ARMOUR', activationType: 'TOGGLE', targetType: 'SELF', interruptible: true, effectStrength: 0.3, iconKey: 'shield', accentColor: 'emerald', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'ac_recalib', name: 'Combat Recalibration', shortName: 'Recalib', description: 'Vents reactor heat and balances weapon, shield, and thruster output simultaneously.', cooldownSeconds: 14, energyCost: 20, heatCost: 0, effectType: 'COMBAT_RECALIBRATION', activationType: 'INSTANT', targetType: 'SELF', effectStrength: 1.0, iconKey: 'repair', accentColor: 'cyan', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'ac_cnt_evo', name: 'Counter Evolution', shortName: 'Counter Evo', description: 'Unleashes an adaptive counter-EMP pulse breaking locks and pushing back attackers.', cooldownSeconds: 13, energyCost: 22, heatCost: 10, effectType: 'COUNTER_EVOLUTION', activationType: 'AREA', targetType: 'AREA', range: 260, effectStrength: 44, iconKey: 'emp', accentColor: 'purple', defaultKeyLabel: '3', gamepadLabel: 'LB' },
    ],
    passive: { id: 'ac_pass', name: 'Adaptive Energy Core', description: 'Gradually repairs minor engine and weapon subsystem wear during combat.', triggerCondition: 'Always active', effectKind: 'ADAPTIVE_CORE', iconKey: 'orbit', accentColor: 'cyan', strength: 2.0 },
    ultimate: { slotIndex: 4, id: 'ac_ult', name: 'Evolution Prime', shortName: 'Evo Prime', description: 'Unfolds the tri-wing apex frame with synchronized shields, heat vent, and peak firepower.', chargeRateMultiplier: 1.02, durationSeconds: 12, heatCost: 0, energyCost: 0, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'SELF', effectStrength: 1.42, iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '4', gamepadLabel: 'L3+R3' },
  },

  EXPERIMENTAL_PROTOTYPE: {
    shipId: 'EXPERIMENTAL_PROTOTYPE',
    shipName: 'Experimental Prototype',
    shipClassLabel: 'Singularity Vessel',
    source: 'CHASSIS',
    recommendedChassisId: 'EXPERIMENTAL_PROTOTYPE',
    hasEmp: false,
    hasShieldAbility: false,
    actives: [
      { slotIndex: 1, id: 'ep_q_shift', name: 'Quantum Shift', shortName: 'Q. Shift', description: 'Translates forward along the nose vector inside arena bounds and drops incoming locks.', cooldownSeconds: 10, energyCost: 22, heatCost: 8, effectType: 'QUANTUM_SHIFT', activationType: 'INSTANT', targetType: 'DIRECTIONAL', range: 175, effectStrength: 175, iconKey: 'dash', accentColor: 'purple', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'ep_temp_acc', name: 'Temporal Acceleration', shortName: 'Temp. Accel', description: 'Speeds up local ship response, turn speed, and weapon cycling without shifting the match clock.', cooldownSeconds: 15, energyCost: 24, heatCost: 10, durationSeconds: 5.5, effectType: 'TEMPORAL_ACCELERATION', activationType: 'INSTANT', targetType: 'SELF', effectStrength: 1.35, iconKey: 'zap', accentColor: 'cyan', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'ep_sing_fld', name: 'Singularity Field', shortName: 'Singularity', description: 'Charges a localized spatial vortex pulling and damaging hostile ships within 310m.', cooldownSeconds: 15, energyCost: 28, heatCost: 16, effectType: 'SINGULARITY_FIELD', activationType: 'CHARGED', targetType: 'AREA', range: 310, chargeTimeSeconds: 0.6, interruptible: true, effectStrength: 64, iconKey: 'orbit', accentColor: 'purple', defaultKeyLabel: '3', gamepadLabel: 'LB' },
    ],
    passive: { id: 'ep_pass', name: 'Experimental Reactor', description: 'Continuously siphons ambient energy back into forward shields and reactor reserves.', triggerCondition: 'Always active', effectKind: 'SINGULARITY_SIPHON', iconKey: 'orbit', accentColor: 'purple', strength: 2.8 },
    ultimate: { slotIndex: 4, id: 'ep_ult', name: 'Reality Breaker', shortName: 'Reality Brk', description: 'Unbinds containment rings for maximum gravimetric fire rate, shield refill, and boost overdrive.', chargeRateMultiplier: 1.0, durationSeconds: 12, heatCost: 0, energyCost: 0, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'SELF', effectStrength: 1.5, iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '4', gamepadLabel: 'L3+R3' },
  },
};

/**
 * Class-specific candidate effect pools keyed to each of the 20 catalog ShipClasses.
 * The generator analyzes each ship's real baseStats & seed to select 3 distinct,
 * non-duplicate active mechanics matching that specific ship's profile.
 */
const CATALOG_CLASS_POOLS: Record<
  ShipClass,
  {
    pool: (keyof typeof EFFECT_TEMPLATES)[];
    passives: ShipAbilityPassiveKind[];
    ultNames: string[];
    ultDescs: string[];
  }
> = {
  'Light Racer': {
    pool: ['DASH', 'VECTOR_BREAK', 'VELOCITY_OVERDRIVE', 'HYPERDRIVE_CHAIN', 'SHADOW_DECOYS'],
    passives: ['SLIPSTREAM_CHAIN', 'LOW_SIGNATURE'],
    ultNames: ['Slipstream Apex', 'Velocity Crown', 'Mach Break'],
    ultDescs: ['Unlocks peak velocity overdrive, instant boost refill, and crisp cornering response.'],
  },
  'Heavy Racer': {
    pool: ['REACTIVE_ARMOUR', 'VELOCITY_OVERDRIVE', 'FORTRESS_MODE', 'OVERCHARGE_WEAPONS', 'ARMOR_BREAKER'],
    passives: ['ARMOR_PLATING', 'SIEGE_STABILIZER'],
    ultNames: ['Goliath Drive', 'Iron Overrun', 'Momentum Sovereign'],
    ultDescs: ['Fortifies armor plating while unlocking heavy high-momentum thrust and weapon output.'],
  },
  Interceptor: {
    pool: ['DASH', 'VELOCITY_OVERDRIVE', 'SHADOW_DECOYS', 'VECTOR_BREAK', 'PREDATOR_MARK'],
    passives: ['SLIPSTREAM_CHAIN', 'LOW_SIGNATURE'],
    ultNames: ['Vector Supremacy', 'Phantom Pursuit', 'Raptor Burn'],
    ultDescs: ['Engages high-speed pursuit geometry with reset boost capacitors and heightened fire cadence.'],
  },
  Fighter: {
    pool: ['OVERCHARGE_WEAPONS', 'PRECISION_LOCK', 'DASH', 'BARRIER', 'SIEGE_BARRAGE'],
    passives: ['ADAPTIVE_CORE', 'ARMOR_PLATING'],
    ultNames: ['Vanguard Ascent', 'Ace Protocol', 'Strike Zenith'],
    ultDescs: ['Balances full shield recovery with sharpened weapon targeting and accelerated fire rate.'],
  },
  'Strike Craft': {
    pool: ['OVERCHARGE_WEAPONS', 'ARMOR_BREAKER', 'DASH', 'SIEGE_BARRAGE', 'PREDATOR_MARK'],
    passives: ['SLIPSTREAM_CHAIN', 'ARMOR_PLATING'],
    ultNames: ['Blitz Barrage', 'Thunder Run', 'Shock Strike'],
    ultDescs: ['Triggers explosive forward momentum and supercharged strike weapons for rapid kills.'],
  },
  'Assault Craft': {
    pool: ['OVERCHARGE_WEAPONS', 'ARMOR_BREAKER', 'BREACH_PULSE', 'BARRIER', 'SIEGE_BARRAGE'],
    passives: ['ARMOR_PLATING', 'SIEGE_STABILIZER'],
    ultNames: ['Dreadnought Surge', 'Ironclad Assault', 'Linebreaker'],
    ultDescs: ['Refills shields and unlocks sustained broadside damage across every mounted weapon.'],
  },
  Explorer: {
    pool: ['SENSOR_SCAN', 'PRECISION_LOCK', 'REPAIR_PULSE', 'BARRIER', 'RAIL_SNIPE'],
    passives: ['RAIL_CAPACITOR', 'ADAPTIVE_CORE'],
    ultNames: ['Horizon Telemetry', 'Pathfinder Core', 'Deep Void Sync'],
    ultDescs: ['Extends lock awareness while restoring hull integrity and boosting reactor energy flow.'],
  },
  Scout: {
    pool: ['SENSOR_SCAN', 'DASH', 'SILENT_APPROACH', 'TARGET_ANALYSIS', 'SHADOW_DECOYS'],
    passives: ['LOW_SIGNATURE', 'SLIPSTREAM_CHAIN'],
    ultNames: ['Vigil Overclock', 'Recon Mastery', 'Zero Trace'],
    ultDescs: ['Maximizes stealth agility, radar sweep precision, and evasive thrust reserves.'],
  },
  Freighter: {
    pool: ['BARRIER', 'REPAIR_PULSE', 'FLEET_SHIELD', 'FORTRESS_MODE', 'DEPLOY_DRONES'],
    passives: ['BASTION_REGEN', 'FLEET_LINK'],
    ultNames: ['Bastion Sanctuary', 'Bulkhead Reserve', 'Convoy Aegis'],
    ultDescs: ['Projects a reinforced shield surge and restores hull systems across heavy bulkheads.'],
  },
  Hauler: {
    pool: ['FORTRESS_MODE', 'REACTIVE_ARMOUR', 'GRAVITY_ANCHOR', 'REPAIR_PULSE', 'BARRIER'],
    passives: ['ARMOR_PLATING', 'SIEGE_STABILIZER'],
    ultNames: ['Mastodon Brace', 'Anchor Protocol', 'Heavy Reserve'],
    ultDescs: ['Locks massive structural armor plating with full directional shield restoration.'],
  },
  'Stealth Craft': {
    pool: ['CLOAK', 'SILENT_APPROACH', 'SHADOW_DECOYS', 'PREDATOR_MARK', 'QUANTUM_SHIFT'],
    passives: ['LOW_SIGNATURE', 'SINGULARITY_SIPHON'],
    ultNames: ['Eclipse Shroud', 'Silent Verdict', 'Wraith Shift'],
    ultDescs: ['Drops detection profile to minimum while enabling devastating ambush strike output.'],
  },
  'Drone Ship': {
    pool: ['DEPLOY_DRONES', 'SQUADRON_COMMAND', 'FLEET_SHIELD', 'REPAIR_PULSE', 'SENSOR_SCAN'],
    passives: ['FLEET_LINK', 'ADAPTIVE_CORE'],
    ultNames: ['Swarm Convergence', 'Hive Overdrive', 'Nexus Command'],
    ultDescs: ['Synchronizes autonomous defense drones with full shield replenishment and command boosts.'],
  },
  'Plasma Craft': {
    pool: ['PLASMA_NOVA', 'OVERCHARGE_WEAPONS', 'REACTOR_SURGE', 'POWER_REDISTRIBUTION', 'EMP_PULSE'],
    passives: ['REACTOR_FLOW', 'RAIL_CAPACITOR'],
    ultNames: ['Solar Ignition', 'Corona Peak', 'Thermal Zenith'],
    ultDescs: ['Flushes plasma heat completely and drives weapon thermal output to apex intensity.'],
  },
  'Quantum Craft': {
    pool: ['QUANTUM_SHIFT', 'TEMPORAL_ACCELERATION', 'PRECISION_LOCK', 'TARGET_ANALYSIS', 'POWER_REDISTRIBUTION'],
    passives: ['SINGULARITY_SIPHON', 'REACTOR_FLOW'],
    ultNames: ['Quantum Sovereign', 'Paradox Drive', 'Continuum Peak'],
    ultDescs: ['Accelerates local ship systems and restores full shields via zero-point resonance.'],
  },
  'Void Craft': {
    pool: ['SINGULARITY_FIELD', 'QUANTUM_SHIFT', 'SHADOW_DECOYS', 'ENERGY_SIPHON', 'CLOAK'],
    passives: ['SINGULARITY_SIPHON', 'LOW_SIGNATURE'],
    ultNames: ['Abyss Unbound', 'Entropy Pulse', 'Darkstar Wake'],
    ultDescs: ['Unleashes dark-matter overdrive across shields, energy capacitors, and propulsion.'],
  },
  'Wormhole Craft': {
    pool: ['QUANTUM_SHIFT', 'DASH', 'VECTOR_BREAK', 'PRECISION_LOCK', 'RAIL_SNIPE'],
    passives: ['SLIPSTREAM_CHAIN', 'SINGULARITY_SIPHON'],
    ultNames: ['Gateway Fold', 'Bifrost Vector', 'Rift Ascension'],
    ultDescs: ['Opens peak spatial translation speed alongside precision long-range weapon power.'],
  },
  'Orbital Craft': {
    pool: ['SENSOR_SCAN', 'PRECISION_LOCK', 'BARRIER', 'RAIL_SNIPE', 'COMBAT_RECALIBRATION'],
    passives: ['RAIL_CAPACITOR', 'ADAPTIVE_CORE'],
    ultNames: ['Zenith Alignment', 'Apogee Cannon', 'Celestial Lock'],
    ultDescs: ['Aligns orbital tracking rings for instant cooling and devastating precision strikes.'],
  },
  'Solar Craft': {
    pool: ['REACTOR_SURGE', 'ENERGY_SIPHON', 'PLASMA_NOVA', 'OVERCHARGE_WEAPONS', 'SHIELD_REFLECT'],
    passives: ['REACTOR_FLOW', 'BASTION_REGEN'],
    ultNames: ['Helios Flare', 'Solstice Core', 'Radiance Peak'],
    ultDescs: ['Ignites stellar capacitors for capped high-energy recovery and blazing beam fire.'],
  },
  'Gravity Craft': {
    pool: ['GRAVITY_ANCHOR', 'SINGULARITY_FIELD', 'BREACH_PULSE', 'FORTRESS_MODE', 'SHIELD_REFLECT'],
    passives: ['SIEGE_STABILIZER', 'BASTION_REGEN'],
    ultNames: ['Tidal Collapse', 'Pulsar Bastion', 'Mass Dominance'],
    ultDescs: ['Amplifies gravimetric containment shields while crushing hostile formations with mass output.'],
  },
  'Championship Craft': {
    pool: ['VELOCITY_OVERDRIVE', 'COMBAT_RECALIBRATION', 'OVERCHARGE_WEAPONS', 'BARRIER', 'TEMPORAL_ACCELERATION'],
    passives: ['ADAPTIVE_CORE', 'SLIPSTREAM_CHAIN'],
    ultNames: ['Crown Imperium', 'Grand Prix Apex', 'Champion Drive'],
    ultDescs: ['Balances maximum speed, weapon cadence, shield recovery, and cooling for title runs.'],
  },
};

function generateCatalogShipLoadout(shipDef: ShipDefinition): ShipFiveAbilityLoadout {
  const seed = hashSeed(`${shipDef.id}:${shipDef.name}:${shipDef.seed}`);
  const s = shipDef.baseStats;
  const spec = CATALOG_CLASS_POOLS[shipDef.class];
  const recommendedChassisId = mapCatalogClassToChassisId(shipDef.class);

  // Rank candidate effects using this specific ship's real stats + deterministic seed variation
  const scored = spec.pool.map((key, idx) => {
    let score = seededUnit(seed, idx + 11) * 18;
    if (key === 'DASH' || key === 'VECTOR_BREAK' || key === 'VELOCITY_OVERDRIVE' || key === 'HYPERDRIVE_CHAIN') {
      score += (s.maxSpeed / 40) + (s.boost / 20) + (s.drift / 18);
    }
    if (key === 'BARRIER' || key === 'FORTRESS_MODE' || key === 'REACTIVE_ARMOUR' || key === 'SHIELD_REFLECT') {
      score += (s.shield / 14) + (s.armor / 16) + (s.stability / 22);
    }
    if (key === 'OVERCHARGE_WEAPONS' || key === 'RAIL_SNIPE' || key === 'PLASMA_NOVA' || key === 'SIEGE_BARRAGE' || key === 'ARMOR_BREAKER') {
      score += (s.beamPower / 12) + (s.beamRange / 20);
    }
    if (key === 'EMP_PULSE' || key === 'ENERGY_SIPHON' || key === 'REACTOR_SURGE' || key === 'POWER_REDISTRIBUTION') {
      score += (s.energy / 16) + (s.energyRecharge / 14) + (s.beamCooling / 18);
    }
    if (key === 'PRECISION_LOCK' || key === 'SENSOR_SCAN' || key === 'TARGET_ANALYSIS' || key === 'PREDATOR_MARK') {
      score += (s.beamRange / 14) + (s.handling / 22);
    }
    if (key === 'CLOAK' || key === 'SILENT_APPROACH' || key === 'SHADOW_DECOYS') {
      score += (s.drift / 14) + (s.handling / 20);
    }
    if (key === 'GRAVITY_ANCHOR' || key === 'SINGULARITY_FIELD' || key === 'BREACH_PULSE') {
      score += (s.stability / 14) + (s.energy / 18);
    }
    return { key, score };
  });

  scored.sort((a, b) => b.score - a.score);
  // Guarantee 3 strictly distinct active mechanics per ship
  const pickedKeys = scored.slice(0, 3).map((x) => x.key);

  const rarityScale =
    shipDef.rarity === 'MYTHIC'
      ? 1.18
      : shipDef.rarity === 'LEGENDARY'
      ? 1.12
      : shipDef.rarity === 'EPIC'
      ? 1.07
      : shipDef.rarity === 'RARE'
      ? 1.03
      : 1.0;

  const usedNames = new Set<string>();
  const keys: Array<'1' | '2' | '3'> = ['1', '2', '3'];
  const pads: Array<'X' | 'Y' | 'LB'> = ['X', 'Y', 'LB'];

  const actives = pickedKeys.map((key, idx): GeneratedActiveAbility => {
    const tpl = EFFECT_TEMPLATES[key];
    const pIdx = Math.floor(seededUnit(seed, 31 + idx * 7) * tpl.rolePrefixes.length);
    const nIdx = Math.floor(seededUnit(seed, 53 + idx * 13) * tpl.roleNouns.length);
    let name = `${tpl.rolePrefixes[pIdx]} ${tpl.roleNouns[nIdx]}`;
    if (usedNames.has(name)) {
      name = `${tpl.rolePrefixes[(pIdx + 1) % tpl.rolePrefixes.length]} ${tpl.roleNouns[(nIdx + 2) % tpl.roleNouns.length]}`;
    }
    usedNames.add(name);

    const coolingFactor = clamp(1.18 - s.beamCooling / 260, 0.78, 1.14);
    const energyFactor = clamp(1.12 - s.energyRecharge / 360, 0.8, 1.12);
    const cd = Number((tpl.baseCd * coolingFactor).toFixed(1));
    const energyCost = tpl.baseEnergy === 0 ? 0 : Math.max(6, Math.round(tpl.baseEnergy * energyFactor));
    const heatCost = tpl.baseHeat === 0 ? 0 : Math.max(2, Math.round(tpl.baseHeat * coolingFactor));
    const range = tpl.baseRange ? Math.round(tpl.baseRange * (0.9 + s.beamRange / 420)) : undefined;
    const strength = Number((tpl.baseStrength * rarityScale).toFixed(2));

    return {
      slotIndex: (idx + 1) as 1 | 2 | 3,
      id: `${shipDef.id.toLowerCase()}_a${idx + 1}_${key.toLowerCase()}`,
      name,
      shortName: shortenLabel(name),
      description: tpl.descTemplate(shipDef.name, strength, range),
      cooldownSeconds: cd,
      energyCost,
      heatCost,
      durationSeconds: tpl.baseDuration,
      effectType: tpl.effectType,
      activationType: tpl.activationType,
      targetType: tpl.targetType,
      range,
      chargeTimeSeconds: tpl.chargeTimeSeconds,
      effectStrength: strength,
      requiresTarget: tpl.requiresTarget,
      interruptible: tpl.interruptible,
      iconKey: tpl.iconKey,
      accentColor: tpl.accentColor,
      defaultKeyLabel: keys[idx],
      gamepadLabel: pads[idx],
    };
  }) as [GeneratedActiveAbility, GeneratedActiveAbility, GeneratedActiveAbility];

  // Exactly 1 ship-tailored passive
  const passiveKind = spec.passives[Math.floor(seededUnit(seed, 97) * spec.passives.length)];
  const pTpl = PASSIVE_TEMPLATES[passiveKind];
  const passiveName = pTpl.names[Math.floor(seededUnit(seed, 109) * pTpl.names.length)];
  const passive: GeneratedPassiveAbility = {
    id: `${shipDef.id.toLowerCase()}_passive`,
    name: passiveName,
    description: pTpl.desc,
    triggerCondition: pTpl.trigger,
    effectKind: passiveKind,
    iconKey: pTpl.iconKey,
    accentColor: pTpl.accent,
    strength: Number((2.2 * rarityScale + (s.stability / 80)).toFixed(2)),
  };

  // Exactly 1 ship-tailored ultimate (charge-gated, capped duration)
  const ultBaseName = spec.ultNames[Math.floor(seededUnit(seed, 131) * spec.ultNames.length)];
  const shipPrefix = shipDef.name.split(' ')[0];
  const ultName =
    shipDef.rarity === 'MYTHIC' || shipDef.rarity === 'LEGENDARY'
      ? `${shipPrefix} ${ultBaseName}`
      : ultBaseName;
  const ultimate: GeneratedUltimateAbility = {
    slotIndex: 4,
    id: `${shipDef.id.toLowerCase()}_ultimate`,
    name: ultName,
    shortName: shortenLabel(ultName, 14),
    description: spec.ultDescs[0],
    chargeRateMultiplier: Number(clamp(0.92 + s.energyRecharge / 360, 0.92, 1.25).toFixed(2)),
    durationSeconds: Math.round(9.5 + (rarityScale - 1) * 14),
    heatCost: 0,
    energyCost: 0,
    effectType: 'ULTIMATE_OVERDRIVE',
    activationType: 'TRANSFORMATION',
    targetType: 'SELF',
    effectStrength: Number((1.35 * rarityScale).toFixed(2)),
    iconKey: 'crown',
    accentColor: 'gold',
    isUltimate: true,
    defaultKeyLabel: '4',
    gamepadLabel: 'L3+R3',
  };

  const hasEmp = actives.some(
    (a) =>
      a.effectType === 'EMP_PULSE' ||
      a.effectType === 'SHIELD_REFLECT' ||
      a.effectType === 'TARGET_ANALYSIS' ||
      a.effectType === 'ENERGY_SIPHON' ||
      a.effectType === 'COUNTER_EVOLUTION'
  );
  const hasShieldAbility = actives.some(
    (a) =>
      a.effectType === 'BARRIER' ||
      a.effectType === 'FORTRESS_MODE' ||
      a.effectType === 'REACTIVE_ARMOUR' ||
      a.effectType === 'FLEET_SHIELD'
  );

  return {
    shipId: shipDef.id,
    shipName: shipDef.name,
    shipClassLabel: shipDef.class,
    source: 'CATALOG',
    recommendedChassisId,
    actives,
    passive,
    ultimate,
    hasEmp,
    hasShieldAbility,
  };
}

const loadoutCache = new Map<string, ShipFiveAbilityLoadout>();

/**
 * Returns the exact 5-ability loadout (3 ACTIVE + 1 PASSIVE + 1 ULTIMATE) for ANY
 * spaceship in the project: all 1,000 catalog spacecraft (VR-0001..VR-1000, legacy aliases)
 * AND all 10 Juggernaut combat chassis classes.
 */
export function getShipAbilityLoadout(shipIdOrClassId: string | undefined): ShipFiveAbilityLoadout {
  const key = (shipIdOrClassId || 'HEAVY_ASSAULT').trim();
  const cached = loadoutCache.get(key);
  if (cached) return cached;

  let result: ShipFiveAbilityLoadout;
  if (key in CHASSIS_FIVE_LOADOUTS) {
    result = CHASSIS_FIVE_LOADOUTS[key as SpaceshipClassId];
  } else {
    const def = getShipDefinition(key);
    // Ensure we didn't accidentally silently alias an unknown chassis string when exact match fails
    const matchesCatalog =
      def.id === key ||
      def.id === key.toUpperCase() ||
      def.legacyId === key;
    if (matchesCatalog) {
      result = generateCatalogShipLoadout(def);
    } else if (key in SPACESHIP_CLASSES) {
      result = CHASSIS_FIVE_LOADOUTS[getShipClassDef(key).id];
    } else {
      result = generateCatalogShipLoadout(def);
    }
  }

  loadoutCache.set(key, result);
  return result;
}

export interface FiveAbilityValidationContext {
  shipAlive: boolean;
  matchOver: boolean;
  isTransforming: boolean;
  currentCooldown: number;
  activeRemaining: number;
  energy: number;
  overheated: boolean;
  ultimateCharge: number;
  infiniteEnergy?: boolean;
  hasValidTarget: boolean;
  targetDistance?: number;
}

export function validateFiveAbilityActivation(
  ab: GeneratedActiveAbility | GeneratedUltimateAbility,
  ctx: FiveAbilityValidationContext
): { canActivate: boolean; status: AbilityExecutionStatus; reason?: string } {
  if (!ctx.shipAlive || ctx.matchOver) {
    return { canActivate: false, status: 'UNAVAILABLE', reason: 'Ship offline or match ended' };
  }
  if (ctx.activeRemaining > 0) {
    return { canActivate: false, status: 'ACTIVE', reason: `${ctx.activeRemaining.toFixed(1)}s active` };
  }
  if ('isUltimate' in ab && ab.isUltimate) {
    if (ctx.ultimateCharge < 100) {
      return {
        canActivate: false,
        status: 'UNAVAILABLE',
        reason: `Charging ${Math.round(ctx.ultimateCharge)}%`,
      };
    }
    return { canActivate: true, status: 'READY' };
  }
  if (ab.activationType === 'TRANSFORMATION' && ctx.isTransforming) {
    return { canActivate: false, status: 'UNAVAILABLE', reason: 'Transforming' };
  }
  if (ctx.currentCooldown > 0) {
    return { canActivate: false, status: 'COOLDOWN', reason: `${ctx.currentCooldown.toFixed(1)}s` };
  }
  const cost = ctx.infiniteEnergy ? 0 : ab.energyCost;
  if (ctx.energy < cost) {
    return { canActivate: false, status: 'INSUFFICIENT_ENERGY', reason: `Need ${ab.energyCost} EN` };
  }
  if (ctx.overheated && ab.heatCost > 0 && !ctx.infiniteEnergy) {
    return { canActivate: false, status: 'UNAVAILABLE', reason: 'Overheated' };
  }
  if ('requiresTarget' in ab && ab.requiresTarget) {
    if (!ctx.hasValidTarget) {
      return { canActivate: false, status: 'INVALID_TARGET', reason: 'No target' };
    }
    if (ab.range !== undefined && ctx.targetDistance !== undefined && ctx.targetDistance > ab.range) {
      return {
        canActivate: false,
        status: 'INVALID_TARGET',
        reason: `Range ${Math.round(ctx.targetDistance)}/${ab.range}m`,
      };
    }
  }
  return { canActivate: true, status: 'READY' };
}

export function getFullRosterStats(): {
  catalogShipCount: number;
  chassisFrameCount: number;
  totalSupportedShips: number;
} {
  const catalogShipCount = CENTRAL_SHIP_CATALOG.length;
  const chassisFrameCount = Object.keys(SPACESHIP_CLASSES).length;
  return {
    catalogShipCount,
    chassisFrameCount,
    totalSupportedShips: catalogShipCount + chassisFrameCount,
  };
}

export function getRecommendedChassisForShip(shipDefId: string | undefined): SpaceshipClassDefinition {
  if (!shipDefId) return SPACESHIP_CLASSES.HEAVY_ASSAULT;
  if (shipDefId in SPACESHIP_CLASSES) return SPACESHIP_CLASSES[shipDefId as SpaceshipClassId];
  const def = getShipDefinition(shipDefId);
  return SPACESHIP_CLASSES[mapCatalogClassToChassisId(def.class)];
}
