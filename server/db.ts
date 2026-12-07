import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'void_rider.sqlite');

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA synchronous = NORMAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE,
      username TEXT NOT NULL,
      username_lower TEXT UNIQUE NOT NULL,
      password_hash TEXT,
      auth_key_digest TEXT UNIQUE NOT NULL,
      auth_key_hash TEXT NOT NULL,
      auth_key_prefix TEXT NOT NULL,
      auth_key_suffix TEXT NOT NULL,
      auth_key_length INTEGER NOT NULL DEFAULT 256,
      is_guest INTEGER NOT NULL DEFAULT 0,
      session_version INTEGER NOT NULL DEFAULT 1,
      policy_version TEXT,
      policy_accepted_at INTEGER,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT UNIQUE NOT NULL,
      token_preview TEXT NOT NULL,
      session_version INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      revoked_at INTEGER,
      user_agent TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash);

    CREATE TABLE IF NOT EXISTS player_profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      profile_json TEXT NOT NULL,
      garage_json TEXT NOT NULL,
      settings_json TEXT NOT NULL,
      progress_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS friendships (
      id TEXT PRIMARY KEY,
      requester_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      addressee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK(status IN ('PENDING', 'ACCEPTED', 'DECLINED')),
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      UNIQUE(requester_id, addressee_id)
    );

    CREATE INDEX IF NOT EXISTS idx_friendships_requester ON friendships(requester_id);
    CREATE INDEX IF NOT EXISTS idx_friendships_addressee ON friendships(addressee_id);
  `);

  // Safe idempotent column migrations for existing void_rider.sqlite databases
  const cols = db.prepare(`PRAGMA table_info(users)`).all() as Array<{ name: string }>;
  const colNames = new Set(cols.map(c => c.name));

  if (!colNames.has('player_uid')) {
    db.exec(`ALTER TABLE users ADD COLUMN player_uid TEXT;`);
  }
  if (!colNames.has('avatar_url')) {
    db.exec(`ALTER TABLE users ADD COLUMN avatar_url TEXT NOT NULL DEFAULT 'preset:vanguard';`);
  }
  if (!colNames.has('bio')) {
    db.exec(`ALTER TABLE users ADD COLUMN bio TEXT NOT NULL DEFAULT '';`);
  }
  if (!colNames.has('visibility')) {
    db.exec(`ALTER TABLE users ADD COLUMN visibility TEXT NOT NULL DEFAULT 'PUBLIC';`);
  }
  if (!colNames.has('show_online_status')) {
    db.exec(`ALTER TABLE users ADD COLUMN show_online_status INTEGER NOT NULL DEFAULT 1;`);
  }
  if (!colNames.has('last_active_at')) {
    db.exec(`ALTER TABLE users ADD COLUMN last_active_at INTEGER NOT NULL DEFAULT 0;`);
  }
  if (!colNames.has('notification_prefs_json')) {
    db.exec(
      `ALTER TABLE users ADD COLUMN notification_prefs_json TEXT NOT NULL DEFAULT '{"achievements":true,"friendRequests":true,"raceInvites":true,"matchSummaries":true}';`
    );
  }

  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_users_player_uid ON users(player_uid);`);

  // Backfill player_uid for any legacy user rows missing one
  const missingUidRows = db
    .prepare(`SELECT id, created_at FROM users WHERE player_uid IS NULL OR player_uid = ''`)
    .all() as Array<{ id: string; created_at: number }>;
  if (missingUidRows.length > 0) {
    const updateUidStmt = db.prepare(`UPDATE users SET player_uid = ?, last_active_at = CASE WHEN last_active_at = 0 THEN ? ELSE last_active_at END WHERE id = ?`);
    for (const row of missingUidRows) {
      const compact = row.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-8).padStart(8, '0');
      const uid = `VRP-${compact.slice(0, 4)}-${compact.slice(4, 8)}`;
      updateUidStmt.run(uid, row.created_at || Date.now(), row.id);
    }
  }

  dbInstance = db;
  return db;
}

export function withTransaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = fn();
    db.exec('COMMIT;');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch {
      // ignore rollback errors
    }
    throw err;
  }
}
