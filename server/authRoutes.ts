import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { getDb, withTransaction } from './db';
import {
  buildClearSessionCookieHeader,
  buildSessionSetCookieHeader,
  digestAuthKey256,
  generate256CryptoDigits,
  generateSessionToken,
  hashSecretScrypt,
  hashSessionToken,
  isValid256CryptoKey,
  maskAuthKey256,
  parseCookies,
  SESSION_COOKIE_NAME,
  verifySecretScrypt,
} from './cryptoAuth';

export const CURRENT_POLICY_VERSION = '2026.12';
export const CURRENT_POLICY_EFFECTIVE_DATE = 'December 2026';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export type ProfileVisibility = 'PUBLIC' | 'FRIENDS' | 'PRIVATE';

export interface NotificationPrefs {
  achievements: boolean;
  friendRequests: boolean;
  raceInvites: boolean;
  matchSummaries: boolean;
}

interface UserRow {
  id: string;
  player_uid: string | null;
  email: string | null;
  username: string;
  username_lower: string;
  password_hash: string | null;
  auth_key_digest: string;
  auth_key_hash: string;
  auth_key_prefix: string;
  auth_key_suffix: string;
  auth_key_length: number;
  is_guest: number;
  session_version: number;
  policy_version: string | null;
  policy_accepted_at: number | null;
  avatar_url: string;
  bio: string;
  visibility: string;
  show_online_status: number;
  last_active_at: number;
  notification_prefs_json: string;
  created_at: number;
  updated_at: number;
}

interface SessionRow {
  id: string;
  user_id: string;
  token_hash: string;
  token_preview: string;
  session_version: number;
  created_at: number;
  expires_at: number;
  revoked_at: number | null;
}

interface ProfileRow {
  user_id: string;
  profile_json: string;
  garage_json: string;
  settings_json: string;
  progress_json: string;
  updated_at: number;
}

interface FriendshipRow {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  created_at: number;
  updated_at: number;
}

export interface UserProfilePayload {
  progression: any;
  garage: any;
  settings: {
    cameraMode: string;
    cameraShakeEnabled: boolean;
    graphicsQuality: string;
    sfxVolume: number;
    musicVolume: number;
    isMuted: boolean;
    collisionConfig?: any;
  };
  progress: {
    championshipState?: any;
    unlockedFrontiers?: string[];
    customTracks?: any[];
    storyProgress?: any;
  };
}

// Sliding-window rate limiter for auth endpoints
const rateBuckets = new Map<string, number[]>();
function rateLimitAuth(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.path}:${req.ip || 'unknown'}`;
    const now = Date.now();
    const history = (rateBuckets.get(key) || []).filter(ts => now - ts < windowMs);
    if (history.length >= maxRequests) {
      res.status(429).json({
        error: 'Too many authentication attempts. Please wait a moment before trying again.',
      });
      return;
    }
    history.push(now);
    rateBuckets.set(key, history);
    if (rateBuckets.size > 2000) {
      for (const [k, list] of rateBuckets.entries()) {
        if (list.every(ts => now - ts >= windowMs)) rateBuckets.delete(k);
      }
    }
    next();
  };
}

function isRequestHttps(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.get('x-forwarded-proto');
  return typeof proto === 'string' && proto.split(',')[0].trim().toLowerCase() === 'https';
}

function checkCsrfSafe(req: Request, res: Response, next: NextFunction) {
  const origin = req.get('origin');
  const xRequestedWith = req.get('x-requested-with');
  if (xRequestedWith === 'VoidRiderClient') {
    next();
    return;
  }
  if (!origin) {
    // Allow non-browser / direct API requests when Origin is absent (e.g. Bearer header or automated test client)
    next();
    return;
  }
  const forwardedHost = req.get('x-forwarded-host') || req.get('host') || '';
  try {
    const parsedOrigin = new URL(origin);
    const allowedHosts = forwardedHost
      .split(',')
      .map(h => h.trim().toLowerCase())
      .filter(Boolean);
    if (allowedHosts.includes(parsedOrigin.host.toLowerCase())) {
      next();
      return;
    }
  } catch {
    // malformed origin
  }
  res.status(403).json({ error: 'Cross-origin request verification failed.' });
}

function createInitialProfileData(username: string): UserProfilePayload {
  const safeName = username.trim().slice(0, 24) || 'Pilot';
  const now = Date.now();

  const progression = {
    playerName: safeName,
    credits: 2400,
    level: 1,
    xp: 0,
    selectedShipId: 'vortex_nemesis',
    primaryColor: '#00f0ff',
    secondaryColor: '#d000ff',
    decal: 'none',
    thrusterColor: 'solar_gold',
    cockpitSkin: 'cyber_stealth',
    beamCustomization: {
      type: 'PLASMA',
      coreShape: 'STANDARD',
      coreColor: '#ffffff',
      outerColor: '#00f0ff',
      particleColor: '#38bdf8',
      impactPreset: 'PLASMA_EXPLOSION',
      soundPreset: 'HIGH_ENERGY_PULSE',
      trailLength: 1.0,
      trailWidth: 1.0,
      particleDensity: 1.0,
      energyStreaks: true,
      outerGlow: 1.2,
      coreBrightness: 1.4,
      pulseSpeed: 1.0,
      noiseMovement: true,
      shockwaveEnabled: true,
    },
    beamUpgrades: {
      power: 0,
      range: 0,
      energyCapacity: 0,
      rechargeRate: 0,
      fireRate: 0,
      cooling: 0,
      impactForce: 0,
      targeting: 0,
    },
    upgrades: {
      engine: 0,
      handling: 0,
      boost: 0,
      chassis: 0,
    },
    unlockedShipIds: ['apex_phantom', 'vortex_nemesis'],
    dailyMissions: [
      {
        id: 'dm_1',
        title: 'ORBITAL PATROL',
        description: 'Complete 3 championship race laps on any cosmic sector.',
        rewardCredits: 350,
        progress: 0,
        target: 3,
        claimed: false,
      },
      {
        id: 'dm_2',
        title: 'SONIC DRIFT MASTER',
        description: 'Maintain high-speed lateral slipstream drift for 25 seconds.',
        rewardCredits: 500,
        progress: 0,
        target: 25,
        claimed: false,
      },
      {
        id: 'dm_3',
        title: 'ASTEROID HARVEST',
        description: 'Demolish 8 kinetic asteroids using front-mounted energy beam.',
        rewardCredits: 650,
        progress: 0,
        target: 8,
        claimed: false,
      },
    ],
    achievements: [
      {
        id: 'ach_first_win',
        title: 'PODIUM CHAMPION',
        description: 'Claim 1st place in a Grand Prix or Solo AI circuit battle.',
        rewardCredits: 800,
        progress: 0,
        target: 1,
        unlocked: false,
      },
      {
        id: 'ach_warp_velocity',
        title: 'HYPER-WARP CRACK',
        description: 'Break 320 KM/H top velocity using nitro boost.',
        rewardCredits: 1000,
        progress: 0,
        target: 1,
        unlocked: false,
      },
      {
        id: 'ach_asteroid_destroyer',
        title: 'ASTEROID ANNIHILATOR',
        description: 'Demolish 20 asteroids with your front-mounted destruction beam.',
        rewardCredits: 1200,
        progress: 0,
        target: 20,
        unlocked: false,
      },
      {
        id: 'ach_combo_supernova',
        title: 'COMBO SUPERNOVA',
        description: 'Trigger a 4x or higher Asteroid Shatter combo chain.',
        rewardCredits: 1500,
        progress: 0,
        target: 1,
        unlocked: false,
      },
      {
        id: 'ach_fleet_admiral',
        title: 'FLEET EXPANSION',
        description: 'Unlock and tune 3 distinctive cosmic racing vessels.',
        rewardCredits: 1500,
        progress: 1,
        target: 3,
        unlocked: false,
      },
    ],
    leaderboards: [],
    stats: {
      racesCompleted: 0,
      racesWon: 0,
      matchesLost: 0,
      playTimeSeconds: 0,
      highestScore: 0,
      bestRaceTimeMs: 0,
      topSpeedReached: 0,
      totalDriftSeconds: 0,
      asteroidsAvoided: 0,
      asteroidsDestroyed: 0,
      beamShotsFired: 0,
      maxAsteroidCombo: 0,
      eliminations: 0,
      damageDealt: 0,
      convoysSaved: 0,
      juggernautsDefeated: 0,
    },
    modeStats: {},
    matchHistory: [],
  };

  const garage = {
    version: 3,
    credits: 3500,
    creditHistory: [
      {
        id: `tx_${now}_init`,
        amount: 3500,
        description: 'PILOT COMMISSION & RACE STIPEND',
        timestamp: now,
        balanceAfter: 3500,
      },
    ],
    ownedShipIds: ['VR-0001', 'VR-0002', 'VR-0003'],
    equippedShipId: 'VR-0002',
    favoriteShipIds: ['VR-0001', 'VR-0002'],
    shipCustomizations: {},
    upgrades: {
      engine: 0,
      handling: 0,
      boost: 0,
      chassis: 0,
      shieldDuration: 0,
      magnetRange: 0,
      hyperBoostSpeed: 0,
      power: 0,
      armorLevel: 0,
      shieldLevel: 0,
      energyLevel: 0,
      rechargeLevel: 0,
      driftLevel: 0,
      coolingLevel: 0,
    },
    beamCustomization: progression.beamCustomization,
    beamUpgrades: progression.beamUpgrades,
    pilotName: safeName,
    pilotLevel: 1,
  };

  const settings = {
    cameraMode: 'CHASE_NEAR',
    cameraShakeEnabled: true,
    graphicsQuality: 'HIGH',
    sfxVolume: 0.7,
    musicVolume: 0.5,
    isMuted: false,
  };

  const progress = {
    unlockedFrontiers: ['SINGULARITY_RUN', 'NEON_CIRCUIT'],
    customTracks: [],
    storyProgress: { chapter: 1, completedIds: [] },
  };

  return { progression, garage, settings, progress };
}

const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  achievements: true,
  friendRequests: true,
  raceInvites: true,
  matchSummaries: true,
};

const ALLOWED_AVATAR_PRESETS = new Set([
  'preset:vanguard',
  'preset:nova',
  'preset:apex',
  'preset:specter',
  'preset:solaris',
  'preset:quantum',
]);

function parseNotificationPrefs(raw: string | null | undefined): NotificationPrefs {
  if (!raw) return { ...DEFAULT_NOTIFICATION_PREFS };
  try {
    const parsed = JSON.parse(raw);
    return {
      achievements: typeof parsed?.achievements === 'boolean' ? parsed.achievements : true,
      friendRequests: typeof parsed?.friendRequests === 'boolean' ? parsed.friendRequests : true,
      raceInvites: typeof parsed?.raceInvites === 'boolean' ? parsed.raceInvites : true,
      matchSummaries: typeof parsed?.matchSummaries === 'boolean' ? parsed.matchSummaries : true,
    };
  } catch {
    return { ...DEFAULT_NOTIFICATION_PREFS };
  }
}

function validateAvatarUrl(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed) return 'preset:vanguard';
  if (ALLOWED_AVATAR_PRESETS.has(trimmed)) return trimmed;
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]{16,180000}$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

function generateUniquePlayerUid(db: ReturnType<typeof getDb>): string {
  for (let i = 0; i < 10; i++) {
    const hex = crypto.randomBytes(4).toString('hex').toUpperCase();
    const uid = `VRP-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
    const exists = db.prepare(`SELECT id FROM users WHERE player_uid = ? LIMIT 1`).get(uid);
    if (!exists) return uid;
  }
  const fallback = crypto.randomUUID().replace(/-/g, '').toUpperCase().slice(0, 8);
  return `VRP-${fallback.slice(0, 4)}-${fallback.slice(4, 8)}`;
}

