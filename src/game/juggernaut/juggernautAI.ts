/**
 * VOID-RIDER 3D — ADVANCED TACTICAL AI (6 DIFFICULTIES + PERSONALITIES)
 *
 * Pure TypeScript (zero DOM / Three.js imports).
 * Fair Competitive Guarantee: NO secret stat inflation or hidden health/damage cheating.
 * Higher difficulties and ADAPTIVE AI win purely through sharper decisions:
 * - Target priority & focus-fire coordination
 * - Predictive lead aiming accuracy & burst timing
 * - Evasive barrel rolls & retreat-to-repair behavior
 * - Dynamic reactor energy distribution & transformation timing
 */

import { ReactorPreset, ComponentHealthState, DirectionalShieldState, getTotalShield, getMaxTotalShield } from './juggernautSystems';

export type JuggernautAIDifficulty =
  | 'EASY'
  | 'NORMAL'
  | 'HARD'
  | 'EXTREME'
  | 'INSANE'
  | 'ADAPTIVE';

export type AIPersonality =
  | 'AGGRESSOR'
  | 'TACTICIAN'
  | 'GUARDIAN'
  | 'OPPORTUNIST'
  | 'SNIPER'
  | 'BERSERKER';

export interface AIDifficultyProfile {
  id: JuggernautAIDifficulty;
  label: string;
  description: string;
  reactionSec: number;
  leadAccuracy: number; // 0..1 predictive lead usage
  aimSpreadRad: number; // natural human-like inaccuracy cone
  evasionSkill: number; // 0..1 probability of timing barrel roll/evade
  energyManagementSkill: number; // 0..1
  transformAwareness: number; // 0..1
  teamCoordination: number; // 0..1
  repairSeekThreshold: number; // hull % at which AI seeks repair station
}

export const AI_DIFFICULTY_PROFILES: Record<JuggernautAIDifficulty, AIDifficultyProfile> = {
  EASY: {
    id: 'EASY',
    label: 'Easy',
    description: 'Relaxed targeting cadence with forgiving evasion.',
    reactionSec: 0.72,
    leadAccuracy: 0.25,
    aimSpreadRad: 0.19,
    evasionSkill: 0.15,
    energyManagementSkill: 0.2,
    transformAwareness: 0.25,
    teamCoordination: 0.2,
    repairSeekThreshold: 0.15,
  },
  NORMAL: {
    id: 'NORMAL',
    label: 'Normal',
    description: 'Balanced combat awareness and steady positioning.',
    reactionSec: 0.45,
    leadAccuracy: 0.52,
    aimSpreadRad: 0.11,
    evasionSkill: 0.4,
    energyManagementSkill: 0.48,
    transformAwareness: 0.5,
    teamCoordination: 0.45,
    repairSeekThreshold: 0.28,
  },
  HARD: {
    id: 'HARD',
    label: 'Hard',
    description: 'Predictive lead fire, active energy shifts, and coordinated flanks.',
    reactionSec: 0.28,
    leadAccuracy: 0.76,
    aimSpreadRad: 0.065,
    evasionSkill: 0.65,
    energyManagementSkill: 0.72,
    transformAwareness: 0.72,
    teamCoordination: 0.72,
    repairSeekThreshold: 0.36,
  },
  EXTREME: {
    id: 'EXTREME',
    label: 'Extreme',
    description: 'Sharp focus-fire, timed transformations, and disciplined retreat cycles.',
    reactionSec: 0.18,
    leadAccuracy: 0.88,
    aimSpreadRad: 0.038,
    evasionSkill: 0.82,
    energyManagementSkill: 0.86,
    transformAwareness: 0.86,
    teamCoordination: 0.85,
    repairSeekThreshold: 0.42,
  },
  INSANE: {
    id: 'INSANE',
    label: 'Insane',
    description: 'Near-perfect tactical play, predictive aiming, and relentless evasion — zero stat cheats.',
    reactionSec: 0.1,
    leadAccuracy: 0.96,
    aimSpreadRad: 0.018,
    evasionSkill: 0.94,
    energyManagementSkill: 0.96,
    transformAwareness: 0.95,
    teamCoordination: 0.94,
    repairSeekThreshold: 0.46,
  },
  ADAPTIVE: {
    id: 'ADAPTIVE',
    label: 'Adaptive',
    description: 'Adjusts tactics live to counter player aggression, range, and momentum — zero stat cheats.',
    reactionSec: 0.22,
    leadAccuracy: 0.84,
    aimSpreadRad: 0.045,
    evasionSkill: 0.78,
    energyManagementSkill: 0.88,
    transformAwareness: 0.88,
    teamCoordination: 0.86,
    repairSeekThreshold: 0.38,
  },
};

