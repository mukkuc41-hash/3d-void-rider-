/**
 * VOID-RIDER 3D — PROGRESSION, RANKED ELO, ACHIEVEMENTS, REPLAY & PERSISTENCE
 *
 * Pure TypeScript (zero DOM / Three.js imports) — safely usable in browser and Node tests.
 * Integrates with localStorage when available + exposes clean snapshot sync payloads for
 * the existing backend auth/profile system (`authClient`).
 */

import { SpaceshipClassId, SPACESHIP_CLASSES } from './juggernautClasses';
import { JuggernautArenaId, JuggernautVariantId } from './juggernautVariants';
import { JuggernautAIDifficulty } from './juggernautAI';

export const JUGGERNAUT_SEASON_INFO = {
  seasonId: 'S01_IRON_ORBIT',
  name: 'Season 1: Iron Orbit',
  startedAt: Date.UTC(2026, 11, 1),
  endsAt: Date.UTC(2027, 2, 1),
};

export interface ClassMasteryEntry {
  xp: number;
  level: number;
  matches: number;
  wins: number;
  kills: number;
  damageDealt: number;
  upgradeLevel: number;
}

export interface JuggernautMatchHistoryEntry {
  matchId: string;
  timestamp: number;
  variantId: JuggernautVariantId;
  arenaId: JuggernautArenaId;
  shipClassId: SpaceshipClassId;
  difficulty: JuggernautAIDifficulty;
  ranked: boolean;
  victory: boolean;
  reason: string;
  durationSec: number;
  kills: number;
  deaths: number;
  damageDealt: number;
  damageTaken: number;
  componentHits: number;
  transformationsUsed: number;
  accuracyPercent: number;
  xpEarned: number;
  creditsEarned: number;
  eloDelta: number;
  newElo: number;
}

export interface ReplayFrameShip {
  id: string;
  name: string;
  classId: SpaceshipClassId;
  faction: string;
  isPlayer: boolean;
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  hullPct: number;
  shieldPct: number;
  stage: number;
  isAlive: boolean;
}

export interface ReplayHighlightEvent {
  timeSec: number;
  label: string;
  type: 'KILL' | 'TRANSFORM' | 'COMPONENT' | 'REPAIR' | 'VICTORY' | 'DEFEAT';
}

export interface JuggernautReplayData {
  id: string;
  createdAt: number;
  variantId: JuggernautVariantId;
  arenaId: JuggernautArenaId;
  durationSec: number;
  winnerFaction: string;
  frames: Array<{
    timeSec: number;
    ships: ReplayFrameShip[];
  }>;
  highlights: ReplayHighlightEvent[];
}

export interface JuggernautAchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCredits: number;
}

export const JUGGERNAUT_ACHIEVEMENTS: JuggernautAchievementDef[] = [
  { id: 'ach_first_blood', title: 'Void Baptism', description: 'Win your first redesigned Juggernaut match.', rewardCredits: 500 },
  { id: 'ach_apex_breaker', title: 'Titan Slayer', description: 'Eliminate 3 enemy ships in a single match.', rewardCredits: 750 },
  { id: 'ach_shift_master', title: 'Metamorphosis', description: 'Activate a ship transformation 5 times.', rewardCredits: 600 },
  { id: 'ach_surgeon', title: 'Subsystem Surgeon', description: 'Score 10 component damage hits across matches.', rewardCredits: 800 },
  { id: 'ach_ranked_ascend', title: 'Iron Orbit Contender', description: 'Reach 1250 Ranked MMR.', rewardCredits: 1200 },
  { id: 'ach_survivor_veteran', title: 'Unbroken Hull', description: 'Win a match with zero deaths.', rewardCredits: 1000 },
  { id: 'ach_armada', title: 'Fleet Collector', description: 'Unlock 6 or more Juggernaut spaceship classes.', rewardCredits: 1500 },
];

export interface JuggernautControlPrefs {
  sensitivity: number; // 0.3..2.5
  invertPitch: boolean;
  mobileButtonScale: number; // 0.7..1.4
  mobileHudOpacity: number; // 0.4..1.0
  cinemaModeDefault: boolean;
  sfxVolume: number; // 0..1
  engineHumVolume: number; // 0..1
  muted: boolean;
  bindings: {
    firePrimary: string;
    fireSecondary: string;
    special: string;
    signature: string;
    transform: string;
    barrelRollLeft: string;
    barrelRollRight: string;
    evade: string;
    brake: string;
    boost: string;
    countermeasure: string;
    emergencyPower: string;
  };
}