function isUserOnline(user: UserRow, now = Date.now()): boolean {
  if (user.show_online_status !== 1) return false;
  return now - (user.last_active_at || 0) < 120_000;
}

function serializeUserPublic(user: UserRow, session: SessionRow, isHttps: boolean) {
  const now = Date.now();
  const compact = user.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-8).padStart(8, '0');
  const playerUid = user.player_uid || `VRP-${compact.slice(0, 4)}-${compact.slice(4, 8)}`;
  return {
    id: user.id,
    playerUid,
    email: user.email,
    username: user.username,
    isGuest: user.is_guest === 1,
    isVerified: user.is_guest !== 1,
    avatarUrl: user.avatar_url || 'preset:vanguard',
    bio: user.bio || '',
    visibility: (['PUBLIC', 'FRIENDS', 'PRIVATE'].includes(user.visibility)
      ? user.visibility
      : 'PUBLIC') as ProfileVisibility,
    showOnlineStatus: user.show_online_status === 1,
    isOnline: user.show_online_status === 1 ? now - (user.last_active_at || now) < 120_000 : false,
    lastActiveAt: user.last_active_at || user.updated_at,
    notificationPrefs: parseNotificationPrefs(user.notification_prefs_json),
    sessionVersion: user.session_version,
    policyVersion: user.policy_version,
    policyAcceptedAt: user.policy_accepted_at,
    needsPolicyRenewal: user.policy_version !== CURRENT_POLICY_VERSION,
    authKeyPreview: maskAuthKey256(user.auth_key_prefix, user.auth_key_suffix, user.auth_key_length),
    authKeyLength: user.auth_key_length,
    sessionPreview: session.token_preview,
    cookieProtection: isHttps ? 'HttpOnly · Secure · SameSite=None' : 'HttpOnly · SameSite=Lax',
    keyspaceEntropy: '256-Digit CSPRNG (~850-bit) + 256-bit Session',
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
}

function extractSessionToken(req: Request): string | null {
  const authHeader = req.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE_NAME]) {
    return cookies[SESSION_COOKIE_NAME];
  }
  return null;
}

interface AuthenticatedContext {
  user: UserRow;
  session: SessionRow;
}

function resolveAuthenticatedSession(req: Request): AuthenticatedContext | null {
  const rawToken = extractSessionToken(req);
  if (!rawToken) return null;

  const db = getDb();
  const tokenHash = hashSessionToken(rawToken);
  const session = db
    .prepare(
      `SELECT id, user_id, token_hash, token_preview, session_version, created_at, expires_at, revoked_at
       FROM sessions WHERE token_hash = ? LIMIT 1`
    )
    .get(tokenHash) as unknown as SessionRow | undefined;

  if (!session) return null;
  const now = Date.now();
  if (session.revoked_at !== null || session.expires_at <= now) {
    return null;
  }

  const user = db
    .prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`)
    .get(session.user_id) as unknown as UserRow | undefined;

  if (!user) return null;
  if (session.session_version !== user.session_version) {
    return null;
  }

  if (now - (user.last_active_at || 0) > 15_000) {
    try {
      db.prepare(`UPDATE users SET last_active_at = ? WHERE id = ?`).run(now, user.id);
      user.last_active_at = now;
    } catch {
      // ignore non-critical heartbeat update failure
    }
  }

  return { user, session };
}

function loadUserProfilePayload(userId: string, fallbackUsername: string): UserProfilePayload {
  const db = getDb();
  const row = db
    .prepare(`SELECT * FROM player_profiles WHERE user_id = ? LIMIT 1`)
    .get(userId) as unknown as ProfileRow | undefined;

  if (!row) {
    const fresh = createInitialProfileData(fallbackUsername);
    db.prepare(
      `INSERT INTO player_profiles (user_id, profile_json, garage_json, settings_json, progress_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      userId,
      JSON.stringify(fresh.progression),
      JSON.stringify(fresh.garage),
      JSON.stringify(fresh.settings),
      JSON.stringify(fresh.progress),
      Date.now()
    );
    return fresh;
  }

  const defaults = createInitialProfileData(fallbackUsername);
  try {
    return {
      progression: { ...defaults.progression, ...JSON.parse(row.profile_json) },
      garage: { ...defaults.garage, ...JSON.parse(row.garage_json) },
      settings: { ...defaults.settings, ...JSON.parse(row.settings_json) },
      progress: { ...defaults.progress, ...JSON.parse(row.progress_json) },
    };
  } catch {
    return defaults;
  }
}

function clampInt(val: unknown, fallback = 0, min = 0, max = 999_999_999): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(num)));
}

function sanitizeModeStats(raw: unknown): Record<string, any> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, any> = {};
  const entries = Object.entries(raw as Record<string, any>).slice(0, 32);
  for (const [modeId, val] of entries) {
    if (typeof modeId !== 'string' || !val || typeof val !== 'object') continue;
    const key = modeId.slice(0, 48);
    result[key] = {
      modeId: key,
      matches: clampInt(val.matches, 0),
      wins: clampInt(val.wins, 0),
      losses: clampInt(val.losses, 0),
      highScore: clampInt(val.highScore, 0),
      bestTimeMs: typeof val.bestTimeMs === 'number' && Number.isFinite(val.bestTimeMs) && val.bestTimeMs > 0
        ? Math.floor(val.bestTimeMs)
        : null,
      playTimeSeconds: clampInt(val.playTimeSeconds, 0),
      lastPlayedAt: clampInt(val.lastPlayedAt, 0, 0, 9_999_999_999_999),
    };
  }
  return result;
}

