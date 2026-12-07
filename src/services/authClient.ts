export const POLICY_VERSION = '2026.12';
export const POLICY_EFFECTIVE_DATE = 'December 2026';

const LOCAL_POLICY_KEY = 'vr_policy_acceptance_v1';

export interface PolicyAcceptanceRecord {
  version: string;
  acceptedAt: number;
}

export type ProfileVisibility = 'PUBLIC' | 'FRIENDS' | 'PRIVATE';

export interface NotificationPrefs {
  achievements: boolean;
  friendRequests: boolean;
  raceInvites: boolean;
  matchSummaries: boolean;
}

export interface AuthUserPublic {
  id: string;
  playerUid: string;
  email: string | null;
  username: string;
  isGuest: boolean;
  sessionVersion: number;
  policyVersion: string | null;
  policyAcceptedAt: number | null;
  needsPolicyRenewal: boolean;
  authKeyPreview: string;
  authKeyLength: number;
  sessionPreview: string;
  cookieProtection: string;
  keyspaceEntropy: string;
  avatarUrl: string;
  bio: string;
  visibility: ProfileVisibility;
  showOnlineStatus: boolean;
  isOnline: boolean;
  isVerified: boolean;
  lastActiveAt: number;
  notificationPrefs: NotificationPrefs;
  createdAt: number;
  updatedAt: number;
}

export interface PilotCard {
  userId: string;
  playerUid: string;
  username: string;
  avatarUrl: string;
  bio: string;
  visibility: ProfileVisibility;
  isOnline: boolean;
  showOnlineStatus: boolean;
  isVerified: boolean;
  level: number;
  wins: number;
  races: number;
}

export interface PilotSearchResult extends PilotCard {
  relationshipStatus: 'NONE' | 'PENDING' | 'ACCEPTED' | 'DECLINED';
  relationshipDirection: 'INCOMING' | 'OUTGOING' | null;
  requestId: string | null;
}

export interface FriendAcceptedEntry {
  requestId: string;
  since: number;
  pilot: PilotCard;
}

export interface FriendRequestEntry {
  requestId: string;
  createdAt: number;
  pilot: PilotCard;
}

export interface FriendsBundle {
  accepted: FriendAcceptedEntry[];
  incoming: FriendRequestEntry[];
  outgoing: FriendRequestEntry[];
}

export interface PublicPilotProfile {
  visible: boolean;
  userId?: string;
  playerUid: string;
  username: string;
  avatarUrl: string;
  visibility: ProfileVisibility;
  message?: string;
  bio?: string;
  isOnline?: boolean;
  isVerified?: boolean;
  isFriend?: boolean;
  createdAt?: number;
  level?: number;
  xp?: number;
  selectedShipId?: string;
  shipCount?: number;
  achievementsUnlocked?: number;
  achievementsTotal?: number;
  stats?: Record<string, any>;
}

export interface UserSettingsPayload {
  cameraMode: string;
  cameraShakeEnabled: boolean;
  graphicsQuality: string;
  sfxVolume: number;
  musicVolume: number;
  isMuted: boolean;
  collisionConfig?: any;
}

export interface UserProfileBundle {
  progression: any;
  garage: any;
  settings: UserSettingsPayload;
  progress: {
    championshipState?: any;
    unlockedFrontiers?: string[];
    customTracks?: any[];
    storyProgress?: any;
  };
}

export interface AuthSessionResponse {
  authenticated: boolean;
  policyVersion: string;
  user?: AuthUserPublic;
  profileData?: UserProfileBundle;
}

export interface AuthMutationResponse {
  user: AuthUserPublic;
  sessionToken?: string;
  authKey256?: string;
  profileData?: UserProfileBundle;
  success?: boolean;
  ok?: boolean;
}

// Held purely in JS memory (never localStorage/sessionStorage)
let inMemorySessionToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function setOnUnauthorizedHandler(cb: (() => void) | null) {
  onUnauthorizedCallback = cb;
}

export function clearInMemoryToken() {
  inMemorySessionToken = null;
}