export const DEFAULT_CONTROL_PREFS: JuggernautControlPrefs = {
  sensitivity: 1.0,
  invertPitch: false,
  mobileButtonScale: 1.0,
  mobileHudOpacity: 0.88,
  cinemaModeDefault: false,
  sfxVolume: 0.75,
  engineHumVolume: 0.45,
  muted: false,
  bindings: {
    firePrimary: 'Space',
    fireSecondary: 'KeyF',
    special: 'KeyE',
    signature: 'KeyQ',
    transform: 'KeyT',
    barrelRollLeft: 'KeyZ',
    barrelRollRight: 'KeyC',
    evade: 'KeyV',
    brake: 'KeyX',
    boost: 'ShiftLeft',
    countermeasure: 'KeyR',
    emergencyPower: 'KeyB',
  },
};

export interface JuggernautProfileState {
  version: number;
  level: number;
  xp: number;
  credits: number;
  elo: number;
  peakElo: number;
  rankedWins: number;
  rankedLosses: number;
  totalMatches: number;
  totalWins: number;
  totalKills: number;
  totalComponentHits: number;
  totalTransformations: number;
  preferredClassId: SpaceshipClassId;
  preferredVariantId: JuggernautVariantId;
  preferredArenaId: JuggernautArenaId;
  preferredDifficulty: JuggernautAIDifficulty;
  unlockedClassIds: SpaceshipClassId[];
  unlockedCosmeticIds: string[];
  equippedCosmeticByClass: Partial<Record<SpaceshipClassId, string>>;
  masteryByClass: Partial<Record<SpaceshipClassId, ClassMasteryEntry>>;
  unlockedAchievementIds: string[];
  matchHistory: JuggernautMatchHistoryEntry[];
  processedMatchIds: string[];
  savedReplays: JuggernautReplayData[];
  controls: JuggernautControlPrefs;
}

const STORAGE_KEY = 'vr_juggernaut_profile_v2';

export function createDefaultJuggernautProfile(): JuggernautProfileState {
  return {
    version: 2,
    level: 1,
    xp: 0,
    credits: 3500,
    elo: 1200,
    peakElo: 1200,
    rankedWins: 0,
    rankedLosses: 0,
    totalMatches: 0,
    totalWins: 0,
    totalKills: 0,
    totalComponentHits: 0,
    totalTransformations: 0,
    preferredClassId: 'HEAVY_ASSAULT',
    preferredVariantId: 'APEX_PREDATOR',
    preferredArenaId: 'ORBITAL_WARZONE',
    preferredDifficulty: 'NORMAL',
    unlockedClassIds: [
      'HEAVY_ASSAULT',
      'DEFENSIVE_FORTRESS',
      'HIGH_SPEED_INTERCEPTOR',
      'LONG_RANGE_DESTROYER',
    ],
    unlockedCosmeticIds: ['cosmetic_cobalt_vanguard', 'cosmetic_crimson_sovereign'],
    equippedCosmeticByClass: {},
    masteryByClass: {},
    unlockedAchievementIds: [],
    matchHistory: [],
    processedMatchIds: [],
    savedReplays: [],
    controls: { ...DEFAULT_CONTROL_PREFS, bindings: { ...DEFAULT_CONTROL_PREFS.bindings } },
  };
}

export function loadJuggernautProfile(): JuggernautProfileState {
  try {
    if (typeof localStorage === 'undefined') return createDefaultJuggernautProfile();
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultJuggernautProfile();
    const parsed = JSON.parse(raw);
    const def = createDefaultJuggernautProfile();
    return {
      ...def,
      ...parsed,
      controls: {
        ...def.controls,
        ...(parsed.controls || {}),
        bindings: { ...def.controls.bindings, ...(parsed.controls?.bindings || {}) },
      },
    };
  } catch {
    return createDefaultJuggernautProfile();
  }
}

export function saveJuggernautProfile(profile: JuggernautProfileState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore quota errors
  }
}

/**
 * Pure Elo / MMR update (standard K=32 chess/competitive rating formula).
 */
export function calculateEloDelta(playerElo: number, opponentElo: number, victory: boolean, kFactor = 32): number {
  const expected = 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
  const actual = victory ? 1 : 0;
  return Math.round(kFactor * (actual - expected));
}

export function getXpForLevel(level: number): number {
  return Math.round(600 * Math.pow(1.25, Math.max(0, level - 1)));
}

export interface MatchCompletionInput {
  matchId: string;
  variantId: JuggernautVariantId;
  arenaId: JuggernautArenaId;
  shipClassId: SpaceshipClassId;
  difficulty: JuggernautAIDifficulty;
  ranked: boolean;
  victory: boolean;
  reason: string;
  durationSec: number;
  kills: number;
  deaths: number;
  damageDealt: number;
  damageTaken: number;
  componentHits: number;
  transformationsUsed: number;
  accuracyPercent: number;
  opponentAverageElo?: number;
}

export interface MatchRewardResult {
  applied: boolean;
  duplicateBlocked: boolean;
  xpEarned: number;
  creditsEarned: number;
  eloDelta: number;
  newElo: number;
  newLevel: number;
  newlyUnlockedAchievements: JuggernautAchievementDef[];
}

