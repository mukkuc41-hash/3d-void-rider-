import crypto from 'crypto';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32);

export function getSessionSecret(): Buffer {
  const envSecret = process.env.SESSION_SECRET;
  if (envSecret && envSecret.trim().length >= 16) {
    return crypto.createHash('sha256').update(envSecret.trim(), 'utf8').digest();
  }
  return EPHEMERAL_FALLBACK_SECRET;
}

/**
 * Generates an exact 256-digit cryptographic authentication key using CSPRNG.
 */
export function generate256CryptoDigits(): string {
  let digits = '';
  for (let i = 0; i < 256; i++) {
    digits += crypto.randomInt(0, 10).toString();
  }
  return digits;
}

export function isValid256CryptoKey(input: unknown): input is string {
  return typeof input === 'string' && /^[0-9]{256}$/.test(input.trim());
}

export function digestAuthKey256(key256: string): string {
  return crypto.createHash('sha256').update(key256, 'utf8').digest('hex');
}

export function hashSecretScrypt(secret: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifySecretScrypt(secret: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || typeof secret !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(secret, salt, 64, { N: 16384, r: 8, p: 1 });
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function maskAuthKey256(prefix: string, suffix: string, length = 256): string {
  return `${prefix} ••• (${length} digits) ••• ${suffix}`;
}

export interface GeneratedSessionToken {
  raw: string;
  hash: string;
  preview: string;
}

export function generateSessionToken(): GeneratedSessionToken {
  const randomPart = crypto.randomBytes(32).toString('base64url');
  const raw = `vr_${randomPart}`;
  const hash = hashSessionToken(raw);
  const preview = `${raw.slice(0, 7)}...${raw.slice(-5)}`;
  return { raw, hash, preview };
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

export const SESSION_COOKIE_NAME = 'vr_session';

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

export function buildSessionSetCookieHeader(rawToken: string, isHttps: boolean, maxAgeSeconds: number): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`,
    'HttpOnly',
  ];

  if (isHttps) {
    // Required for HTTPS iframe contexts in AI Studio
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }

  return parts.join('; ');
}

export function buildClearSessionCookieHeader(isHttps: boolean): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
  ];

  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }

  return parts.join('; ');
}
