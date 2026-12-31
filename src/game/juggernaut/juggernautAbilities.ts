/**
 * VOID-RIDER 3D — JUGGERNAUT CLASS-SPECIFIC 6-SLOT ABILITY & PASSIVE REGISTRY
 *
 * Pure TypeScript (zero DOM / Three.js imports) shared by engine, UI, AI, and tests.
 * Rule: For EVERY spaceship class:
 *   - Slots 1–5 = its 5 unique active abilities
 *   - Slot 6    = its exclusive Ultimate (requires 100% Ultimate Charge)
 *   - Passives  = 3 dedicated class-specific passive traits (30 total)
 *
 * Total: 10 classes × 5 actives = 50 actives, 10 ultimates, 30 passives.
 * Abilities from different spaceship classes are NEVER mixed.
 * Spaceships ONLY (zero humanoid robots, mechs, or ground units).
 */

import { SpaceshipClassId } from './juggernautClasses';

export type AbilityActivationType =
  | 'INSTANT'
  | 'HOLD'
  | 'CHARGED'
  | 'TOGGLE'
  | 'TARGETED'
  | 'AREA'
  | 'CHANNELLED'
  | 'TRANSFORMATION';

export type AbilityTargetType = 'SELF' | 'ENEMY' | 'ALLY' | 'AREA' | 'DIRECTIONAL';

export type AbilityExecutionStatus =
  | 'READY'
  | 'SELECTED'
  | 'CHARGING'
  | 'ACTIVE'
  | 'COOLDOWN'
  | 'INTERRUPTED'
  | 'INSUFFICIENT_ENERGY'
  | 'INVALID_TARGET'
  | 'UNAVAILABLE';

export type AbilityEffectType =
  | 'DASH'
  | 'BARRIER'
  | 'PRECISION_LOCK'
  | 'PLASMA_NOVA'
  | 'SHADOW_DECOYS'
  | 'REPAIR_PULSE'
  | 'DEPLOY_DRONES'
  | 'EMP_PULSE'
  | 'CLOAK'
  | 'OVERCHARGE_WEAPONS'
  | 'MISSILE_SALVO'
  | 'RAIL_SNIPE'
  | 'SIEGE_BARRAGE'
  | 'REACTOR_SURGE'
  | 'FLEET_SHIELD'
  | 'OMNI_SYNC'
  | 'GRAV_PULL'
  | 'PHASE_SHIFT'
  // Class 01–05 specialized effects
  | 'ARMOR_BREAKER'
  | 'FORTRESS_MODE'
  | 'SHIELD_REFLECT'
  | 'VELOCITY_OVERDRIVE'
  | 'VECTOR_BREAK'
  | 'HYPERDRIVE_CHAIN'
  | 'SENSOR_SCAN'
  | 'TARGET_ANALYSIS'
  | 'SQUADRON_COMMAND'
  // Class 06–10 specialized effects
  | 'ENERGY_SIPHON'
  | 'POWER_REDISTRIBUTION'
  | 'ENERGY_CASCADE'
  | 'SILENT_APPROACH'
  | 'PREDATOR_MARK'
  | 'VANISHING_ECHO'
  | 'COLOSSUS_MODE'
  | 'GRAVITY_ANCHOR'
  | 'ARTILLERY_PROTOCOL'
  | 'BREACH_PULSE'
  | 'ADAPTIVE_PROTOCOL'
  | 'REACTIVE_ARMOUR'
  | 'COMBAT_RECALIBRATION'
  | 'COUNTER_EVOLUTION'
  | 'HYBRID_CONFIG'
  | 'QUANTUM_SHIFT'
  | 'DIMENSIONAL_ECHO'
  | 'TEMPORAL_ACCELERATION'
  | 'SINGULARITY_FIELD'
  | 'QUANTUM_REVERSAL'
  | 'ULTIMATE_OVERDRIVE';

export type AbilityIconKey =
  | 'dash'
  | 'shield'
  | 'crosshair'
  | 'nova'
  | 'decoys'
  | 'crown'
  | 'repair'
  | 'drone'
  | 'emp'
  | 'cloak'
  | 'missile'
  | 'rail'
  | 'flame'
  | 'zap'
  | 'orbit'
  | 'layers';

export interface ClassAbilityDefinition {
  slotIndex: 1 | 2 | 3 | 4 | 5 | 6;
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
  effectStrength?: number;
  requiresTarget?: boolean;
  interruptible?: boolean;
  iconKey: AbilityIconKey;
  accentColor: 'cyan' | 'emerald' | 'amber' | 'purple' | 'red' | 'gold';
  isUltimate?: boolean;
  defaultKeyLabel: string;
  gamepadLabel: string;
}

export interface ClassPassiveDefinition {
  id: string;
  name: string;
  description: string;
  /** Applied in juggernautCombatManager during ship tick */
  effectKind:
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
}

export interface ClassAbilityKit {
  classId: SpaceshipClassId;
  passive: ClassPassiveDefinition;
  abilities: [
    ClassAbilityDefinition,
    ClassAbilityDefinition,
    ClassAbilityDefinition,
    ClassAbilityDefinition,
    ClassAbilityDefinition,
    ClassAbilityDefinition,
  ];
}