export function applyMatchCompletion(
  profile: JuggernautProfileState,
  input: MatchCompletionInput
): MatchRewardResult {
  // Duplicate-reward protection
  if (profile.processedMatchIds.includes(input.matchId)) {
    return {
      applied: false,
      duplicateBlocked: true,
      xpEarned: 0,
      creditsEarned: 0,
      eloDelta: 0,
      newElo: profile.elo,
      newLevel: profile.level,
      newlyUnlockedAchievements: [],
    };
  }

  profile.processedMatchIds.push(input.matchId);
  if (profile.processedMatchIds.length > 200) {
    profile.processedMatchIds = profile.processedMatchIds.slice(-200);
  }

  const diffMult =
    input.difficulty === 'INSANE'
      ? 1.5
      : input.difficulty === 'EXTREME'
      ? 1.35
      : input.difficulty === 'ADAPTIVE'
      ? 1.3
      : input.difficulty === 'HARD'
      ? 1.2
      : input.difficulty === 'EASY'
      ? 0.85
      : 1.0;

  const xpEarned = Math.round(
    (120 + (input.victory ? 200 : 60) + input.kills * 75 + input.damageDealt * 0.14 + input.componentHits * 15) *
      diffMult
  );
  const creditsEarned = Math.round(
    (180 + (input.victory ? 320 : 80) + input.kills * 90 + input.damageDealt * 0.12) * diffMult
  );

  const oppElo = input.opponentAverageElo ?? 1200;
  const eloDelta = input.ranked ? calculateEloDelta(profile.elo, oppElo, input.victory) : 0;
  profile.elo = Math.max(400, profile.elo + eloDelta);
  profile.peakElo = Math.max(profile.peakElo, profile.elo);
  if (input.ranked) {
    if (input.victory) profile.rankedWins += 1;
    else profile.rankedLosses += 1;
  }

  profile.totalMatches += 1;
  if (input.victory) profile.totalWins += 1;
  profile.totalKills += input.kills;
  profile.totalComponentHits += input.componentHits;
  profile.totalTransformations += input.transformationsUsed;
  profile.xp += xpEarned;
  profile.credits += creditsEarned;

  while (profile.xp >= getXpForLevel(profile.level)) {
    profile.xp -= getXpForLevel(profile.level);
    profile.level += 1;
  }

  const existingMastery = profile.masteryByClass[input.shipClassId] || {
    xp: 0,
    level: 1,
    matches: 0,
    wins: 0,
    kills: 0,
    damageDealt: 0,
    upgradeLevel: 0,
  };
  existingMastery.xp += xpEarned;
  existingMastery.matches += 1;
  if (input.victory) existingMastery.wins += 1;
  existingMastery.kills += input.kills;
  existingMastery.damageDealt += input.damageDealt;
  existingMastery.level = Math.max(1, Math.floor(1 + existingMastery.xp / 500));
  profile.masteryByClass[input.shipClassId] = existingMastery;

  const entry: JuggernautMatchHistoryEntry = {
    matchId: input.matchId,
    timestamp: Date.now(),
    variantId: input.variantId,
    arenaId: input.arenaId,
    shipClassId: input.shipClassId,
    difficulty: input.difficulty,
    ranked: input.ranked,
    victory: input.victory,
    reason: input.reason,
    durationSec: input.durationSec,
    kills: input.kills,
    deaths: input.deaths,
    damageDealt: Math.round(input.damageDealt),
    damageTaken: Math.round(input.damageTaken),
    componentHits: input.componentHits,
    transformationsUsed: input.transformationsUsed,
    accuracyPercent: Math.round(input.accuracyPercent),
    xpEarned,
    creditsEarned,
    eloDelta,
    newElo: profile.elo,
  };
  profile.matchHistory.unshift(entry);
  if (profile.matchHistory.length > 50) profile.matchHistory = profile.matchHistory.slice(0, 50);

  // Check achievements
  const newlyUnlockedAchievements: JuggernautAchievementDef[] = [];
  const tryUnlock = (id: string, cond: boolean) => {
    if (!cond || profile.unlockedAchievementIds.includes(id)) return;
    const def = JUGGERNAUT_ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    profile.unlockedAchievementIds.push(id);
    profile.credits += def.rewardCredits;
    newlyUnlockedAchievements.push(def);
  };

  tryUnlock('ach_first_blood', profile.totalWins >= 1);
  tryUnlock('ach_apex_breaker', input.kills >= 3);
  tryUnlock('ach_shift_master', profile.totalTransformations >= 5);
  tryUnlock('ach_surgeon', profile.totalComponentHits >= 10);
  tryUnlock('ach_ranked_ascend', profile.elo >= 1250);
  tryUnlock('ach_survivor_veteran', input.victory && input.deaths === 0);
  tryUnlock('ach_armada', profile.unlockedClassIds.length >= 6);

  saveJuggernautProfile(profile);

  return {
    applied: true,
    duplicateBlocked: false,
    xpEarned,
    creditsEarned,
    eloDelta,
    newElo: profile.elo,
    newLevel: profile.level,
    newlyUnlockedAchievements,
  };
}