function sanitizeMatchHistory(raw: unknown): any[] {
  if (!Array.isArray(raw)) return [];
  const allowedOutcomes = new Set(['WIN', 'LOSS', 'COMPLETED']);
  return raw
    .filter((entry) => entry && typeof entry === 'object')
    .slice(0, 60)
    .map((entry: any) => ({
      id: typeof entry.id === 'string' ? entry.id.slice(0, 64) : `m_${Date.now()}`,
      mode: typeof entry.mode === 'string' ? entry.mode.slice(0, 48) : 'NEON_CIRCUIT',
      modeLabel: typeof entry.modeLabel === 'string' ? entry.modeLabel.slice(0, 64) : 'Neon Circuit',
      trackId: typeof entry.trackId === 'string' ? entry.trackId.slice(0, 48) : 'circuit_alpha',
      shipId: typeof entry.shipId === 'string' ? entry.shipId.slice(0, 48) : 'vortex_nemesis',
      outcome: allowedOutcomes.has(entry.outcome) ? entry.outcome : 'COMPLETED',
      rank: clampInt(entry.rank, 1, 1, 64),
      totalRacers: clampInt(entry.totalRacers, 1, 1, 64),
      score: clampInt(entry.score, 0),
      durationMs: clampInt(entry.durationMs, 0),
      creditsEarned: clampInt(entry.creditsEarned, 0),
      xpEarned: clampInt(entry.xpEarned, 0),
      timestamp: clampInt(entry.timestamp, Date.now(), 0, 9_999_999_999_999),
    }));
}

function sanitizeIncomingProfilePayload(
  incoming: any,
  existing: UserProfilePayload,
  authenticatedUsername: string
): UserProfilePayload {
  const incProg = incoming?.progression && typeof incoming.progression === 'object' ? incoming.progression : null;
  const incStats = incProg?.stats && typeof incProg.stats === 'object' ? incProg.stats : {};
  const exStats = existing.progression?.stats || {};

  const safeProg = incProg
    ? {
        ...existing.progression,
        ...incProg,
        playerName:
          typeof incProg.playerName === 'string' && incProg.playerName.trim().length > 0
            ? incProg.playerName.trim().slice(0, 24)
            : authenticatedUsername,
        credits: clampInt(incProg.credits ?? existing.progression.credits, existing.progression.credits),
        level: clampInt(incProg.level ?? existing.progression.level, 1, 1, 999),
        xp: clampInt(incProg.xp ?? existing.progression.xp, 0),
        unlockedShipIds: Array.isArray(incProg.unlockedShipIds)
          ? incProg.unlockedShipIds.filter((x: unknown) => typeof x === 'string').slice(0, 1200)
          : existing.progression.unlockedShipIds,
        stats: {
          ...exStats,
          racesCompleted: clampInt(incStats.racesCompleted ?? exStats.racesCompleted, 0),
          racesWon: clampInt(incStats.racesWon ?? exStats.racesWon, 0),
          matchesLost: clampInt(incStats.matchesLost ?? exStats.matchesLost, 0),
          playTimeSeconds: clampInt(incStats.playTimeSeconds ?? exStats.playTimeSeconds, 0),
          highestScore: clampInt(incStats.highestScore ?? exStats.highestScore, 0),
          bestRaceTimeMs: clampInt(incStats.bestRaceTimeMs ?? exStats.bestRaceTimeMs, 0),
          topSpeedReached: clampInt(incStats.topSpeedReached ?? exStats.topSpeedReached, 0),
          totalDriftSeconds: clampInt(incStats.totalDriftSeconds ?? exStats.totalDriftSeconds, 0),
          asteroidsAvoided: clampInt(incStats.asteroidsAvoided ?? exStats.asteroidsAvoided, 0),
          asteroidsDestroyed: clampInt(incStats.asteroidsDestroyed ?? exStats.asteroidsDestroyed, 0),
          beamShotsFired: clampInt(incStats.beamShotsFired ?? exStats.beamShotsFired, 0),
          maxAsteroidCombo: clampInt(incStats.maxAsteroidCombo ?? exStats.maxAsteroidCombo, 0),
          eliminations: clampInt(incStats.eliminations ?? exStats.eliminations, 0),
          damageDealt: clampInt(incStats.damageDealt ?? exStats.damageDealt, 0),
          convoysSaved: clampInt(incStats.convoysSaved ?? exStats.convoysSaved, 0),
          juggernautsDefeated: clampInt(incStats.juggernautsDefeated ?? exStats.juggernautsDefeated, 0),
        },
        modeStats: incProg.modeStats !== undefined
          ? sanitizeModeStats(incProg.modeStats)
          : (existing.progression.modeStats || {}),
        matchHistory: incProg.matchHistory !== undefined
          ? sanitizeMatchHistory(incProg.matchHistory)
          : (existing.progression.matchHistory || []),
      }
    : existing.progression;

  const safeGarage =
    incoming?.garage && typeof incoming.garage === 'object'
      ? {
          ...existing.garage,
          ...incoming.garage,
          credits: Math.max(
            0,
            Math.min(999_999_999, Math.floor(Number(incoming.garage.credits ?? existing.garage.credits) || 0))
          ),
          pilotLevel: Math.max(
            1,
            Math.min(999, Math.floor(Number(incoming.garage.pilotLevel ?? existing.garage.pilotLevel) || 1))
          ),
          ownedShipIds: Array.isArray(incoming.garage.ownedShipIds)
            ? incoming.garage.ownedShipIds.filter((x: unknown) => typeof x === 'string').slice(0, 1200)
            : existing.garage.ownedShipIds,
        }
      : existing.garage;

  const allowedCameras = new Set(['CHASE_NEAR', 'CHASE_FAR', 'COCKPIT', 'WHOLE_BLACK_HOLE']);
  const allowedQualities = new Set(['LOW', 'MEDIUM', 'HIGH', 'ULTRA']);
  const incSet = incoming?.settings && typeof incoming.settings === 'object' ? incoming.settings : {};
  const rawSfx = Number(incSet.sfxVolume);
  const rawMusic = Number(incSet.musicVolume);
  const safeSettings = {
    cameraMode: allowedCameras.has(incSet.cameraMode) ? incSet.cameraMode : existing.settings.cameraMode,
    cameraShakeEnabled:
      typeof incSet.cameraShakeEnabled === 'boolean'
        ? incSet.cameraShakeEnabled
        : existing.settings.cameraShakeEnabled,
    graphicsQuality: allowedQualities.has(incSet.graphicsQuality)
      ? incSet.graphicsQuality
      : existing.settings.graphicsQuality,
    sfxVolume: Math.max(0, Math.min(1, Number.isFinite(rawSfx) ? rawSfx : existing.settings.sfxVolume)),
    musicVolume: Math.max(0, Math.min(1, Number.isFinite(rawMusic) ? rawMusic : existing.settings.musicVolume)),
    isMuted: typeof incSet.isMuted === 'boolean' ? incSet.isMuted : existing.settings.isMuted,
    collisionConfig:
      incSet.collisionConfig && typeof incSet.collisionConfig === 'object'
        ? incSet.collisionConfig
        : existing.settings.collisionConfig,
  };

  const safeProgress =
    incoming?.progress && typeof incoming.progress === 'object'
      ? { ...existing.progress, ...incoming.progress }
      : existing.progress;

  return {
    progression: safeProg,
    garage: safeGarage,
    settings: safeSettings,
    progress: safeProgress,
  };
}

function validateEmail(email: unknown): string | null {
  if (typeof email !== 'string') return null;
  const trimmed = email.trim().toLowerCase();
  if (trimmed.length < 5 || trimmed.length > 160) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return null;
  return trimmed;
}

function validateUsername(username: unknown): string | null {
  if (typeof username !== 'string') return null;
  const trimmed = username.trim();
  if (trimmed.length < 3 || trimmed.length > 24) return null;
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) return null;
  return trimmed;
}

function validatePassword(password: unknown): string | null {
  if (typeof password !== 'string') return null;
  if (password.length < 8 || password.length > 128) return null;
  return password;
}