export const CLASS_ABILITY_KITS: Record<SpaceshipClassId, ClassAbilityKit> = {
  // ── CLASS 01 — HEAVY ASSAULT BATTLESHIP ──────────────────────────────────
  HEAVY_ASSAULT: {
    classId: 'HEAVY_ASSAULT',
    passive: {
      id: 'ha_passive_dreadnought',
      name: 'Reinforced Hull',
      description: 'Slowly restores armor integrity when out of heavy fire for 3s.',
      effectKind: 'ARMOR_PLATING',
    },
    abilities: [
      { slotIndex: 1, id: 'ha_siege_overdrive', name: 'Siege Overdrive', shortName: 'Siege OD', description: 'Temporarily improves heavy-weapon output, firing stability, and boost capacitor.', cooldownSeconds: 12, energyCost: 22, heatCost: 8, durationSeconds: 6.5, effectType: 'OVERCHARGE_WEAPONS', activationType: 'INSTANT', targetType: 'SELF', effectStrength: 1.25, iconKey: 'flame', accentColor: 'amber', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'ha_devastation_wave', name: 'Devastation Wave', shortName: 'Dev. Wave', description: 'Releases an expanding radial energy wave damaging and knocking back nearby enemies.', cooldownSeconds: 14, energyCost: 28, heatCost: 20, effectType: 'PLASMA_NOVA', activationType: 'AREA', targetType: 'AREA', range: 290, effectStrength: 78, iconKey: 'nova', accentColor: 'purple', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'ha_armour_breaker', name: 'Armour Breaker', shortName: 'Armour Brk', description: 'Applies an armour-disruption strike peeling armor plating off a valid enemy target.', cooldownSeconds: 13, energyCost: 24, heatCost: 12, effectType: 'ARMOR_BREAKER', activationType: 'TARGETED', targetType: 'ENEMY', range: 580, requiresTarget: true, effectStrength: 0.28, iconKey: 'rail', accentColor: 'red', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'ha_titan_barrage', name: 'Titan Barrage', shortName: 'Barrage', description: 'Activates a coordinated sequence of equipped heavy weapons and homing salvos.', cooldownSeconds: 13, energyCost: 26, heatCost: 16, effectType: 'SIEGE_BARRAGE', activationType: 'CHANNELLED', targetType: 'DIRECTIONAL', range: 640, effectStrength: 1.2, iconKey: 'missile', accentColor: 'amber', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'ha_battle_fortress', name: 'Battle Fortress', shortName: 'Fortress', description: 'Temporarily reinforces armour plating and directional shield barrier mitigation.', cooldownSeconds: 15, energyCost: 26, heatCost: 6, durationSeconds: 6.5, effectType: 'BARRIER', activationType: 'TOGGLE', targetType: 'SELF', interruptible: true, effectStrength: 0.45, iconKey: 'shield', accentColor: 'cyan', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'ha_titan_awakening', name: 'TITAN AWAKENING', shortName: 'TITAN AWAKEN', description: 'Ultimate: restores shields, triggers apex transformation, and supercharges weapon, armour, and reactor systems.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 12, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'SELF', iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },

  // ── CLASS 02 — DEFENSIVE FORTRESS SHIP ───────────────────────────────────
  DEFENSIVE_FORTRESS: {
    classId: 'DEFENSIVE_FORTRESS',
    passive: {
      id: 'df_passive_bastion',
      name: 'Shield Management',
      description: 'Accelerated directional shield regeneration when armor exceeds 50%.',
      effectKind: 'BASTION_REGEN',
    },
    abilities: [
      { slotIndex: 1, id: 'df_absolute_barrier', name: 'Absolute Barrier', shortName: 'Abs. Barrier', description: 'Deploys a reinforced protective energy barrier across all four shield arcs.', cooldownSeconds: 12, energyCost: 24, heatCost: 6, durationSeconds: 7, effectType: 'BARRIER', activationType: 'TOGGLE', targetType: 'SELF', interruptible: true, effectStrength: 0.5, iconKey: 'shield', accentColor: 'emerald', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'df_fortress_deploy', name: 'Fortress Deployment', shortName: 'Fortress', description: 'Enters a defensive configuration trading speed for heavy damage mitigation and rapid shield regen.', cooldownSeconds: 15, energyCost: 24, heatCost: 5, durationSeconds: 6.5, effectType: 'FORTRESS_MODE', activationType: 'TRANSFORMATION', targetType: 'SELF', interruptible: true, effectStrength: 0.35, iconKey: 'layers', accentColor: 'cyan', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'df_guardian_network', name: 'Guardian Network', shortName: 'Guardian Net', description: 'Links eligible allied spaceships in range to a shared directional shield pulse.', cooldownSeconds: 14, energyCost: 26, heatCost: 8, effectType: 'FLEET_SHIELD', activationType: 'AREA', targetType: 'ALLY', range: 420, effectStrength: 0.55, iconKey: 'drone', accentColor: 'emerald', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'df_repair_matrix', name: 'Repair Matrix', shortName: 'Repair Matrix', description: 'Restores eligible hull, armour, engine, and targeting components within repair limits.', cooldownSeconds: 18, energyCost: 30, heatCost: 5, effectType: 'REPAIR_PULSE', activationType: 'CHANNELLED', targetType: 'SELF', effectStrength: 0.28, iconKey: 'repair', accentColor: 'emerald', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'df_shield_reflection', name: 'Shield Reflection', shortName: 'Reflection', description: 'Charges shield emitters to absorb and push back close-range hostile attacks.', cooldownSeconds: 14, energyCost: 26, heatCost: 10, durationSeconds: 5, effectType: 'SHIELD_REFLECT', activationType: 'AREA', targetType: 'AREA', range: 240, interruptible: true, effectStrength: 34, iconKey: 'emp', accentColor: 'purple', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'df_impregnable_domain', name: 'IMPREGNABLE DOMAIN', shortName: 'DOMAIN', description: 'Ultimate: creates a temporary sanctuary protection field restoring allied shields and core defenses.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 12, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'ALLY', range: 460, iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },

  // ── CLASS 03 — HIGH-SPEED INTERCEPTOR ────────────────────────────────────
  HIGH_SPEED_INTERCEPTOR: {
    classId: 'HIGH_SPEED_INTERCEPTOR',
    passive: {
      id: 'hi_passive_slipstream',
      name: 'Thruster Efficiency',
      description: 'Boost energy recharges faster while drifting or chaining boosts.',
      effectKind: 'SLIPSTREAM_CHAIN',
    },
    abilities: [
      { slotIndex: 1, id: 'hi_phantom_dash', name: 'Phantom Dash', shortName: 'Phantom Dash', description: 'Rapidly repositions the interceptor using controlled forward physics, breaking incoming locks.', cooldownSeconds: 6, energyCost: 16, heatCost: 6, durationSeconds: 0.5, effectType: 'DASH', activationType: 'INSTANT', targetType: 'DIRECTIONAL', effectStrength: 460, iconKey: 'dash', accentColor: 'cyan', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'hi_velocity_overdrive', name: 'Velocity Overdrive', shortName: 'Velocity OD', description: 'Temporarily raises acceleration, maximum permitted speed, and weapon cadence.', cooldownSeconds: 13, energyCost: 22, heatCost: 10, durationSeconds: 6, effectType: 'VELOCITY_OVERDRIVE', activationType: 'INSTANT', targetType: 'SELF', effectStrength: 1.25, iconKey: 'flame', accentColor: 'cyan', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'hi_afterimage', name: 'Afterimage', shortName: 'Afterimage', description: 'Generates temporary visual and sensor decoys masking signature and breaking missile locks.', cooldownSeconds: 12, energyCost: 18, heatCost: 4, durationSeconds: 4.5, effectType: 'SHADOW_DECOYS', activationType: 'INSTANT', targetType: 'SELF', iconKey: 'decoys', accentColor: 'purple', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'hi_vector_break', name: 'Vector Break', shortName: 'Vector Brk', description: 'Performs a controlled high-speed vector snap directly into the current nose heading.', cooldownSeconds: 9, energyCost: 16, heatCost: 6, effectType: 'VECTOR_BREAK', activationType: 'INSTANT', targetType: 'DIRECTIONAL', iconKey: 'orbit', accentColor: 'emerald', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'hi_hyperdrive_chain', name: 'Hyperdrive Chain', shortName: 'Hyper Chain', description: 'Opens a consecutive boost-chain burst window with a rapid directional surge.', cooldownSeconds: 11, energyCost: 18, heatCost: 8, durationSeconds: 4, effectType: 'HYPERDRIVE_CHAIN', activationType: 'HOLD', targetType: 'SELF', iconKey: 'zap', accentColor: 'amber', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'hi_phantom_supremacy', name: 'PHANTOM SUPREMACY', shortName: 'SUPREMACY', description: 'Ultimate: activates peak high-speed flight configuration with enhanced evasive boost performance.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 10, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'SELF', iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },

  // ── CLASS 04 — LONG-RANGE DESTROYER ──────────────────────────────────────
  LONG_RANGE_DESTROYER: {
    classId: 'LONG_RANGE_DESTROYER',
    passive: {
      id: 'lr_passive_capacitor',
      name: 'Long-Range Efficiency',
      description: 'Reactor regenerates faster while cruising at long engagement ranges.',
      effectKind: 'RAIL_CAPACITOR',
    },
    abilities: [
      { slotIndex: 1, id: 'lr_quantum_focus', name: 'Quantum Focus', shortName: 'Q. Focus', description: 'Improves targeting stability, tightens tracking lock, and vents railgun coil heat.', cooldownSeconds: 11, energyCost: 16, heatCost: 0, durationSeconds: 7, effectType: 'PRECISION_LOCK', activationType: 'TOGGLE', targetType: 'SELF', interruptible: true, iconKey: 'crosshair', accentColor: 'cyan', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'lr_horizon_scan', name: 'Horizon Scan', shortName: 'Horizon Scan', description: 'Scans the battlefield, reveals active hostiles, and locks onto the highest-priority target.', cooldownSeconds: 12, energyCost: 16, heatCost: 4, durationSeconds: 6, effectType: 'SENSOR_SCAN', activationType: 'AREA', targetType: 'AREA', range: 1200, iconKey: 'drone', accentColor: 'emerald', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'lr_precision_lock', name: 'Precision Lock', shortName: 'Prec. Lock', description: 'Establishes a hard target lock and enhances weapon power output while holding sightline.', cooldownSeconds: 11, energyCost: 18, heatCost: 4, durationSeconds: 6.5, effectType: 'OVERCHARGE_WEAPONS', activationType: 'TARGETED', targetType: 'ENEMY', range: 950, iconKey: 'crosshair', accentColor: 'cyan', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'lr_charged_singularity', name: 'Charged Singularity', shortName: 'Singularity', description: 'Charges and fires a high-velocity armour-piercing singularity lance along the target vector.', cooldownSeconds: 14, energyCost: 30, heatCost: 20, effectType: 'RAIL_SNIPE', activationType: 'CHARGED', targetType: 'DIRECTIONAL', range: 1100, chargeTimeSeconds: 0.75, interruptible: true, effectStrength: 118, iconKey: 'rail', accentColor: 'amber', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'lr_target_analysis', name: 'Target Analysis', shortName: 'Analysis', description: 'Analyses target shields and disrupts their defensive efficiency for follow-up fire.', cooldownSeconds: 13, energyCost: 20, heatCost: 6, durationSeconds: 6, effectType: 'TARGET_ANALYSIS', activationType: 'TARGETED', targetType: 'ENEMY', range: 900, requiresTarget: true, effectStrength: 0.28, iconKey: 'emp', accentColor: 'purple', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'lr_event_horizon', name: 'EVENT HORIZON', shortName: 'EVENT HORIZON', description: 'Ultimate: activates peak long-range targeting, instant cooling, and maximum piercing weapon output.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 11, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'SELF', iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },

  // ── CLASS 05 — TACTICAL COMMAND SHIP ─────────────────────────────────────
  TACTICAL_COMMAND: {
    classId: 'TACTICAL_COMMAND',
    passive: {
      id: 'tc_passive_link',
      name: 'Command Network',
      description: 'Boosts reactor energy regeneration near allied ships.',
      effectKind: 'FLEET_LINK',
    },
    abilities: [
      { slotIndex: 1, id: 'tc_battlefield_intel', name: 'Battlefield Intelligence', shortName: 'Battle Intel', description: 'Gathers live battlefield telemetry, highlights enemy threats, and sharpens lock acquisition.', cooldownSeconds: 12, energyCost: 16, heatCost: 0, durationSeconds: 7, effectType: 'SENSOR_SCAN', activationType: 'AREA', targetType: 'AREA', range: 1100, iconKey: 'crosshair', accentColor: 'cyan', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'tc_squadron_command', name: 'Squadron Command', shortName: 'Squad Cmd', description: 'Issues coordinated combat support boosting nearby allied shields and weapon readiness.', cooldownSeconds: 14, energyCost: 24, heatCost: 6, durationSeconds: 7, effectType: 'SQUADRON_COMMAND', activationType: 'AREA', targetType: 'ALLY', range: 460, iconKey: 'missile', accentColor: 'amber', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'tc_tactical_uplink', name: 'Tactical Uplink', shortName: 'Tac Uplink', description: 'Shares directional shield energy and reactor recovery across nearby allied spaceships.', cooldownSeconds: 13, energyCost: 24, heatCost: 8, effectType: 'FLEET_SHIELD', activationType: 'AREA', targetType: 'ALLY', range: 420, iconKey: 'shield', accentColor: 'emerald', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'tc_formation_protocol', name: 'Formation Protocol', shortName: 'Formation', description: 'Deploys coordinated escort defense drones reinforcing squadron integrity.', cooldownSeconds: 18, energyCost: 28, heatCost: 8, durationSeconds: 9, effectType: 'DEPLOY_DRONES', activationType: 'INSTANT', targetType: 'SELF', iconKey: 'drone', accentColor: 'cyan', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'tc_emergency_rally', name: 'Emergency Rally', shortName: 'Emerg. Rally', description: 'Rallies allied spaceships with hull/armour field repair and component stabilization.', cooldownSeconds: 18, energyCost: 28, heatCost: 6, effectType: 'REPAIR_PULSE', activationType: 'CHANNELLED', targetType: 'ALLY', range: 420, iconKey: 'repair', accentColor: 'emerald', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'tc_total_control', name: 'TOTAL BATTLEFIELD CONTROL', shortName: 'TOTAL CTRL', description: 'Ultimate: activates full team coordination network, healing squad shields and deploying escort overdrive.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 12, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'ALLY', range: 520, iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },

  // ── CLASS 06 — ENERGY CRUISER ────────────────────────────────────────────
  ENERGY_CRUISER: {
    classId: 'ENERGY_CRUISER',
    passive: {
      id: 'ec_passive_flow',
      name: 'Thermal Regulation',
      description: 'Accelerated reactor heat dissipation across all flight modes.',
      effectKind: 'REACTOR_FLOW',
    },
    abilities: [
      { slotIndex: 1, id: 'ec_reactor_surge', name: 'Reactor Surge', shortName: 'Reactor Surge', description: 'Temporarily boosts reactor output and recovery within strict thermal and energy limits.', cooldownSeconds: 16, energyCost: 0, heatCost: 8, durationSeconds: 6, effectType: 'REACTOR_SURGE', activationType: 'INSTANT', targetType: 'SELF', effectStrength: 0.6, iconKey: 'zap', accentColor: 'amber', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'ec_energy_siphon', name: 'Energy Siphon', shortName: 'Siphon', description: 'Performs a controlled energy transfer draining shields from a valid hostile target into your reactor.', cooldownSeconds: 14, energyCost: 14, heatCost: 8, effectType: 'ENERGY_SIPHON', activationType: 'TARGETED', targetType: 'ENEMY', range: 520, requiresTarget: true, effectStrength: 28, iconKey: 'emp', accentColor: 'purple', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'ec_plasma_nova', name: 'Plasma Nova', shortName: 'Plasma Nova', description: 'Releases an expanding plasma-energy attack damaging and displacing hostiles in range.', cooldownSeconds: 15, energyCost: 28, heatCost: 20, effectType: 'PLASMA_NOVA', activationType: 'AREA', targetType: 'AREA', range: 300, effectStrength: 82, iconKey: 'nova', accentColor: 'amber', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'ec_power_redistribution', name: 'Power Redistribution', shortName: 'Power Shift', description: 'Cycles actual reactor distribution between Weapons, Shields, and Engines on the fly.', cooldownSeconds: 6, energyCost: 8, heatCost: 0, effectType: 'POWER_REDISTRIBUTION', activationType: 'TOGGLE', targetType: 'SELF', iconKey: 'layers', accentColor: 'cyan', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'ec_energy_cascade', name: 'Energy Cascade', shortName: 'Cascade', description: 'Releases sequential controlled plasma discharges hitting nearby enemies and venting excess charge.', cooldownSeconds: 14, energyCost: 26, heatCost: 16, effectType: 'ENERGY_CASCADE', activationType: 'CHANNELLED', targetType: 'AREA', range: 340, effectStrength: 36, iconKey: 'flame', accentColor: 'cyan', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'ec_infinite_reactor', name: 'INFINITE REACTOR', shortName: 'INF. REACTOR', description: 'Ultimate: activates high-output reactor recovery for a capped duration and heat limit (never truly unlimited).', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 10, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'SELF', iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },

  // ── CLASS 07 — STEALTH PREDATOR SHIP ─────────────────────────────────────
  STEALTH_PREDATOR: {
    classId: 'STEALTH_PREDATOR',
    passive: {
      id: 'sp_passive_low_sig',
      name: 'Reduced Detection Signature',
      description: 'Lowers thermal buildup and speeds up evasion recovery.',
      effectKind: 'LOW_SIGNATURE',
    },
    abilities: [
      { slotIndex: 1, id: 'sp_phantom_cloak', name: 'Phantom Cloak', shortName: 'Phantom Cloak', description: 'Reduces actual spaceship detection signature, breaking hostile locks and concealing radar presence.', cooldownSeconds: 15, energyCost: 24, heatCost: 4, durationSeconds: 6, effectType: 'CLOAK', activationType: 'TOGGLE', targetType: 'SELF', interruptible: true, iconKey: 'cloak', accentColor: 'purple', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'sp_silent_approach', name: 'Silent Approach', shortName: 'Silent Run', description: 'Lowers engine heat and radar profile while maintaining smooth ambush closing speed.', cooldownSeconds: 12, energyCost: 16, heatCost: 0, durationSeconds: 6.5, effectType: 'SILENT_APPROACH', activationType: 'INSTANT', targetType: 'SELF', iconKey: 'dash', accentColor: 'cyan', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'sp_shadow_decoys', name: 'Shadow Decoys', shortName: 'Decoys', description: 'Deploys temporary holographic decoys breaking incoming homing locks and cluttering sensors.', cooldownSeconds: 13, energyCost: 18, heatCost: 4, durationSeconds: 4.5, effectType: 'SHADOW_DECOYS', activationType: 'INSTANT', targetType: 'SELF', iconKey: 'decoys', accentColor: 'purple', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'sp_predator_mark', name: 'Predator Mark', shortName: 'Pred. Mark', description: 'Marks an eligible enemy target for tracking and exposes its shields (+20% damage taken).', cooldownSeconds: 13, energyCost: 18, heatCost: 4, durationSeconds: 8, effectType: 'PREDATOR_MARK', activationType: 'TARGETED', targetType: 'ENEMY', range: 760, requiresTarget: true, effectStrength: 0.2, iconKey: 'crosshair', accentColor: 'red', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'sp_vanishing_echo', name: 'Vanishing Echo', shortName: 'Vanish Echo', description: 'Generates a misleading temporary sensor signature while slipping briefly off hostile radar.', cooldownSeconds: 14, energyCost: 20, heatCost: 4, durationSeconds: 3.5, effectType: 'VANISHING_ECHO', activationType: 'INSTANT', targetType: 'SELF', iconKey: 'orbit', accentColor: 'emerald', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'sp_ghost_protocol', name: 'GHOST PROTOCOL', shortName: 'GHOST PROTO', description: 'Ultimate: activates deep stealth and deception profile with apex ambush transformation.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 10, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'SELF', iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },

  // ── CLASS 08 — SIEGE BATTLESHIP ──────────────────────────────────────────
  SIEGE_BATTLESHIP: {
    classId: 'SIEGE_BATTLESHIP',
    passive: {
      id: 'sb_passive_stabilizer',
      name: 'Siege Weapon Stability',
      description: 'Maintains weapon accuracy and slow armor recovery under bombardment.',
      effectKind: 'SIEGE_STABILIZER',
    },
    abilities: [
      { slotIndex: 1, id: 'sb_colossus_mode', name: 'Colossus Mode', shortName: 'Colossus', description: 'Activates a real siege transformation modifying hull configuration, mitigation, and heavy output.', cooldownSeconds: 18, energyCost: 28, heatCost: 10, durationSeconds: 8, effectType: 'COLOSSUS_MODE', activationType: 'TRANSFORMATION', targetType: 'SELF', interruptible: true, iconKey: 'layers', accentColor: 'amber', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'sb_gravity_anchor', name: 'Gravity Anchor', shortName: 'Grav. Anchor', description: 'Generates a temporary spatial control field slowing and pulling nearby hostile vessels.', cooldownSeconds: 15, energyCost: 28, heatCost: 16, effectType: 'GRAVITY_ANCHOR', activationType: 'AREA', targetType: 'AREA', range: 320, effectStrength: 55, iconKey: 'orbit', accentColor: 'purple', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'sb_artillery_protocol', name: 'Artillery Protocol', shortName: 'Artillery', description: 'Switches compatible weapons into a heavy high-velocity artillery bombardment configuration.', cooldownSeconds: 14, energyCost: 22, heatCost: 10, durationSeconds: 7, effectType: 'ARTILLERY_PROTOCOL', activationType: 'TOGGLE', targetType: 'SELF', interruptible: true, effectStrength: 1.35, iconKey: 'missile', accentColor: 'amber', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'sb_breach_pulse', name: 'Breach Pulse', shortName: 'Breach Pulse', description: 'Releases a concentrated energy pulse disrupting hostile directional shields and armour.', cooldownSeconds: 15, energyCost: 28, heatCost: 18, effectType: 'BREACH_PULSE', activationType: 'AREA', targetType: 'AREA', range: 300, effectStrength: 48, iconKey: 'nova', accentColor: 'red', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'sb_siege_barrier', name: 'Siege Barrier', shortName: 'Siege Shld', description: 'Deploys a reinforced heavy defensive barrier across all four shield arcs.', cooldownSeconds: 14, energyCost: 26, heatCost: 6, durationSeconds: 6.5, effectType: 'BARRIER', activationType: 'TOGGLE', targetType: 'SELF', interruptible: true, iconKey: 'shield', accentColor: 'cyan', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'sb_colossus_ascendant', name: 'COLOSSUS ASCENDANT', shortName: 'ASCENDANT', description: 'Ultimate: activates peak siege battleship transformation with enhanced armour, barriers, and artillery.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 12, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'SELF', iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },

  // ── CLASS 09 — ADAPTIVE COMBAT SHIP ──────────────────────────────────────
  ADAPTIVE_COMBAT: {
    classId: 'ADAPTIVE_COMBAT',
    passive: {
      id: 'ac_passive_adaptive',
      name: 'Adaptive Energy Management',
      description: 'Slowly balances reactor energy and repairs minor subsystem wear.',
      effectKind: 'ADAPTIVE_CORE',
    },
    abilities: [
      { slotIndex: 1, id: 'ac_adaptive_protocol', name: 'Adaptive Protocol', shortName: 'Adapt Proto', description: 'Automatically selects the optimal reactor preset and shield/weapon boost for current hull condition.', cooldownSeconds: 12, energyCost: 18, heatCost: 0, effectType: 'ADAPTIVE_PROTOCOL', activationType: 'INSTANT', targetType: 'SELF', iconKey: 'orbit', accentColor: 'cyan', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'ac_reactive_armour', name: 'Reactive Armour', shortName: 'React. Armour', description: 'Reinforces hull mitigation (30% incoming damage reduction) and tops up armour plating.', cooldownSeconds: 14, energyCost: 22, heatCost: 4, durationSeconds: 6, effectType: 'REACTIVE_ARMOUR', activationType: 'TOGGLE', targetType: 'SELF', interruptible: true, effectStrength: 0.3, iconKey: 'shield', accentColor: 'emerald', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'ac_combat_recalibration', name: 'Combat Recalibration', shortName: 'Recalibrate', description: 'Rebalances weapons, shields, engines, and vents accumulated reactor heat.', cooldownSeconds: 15, energyCost: 20, heatCost: 0, effectType: 'COMBAT_RECALIBRATION', activationType: 'INSTANT', targetType: 'SELF', iconKey: 'repair', accentColor: 'cyan', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'ac_counter_evolution', name: 'Counter Evolution', shortName: 'Counter Evo', description: 'Triggers a responsive counter-burst clearing locks and pushing back close threats.', cooldownSeconds: 13, energyCost: 22, heatCost: 10, effectType: 'COUNTER_EVOLUTION', activationType: 'AREA', targetType: 'AREA', range: 260, effectStrength: 42, iconKey: 'emp', accentColor: 'purple', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'ac_hybrid_config', name: 'Hybrid Configuration', shortName: 'Hybrid Form', description: 'Combines balanced barrier defense, weapon overcharge, and boost capacitor refill.', cooldownSeconds: 16, energyCost: 26, heatCost: 8, durationSeconds: 6, effectType: 'HYBRID_CONFIG', activationType: 'TRANSFORMATION', targetType: 'SELF', interruptible: true, iconKey: 'layers', accentColor: 'amber', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'ac_evolution_prime', name: 'EVOLUTION PRIME', shortName: 'EVO PRIME', description: 'Ultimate: unfolds adaptive apex configuration with dynamic shield, weapon, and reactor adjustments.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 12, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'SELF', iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },

  // ── CLASS 10 — EXPERIMENTAL PROTOTYPE ────────────────────────────────────
  EXPERIMENTAL_PROTOTYPE: {
    classId: 'EXPERIMENTAL_PROTOTYPE',
    passive: {
      id: 'ep_passive_siphon',
      name: 'Experimental Reactor',
      description: 'Continuously siphons ambient energy back into shields and reactor.',
      effectKind: 'SINGULARITY_SIPHON',
    },
    abilities: [
      { slotIndex: 1, id: 'ep_quantum_shift', name: 'Quantum Shift', shortName: 'Q. Shift', description: 'Performs controlled spatial repositioning forward, breaking locks while obeying arena bounds.', cooldownSeconds: 10, energyCost: 22, heatCost: 8, effectType: 'QUANTUM_SHIFT', activationType: 'INSTANT', targetType: 'DIRECTIONAL', range: 170, iconKey: 'dash', accentColor: 'purple', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'ep_dimensional_echo', name: 'Dimensional Echo', shortName: 'Dim. Echo', description: 'Creates temporary spatial and targeting deception breaking hostile missile locks.', cooldownSeconds: 13, energyCost: 18, heatCost: 4, durationSeconds: 4.5, effectType: 'DIMENSIONAL_ECHO', activationType: 'INSTANT', targetType: 'SELF', iconKey: 'decoys', accentColor: 'purple', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'ep_temporal_accel', name: 'Temporal Acceleration', shortName: 'Temp. Accel', description: 'Improves ship movement, turn response, and weapon cadence without altering the global match clock.', cooldownSeconds: 15, energyCost: 24, heatCost: 10, durationSeconds: 5.5, effectType: 'TEMPORAL_ACCELERATION', activationType: 'INSTANT', targetType: 'SELF', effectStrength: 1.35, iconKey: 'zap', accentColor: 'cyan', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'ep_singularity_field', name: 'Singularity Field', shortName: 'Singularity', description: 'Charges and releases a localized spatial-energy field pulling and damaging nearby hostiles.', cooldownSeconds: 15, energyCost: 28, heatCost: 16, effectType: 'SINGULARITY_FIELD', activationType: 'CHARGED', targetType: 'AREA', range: 310, chargeTimeSeconds: 0.6, interruptible: true, effectStrength: 62, iconKey: 'orbit', accentColor: 'purple', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'ep_quantum_reversal', name: 'Quantum Reversal', shortName: 'Q. Reversal', description: 'Restores a recent validated movement state (position/velocity only; damage and bounds remain authoritative).', cooldownSeconds: 16, energyCost: 26, heatCost: 8, effectType: 'QUANTUM_REVERSAL', activationType: 'INSTANT', targetType: 'SELF', iconKey: 'layers', accentColor: 'amber', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'ep_reality_breaker', name: 'REALITY BREAKER', shortName: 'REALITY BRK', description: 'Ultimate: activates experimental apex configuration with controlled spatial distortion and overdrive.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 12, effectType: 'ULTIMATE_OVERDRIVE', activationType: 'TRANSFORMATION', targetType: 'SELF', iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },
};

export function getClassAbilityKit(classId: SpaceshipClassId | undefined): ClassAbilityKit {
  if (classId && classId in CLASS_ABILITY_KITS) {
    return CLASS_ABILITY_KITS[classId];
  }
  return CLASS_ABILITY_KITS.HEAVY_ASSAULT;
}

export interface ClassPassiveTrait {
  name: string;
  description: string;
  category: 'OFFENSE' | 'DEFENSE' | 'FLIGHT' | 'REACTOR' | 'STEALTH' | 'COMMAND';
}

/** 3 class-specific passives per spaceship class (30 total). */
export const CLASS_PASSIVE_TRAITS: Record<SpaceshipClassId, [ClassPassiveTrait, ClassPassiveTrait, ClassPassiveTrait]> = {
  HEAVY_ASSAULT: [
    { name: 'Heavy Weapon Stabilisation', description: 'Maintains turret tracking precision under recoil and broadside fire.', category: 'OFFENSE' },
    { name: 'Reinforced Hull', description: 'Slowly restores armor integrity when out of heavy fire for 3s.', category: 'DEFENSE' },
    { name: 'Reactor Reserve', description: 'Deep reactor buffer supports sustained shields and heavy salvos.', category: 'REACTOR' },
  ],
  DEFENSIVE_FORTRESS: [
    { name: 'Shield Management', description: 'Accelerated directional shield regeneration when armor exceeds 50%.', category: 'DEFENSE' },
    { name: 'Reinforced Energy Barrier', description: 'High structural mitigation across all four directional arcs.', category: 'DEFENSE' },
    { name: 'Emergency Protection', description: 'Stabilized bastion attitude resists external knockback forces.', category: 'FLIGHT' },
  ],
  HIGH_SPEED_INTERCEPTOR: [
    { name: 'Advanced Manoeuvrability', description: 'Superior angular acceleration and rapid directional snap.', category: 'FLIGHT' },
    { name: 'Thruster Efficiency', description: 'Boost energy recharges faster while drifting or chaining boosts.', category: 'REACTOR' },
    { name: 'Momentum Retention', description: 'Preserves speed cleanly through high-G combat drifts and rolls.', category: 'FLIGHT' },
  ],
  LONG_RANGE_DESTROYER: [
    { name: 'Extended Sensor Range', description: 'Improved long-range radar awareness and target lock clarity.', category: 'COMMAND' },
    { name: 'Target Tracking Stability', description: 'Damped aiming frame minimizes drift during spinal rail shots.', category: 'OFFENSE' },
    { name: 'Long-Range Efficiency', description: 'Reactor regenerates faster while holding distant sightlines.', category: 'REACTOR' },
  ],
  TACTICAL_COMMAND: [
    { name: 'Enhanced Team Awareness', description: 'Clear allied/hostile radar readout across the combat arena.', category: 'COMMAND' },
    { name: 'Command Network', description: 'Boosts reactor energy regeneration near allied spaceships.', category: 'REACTOR' },
    { name: 'Squadron Coordination', description: 'Balanced flight stability supports precise escort formation play.', category: 'FLIGHT' },
  ],
  ENERGY_CRUISER: [
    { name: 'Reactor Efficiency', description: 'Smooth energy allocation between weapons, shields, and engines.', category: 'REACTOR' },
    { name: 'Energy Recovery', description: 'Rapid recharge profile across reactor and afterburner capacitors.', category: 'REACTOR' },
    { name: 'Thermal Regulation', description: 'Accelerated reactor heat dissipation across all flight modes.', category: 'DEFENSE' },
  ],
  STEALTH_PREDATOR: [
    { name: 'Reduced Detection Signature', description: 'Lower thermal buildup keeps hostile tracking less consistent.', category: 'STEALTH' },
    { name: 'Silent Engine Profile', description: 'Smooth low-signature acceleration and controlled combat drifting.', category: 'FLIGHT' },
    { name: 'Stealth Recovery', description: 'Faster evasion cooldowns and rapid cloak/decoy cycling.', category: 'STEALTH' },
  ],
  SIEGE_BATTLESHIP: [
    { name: 'Siege Weapon Stability', description: 'Maintains mortar accuracy and slow armor recovery under fire.', category: 'OFFENSE' },
    { name: 'Structural Reinforcement', description: 'Heavy capital hull mass resists knockback and shockwaves.', category: 'DEFENSE' },
    { name: 'Heavy Configuration Efficiency', description: 'High-momentum propulsion optimized for siege transformation.', category: 'FLIGHT' },
  ],
  ADAPTIVE_COMBAT: [
    { name: 'Flexible Configuration', description: 'Balanced tri-wing frame adapts smoothly across combat stages.', category: 'FLIGHT' },
    { name: 'Adaptive Energy Management', description: 'Slowly balances reactor energy and cools weapon heat.', category: 'REACTOR' },
    { name: 'System Recalibration', description: 'Gradually repairs minor subsystem wear during sustained combat.', category: 'DEFENSE' },
  ],
  EXPERIMENTAL_PROTOTYPE: [
    { name: 'Experimental Reactor', description: 'Continuously siphons ambient energy into shields and reactor.', category: 'REACTOR' },
    { name: 'Quantum Stability', description: 'Precision gravimetric drift control with high momentum retention.', category: 'FLIGHT' },
    { name: 'Prototype System Flexibility', description: 'Rapid overdrive recovery and responsive manoeuvre chaining.', category: 'OFFENSE' },
  ],
};

export function getClassPassives(classId: SpaceshipClassId | undefined): [ClassPassiveTrait, ClassPassiveTrait, ClassPassiveTrait] {
  if (classId && classId in CLASS_PASSIVE_TRAITS) {
    return CLASS_PASSIVE_TRAITS[classId];
  }
  return CLASS_PASSIVE_TRAITS.HEAVY_ASSAULT;
}

export interface AbilityValidationContext {
  shipAlive: boolean;
  matchOver: boolean;
  isTransforming: boolean;
  currentCooldown: number;
  activeRemaining: number;
  isCharging: boolean;
  wasInterrupted: boolean;
  energy: number;
  overheated: boolean;
  ultimateCharge: number;
  infiniteEnergy?: boolean;
  hasValidTarget: boolean;
  targetDistance?: number;
}

export interface AbilityValidationResult {
  canActivate: boolean;
  status: AbilityExecutionStatus;
  reason?: string;
}

/** Centralized universal validation pipeline used by player, AI, and HUD telemetry. */
export function validateAbilityExecution(
  ab: ClassAbilityDefinition,
  ctx: AbilityValidationContext
): AbilityValidationResult {
  if (!ctx.shipAlive || ctx.matchOver) {
    return { canActivate: false, status: 'UNAVAILABLE', reason: 'Ship offline or match ended' };
  }
  if (ctx.isCharging) {
    return { canActivate: false, status: 'CHARGING', reason: 'Charging ability' };
  }
  if (ctx.activeRemaining > 0) {
    return { canActivate: false, status: 'ACTIVE', reason: `${ctx.activeRemaining.toFixed(1)}s remaining` };
  }
  if (ab.isUltimate) {
    if (ctx.ultimateCharge < 100) {
      return {
        canActivate: false,
        status: 'UNAVAILABLE',
        reason: `Ultimate charging (${Math.round(ctx.ultimateCharge)}%)`,
      };
    }
    return { canActivate: true, status: 'READY' };
  }
  if (ab.activationType === 'TRANSFORMATION' && ctx.isTransforming) {
    return { canActivate: false, status: 'UNAVAILABLE', reason: 'Transformation in progress' };
  }
  if (ctx.wasInterrupted) {
    return { canActivate: false, status: 'INTERRUPTED', reason: 'Ability interrupted' };
  }
  if (ctx.currentCooldown > 0) {
    return {
      canActivate: false,
      status: 'COOLDOWN',
      reason: `Cooldown ${ctx.currentCooldown.toFixed(1)}s`,
    };
  }
  const effectiveCost = ctx.infiniteEnergy ? 0 : ab.energyCost;
  if (ctx.energy < effectiveCost) {
    return {
      canActivate: false,
      status: 'INSUFFICIENT_ENERGY',
      reason: `Requires ${ab.energyCost} EN`,
    };
  }
  if (ctx.overheated && ab.heatCost > 0 && !ctx.infiniteEnergy) {
    return {
      canActivate: false,
      status: 'UNAVAILABLE',
      reason: 'Reactor overheated',
    };
  }
  if (ab.requiresTarget) {
    if (!ctx.hasValidTarget) {
      return {
        canActivate: false,
        status: 'INVALID_TARGET',
        reason: 'No valid target selected',
      };
    }
    if (ab.range !== undefined && ctx.targetDistance !== undefined && ctx.targetDistance > ab.range) {
      return {
        canActivate: false,
        status: 'INVALID_TARGET',
        reason: `Out of range (${Math.round(ctx.targetDistance)}m / ${ab.range}m)`,
      };
    }
  }
  return { canActivate: true, status: 'READY' };
}