export function unlockShipClass(
  profile: JuggernautProfileState,
  classId: SpaceshipClassId
): { ok: boolean; reason?: string } {
  if (profile.unlockedClassIds.includes(classId)) return { ok: true };
  const def = SPACESHIP_CLASSES[classId];
  if (!def) return { ok: false, reason: 'Unknown ship class' };
  if (profile.level < def.unlockLevelRequired) {
    return { ok: false, reason: `Requires pilot level ${def.unlockLevelRequired}` };
  }
  if (profile.credits < def.unlockCostCredits) {
    return { ok: false, reason: `Needs ${def.unlockCostCredits} CR` };
  }
  profile.credits -= def.unlockCostCredits;
  profile.unlockedClassIds.push(classId);
  saveJuggernautProfile(profile);
  return { ok: true };
}

export function upgradeShipClass(
  profile: JuggernautProfileState,
  classId: SpaceshipClassId
): { ok: boolean; newLevel?: number; reason?: string } {
  const def = SPACESHIP_CLASSES[classId];
  if (!def) return { ok: false, reason: 'Unknown ship class' };
  const mastery = profile.masteryByClass[classId] || {
    xp: 0,
    level: 1,
    matches: 0,
    wins: 0,
    kills: 0,
    damageDealt: 0,
    upgradeLevel: 0,
  };
  if (mastery.upgradeLevel >= def.upgradeTiers.maxLevel) {
    return { ok: false, reason: 'Already at max tier' };
  }
  const cost = def.upgradeTiers.costPerLevelCredits * (mastery.upgradeLevel + 1);
  if (profile.credits < cost) {
    return { ok: false, reason: `Needs ${cost} CR` };
  }
  profile.credits -= cost;
  mastery.upgradeLevel += 1;
  profile.masteryByClass[classId] = mastery;
  saveJuggernautProfile(profile);
  return { ok: true, newLevel: mastery.upgradeLevel };
}

export function saveReplay(profile: JuggernautProfileState, replay: JuggernautReplayData): void {
  profile.savedReplays.unshift(replay);
  if (profile.savedReplays.length > 6) {
    profile.savedReplays = profile.savedReplays.slice(0, 6);
  }
  saveJuggernautProfile(profile);
}

export async function syncProfileToCloud(
  pilotId: string,
  profile: JuggernautProfileState,
  baseUrl = ''
): Promise<{ ok: boolean; updatedAt?: number }> {
  if (!pilotId || typeof fetch === 'undefined') return { ok: false };
  try {
    const compact = { ...profile, savedReplays: [] }; // Keep replays local to avoid bloating DB
    const res = await fetch(`${baseUrl}/api/juggernaut/profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pilotId, profile: compact }),
    });
    if (!res.ok) return { ok: false };
    const data = await res.json();
    return { ok: Boolean(data.ok), updatedAt: data.updatedAt };
  } catch {
    return { ok: false };
  }
}

export async function loadProfileFromCloud(
  pilotId: string,
  baseUrl = ''
): Promise<JuggernautProfileState | null> {
  if (!pilotId || typeof fetch === 'undefined') return null;
  try {
    const res = await fetch(`${baseUrl}/api/juggernaut/profile/${encodeURIComponent(pilotId)}`);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.profile) return null;
    const def = createDefaultJuggernautProfile();
    return {
      ...def,
      ...data.profile,
      controls: {
        ...def.controls,
        ...(data.profile.controls || {}),
        bindings: { ...def.controls.bindings, ...(data.profile.controls?.bindings || {}) },
      },
    };
  } catch {
    return null;
  }
}

export async function submitMatchResultToCloud(
  payload: {
    matchId: string;
    pilotId: string;
    pilotName: string;
    variantId: JuggernautVariantId;
    arenaId: JuggernautArenaId;
    shipClassId: SpaceshipClassId;
    ranked: boolean;
    victory: boolean;
    kills: number;
    deaths: number;
    damageDealt: number;
    durationSec: number;
  },
  baseUrl = ''
): Promise<{ ok: boolean; duplicateBlocked?: boolean; newElo?: number; eloDelta?: number }> {
  if (!payload.pilotId || typeof fetch === 'undefined') return { ok: false };
  try {
    const res = await fetch(`${baseUrl}/api/juggernaut/match-result`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return { ok: false };
    return await res.json();
  } catch {
    return { ok: false };
  }
}