export const AI_DIFFICULTY_LIST: AIDifficultyProfile[] = Object.values(AI_DIFFICULTY_PROFILES);

export const AI_PERSONALITY_LIST: AIPersonality[] = [
  'AGGRESSOR',
  'TACTICIAN',
  'GUARDIAN',
  'OPPORTUNIST',
  'SNIPER',
  'BERSERKER',
];

export interface AITargetSnapshot {
  id: string;
  healthPct: number;
  distance: number;
  isTitan: boolean;
  isPlayer: boolean;
  threatScore: number;
}

export interface AIDecisionInput {
  difficulty: JuggernautAIDifficulty;
  personality: AIPersonality;
  components: ComponentHealthState;
  shields: DirectionalShieldState;
  reactorEnergyPct: number;
  reactorHeatPct: number;
  currentStage: number;
  maxStage: number;
  preferredRange: number;
  targets: AITargetSnapshot[];
  nearestRepairDist: number;
  underFireRecently: boolean;
  playerMomentumRatio: number; // > 1 means player is dominating
  rng: number;
}

export interface AIDecisionOutput {
  targetId: string | null;
  stance: 'ENGAGE' | 'FLANK' | 'RETREAT_REPAIR' | 'KITE' | 'OVERWHELM';
  desiredRange: number;
  recommendedReactor: ReactorPreset;
  shouldFirePrimary: boolean;
  shouldFireSecondary: boolean;
  shouldUseSpecial: boolean;
  shouldUseSignature: boolean;
  shouldTransform: boolean;
  shouldEvade: boolean;
  shouldBoost: boolean;
  effectiveLeadAccuracy: number;
  effectiveSpreadRad: number;
}

export function normalizeDifficulty(raw: string | undefined): JuggernautAIDifficulty {
  switch (raw) {
    case 'EASY':
    case 'NORMAL':
    case 'HARD':
    case 'EXTREME':
    case 'INSANE':
    case 'ADAPTIVE':
      return raw;
    case 'STANDARD':
      return 'NORMAL';
    case 'VETERAN':
      return 'HARD';
    case 'ELITE':
      return 'EXTREME';
    default:
      return 'NORMAL';
  }
}

export function assignPersonality(seedIndex: number): AIPersonality {
  return AI_PERSONALITY_LIST[Math.abs(seedIndex) % AI_PERSONALITY_LIST.length];
}