export function getSavedPolicyAcceptance(): PolicyAcceptanceRecord | null {
  try {
    const raw = localStorage.getItem(LOCAL_POLICY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.version === 'string' &&
      typeof parsed.acceptedAt === 'number'
    ) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

export function hasAcceptedCurrentPolicy(): boolean {
  const rec = getSavedPolicyAcceptance();
  return !!rec && rec.version === POLICY_VERSION;
}

export function saveLocalPolicyAcceptance(version = POLICY_VERSION, acceptedAt = Date.now()): PolicyAcceptanceRecord {
  const record: PolicyAcceptanceRecord = { version, acceptedAt };
  try {
    localStorage.setItem(LOCAL_POLICY_KEY, JSON.stringify(record));
  } catch {
    // ignore storage quota errors
  }
  return record;
}

export function clearLocalPolicyAcceptance() {
  try {
    localStorage.removeItem(LOCAL_POLICY_KEY);
  } catch {
    // ignore
  }
}

async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers || {});
  headers.set('X-Requested-With', 'VoidRiderClient');
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemorySessionToken) {
    headers.set('Authorization', `Bearer ${inMemorySessionToken}`);
  }

  const res = await fetch(url, {
    ...init,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && url !== '/api/auth/login' && url !== '/api/auth/recover' && url !== '/api/auth/change-password' && url !== '/api/auth/account') {
      inMemorySessionToken = null;
      onUnauthorizedCallback?.();
    }
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const authClient = {
  async checkSession(): Promise<AuthSessionResponse> {
    return apiFetch<AuthSessionResponse>('/api/auth/session', { method: 'GET' });
  },

  async register(params: {
    email: string;
    username: string;
    password: string;
    acceptPolicy: boolean;
  }): Promise<AuthMutationResponse> {
    const res = await apiFetch<AuthMutationResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    if (res.sessionToken) inMemorySessionToken = res.sessionToken;
    saveLocalPolicyAcceptance(POLICY_VERSION, Date.now());
    return res;
  },

  async loginWithPassword(params: {
    identifier: string;
    password: string;
    acceptPolicy: boolean;
  }): Promise<AuthMutationResponse> {
    const res = await apiFetch<AuthMutationResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        method: 'PASSWORD',
        identifier: params.identifier,
        password: params.password,
        acceptPolicy: params.acceptPolicy,
      }),
    });
    if (res.sessionToken) inMemorySessionToken = res.sessionToken;
    if (params.acceptPolicy) saveLocalPolicyAcceptance(POLICY_VERSION, Date.now());
    return res;
  },

  async loginWithCryptoKey(params: {
    authKey256: string;
    identifier?: string;
    acceptPolicy: boolean;
  }): Promise<AuthMutationResponse> {
    const res = await apiFetch<AuthMutationResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        method: 'CRYPTO_KEY',
        authKey256: params.authKey256,
        identifier: params.identifier,
        acceptPolicy: params.acceptPolicy,
      }),
    });
    if (res.sessionToken) inMemorySessionToken = res.sessionToken;
    if (params.acceptPolicy) saveLocalPolicyAcceptance(POLICY_VERSION, Date.now());
    return res;
  },

  async loginAsGuest(acceptPolicy: boolean): Promise<AuthMutationResponse> {
    const res = await apiFetch<AuthMutationResponse>('/api/auth/guest', {
      method: 'POST',
      body: JSON.stringify({ acceptPolicy }),
    });
    if (res.sessionToken) inMemorySessionToken = res.sessionToken;
    if (acceptPolicy) saveLocalPolicyAcceptance(POLICY_VERSION, Date.now());
    return res;
  },

  async upgradeGuest(params: {
    email: string;
    username: string;
    password: string;
  }): Promise<AuthMutationResponse> {
    return apiFetch<AuthMutationResponse>('/api/auth/upgrade-guest', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async recoverPassword(params: {
    identifier: string;
    authKey256: string;
    newPassword: string;
  }): Promise<AuthMutationResponse> {
    const res = await apiFetch<AuthMutationResponse>('/api/auth/recover', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    if (res.sessionToken) inMemorySessionToken = res.sessionToken;
    return res;
  },

  async rotateSession(): Promise<AuthMutationResponse> {
    const res = await apiFetch<AuthMutationResponse>('/api/auth/rotate-session', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    if (res.sessionToken) inMemorySessionToken = res.sessionToken;
    return res;
  },

  async rotateCryptoKey(): Promise<AuthMutationResponse> {
    const res = await apiFetch<AuthMutationResponse>('/api/auth/rotate-key', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    if (res.sessionToken) inMemorySessionToken = res.sessionToken;
    return res;
  },

  async acceptPolicyOnServer(): Promise<{ user: AuthUserPublic; policyVersion: string; policyAcceptedAt: number }> {
    const res = await apiFetch<{ user: AuthUserPublic; policyVersion: string; policyAcceptedAt: number }>(
      '/api/auth/policy',
      {
        method: 'POST',
        body: JSON.stringify({ policyVersion: POLICY_VERSION }),
      }
    );
    saveLocalPolicyAcceptance(res.policyVersion, res.policyAcceptedAt);
    return res;
  },

  async logout(): Promise<void> {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST', body: JSON.stringify({}) });
    } finally {
      inMemorySessionToken = null;
    }
  },

  async logoutAllDevices(): Promise<void> {
    try {
      await apiFetch('/api/auth/logout-all', { method: 'POST', body: JSON.stringify({}) });
    } finally {
      inMemorySessionToken = null;
    }
  },

  async saveProfileBundle(bundle: UserProfileBundle): Promise<void> {
    await apiFetch('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(bundle),
    });
  },

  async updateProfileIdentity(params: {
    username?: string;
    avatarUrl?: string;
    bio?: string;
    visibility?: ProfileVisibility;
    showOnlineStatus?: boolean;
    notificationPrefs?: Partial<NotificationPrefs>;
  }): Promise<{ ok: boolean; user: AuthUserPublic; profileData: UserProfileBundle }> {
    return apiFetch('/api/profile/identity', {
      method: 'PATCH',
      body: JSON.stringify(params),
    });
  },

  async changePassword(params: {
    currentPassword: string;
    newPassword: string;
  }): Promise<{ ok: boolean; user: AuthUserPublic; sessionToken?: string }> {
    const res = await apiFetch<{ ok: boolean; user: AuthUserPublic; sessionToken?: string }>(
      '/api/auth/change-password',
      {
        method: 'POST',
        body: JSON.stringify(params),
      }
    );
    if (res.sessionToken) inMemorySessionToken = res.sessionToken;
    return res;
  },

  async deleteAccount(params: {
    confirmationText: string;
    password?: string;
  }): Promise<{ ok: boolean; deleted: boolean }> {
    const res = await apiFetch<{ ok: boolean; deleted: boolean }>('/api/auth/account', {
      method: 'DELETE',
      body: JSON.stringify(params),
    });
    inMemorySessionToken = null;
    return res;
  },

  async getFriends(): Promise<FriendsBundle> {
    return apiFetch<FriendsBundle>('/api/friends', { method: 'GET' });
  },

  async searchFriends(q: string): Promise<{ results: PilotSearchResult[] }> {
    return apiFetch<{ results: PilotSearchResult[] }>(
      `/api/friends/search?q=${encodeURIComponent(q)}`,
      { method: 'GET' }
    );
  },

  async sendFriendRequest(params: {
    targetUserId?: string;
    targetPlayerUid?: string;
  }): Promise<{ ok: boolean; status: string; requestId: string }> {
    return apiFetch('/api/friends/request', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async respondFriendRequest(params: {
    requestId: string;
    action: 'ACCEPT' | 'DECLINE';
  }): Promise<{ ok: boolean; status: string }> {
    return apiFetch('/api/friends/respond', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async removeFriend(friendUserId: string): Promise<{ ok: boolean }> {
    return apiFetch(`/api/friends/${encodeURIComponent(friendUserId)}`, {
      method: 'DELETE',
    });
  },

  async getPublicPilotProfile(playerUid: string): Promise<PublicPilotProfile> {
    return apiFetch<PublicPilotProfile>(
      `/api/players/${encodeURIComponent(playerUid)}`,
      { method: 'GET' }
    );
  },
};