function createSessionForUser(user: UserRow, userAgent: string | undefined) {
  const db = getDb();
  const tok = generateSessionToken();
  const now = Date.now();
  const sessionId = `ses_${crypto.randomUUID()}`;
  const expiresAt = now + SESSION_TTL_SECONDS * 1000;

  db.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, token_preview, session_version, created_at, expires_at, revoked_at, user_agent)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)`
  ).run(
    sessionId,
    user.id,
    tok.hash,
    tok.preview,
    user.session_version,
    now,
    expiresAt,
    (userAgent || '').slice(0, 200)
  );

  const sessionRow: SessionRow = {
    id: sessionId,
    user_id: user.id,
    token_hash: tok.hash,
    token_preview: tok.preview,
    session_version: user.session_version,
    created_at: now,
    expires_at: expiresAt,
    revoked_at: null,
  };

  return { rawToken: tok.raw, session: sessionRow };
}

export function createAuthRouter(): express.Router {
  const router = express.Router();

  // Policy metadata endpoint
  router.get('/auth/policy', (_req: Request, res: Response) => {
    res.json({
      policyVersion: CURRENT_POLICY_VERSION,
      effectiveDate: CURRENT_POLICY_EFFECTIVE_DATE,
      title: 'VOID-RIDER 3D Privacy Policy & Terms of Service',
    });
  });

  // Current session inspection
  router.get('/auth/session', (req: Request, res: Response) => {
    const auth = resolveAuthenticatedSession(req);
    const isHttps = isRequestHttps(req);
    if (!auth) {
      res.json({
        authenticated: false,
        policyVersion: CURRENT_POLICY_VERSION,
      });
      return;
    }

    const profileData = loadUserProfilePayload(auth.user.id, auth.user.username);
    res.json({
      authenticated: true,
      policyVersion: CURRENT_POLICY_VERSION,
      user: serializeUserPublic(auth.user, auth.session, isHttps),
      profileData,
    });
  });

  // Register new permanent account + issue unique 256 cryptographic digit key
  router.post('/auth/register', rateLimitAuth(15, 60_000), checkCsrfSafe, (req: Request, res: Response) => {
    const email = validateEmail(req.body?.email);
    const username = validateUsername(req.body?.username);
    const password = validatePassword(req.body?.password);
    const acceptPolicy = req.body?.acceptPolicy === true;

    if (!acceptPolicy) {
      res.status(400).json({ error: 'You must accept the Privacy Policy & Terms of Service to register.' });
      return;
    }
    if (!email) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (!username) {
      res.status(400).json({
        error: 'Username must be 3–24 characters using letters, numbers, underscores, or hyphens.',
      });
      return;
    }
    if (!password) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const db = getDb();
    const existingEmail = db.prepare(`SELECT id FROM users WHERE email = ? LIMIT 1`).get(email);
    if (existingEmail) {
      res.status(409).json({ error: 'An account with this email address already exists.' });
      return;
    }

    const usernameLower = username.toLowerCase();
    const existingUsername = db.prepare(`SELECT id FROM users WHERE username_lower = ? LIMIT 1`).get(usernameLower);
    if (existingUsername) {
      res.status(409).json({ error: 'This pilot username is already claimed. Choose another callsign.' });
      return;
    }

    const now = Date.now();
    const userId = `usr_${crypto.randomUUID()}`;
    const playerUid = generateUniquePlayerUid(db);
    const passwordHash = hashSecretScrypt(password);
    const authKey256 = generate256CryptoDigits();
    const authKeyDigest = digestAuthKey256(authKey256);
    const authKeyHash = hashSecretScrypt(authKey256);
    const authKeyPrefix = authKey256.slice(0, 8);
    const authKeySuffix = authKey256.slice(-8);
    const initialData = createInitialProfileData(username);

    const created = withTransaction(db, () => {
      db.prepare(
        `INSERT INTO users (
          id, player_uid, email, username, username_lower, password_hash,
          auth_key_digest, auth_key_hash, auth_key_prefix, auth_key_suffix, auth_key_length,
          is_guest, session_version, policy_version, policy_accepted_at, last_active_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 256, 0, 1, ?, ?, ?, ?, ?)`
      ).run(
        userId,
        playerUid,
        email,
        username,
        usernameLower,
        passwordHash,
        authKeyDigest,
        authKeyHash,
        authKeyPrefix,
        authKeySuffix,
        CURRENT_POLICY_VERSION,
        now,
        now,
        now,
        now
      );

      db.prepare(
        `INSERT INTO player_profiles (user_id, profile_json, garage_json, settings_json, progress_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        userId,
        JSON.stringify(initialData.progression),
        JSON.stringify(initialData.garage),
        JSON.stringify(initialData.settings),
        JSON.stringify(initialData.progress),
        now
      );

      const userRow = db.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).get(userId) as unknown as UserRow;
      const ses = createSessionForUser(userRow, req.get('user-agent'));
      return { userRow, ses };
    });

    const isHttps = isRequestHttps(req);
    res.setHeader('Set-Cookie', buildSessionSetCookieHeader(created.ses.rawToken, isHttps, SESSION_TTL_SECONDS));
    res.status(201).json({
      user: serializeUserPublic(created.userRow, created.ses.session, isHttps),
      sessionToken: created.ses.rawToken,
      authKey256,
      profileData: initialData,
    });
  });

  // Login via (email/username + password) OR (exact 256 cryptographic digit key)
  router.post('/auth/login', rateLimitAuth(25, 60_000), checkCsrfSafe, (req: Request, res: Response) => {
    const db = getDb();
    const method = req.body?.method === 'CRYPTO_KEY' ? 'CRYPTO_KEY' : 'PASSWORD';
    const acceptPolicy = req.body?.acceptPolicy === true;
    const now = Date.now();
    let matchedUser: UserRow | undefined;

    if (method === 'CRYPTO_KEY') {
      const rawKey = typeof req.body?.authKey256 === 'string' ? req.body.authKey256.replace(/\s+/g, '') : '';
      if (!isValid256CryptoKey(rawKey)) {
        res.status(400).json({ error: 'Cryptographic key must contain exactly 256 numeric digits (0–9).' });
        return;
      }

      const digest = digestAuthKey256(rawKey);
      const candidate = db
        .prepare(`SELECT * FROM users WHERE auth_key_digest = ? LIMIT 1`)
        .get(digest) as unknown as UserRow | undefined;

      if (!candidate || !verifySecretScrypt(rawKey, candidate.auth_key_hash)) {
        res.status(401).json({ error: 'Invalid 256-digit cryptographic authentication key.' });
        return;
      }

      // Optional identifier consistency check if supplied
      const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase() : '';
      if (identifier) {
        if (candidate.email !== identifier && candidate.username_lower !== identifier) {
          res.status(401).json({ error: '256-digit cryptographic key does not match that account identifier.' });
          return;
        }
      }
      matchedUser = candidate;
    } else {
      const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!identifier || !password) {
        res.status(400).json({ error: 'Enter your email/username and password.' });
        return;
      }

      const candidate = db
        .prepare(`SELECT * FROM users WHERE email = ? OR username_lower = ? LIMIT 1`)
        .get(identifier, identifier) as unknown as UserRow | undefined;

      if (!candidate || candidate.is_guest === 1 || !verifySecretScrypt(password, candidate.password_hash)) {
        res.status(401).json({ error: 'Invalid account credentials.' });
        return;
      }
      matchedUser = candidate;
    }

    if (acceptPolicy && matchedUser.policy_version !== CURRENT_POLICY_VERSION) {
      db.prepare(`UPDATE users SET policy_version = ?, policy_accepted_at = ?, updated_at = ? WHERE id = ?`).run(
        CURRENT_POLICY_VERSION,
        now,
        now,
        matchedUser.id
      );
      matchedUser = db.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).get(matchedUser.id) as unknown as UserRow;
    }

    const ses = createSessionForUser(matchedUser, req.get('user-agent'));
    const profileData = loadUserProfilePayload(matchedUser.id, matchedUser.username);
    const isHttps = isRequestHttps(req);

    res.setHeader('Set-Cookie', buildSessionSetCookieHeader(ses.rawToken, isHttps, SESSION_TTL_SECONDS));
    res.json({
      user: serializeUserPublic(matchedUser, ses.session, isHttps),
      sessionToken: ses.rawToken,
      profileData,
    });
  });

  // Guest instant account with its own 256-digit key & isolated DB profile
  router.post('/auth/guest', rateLimitAuth(20, 60_000), checkCsrfSafe, (req: Request, res: Response) => {
    const acceptPolicy = req.body?.acceptPolicy === true;
    if (!acceptPolicy) {
      res.status(400).json({ error: 'Privacy Policy acceptance is required before starting a session.' });
      return;
    }

    const db = getDb();
    const now = Date.now();
    const userId = `usr_${crypto.randomUUID()}`;
    const playerUid = generateUniquePlayerUid(db);
    const hexTag = crypto.randomBytes(4).toString('hex').toUpperCase();
    const username = `GUEST_${hexTag}`;
    const usernameLower = username.toLowerCase();
    const authKey256 = generate256CryptoDigits();
    const authKeyDigest = digestAuthKey256(authKey256);
    const authKeyHash = hashSecretScrypt(authKey256);
    const authKeyPrefix = authKey256.slice(0, 8);
    const authKeySuffix = authKey256.slice(-8);
    const initialData = createInitialProfileData(username);

    const created = withTransaction(db, () => {
      db.prepare(
        `INSERT INTO users (
          id, player_uid, email, username, username_lower, password_hash,
          auth_key_digest, auth_key_hash, auth_key_prefix, auth_key_suffix, auth_key_length,
          is_guest, session_version, policy_version, policy_accepted_at, last_active_at, created_at, updated_at
        ) VALUES (?, ?, NULL, ?, ?, NULL, ?, ?, ?, ?, 256, 1, 1, ?, ?, ?, ?, ?)`
      ).run(
        userId,
        playerUid,
        username,
        usernameLower,
        authKeyDigest,
        authKeyHash,
        authKeyPrefix,
        authKeySuffix,
        CURRENT_POLICY_VERSION,
        now,
        now,
        now,
        now
      );

      db.prepare(
        `INSERT INTO player_profiles (user_id, profile_json, garage_json, settings_json, progress_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        userId,
        JSON.stringify(initialData.progression),
        JSON.stringify(initialData.garage),
        JSON.stringify(initialData.settings),
        JSON.stringify(initialData.progress),
        now
      );

      const userRow = db.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).get(userId) as unknown as UserRow;
      const ses = createSessionForUser(userRow, req.get('user-agent'));
      return { userRow, ses };
    });

    const isHttps = isRequestHttps(req);
    res.setHeader('Set-Cookie', buildSessionSetCookieHeader(created.ses.rawToken, isHttps, SESSION_TTL_SECONDS));
    res.status(201).json({
      user: serializeUserPublic(created.userRow, created.ses.session, isHttps),
      sessionToken: created.ses.rawToken,
      authKey256,
      profileData: initialData,
    });
  });

  // Upgrade an active Guest session into a Permanent Account preserving progression
  router.post('/auth/upgrade-guest', rateLimitAuth(15, 60_000), checkCsrfSafe, (req: Request, res: Response) => {
    const auth = resolveAuthenticatedSession(req);
    if (!auth) {
      res.status(401).json({ error: 'Active session required.' });
      return;
    }
    if (auth.user.is_guest !== 1) {
      res.status(400).json({ error: 'Account is already registered permanently.' });
      return;
    }

    const email = validateEmail(req.body?.email);
    const username = validateUsername(req.body?.username);
    const password = validatePassword(req.body?.password);
    if (!email || !username || !password) {
      res.status(400).json({ error: 'Valid email, username (3–24 chars), and password (8+ chars) required.' });
      return;
    }

    const db = getDb();
    const existingEmail = db.prepare(`SELECT id FROM users WHERE email = ? AND id != ? LIMIT 1`).get(email, auth.user.id);
    if (existingEmail) {
      res.status(409).json({ error: 'Email address is already registered.' });
      return;
    }
    const usernameLower = username.toLowerCase();
    const existingUsername = db
      .prepare(`SELECT id FROM users WHERE username_lower = ? AND id != ? LIMIT 1`)
      .get(usernameLower, auth.user.id);
    if (existingUsername) {
      res.status(409).json({ error: 'Username is already taken.' });
      return;
    }

    const now = Date.now();
    const passwordHash = hashSecretScrypt(password);
    db.prepare(
      `UPDATE users SET email = ?, username = ?, username_lower = ?, password_hash = ?, is_guest = 0, updated_at = ?
       WHERE id = ?`
    ).run(email, username, usernameLower, passwordHash, now, auth.user.id);

    const updatedUser = db.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).get(auth.user.id) as unknown as UserRow;
    const profileData = loadUserProfilePayload(updatedUser.id, updatedUser.username);
    profileData.progression.playerName = updatedUser.username;
    profileData.garage.pilotName = updatedUser.username;
    db.prepare(`UPDATE player_profiles SET profile_json = ?, garage_json = ?, updated_at = ? WHERE user_id = ?`).run(
      JSON.stringify(profileData.progression),
      JSON.stringify(profileData.garage),
      now,
      updatedUser.id
    );

    const isHttps = isRequestHttps(req);
    res.json({
      user: serializeUserPublic(updatedUser, auth.session, isHttps),
      profileData,
    });
  });

  // Password recovery verified by the account's 256-digit cryptographic key
  router.post('/auth/recover', rateLimitAuth(15, 60_000), checkCsrfSafe, (req: Request, res: Response) => {
    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase() : '';
    const rawKey = typeof req.body?.authKey256 === 'string' ? req.body.authKey256.replace(/\s+/g, '') : '';
    const newPassword = validatePassword(req.body?.newPassword);

    if (!identifier) {
      res.status(400).json({ error: 'Enter your registered email or username.' });
      return;
    }
    if (!isValid256CryptoKey(rawKey)) {
      res.status(400).json({ error: 'Enter your complete 256-digit cryptographic recovery key.' });
      return;
    }
    if (!newPassword) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }

    const db = getDb();
    const candidate = db
      .prepare(`SELECT * FROM users WHERE (email = ? OR username_lower = ?) AND is_guest = 0 LIMIT 1`)
      .get(identifier, identifier) as unknown as UserRow | undefined;

    if (!candidate) {
      res.status(401).json({ error: 'Account not found or recovery key mismatch.' });
      return;
    }

    const digest = digestAuthKey256(rawKey);
    const digestMatches =
      digest.length === candidate.auth_key_digest.length &&
      crypto.timingSafeEqual(Buffer.from(digest, 'hex'), Buffer.from(candidate.auth_key_digest, 'hex'));

    if (!digestMatches || !verifySecretScrypt(rawKey, candidate.auth_key_hash)) {
      res.status(401).json({ error: 'Account not found or recovery key mismatch.' });
      return;
    }

    const now = Date.now();
    const newHash = hashSecretScrypt(newPassword);

    const result = withTransaction(db, () => {
      db.prepare(
        `UPDATE users SET password_hash = ?, session_version = session_version + 1, updated_at = ? WHERE id = ?`
      ).run(newHash, now, candidate.id);
      db.prepare(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`).run(now, candidate.id);
      const updatedUser = db.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).get(candidate.id) as unknown as UserRow;
      const ses = createSessionForUser(updatedUser, req.get('user-agent'));
      return { updatedUser, ses };
    });

    const isHttps = isRequestHttps(req);
    const profileData = loadUserProfilePayload(result.updatedUser.id, result.updatedUser.username);
    res.setHeader('Set-Cookie', buildSessionSetCookieHeader(result.ses.rawToken, isHttps, SESSION_TTL_SECONDS));
    res.json({
      success: true,
      user: serializeUserPublic(result.updatedUser, result.ses.session, isHttps),
      sessionToken: result.ses.rawToken,
      profileData,
    });
  });

  // Burn & Rotate active session token immediately
  router.post('/auth/rotate-session', checkCsrfSafe, (req: Request, res: Response) => {
    const auth = resolveAuthenticatedSession(req);
    if (!auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const db = getDb();
    const now = Date.now();
    const nextSes = withTransaction(db, () => {
      db.prepare(`UPDATE sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL`).run(now, auth.session.id);
      return createSessionForUser(auth.user, req.get('user-agent'));
    });

    const isHttps = isRequestHttps(req);
    res.setHeader('Set-Cookie', buildSessionSetCookieHeader(nextSes.rawToken, isHttps, SESSION_TTL_SECONDS));
    res.json({
      user: serializeUserPublic(auth.user, nextSes.session, isHttps),
      sessionToken: nextSes.rawToken,
    });
  });

  // Rotate the user's 256 cryptographic digit key & revoke all older sessions
  router.post('/auth/rotate-key', checkCsrfSafe, (req: Request, res: Response) => {
    const auth = resolveAuthenticatedSession(req);
    if (!auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const db = getDb();
    const now = Date.now();
    const newKey256 = generate256CryptoDigits();
    const newDigest = digestAuthKey256(newKey256);
    const newHash = hashSecretScrypt(newKey256);
    const prefix = newKey256.slice(0, 8);
    const suffix = newKey256.slice(-8);

    const rotated = withTransaction(db, () => {
      db.prepare(
        `UPDATE users
         SET auth_key_digest = ?, auth_key_hash = ?, auth_key_prefix = ?, auth_key_suffix = ?,
             session_version = session_version + 1, updated_at = ?
         WHERE id = ?`
      ).run(newDigest, newHash, prefix, suffix, now, auth.user.id);
      db.prepare(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`).run(now, auth.user.id);
      const updatedUser = db.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).get(auth.user.id) as unknown as UserRow;
      const ses = createSessionForUser(updatedUser, req.get('user-agent'));
      return { updatedUser, ses };
    });

    const isHttps = isRequestHttps(req);
    res.setHeader('Set-Cookie', buildSessionSetCookieHeader(rotated.ses.rawToken, isHttps, SESSION_TTL_SECONDS));
    res.json({
      user: serializeUserPublic(rotated.updatedUser, rotated.ses.session, isHttps),
      sessionToken: rotated.ses.rawToken,
      authKey256: newKey256,
    });
  });

  // Log out current session
  router.post('/auth/logout', checkCsrfSafe, (req: Request, res: Response) => {
    const rawToken = extractSessionToken(req);
    if (rawToken) {
      const db = getDb();
      const tokenHash = hashSessionToken(rawToken);
      db.prepare(`UPDATE sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL`).run(
        Date.now(),
        tokenHash
      );
    }
    const isHttps = isRequestHttps(req);
    res.setHeader('Set-Cookie', buildClearSessionCookieHeader(isHttps));
    res.json({ ok: true });
  });

  // Revoke ALL sessions across all devices for authenticated user
  router.post('/auth/logout-all', checkCsrfSafe, (req: Request, res: Response) => {
    const auth = resolveAuthenticatedSession(req);
    if (!auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const db = getDb();
    const now = Date.now();
    withTransaction(db, () => {
      db.prepare(`UPDATE users SET session_version = session_version + 1, updated_at = ? WHERE id = ?`).run(
        now,
        auth.user.id
      );
      db.prepare(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`).run(
        now,
        auth.user.id
      );
    });

    const isHttps = isRequestHttps(req);
    res.setHeader('Set-Cookie', buildClearSessionCookieHeader(isHttps));
    res.json({ ok: true, revokedAll: true });
  });

  // Record accepted policy version & timestamp on user account
  router.post('/auth/policy', checkCsrfSafe, (req: Request, res: Response) => {
    const auth = resolveAuthenticatedSession(req);
    if (!auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const now = Date.now();
    const db = getDb();
    db.prepare(`UPDATE users SET policy_version = ?, policy_accepted_at = ?, updated_at = ? WHERE id = ?`).run(
      CURRENT_POLICY_VERSION,
      now,
      now,
      auth.user.id
    );
    const updatedUser = db.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).get(auth.user.id) as unknown as UserRow;
    const isHttps = isRequestHttps(req);
    res.json({
      user: serializeUserPublic(updatedUser, auth.session, isHttps),
      policyVersion: CURRENT_POLICY_VERSION,
      policyAcceptedAt: now,
    });
  });

  // Authenticated player profile read (strict user_id isolation)
  router.get('/profile', (req: Request, res: Response) => {
    const auth = resolveAuthenticatedSession(req);
    if (!auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const profileData = loadUserProfilePayload(auth.user.id, auth.user.username);
    res.json({ userId: auth.user.id, profileData });
  });

  // Authenticated player profile write (strict user_id ownership + logged-account-only persistence)
  router.put('/profile', checkCsrfSafe, (req: Request, res: Response) => {
    const auth = resolveAuthenticatedSession(req);
    if (!auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    if (auth.user.is_guest === 1) {
      res.status(403).json({
        error: 'Guest sessions are temporary. Register or log into a permanent account to save game progress.',
        guestReadOnly: true,
      });
      return;
    }

    const db = getDb();
    const existing = loadUserProfilePayload(auth.user.id, auth.user.username);
    const sanitized = sanitizeIncomingProfilePayload(req.body, existing, auth.user.username);
    const now = Date.now();

    db.prepare(
      `INSERT INTO player_profiles (user_id, profile_json, garage_json, settings_json, progress_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         profile_json = excluded.profile_json,
         garage_json = excluded.garage_json,
         settings_json = excluded.settings_json,
         progress_json = excluded.progress_json,
         updated_at = excluded.updated_at`
    ).run(
      auth.user.id,
      JSON.stringify(sanitized.progression),
      JSON.stringify(sanitized.garage),
      JSON.stringify(sanitized.settings),
      JSON.stringify(sanitized.progress),
      now
    );

    res.json({ ok: true, updatedAt: now, profileData: sanitized });
  });

  // Update player identity, avatar, bio, visibility, online status, and notification preferences
  router.patch('/profile/identity', checkCsrfSafe, (req: Request, res: Response) => {
    const auth = resolveAuthenticatedSession(req);
    if (!auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (auth.user.is_guest === 1) {
      res.status(403).json({
        error: 'Create or log into a registered account to customize and permanently save your pilot identity.',
        guestReadOnly: true,
      });
      return;
    }

    const db = getDb();
    const now = Date.now();
    let nextUsername = auth.user.username;
    let nextUsernameLower = auth.user.username_lower;

    if (req.body?.username !== undefined) {
      const validatedName = validateUsername(req.body.username);
      if (!validatedName) {
        res.status(400).json({
          error: 'Username must be 3–24 characters using letters, numbers, underscores, or hyphens.',
        });
        return;
      }
      const lower = validatedName.toLowerCase();
      const collision = db
        .prepare(`SELECT id FROM users WHERE username_lower = ? AND id != ? LIMIT 1`)
        .get(lower, auth.user.id);
      if (collision) {
        res.status(409).json({ error: 'This username is already taken by another pilot.' });
        return;
      }
      nextUsername = validatedName;
      nextUsernameLower = lower;
    }

    let nextAvatarUrl = auth.user.avatar_url || 'preset:vanguard';
    if (req.body?.avatarUrl !== undefined) {
      const validatedAvatar = validateAvatarUrl(req.body.avatarUrl);
      if (!validatedAvatar) {
        res.status(400).json({
          error: 'Invalid avatar format. Use a preset badge or a PNG/JPEG/WebP image under 150 KB.',
        });
        return;
      }
      nextAvatarUrl = validatedAvatar;
    }

    let nextBio = auth.user.bio || '';
    if (req.body?.bio !== undefined) {
      if (typeof req.body.bio !== 'string') {
        res.status(400).json({ error: 'Bio must be plain text.' });
        return;
      }
      nextBio = req.body.bio.trim().slice(0, 180);
    }

    let nextVisibility = ['PUBLIC', 'FRIENDS', 'PRIVATE'].includes(auth.user.visibility)
      ? auth.user.visibility
      : 'PUBLIC';
    if (req.body?.visibility !== undefined) {
      if (!['PUBLIC', 'FRIENDS', 'PRIVATE'].includes(req.body.visibility)) {
        res.status(400).json({ error: 'Visibility must be PUBLIC, FRIENDS, or PRIVATE.' });
        return;
      }
      nextVisibility = req.body.visibility;
    }

    let nextShowOnline = auth.user.show_online_status === 1 ? 1 : 0;
    if (typeof req.body?.showOnlineStatus === 'boolean') {
      nextShowOnline = req.body.showOnlineStatus ? 1 : 0;
    }

    let nextNotifPrefs = parseNotificationPrefs(auth.user.notification_prefs_json);
    if (req.body?.notificationPrefs && typeof req.body.notificationPrefs === 'object') {
      const p = req.body.notificationPrefs;
      nextNotifPrefs = {
        achievements: typeof p.achievements === 'boolean' ? p.achievements : nextNotifPrefs.achievements,
        friendRequests: typeof p.friendRequests === 'boolean' ? p.friendRequests : nextNotifPrefs.friendRequests,
        raceInvites: typeof p.raceInvites === 'boolean' ? p.raceInvites : nextNotifPrefs.raceInvites,
        matchSummaries: typeof p.matchSummaries === 'boolean' ? p.matchSummaries : nextNotifPrefs.matchSummaries,
      };
    }

    const profileData = withTransaction(db, () => {
      db.prepare(
        `UPDATE users
         SET username = ?, username_lower = ?, avatar_url = ?, bio = ?,
             visibility = ?, show_online_status = ?, notification_prefs_json = ?,
             last_active_at = ?, updated_at = ?
         WHERE id = ?`
      ).run(
        nextUsername,
        nextUsernameLower,
        nextAvatarUrl,
        nextBio,
        nextVisibility,
        nextShowOnline,
        JSON.stringify(nextNotifPrefs),
        now,
        now,
        auth.user.id
      );

      const loaded = loadUserProfilePayload(auth.user.id, nextUsername);
      if (nextUsername !== auth.user.username) {
        loaded.progression.playerName = nextUsername;
        loaded.garage.pilotName = nextUsername;
        db.prepare(
          `UPDATE player_profiles SET profile_json = ?, garage_json = ?, updated_at = ? WHERE user_id = ?`
        ).run(JSON.stringify(loaded.progression), JSON.stringify(loaded.garage), now, auth.user.id);
      }
      return loaded;
    });

    const updatedUser = db.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).get(auth.user.id) as unknown as UserRow;
    const isHttps = isRequestHttps(req);
    res.json({
      ok: true,
      user: serializeUserPublic(updatedUser, auth.session, isHttps),
      profileData,
    });
  });

  // Change password (verifies current password, increments session_version, issues fresh session)
  router.post('/auth/change-password', rateLimitAuth(10, 60_000), checkCsrfSafe, (req: Request, res: Response) => {
    const auth = resolveAuthenticatedSession(req);
    if (!auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (auth.user.is_guest === 1) {
      res.status(403).json({ error: 'Guest sessions do not use passwords. Upgrade to a permanent account first.' });
      return;
    }

    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = validatePassword(req.body?.newPassword);
    if (!currentPassword) {
      res.status(400).json({ error: 'Enter your current password.' });
      return;
    }
    if (!newPassword) {
      res.status(400).json({ error: 'New password must be 8–128 characters long.' });
      return;
    }
    if (!verifySecretScrypt(currentPassword, auth.user.password_hash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const db = getDb();
    const now = Date.now();
    const nextHash = hashSecretScrypt(newPassword);

    const updated = withTransaction(db, () => {
      db.prepare(
        `UPDATE users SET password_hash = ?, session_version = session_version + 1, updated_at = ? WHERE id = ?`
      ).run(nextHash, now, auth.user.id);
      db.prepare(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`).run(now, auth.user.id);
      const updatedUser = db.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).get(auth.user.id) as unknown as UserRow;
      const ses = createSessionForUser(updatedUser, req.get('user-agent'));
      return { updatedUser, ses };
    });

    const isHttps = isRequestHttps(req);
    res.setHeader('Set-Cookie', buildSessionSetCookieHeader(updated.ses.rawToken, isHttps, SESSION_TTL_SECONDS));
    res.json({
      ok: true,
      user: serializeUserPublic(updated.updatedUser, updated.ses.session, isHttps),
      sessionToken: updated.ses.rawToken,
    });
  });

  // Permanently delete account & all associated profile/session/friendship records
  router.delete('/auth/account', rateLimitAuth(8, 60_000), checkCsrfSafe, (req: Request, res: Response) => {
    const auth = resolveAuthenticatedSession(req);
    if (!auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const confirmationText =
      typeof req.body?.confirmationText === 'string' ? req.body.confirmationText.trim() : '';
    const matchesConfirm =
      confirmationText === 'DELETE' ||
      confirmationText.toLowerCase() === auth.user.username_lower;

    if (!matchesConfirm) {
      res.status(400).json({
        error: `Type DELETE or your username (${auth.user.username}) to confirm permanent deletion.`,
      });
      return;
    }

    if (auth.user.is_guest === 0) {
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!password || !verifySecretScrypt(password, auth.user.password_hash)) {
        res.status(401).json({ error: 'Current password verification failed.' });
        return;
      }
    }

    const db = getDb();
    withTransaction(db, () => {
      db.prepare(`DELETE FROM friendships WHERE requester_id = ? OR addressee_id = ?`).run(
        auth.user.id,
        auth.user.id
      );
      db.prepare(`DELETE FROM sessions WHERE user_id = ?`).run(auth.user.id);
      db.prepare(`DELETE FROM player_profiles WHERE user_id = ?`).run(auth.user.id);
      db.prepare(`DELETE FROM users WHERE id = ?`).run(auth.user.id);
    });

    const isHttps = isRequestHttps(req);
    res.setHeader('Set-Cookie', buildClearSessionCookieHeader(isHttps));
    res.json({ ok: true, deleted: true });
  });

  // Helper to serialize friend/public pilot summary without leaking private credentials or email
  const serializePilotCard = (row: UserRow, level = 1, wins = 0, races = 0, now = Date.now()) => {
    const compact = row.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-8).padStart(8, '0');
    return {
      userId: row.id,
      playerUid: row.player_uid || `VRP-${compact.slice(0, 4)}-${compact.slice(4, 8)}`,
      username: row.username,
      avatarUrl: row.avatar_url || 'preset:vanguard',
      bio: row.visibility === 'PRIVATE' ? '' : row.bio || '',
      visibility: (['PUBLIC', 'FRIENDS', 'PRIVATE'].includes(row.visibility) ? row.visibility : 'PUBLIC') as ProfileVisibility,
      isOnline: row.visibility !== 'PRIVATE' ? isUserOnline(row, now) : false,
      showOnlineStatus: row.show_online_status === 1,
      isVerified: row.is_guest !== 1,
      level,
      wins,
      races,
    };
  };

  // List accepted friends + incoming/outgoing friend requests
  router.get('/friends', (req: Request, res: Response) => {
    const auth = resolveAuthenticatedSession(req);
    if (!auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const db = getDb();
    const now = Date.now();
    const rows = db
      .prepare(
        `SELECT * FROM friendships
         WHERE requester_id = ? OR addressee_id = ?
         ORDER BY updated_at DESC`
      )
      .all(auth.user.id, auth.user.id) as unknown as FriendshipRow[];

    const accepted: any[] = [];
    const incoming: any[] = [];
    const outgoing: any[] = [];

    const userStmt = db.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`);
    const profStmt = db.prepare(`SELECT profile_json FROM player_profiles WHERE user_id = ? LIMIT 1`);

    for (const rel of rows) {
      const otherId = rel.requester_id === auth.user.id ? rel.addressee_id : rel.requester_id;
      const other = userStmt.get(otherId) as unknown as UserRow | undefined;
      if (!other || other.is_guest === 1) continue;

      let level = 1;
      let wins = 0;
      let races = 0;
      try {
        const pRow = profStmt.get(other.id) as unknown as { profile_json: string } | undefined;
        if (pRow?.profile_json) {
          const parsed = JSON.parse(pRow.profile_json);
          level = clampInt(parsed?.level, 1, 1, 999);
          wins = clampInt(parsed?.stats?.racesWon, 0);
          races = clampInt(parsed?.stats?.racesCompleted, 0);
        }
      } catch {
        // ignore parse issues
      }

      const pilot = serializePilotCard(other, level, wins, races, now);
      if (rel.status === 'ACCEPTED') {
        accepted.push({ requestId: rel.id, since: rel.updated_at, pilot });
      } else if (rel.status === 'PENDING') {
        if (rel.addressee_id === auth.user.id) {
          incoming.push({ requestId: rel.id, createdAt: rel.created_at, pilot });
        } else {
          outgoing.push({ requestId: rel.id, createdAt: rel.created_at, pilot });
        }
      }
    }

    res.json({ accepted, incoming, outgoing });
  });

  // Search registered pilots by username or Player ID
  router.get('/friends/search', (req: Request, res: Response) => {
    const auth = resolveAuthenticatedSession(req);
    if (!auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (q.length < 2) {
      res.json({ results: [] });
      return;
    }

    const escaped = q.toLowerCase().replace(/[\\%_]/g, '\\$&');
    const pattern = `%${escaped}%`;
    const db = getDb();
    const now = Date.now();

    const matches = db
      .prepare(
        `SELECT * FROM users
         WHERE id != ? AND is_guest = 0 AND visibility != 'PRIVATE'
           AND (username_lower LIKE ? ESCAPE '\\' OR LOWER(COALESCE(player_uid, '')) LIKE ? ESCAPE '\\')
         ORDER BY updated_at DESC
         LIMIT 15`
      )
      .all(auth.user.id, pattern, pattern) as unknown as UserRow[];

    const relStmt = db.prepare(
      `SELECT id, requester_id, addressee_id, status FROM friendships
       WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)
       LIMIT 1`
    );
    const profStmt = db.prepare(`SELECT profile_json FROM player_profiles WHERE user_id = ? LIMIT 1`);

    const results = matches.map((other) => {
      let level = 1;
      let wins = 0;
      let races = 0;
      try {
        const pRow = profStmt.get(other.id) as unknown as { profile_json: string } | undefined;
        if (pRow?.profile_json) {
          const parsed = JSON.parse(pRow.profile_json);
          level = clampInt(parsed?.level, 1, 1, 999);
          wins = clampInt(parsed?.stats?.racesWon, 0);
          races = clampInt(parsed?.stats?.racesCompleted, 0);
        }
      } catch {
        // ignore
      }
      const rel = relStmt.get(auth.user.id, other.id, other.id, auth.user.id) as unknown as FriendshipRow | undefined;
      return {
        ...serializePilotCard(other, level, wins, races, now),
        relationshipStatus: rel?.status || 'NONE',
        relationshipDirection: rel
          ? rel.requester_id === auth.user.id
            ? 'OUTGOING'
            : 'INCOMING'
          : null,
        requestId: rel?.id || null,
      };
    });

    res.json({ results });
  });

  // Send a friend request by targetUserId or targetPlayerUid
  router.post('/friends/request', checkCsrfSafe, (req: Request, res: Response) => {
    const auth = resolveAuthenticatedSession(req);
    if (!auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (auth.user.is_guest === 1) {
      res.status(403).json({ error: 'Register or log into a permanent account to add friends.' });
      return;
    }

    const targetUserId = typeof req.body?.targetUserId === 'string' ? req.body.targetUserId.trim() : '';
    const targetPlayerUid = typeof req.body?.targetPlayerUid === 'string' ? req.body.targetPlayerUid.trim().toUpperCase() : '';
    const db = getDb();

    const target = targetUserId
      ? (db.prepare(`SELECT * FROM users WHERE id = ? AND is_guest = 0 LIMIT 1`).get(targetUserId) as unknown as UserRow | undefined)
      : (db.prepare(`SELECT * FROM users WHERE UPPER(COALESCE(player_uid, '')) = ? AND is_guest = 0 LIMIT 1`).get(targetPlayerUid) as unknown as UserRow | undefined);

    if (!target) {
      res.status(404).json({ error: 'Registered pilot not found.' });
      return;
    }
    if (target.id === auth.user.id) {
      res.status(400).json({ error: 'You cannot send a friend request to yourself.' });
      return;
    }

    const existing = db
      .prepare(
        `SELECT * FROM friendships
         WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)
         LIMIT 1`
      )
      .get(auth.user.id, target.id, target.id, auth.user.id) as unknown as FriendshipRow | undefined;

    const now = Date.now();
    if (existing) {
      if (existing.status === 'ACCEPTED') {
        res.status(409).json({ error: 'You are already friends with this pilot.' });
        return;
      }
      if (existing.status === 'PENDING' && existing.requester_id === auth.user.id) {
        res.status(409).json({ error: 'Friend request already sent.' });
        return;
      }
      if (existing.status === 'PENDING' && existing.requester_id === target.id) {
        // Auto-accept mutual request
        db.prepare(`UPDATE friendships SET status = 'ACCEPTED', updated_at = ? WHERE id = ?`).run(now, existing.id);
        res.json({ ok: true, status: 'ACCEPTED', requestId: existing.id });
        return;
      }
      // Previously declined -> reset to pending from current requester
      db.prepare(
        `UPDATE friendships SET requester_id = ?, addressee_id = ?, status = 'PENDING', updated_at = ? WHERE id = ?`
      ).run(auth.user.id, target.id, now, existing.id);
      res.json({ ok: true, status: 'PENDING', requestId: existing.id });
      return;
    }

    const requestId = `fr_${crypto.randomUUID()}`;
    db.prepare(
      `INSERT INTO friendships (id, requester_id, addressee_id, status, created_at, updated_at)
       VALUES (?, ?, ?, 'PENDING', ?, ?)`
    ).run(requestId, auth.user.id, target.id, now, now);

    res.status(201).json({ ok: true, status: 'PENDING', requestId });
  });

  // Accept or decline an incoming friend request
  router.post('/friends/respond', checkCsrfSafe, (req: Request, res: Response) => {
    const auth = resolveAuthenticatedSession(req);
    if (!auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (auth.user.is_guest === 1) {
      res.status(403).json({ error: 'Registered account required.' });
      return;
    }

    const requestId = typeof req.body?.requestId === 'string' ? req.body.requestId.trim() : '';
    const action = req.body?.action === 'ACCEPT' ? 'ACCEPTED' : req.body?.action === 'DECLINE' ? 'DECLINED' : null;
    if (!requestId || !action) {
      res.status(400).json({ error: 'Valid requestId and action (ACCEPT/DECLINE) required.' });
      return;
    }

    const db = getDb();
    const rel = db
      .prepare(`SELECT * FROM friendships WHERE id = ? AND addressee_id = ? LIMIT 1`)
      .get(requestId, auth.user.id) as unknown as FriendshipRow | undefined;

    if (!rel) {
      res.status(404).json({ error: 'Friend request not found.' });
      return;
    }

    const now = Date.now();
    if (action === 'DECLINED') {
      db.prepare(`DELETE FROM friendships WHERE id = ?`).run(rel.id);
    } else {
      db.prepare(`UPDATE friendships SET status = 'ACCEPTED', updated_at = ? WHERE id = ?`).run(now, rel.id);
    }
    res.json({ ok: true, status: action });
  });

  // Remove a friend or cancel a pending request
  router.delete('/friends/:friendUserId', checkCsrfSafe, (req: Request, res: Response) => {
    const auth = resolveAuthenticatedSession(req);
    if (!auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const otherId = String(req.params.friendUserId || '').trim();
    if (!otherId) {
      res.status(400).json({ error: 'Target pilot ID required.' });
      return;
    }

    const db = getDb();
    db.prepare(
      `DELETE FROM friendships
       WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)`
    ).run(auth.user.id, otherId, otherId, auth.user.id);

    res.json({ ok: true });
  });

  // View another pilot's profile respecting visibility settings
  router.get('/players/:playerUid', (req: Request, res: Response) => {
    const auth = resolveAuthenticatedSession(req);
    if (!auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const lookup = String(req.params.playerUid || '').trim();
    const db = getDb();
    const target = db
      .prepare(
        `SELECT * FROM users WHERE UPPER(COALESCE(player_uid, '')) = UPPER(?) OR id = ? LIMIT 1`
      )
      .get(lookup, lookup) as unknown as UserRow | undefined;

    if (!target) {
      res.status(404).json({ error: 'Pilot not found.' });
      return;
    }

    const isSelf = target.id === auth.user.id;
    const rel = !isSelf
      ? (db
          .prepare(
            `SELECT * FROM friendships
             WHERE ((requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?))
               AND status = 'ACCEPTED'
             LIMIT 1`
          )
          .get(auth.user.id, target.id, target.id, auth.user.id) as unknown as FriendshipRow | undefined)
      : undefined;
    const isFriend = Boolean(rel);

    if (!isSelf) {
      if (target.visibility === 'PRIVATE') {
        res.json({
          visible: false,
          playerUid: target.player_uid,
          username: target.username,
          avatarUrl: target.avatar_url || 'preset:vanguard',
          visibility: 'PRIVATE',
          message: 'This pilot profile is set to Private.',
        });
        return;
      }
      if (target.visibility === 'FRIENDS' && !isFriend) {
        res.json({
          visible: false,
          playerUid: target.player_uid,
          username: target.username,
          avatarUrl: target.avatar_url || 'preset:vanguard',
          visibility: 'FRIENDS',
          message: 'This profile is visible to Friends only. Send a friend request to view stats.',
        });
        return;
      }
    }

    const bundle = loadUserProfilePayload(target.id, target.username);
    const achs = Array.isArray(bundle.progression?.achievements) ? bundle.progression.achievements : [];
    const now = Date.now();
    res.json({
      visible: true,
      userId: target.id,
      playerUid: target.player_uid,
      username: target.username,
      avatarUrl: target.avatar_url || 'preset:vanguard',
      bio: target.bio || '',
      visibility: target.visibility,
      isOnline: isUserOnline(target, now),
      isVerified: target.is_guest !== 1,
      isFriend,
      createdAt: target.created_at,
      level: bundle.progression?.level || 1,
      xp: bundle.progression?.xp || 0,
      selectedShipId: bundle.garage?.equippedShipId || bundle.progression?.selectedShipId || 'VR-0002',
      shipCount: Array.isArray(bundle.garage?.ownedShipIds) ? bundle.garage.ownedShipIds.length : 3,
      achievementsUnlocked: achs.filter((a: any) => a.unlocked).length,
      achievementsTotal: achs.length,
      stats: bundle.progression?.stats || {},
    });
  });

  return router;
}