export function decideAITactics(input: AIDecisionInput): AIDecisionOutput {
  const baseProfile = AI_DIFFICULTY_PROFILES[input.difficulty] ?? AI_DIFFICULTY_PROFILES.NORMAL;

  // ADAPTIVE adjusts ONLY tactical sharpness based on match momentum (never alters ship stats!)
  const adaptiveDelta =
    input.difficulty === 'ADAPTIVE'
      ? Math.max(-0.18, Math.min(0.14, (input.playerMomentumRatio - 1) * 0.25))
      : 0;

  const leadAcc = Math.max(0.2, Math.min(0.98, baseProfile.leadAccuracy + adaptiveDelta));
  const spreadRad = Math.max(0.015, Math.min(0.22, baseProfile.aimSpreadRad - adaptiveDelta * 0.08));
  const evadeSkill = Math.max(0.1, Math.min(0.96, baseProfile.evasionSkill + adaptiveDelta));

  const hullPct = input.components.hull / Math.max(1, input.components.maxHull);
  const shieldPct = getTotalShield(input.shields) / Math.max(1, getMaxTotalShield(input.shields));

  // Target prioritization by personality
  let bestTarget: AITargetSnapshot | null = null;
  let bestScore = -Infinity;

  for (const t of input.targets) {
    let score = -t.distance / 800;
    if (input.personality === 'OPPORTUNIST') score += (1 - t.healthPct) * 2.4;
    if (input.personality === 'AGGRESSOR' || input.personality === 'BERSERKER') score += t.isTitan ? 1.5 : 0.8;
    if (input.personality === 'SNIPER') score += t.distance > 350 ? 1.2 : 0.2;
    if (input.personality === 'TACTICIAN') score += t.threatScore * 0.9 + (1 - t.healthPct) * 1.1;
    if (input.personality === 'GUARDIAN') score += t.isPlayer ? 0.9 : 0.7;
    score += baseProfile.teamCoordination * (t.isTitan ? 0.7 : 0.0);

    if (score > bestScore) {
      bestScore = score;
      bestTarget = t;
    }
  }

  // Decide stance
  let stance: AIDecisionOutput['stance'] = 'ENGAGE';
  if (
    hullPct < baseProfile.repairSeekThreshold &&
    input.nearestRepairDist < 950 &&
    input.personality !== 'BERSERKER'
  ) {
    stance = 'RETREAT_REPAIR';
  } else if (input.personality === 'SNIPER' && bestTarget && bestTarget.distance < input.preferredRange * 0.7) {
    stance = 'KITE';
  } else if (input.personality === 'OPPORTUNIST' || (shieldPct < 0.25 && input.underFireRecently)) {
    stance = 'FLANK';
  } else if (input.personality === 'BERSERKER' || (hullPct > 0.7 && bestTarget && bestTarget.healthPct < 0.35)) {
    stance = 'OVERWHELM';
  }

  const desiredRange =
    stance === 'KITE'
      ? Math.max(420, input.preferredRange * 1.15)
      : stance === 'OVERWHELM'
      ? Math.max(150, input.preferredRange * 0.52)
      : stance === 'FLANK'
      ? Math.max(240, input.preferredRange * 0.82)
      : input.preferredRange;

  // Dynamic reactor management
  let recommendedReactor: ReactorPreset = 'BALANCED';
  if (baseProfile.energyManagementSkill > 0.35) {
    if (stance === 'RETREAT_REPAIR' || (shieldPct < 0.35 && input.underFireRecently)) {
      recommendedReactor = 'SHIELDS';
    } else if (stance === 'KITE' || (bestTarget && bestTarget.distance > 580)) {
      recommendedReactor = 'ENGINES';
    } else if (input.reactorHeatPct < 0.65 && shieldPct > 0.5) {
      recommendedReactor = 'WEAPONS';
    }
  }

  const shouldTransform =
    input.maxStage > 0 &&
    input.currentStage === 0 &&
    input.reactorEnergyPct >= 0.55 &&
    input.rng < baseProfile.transformAwareness * 0.08;

  const shouldEvade =
    input.underFireRecently &&
    shieldPct < 0.6 &&
    input.rng < evadeSkill * 0.14;

  const shouldBoost =
    stance === 'RETREAT_REPAIR' ||
    stance === 'OVERWHELM' ||
    (bestTarget !== null && bestTarget.distance > 540);

  return {
    targetId: bestTarget?.id ?? null,
    stance,
    desiredRange,
    recommendedReactor,
    shouldFirePrimary: bestTarget !== null && bestTarget.distance < input.preferredRange * 1.35 && input.reactorHeatPct < 0.92,
    shouldFireSecondary: bestTarget !== null && bestTarget.distance < input.preferredRange * 1.25 && input.reactorHeatPct < 0.82,
    shouldUseSpecial: bestTarget !== null && bestTarget.distance < 340 && input.rng < baseProfile.energyManagementSkill * 0.2,
    shouldUseSignature: (hullPct < 0.55 || (bestTarget !== null && bestTarget.healthPct < 0.45)) && input.rng < baseProfile.transformAwareness * 0.22,
    shouldTransform,
    shouldEvade,
    shouldBoost,
    effectiveLeadAccuracy: leadAcc,
    effectiveSpreadRad: spreadRad,
  };
}
