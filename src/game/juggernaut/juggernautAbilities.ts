/**
 * VOID-RIDER 3D — JUGGERNAUT CLASS-SPECIFIC 6-SLOT ABILITY & PASSIVE REGISTRY
 *
 * Pure TypeScript (zero DOM / Three.js imports) shared by engine, UI, and tests.
 * Rule: For EVERY spaceship class:
 *   - Slots 1–5 = its 5 unique active abilities
 *   - Slot 6    = its exclusive Ultimate (requires 100% Ultimate Charge)
 *   - Passive   = its dedicated class passive active automatically in combat
 *
 * Abilities from different spaceship classes are NEVER mixed.
 * Spaceships ONLY (zero humanoid robots, mechs, or ground units).
 */

import { SpaceshipClassId } from './juggernautClasses';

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
  // Matches Visual Reference: Heavy Assault Battleship exact 6-slot kit
  HEAVY_ASSAULT: {
    classId: 'HEAVY_ASSAULT',
    passive: {
      id: 'ha_passive_dreadnought',
      name: 'Reinforced Bow Plating',
      description: 'Slowly restores armor integrity when out of heavy fire for 3s.',
      effectKind: 'ARMOR_PLATING',
    },
    abilities: [
      {
        slotIndex: 1,
        id: 'ha_phantom_dash',
        name: 'Phantom Dash',
        shortName: 'Phantom Dash',
        description: 'High-thrust forward surge that briefly breaks enemy target locks.',
        cooldownSeconds: 8,
        energyCost: 18,
        heatCost: 8,
        durationSeconds: 0.65,
        effectType: 'DASH',
        iconKey: 'dash',
        accentColor: 'cyan',
        defaultKeyLabel: '1',
        gamepadLabel: 'X',
      },
      {
        slotIndex: 2,
        id: 'ha_absolute_barrier',
        name: 'Absolute Barrier',
        shortName: 'Absolute Barrier',
        description: 'Refills directional shields and engages heavy damage-reduction barrier.',
        cooldownSeconds: 14,
        energyCost: 28,
        heatCost: 6,
        durationSeconds: 6,
        effectType: 'BARRIER',
        iconKey: 'shield',
        accentColor: 'cyan',
        defaultKeyLabel: '2',
        gamepadLabel: 'Y',
      },
      {
        slotIndex: 3,
        id: 'ha_precision_lock',
        name: 'Precision Lock',
        shortName: 'Precision Lock',
        description: 'Enhances targeting lock assist, vents weapon heat, and boosts accuracy.',
        cooldownSeconds: 12,
        energyCost: 18,
        heatCost: 0,
        durationSeconds: 7,
        effectType: 'PRECISION_LOCK',
        iconKey: 'crosshair',
        accentColor: 'cyan',
        defaultKeyLabel: '3',
        gamepadLabel: 'LB',
      },
      {
        slotIndex: 4,
        id: 'ha_plasma_nova',
        name: 'Plasma Nova',
        shortName: 'Plasma Nova',
        description: 'Unleashes a radial 360° plasma detonation knocking back nearby ships.',
        cooldownSeconds: 15,
        energyCost: 30,
        heatCost: 22,
        effectType: 'PLASMA_NOVA',
        iconKey: 'nova',
        accentColor: 'purple',
        defaultKeyLabel: '4',
        gamepadLabel: 'RB',
      },
      {
        slotIndex: 5,
        id: 'ha_shadow_decoys',
        name: 'Shadow Decoys',
        shortName: 'Shadow Decoys',
        description: 'Launches decoy flares clearing homing locks and briefly masking radar signature.',
        cooldownSeconds: 16,
        energyCost: 22,
        heatCost: 6,
        durationSeconds: 4.5,
        effectType: 'SHADOW_DECOYS',
        iconKey: 'decoys',
        accentColor: 'amber',
        defaultKeyLabel: '5',
        gamepadLabel: 'B',
      },
      {
        slotIndex: 6,
        id: 'ha_titan_awakening',
        name: 'TITAN AWAKENING',
        shortName: 'TITAN AWAKENING',
        description: 'Ultimate: restores shields, triggers apex transformation, and supercharges broadside output.',
        cooldownSeconds: 0,
        energyCost: 0,
        heatCost: 0,
        durationSeconds: 12,
        effectType: 'ULTIMATE_OVERDRIVE',
        iconKey: 'crown',
        accentColor: 'gold',
        isUltimate: true,
        defaultKeyLabel: '6',
        gamepadLabel: 'L3+R3',
      },
    ],
  },

  DEFENSIVE_FORTRESS: {
    classId: 'DEFENSIVE_FORTRESS',
    passive: {
      id: 'df_passive_bastion',
      name: 'Reactive Bastion Grid',
      description: 'Accelerated directional shield regeneration when armor exceeds 50%.',
      effectKind: 'BASTION_REGEN',
    },
    abilities: [
      { slotIndex: 1, id: 'df_aegis_wall', name: 'Aegis Barrier', shortName: 'Aegis Barrier', description: 'Projects a reinforced fortress barrier across all four arcs.', cooldownSeconds: 12, energyCost: 24, heatCost: 6, durationSeconds: 7, effectType: 'BARRIER', iconKey: 'shield', accentColor: 'emerald', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'df_nanite_mend', name: 'Nanite Hull Mend', shortName: 'Hull Mend', description: 'Repairs hull, armor plating, and damaged subsystems.', cooldownSeconds: 18, energyCost: 30, heatCost: 5, effectType: 'REPAIR_PULSE', iconKey: 'repair', accentColor: 'emerald', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'df_sentry_drones', name: 'Sentry Drone Ring', shortName: 'Drone Ring', description: 'Deploys automated intercept and repair drones.', cooldownSeconds: 18, energyCost: 28, heatCost: 8, durationSeconds: 9, effectType: 'DEPLOY_DRONES', iconKey: 'drone', accentColor: 'cyan', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'df_flak_counter', name: 'Point-Defense Burst', shortName: 'PD Burst', description: 'Clears incoming missiles and pulses nearby attackers away.', cooldownSeconds: 12, energyCost: 18, heatCost: 10, effectType: 'SHADOW_DECOYS', iconKey: 'decoys', accentColor: 'amber', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'df_emp_field', name: 'EMP Shockfield', shortName: 'EMP Field', description: 'Discharges an electromagnetic wave draining hostile shields.', cooldownSeconds: 16, energyCost: 28, heatCost: 16, effectType: 'EMP_PULSE', iconKey: 'emp', accentColor: 'purple', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'df_citadel_ascend', name: 'CITADEL SANCTUARY', shortName: 'CITADEL CORE', description: 'Ultimate: massive hull/shield restoration and impenetrable sanctuary surge.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 12, effectType: 'ULTIMATE_OVERDRIVE', iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },

  HIGH_SPEED_INTERCEPTOR: {
    classId: 'HIGH_SPEED_INTERCEPTOR',
    passive: {
      id: 'hi_passive_slipstream',
      name: 'Slipstream Momentum',
      description: 'Boost energy recharges faster while drifting or chaining boosts.',
      effectKind: 'SLIPSTREAM_CHAIN',
    },
    abilities: [
      { slotIndex: 1, id: 'hi_warp_blink', name: 'Vector Warp Dash', shortName: 'Warp Dash', description: 'Explosive interceptor lunge breaking hostile target locks.', cooldownSeconds: 6, energyCost: 16, heatCost: 6, durationSeconds: 0.5, effectType: 'DASH', iconKey: 'dash', accentColor: 'cyan', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'hi_seeker_volley', name: 'Seeker Dart Volley', shortName: 'Seeker Volley', description: 'Launches rapid homing micro-missiles at locked targets.', cooldownSeconds: 10, energyCost: 20, heatCost: 12, effectType: 'MISSILE_SALVO', iconKey: 'missile', accentColor: 'amber', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'hi_afterburner', name: 'Tempest Overclock', shortName: 'Overclock', description: 'Refills boost capacitor and accelerates weapon cadence.', cooldownSeconds: 14, energyCost: 24, heatCost: 8, durationSeconds: 6, effectType: 'OVERCHARGE_WEAPONS', iconKey: 'flame', accentColor: 'cyan', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'hi_chaff_drift', name: 'Flare Disengage', shortName: 'Chaff Flare', description: 'Breaks incoming homing tracks and briefly hides signature.', cooldownSeconds: 12, energyCost: 18, heatCost: 4, durationSeconds: 4, effectType: 'SHADOW_DECOYS', iconKey: 'decoys', accentColor: 'purple', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'hi_kinetic_lock', name: 'Apex Target Assist', shortName: 'Target Lock', description: 'Tightens lead-prediction cones and cools ion repeaters.', cooldownSeconds: 11, energyCost: 14, heatCost: 0, durationSeconds: 6, effectType: 'PRECISION_LOCK', iconKey: 'crosshair', accentColor: 'emerald', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'hi_mach_phantom', name: 'HYPER SLIPSTREAM', shortName: 'SLIPSTREAM', description: 'Ultimate: unleashes apex speed form, infinite boost burst, and overclocked ion fire.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 10, effectType: 'ULTIMATE_OVERDRIVE', iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },

  LONG_RANGE_DESTROYER: {
    classId: 'LONG_RANGE_DESTROYER',
    passive: {
      id: 'lr_passive_capacitor',
      name: 'Spinal Capacitor',
      description: 'Reactor regenerates faster while cruising at long engagement ranges.',
      effectKind: 'RAIL_CAPACITOR',
    },
    abilities: [
      { slotIndex: 1, id: 'lr_sensor_uplink', name: 'Targeting Uplink', shortName: 'Sensor Uplink', description: 'Extends lock acquisition and vents railgun coils.', cooldownSeconds: 11, energyCost: 16, heatCost: 0, durationSeconds: 7, effectType: 'PRECISION_LOCK', iconKey: 'crosshair', accentColor: 'cyan', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'lr_sabot_lance', name: 'Hyper-Velocity Sabot', shortName: 'Hyper Sabot', description: 'Fires an armor-piercing spinal rail slug.', cooldownSeconds: 14, energyCost: 30, heatCost: 22, effectType: 'RAIL_SNIPE', iconKey: 'rail', accentColor: 'amber', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'lr_backstep_thrusters', name: 'Recoil Thruster Shift', shortName: 'Recoil Shift', description: 'Repositions swiftly to hold long sightlines.', cooldownSeconds: 9, energyCost: 16, heatCost: 6, effectType: 'DASH', iconKey: 'dash', accentColor: 'cyan', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'lr_ion_screen', name: 'Ion Disruptor Wave', shortName: 'Ion Wave', description: 'Neutralizes close-range flankers and drains shields.', cooldownSeconds: 15, energyCost: 26, heatCost: 14, effectType: 'EMP_PULSE', iconKey: 'emp', accentColor: 'purple', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'lr_deflector_arc', name: 'Fore Deflector Screen', shortName: 'Deflector', description: 'Strengthens directional shields during sniping passes.', cooldownSeconds: 14, energyCost: 24, heatCost: 6, durationSeconds: 5.5, effectType: 'BARRIER', iconKey: 'shield', accentColor: 'emerald', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'lr_orbital_execution', name: 'ORBITAL LANCE ARRAY', shortName: 'LANCE ARRAY', description: 'Ultimate: transforms rails forward with maximum piercing output and instant cooling.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 11, effectType: 'ULTIMATE_OVERDRIVE', iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },

  TACTICAL_COMMAND: {
    classId: 'TACTICAL_COMMAND',
    passive: {
      id: 'tc_passive_link',
      name: 'Command Fleet Link',
      description: 'Boosts reactor energy regeneration near allied ships.',
      effectKind: 'FLEET_LINK',
    },
    abilities: [
      { slotIndex: 1, id: 'tc_fleet_aegis', name: 'Fleet Shield Pulse', shortName: 'Fleet Aegis', description: 'Restores directional shields for self and nearby allies.', cooldownSeconds: 13, energyCost: 24, heatCost: 8, effectType: 'FLEET_SHIELD', iconKey: 'shield', accentColor: 'emerald', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'tc_drone_screen', name: 'Defense Drone Screen', shortName: 'Drone Screen', description: 'Launches escort drones boosting repair and defense.', cooldownSeconds: 18, energyCost: 28, heatCost: 8, durationSeconds: 9, effectType: 'DEPLOY_DRONES', iconKey: 'drone', accentColor: 'cyan', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'tc_multi_pods', name: 'Multi-Lock Micro Pods', shortName: 'Micro Pods', description: 'Launches coordinated tracking missiles across locked threats.', cooldownSeconds: 12, energyCost: 22, heatCost: 12, effectType: 'MISSILE_SALVO', iconKey: 'missile', accentColor: 'amber', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'tc_radar_uplink', name: 'Tactical Radar Uplink', shortName: 'Radar Uplink', description: 'Expands sensor tracking and cools weapon systems.', cooldownSeconds: 12, energyCost: 16, heatCost: 0, durationSeconds: 7, effectType: 'PRECISION_LOCK', iconKey: 'crosshair', accentColor: 'cyan', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'tc_field_repair', name: 'Squad Field Repair', shortName: 'Field Repair', description: 'Patches hull, armor, and damaged subsystems.', cooldownSeconds: 18, energyCost: 28, heatCost: 6, effectType: 'REPAIR_PULSE', iconKey: 'repair', accentColor: 'emerald', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'tc_sovereign_protocol', name: 'SOVEREIGN COMMAND', shortName: 'SOVEREIGN CMD', description: 'Ultimate: heals squad shields, deploys full drones, and triggers command overdrive.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 12, effectType: 'ULTIMATE_OVERDRIVE', iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },

  ENERGY_CRUISER: {
    classId: 'ENERGY_CRUISER',
    passive: {
      id: 'ec_passive_flow',
      name: 'Torus Reactor Flow',
      description: 'Accelerated reactor heat dissipation during all flight modes.',
      effectKind: 'REACTOR_FLOW',
    },
    abilities: [
      { slotIndex: 1, id: 'ec_reactor_surge_ab', name: 'Reactor Surge', shortName: 'Reactor Surge', description: 'Restores 65% reactor energy and clears all heat lockout.', cooldownSeconds: 18, energyCost: 0, heatCost: 0, effectType: 'REACTOR_SURGE', iconKey: 'zap', accentColor: 'amber', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'ec_emp_capacitor', name: 'EMP Discharge', shortName: 'EMP Burst', description: 'Drains shields and staggers hostile ships in range.', cooldownSeconds: 13, energyCost: 26, heatCost: 14, effectType: 'EMP_PULSE', iconKey: 'emp', accentColor: 'purple', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'ec_harmonic_shield', name: 'Harmonic Barrier', shortName: 'Harmonic Shld', description: 'Charges all directional shield arcs with surplus energy.', cooldownSeconds: 13, energyCost: 24, heatCost: 6, durationSeconds: 6, effectType: 'BARRIER', iconKey: 'shield', accentColor: 'cyan', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'ec_solar_nova', name: 'Solar Arc Nova', shortName: 'Solar Nova', description: 'Emits a blinding ring of concentrated plasma.', cooldownSeconds: 15, energyCost: 28, heatCost: 20, effectType: 'PLASMA_NOVA', iconKey: 'nova', accentColor: 'amber', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'ec_beam_overcharge', name: 'Beam Overcharge', shortName: 'Overcharge', description: 'Maximizes plasma output and thermal lance cadence.', cooldownSeconds: 14, energyCost: 22, heatCost: 8, durationSeconds: 6.5, effectType: 'OVERCHARGE_WEAPONS', iconKey: 'flame', accentColor: 'cyan', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'ec_helion_apex', name: 'HELION RESONANCE', shortName: 'RESONANCE', description: 'Ultimate: full reactor refill, harmonic shields, and apex solar beam state.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 12, effectType: 'ULTIMATE_OVERDRIVE', iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },

  STEALTH_PREDATOR: {
    classId: 'STEALTH_PREDATOR',
    passive: {
      id: 'sp_passive_low_sig',
      name: 'Low-Signature Hull',
      description: 'Reduces heat buildup and boosts evasion recovery.',
      effectKind: 'LOW_SIGNATURE',
    },
    abilities: [
      { slotIndex: 1, id: 'sp_phase_cloak_ab', name: 'Optical Phase Cloak', shortName: 'Phase Cloak', description: 'Drops enemy locks and conceals your ship on radar.', cooldownSeconds: 15, energyCost: 24, heatCost: 4, durationSeconds: 6, effectType: 'CLOAK', iconKey: 'cloak', accentColor: 'purple', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'sp_predator_lunge', name: 'Predator Lunge', shortName: 'Lunge', description: 'High-speed ambush thrust closing gap instantly.', cooldownSeconds: 8, energyCost: 18, heatCost: 6, effectType: 'DASH', iconKey: 'dash', accentColor: 'cyan', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'sp_disruptor_pod', name: 'Disruptor Salvo', shortName: 'Disruptor', description: 'Fires seeking torpedoes to punish distracted titans.', cooldownSeconds: 12, energyCost: 22, heatCost: 12, effectType: 'MISSILE_SALVO', iconKey: 'missile', accentColor: 'amber', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'sp_ghost_decoys', name: 'Holo Decoys', shortName: 'Holo Decoys', description: 'Deploys spectral chaff breaking every incoming missile.', cooldownSeconds: 13, energyCost: 18, heatCost: 4, durationSeconds: 4.5, effectType: 'SHADOW_DECOYS', iconKey: 'decoys', accentColor: 'purple', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'sp_ambush_optics', name: 'Ambush Optics', shortName: 'Ambush Lock', description: 'Enhances critical lead targeting out of stealth.', cooldownSeconds: 11, energyCost: 16, heatCost: 0, durationSeconds: 6, effectType: 'PRECISION_LOCK', iconKey: 'crosshair', accentColor: 'emerald', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'sp_wraith_eclipse', name: 'WRAITH ECLIPSE', shortName: 'WRAITH ECLIPSE', description: 'Ultimate: deep cloak, apex wraith transform, and lethal ambush overdrive.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 10, effectType: 'ULTIMATE_OVERDRIVE', iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },

  SIEGE_BATTLESHIP: {
    classId: 'SIEGE_BATTLESHIP',
    passive: {
      id: 'sb_passive_stabilizer',
      name: 'Siege Stabilizer',
      description: 'Maintains weapon accuracy and slow armor recovery under bombardment.',
      effectKind: 'SIEGE_STABILIZER',
    },
    abilities: [
      { slotIndex: 1, id: 'sb_carpet_barrage', name: 'Torpedo Barrage', shortName: 'Barrage', description: 'Unleashes a multi-torpedo bombardment spread.', cooldownSeconds: 13, energyCost: 26, heatCost: 18, effectType: 'SIEGE_BARRAGE', iconKey: 'missile', accentColor: 'amber', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'sb_nova_annihilation', name: 'Nova Shockwave', shortName: 'Nova Blast', description: 'Detonates a massive close-range artillery ring.', cooldownSeconds: 16, energyCost: 34, heatCost: 24, effectType: 'PLASMA_NOVA', iconKey: 'nova', accentColor: 'red', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'sb_anchor_barrier', name: 'Anchor Bulkhead', shortName: 'Bulkhead', description: 'Locks directional shield emitters for heavy mitigation.', cooldownSeconds: 14, energyCost: 26, heatCost: 6, durationSeconds: 6.5, effectType: 'BARRIER', iconKey: 'shield', accentColor: 'cyan', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'sb_artillery_cool', name: 'Breech Overdrive', shortName: 'Overdrive', description: 'Cools siege mortars and sharpens shell velocity.', cooldownSeconds: 14, energyCost: 20, heatCost: 0, durationSeconds: 6, effectType: 'OVERCHARGE_WEAPONS', iconKey: 'flame', accentColor: 'amber', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'sb_hull_patch', name: 'Emergency Seal', shortName: 'Hull Seal', description: 'Patches armor plating and restores damaged turrets.', cooldownSeconds: 18, energyCost: 28, heatCost: 6, effectType: 'REPAIR_PULSE', iconKey: 'repair', accentColor: 'emerald', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'sb_titan_breaker', name: 'ORBITAL CATACLYSM', shortName: 'CATACLYSM', description: 'Ultimate: twin-hull siege transformation, heavy barrier, and devastating mortar overdrive.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 12, effectType: 'ULTIMATE_OVERDRIVE', iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },

  ADAPTIVE_COMBAT: {
    classId: 'ADAPTIVE_COMBAT',
    passive: {
      id: 'ac_passive_adaptive',
      name: 'Adaptive Tri-Core',
      description: 'Slowly balances reactor energy and repairs minor subsystem wear.',
      effectKind: 'ADAPTIVE_CORE',
    },
    abilities: [
      { slotIndex: 1, id: 'ac_omni_sync_ab', name: 'Omni-System Sync', shortName: 'Omni Sync', description: 'Restores shields, vents heat, and repairs minor damage.', cooldownSeconds: 16, energyCost: 24, heatCost: 0, effectType: 'OMNI_SYNC', iconKey: 'orbit', accentColor: 'cyan', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'ac_swift_shift', name: 'Vector Shift', shortName: 'Vector Shift', description: 'Quick tri-wing thrust dash across combat lanes.', cooldownSeconds: 7, energyCost: 16, heatCost: 6, effectType: 'DASH', iconKey: 'dash', accentColor: 'cyan', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'ac_flex_missiles', name: 'Adaptive Salvo', shortName: 'Flex Salvo', description: 'Launches agile homing interceptor missiles.', cooldownSeconds: 11, energyCost: 20, heatCost: 10, effectType: 'MISSILE_SALVO', iconKey: 'missile', accentColor: 'amber', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'ac_tri_barrier', name: 'Tri-Wing Shield', shortName: 'Tri-Shield', description: 'Raises balanced protection across all shield arcs.', cooldownSeconds: 14, energyCost: 24, heatCost: 6, durationSeconds: 6, effectType: 'BARRIER', iconKey: 'shield', accentColor: 'emerald', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'ac_kinetic_pulse', name: 'Kinetic Shift Pulse', shortName: 'Shift Pulse', description: 'Pushes back attackers with an outward kinetic ring.', cooldownSeconds: 13, energyCost: 22, heatCost: 12, effectType: 'PLASMA_NOVA', iconKey: 'nova', accentColor: 'purple', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'ac_chimera_apex', name: 'CHIMERA ASCENSION', shortName: 'CHIMERA APEX', description: 'Ultimate: unfolds tri-star apex form with full omni-sync overdrive.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 12, effectType: 'ULTIMATE_OVERDRIVE', iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },

  EXPERIMENTAL_PROTOTYPE: {
    classId: 'EXPERIMENTAL_PROTOTYPE',
    passive: {
      id: 'ep_passive_siphon',
      name: 'Singularity Siphon',
      description: 'Continuously siphons ambient energy back into shields and reactor.',
      effectKind: 'SINGULARITY_SIPHON',
    },
    abilities: [
      { slotIndex: 1, id: 'ep_phase_shift_ab', name: 'Zero-Point Phase', shortName: 'Phase Shift', description: 'Brief phase immunity and full boost refill.', cooldownSeconds: 16, energyCost: 28, heatCost: 8, durationSeconds: 3.5, effectType: 'PHASE_SHIFT', iconKey: 'layers', accentColor: 'purple', defaultKeyLabel: '1', gamepadLabel: 'X' },
      { slotIndex: 2, id: 'ep_grav_well', name: 'Micro-Singularity', shortName: 'Singularity', description: 'Detonates a gravimetric pulse destabilizing nearby foes.', cooldownSeconds: 14, energyCost: 28, heatCost: 16, effectType: 'GRAV_PULL', iconKey: 'orbit', accentColor: 'purple', defaultKeyLabel: '2', gamepadLabel: 'Y' },
      { slotIndex: 3, id: 'ep_ring_drones', name: 'Orbital Nacelles', shortName: 'Orbital Drones', description: 'Deploys autonomous defense & repair ring drones.', cooldownSeconds: 18, energyCost: 28, heatCost: 8, durationSeconds: 9, effectType: 'DEPLOY_DRONES', iconKey: 'drone', accentColor: 'cyan', defaultKeyLabel: '3', gamepadLabel: 'LB' },
      { slotIndex: 4, id: 'ep_void_lance', name: 'Void Rail Shot', shortName: 'Void Lance', description: 'Fires a piercing gravimetric slug straight through armor.', cooldownSeconds: 13, energyCost: 28, heatCost: 18, effectType: 'RAIL_SNIPE', iconKey: 'rail', accentColor: 'amber', defaultKeyLabel: '4', gamepadLabel: 'RB' },
      { slotIndex: 5, id: 'ep_quantum_cloak', name: 'Quantum Veil', shortName: 'Quantum Veil', description: 'Masks ship signature and breaks incoming locks.', cooldownSeconds: 15, energyCost: 24, heatCost: 4, durationSeconds: 5.5, effectType: 'CLOAK', iconKey: 'cloak', accentColor: 'purple', defaultKeyLabel: '5', gamepadLabel: 'B' },
      { slotIndex: 6, id: 'ep_event_horizon', name: 'EVENT HORIZON', shortName: 'EVENT HORIZON', description: 'Ultimate: unleashes unstable singularity apex form with maximum shield and lance overdrive.', cooldownSeconds: 0, energyCost: 0, heatCost: 0, durationSeconds: 12, effectType: 'ULTIMATE_OVERDRIVE', iconKey: 'crown', accentColor: 'gold', isUltimate: true, defaultKeyLabel: '6', gamepadLabel: 'L3+R3' },
    ],
  },
};

export function getClassAbilityKit(classId: SpaceshipClassId | undefined): ClassAbilityKit {
  if (classId && classId in CLASS_ABILITY_KITS) {
    return CLASS_ABILITY_KITS[classId];
  }
  return CLASS_ABILITY_KITS.HEAVY_ASSAULT;
}
