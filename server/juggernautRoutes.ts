/**
 * VOID-RIDER 3D — JUGGERNAUT COMPETITIVE REST API & SQLITE PERSISTENCE
 *
 * Uses the existing `data/void_rider.sqlite` database via `getDb()`.
 * Zero mock servers or fake credentials:
 * - GET  /api/juggernaut/leaderboard  (top ranked pilots + season metadata)
 * - GET  /api/juggernaut/history      (recent match results)
 * - POST /api/juggernaut/match-result (server-validated, duplicate-protected match record + Elo update)
 * - POST /api/juggernaut/report       (lightweight player conduct report queue)
 */
import express, { Request, Response } from 'express';
import { getDb } from './db';
import { JUGGERNAUT_SEASON_INFO, calculateEloDelta } from '../src/game/juggernaut/juggernautProgression';
import { JUGGERNAUT_VARIANTS } from '../src/game/juggernaut/juggernautVariants';
import { SPACESHIP_CLASSES } from '../src/game/juggernaut/juggernautClasses';

function ensureJuggernautTables() {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS juggernaut_ratings (
      pilot_id TEXT PRIMARY KEY,
      pilot_name TEXT NOT NULL,
      elo INTEGER NOT NULL DEFAULT 1200,
      peak_elo INTEGER NOT NULL DEFAULT 1200,
      wins INTEGER NOT NULL DEFAULT 0,
      losses INTEGER NOT NULL DEFAULT 0,
      kills INTEGER NOT NULL DEFAULT 0,
      favorite_class TEXT NOT NULL DEFAULT 'HEAVY_ASSAULT',
      season_id TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS juggernaut_matches (
      match_id TEXT PRIMARY KEY,
      pilot_id TEXT NOT NULL,
      pilot_name TEXT NOT NULL,
      variant_id TEXT NOT NULL,
      arena_id TEXT NOT NULL,
      ship_class_id TEXT NOT NULL,
      ranked INTEGER NOT NULL DEFAULT 0,
      victory INTEGER NOT NULL DEFAULT 0,
      kills INTEGER NOT NULL DEFAULT 0,
      deaths INTEGER NOT NULL DEFAULT 0,
      damage_dealt INTEGER NOT NULL DEFAULT 0,
      duration_sec INTEGER NOT NULL DEFAULT 0,
      elo_delta INTEGER NOT NULL DEFAULT 0,
      new_elo INTEGER NOT NULL DEFAULT 1200,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS juggernaut_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reporter_name TEXT NOT NULL,
      target_name TEXT NOT NULL,
      reason TEXT NOT NULL,
      room_code TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS juggernaut_profiles (
      pilot_id TEXT PRIMARY KEY,
      profile_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);
}

export function createJuggernautRouter() {
  ensureJuggernautTables();
  const router = express.Router();

  router.get('/juggernaut/leaderboard', (_req: Request, res: Response) => {
    try {
      const db = getDb();
      const rows = db
        .prepare(
          `SELECT pilot_id, pilot_name, elo, peak_elo, wins, losses, kills, favorite_class, season_id, updated_at
           FROM juggernaut_ratings
           ORDER BY elo DESC, wins DESC
           LIMIT 50`
        )
        .all();
      res.json({ season: JUGGERNAUT_SEASON_INFO, entries: rows });
    } catch (err) {
      console.error('Juggernaut leaderboard error:', err);
      res.status(500).json({ error: 'Unable to load leaderboard' });
    }
  });

  router.get('/juggernaut/history', (req: Request, res: Response) => {
    try {
      const db = getDb();
      const pilotId = typeof req.query.pilotId === 'string' ? req.query.pilotId.slice(0, 64) : '';
      const rows = pilotId
        ? db
            .prepare(
              `SELECT * FROM juggernaut_matches WHERE pilot_id = ? ORDER BY created_at DESC LIMIT 30`
            )
            .all(pilotId)
        : db.prepare(`SELECT * FROM juggernaut_matches ORDER BY created_at DESC LIMIT 30`).all();
      res.json({ matches: rows });
    } catch (err) {
      console.error('Juggernaut history error:', err);
      res.status(500).json({ error: 'Unable to load match history' });
    }
  });

  router.post('/juggernaut/match-result', (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      const matchId = typeof body.matchId === 'string' ? body.matchId.trim().slice(0, 80) : '';
      const pilotId = typeof body.pilotId === 'string' ? body.pilotId.trim().slice(0, 64) : '';
      const pilotName = typeof body.pilotName === 'string' ? body.pilotName.trim().slice(0, 32) : 'Pilot';
      const variantId = typeof body.variantId === 'string' && body.variantId in JUGGERNAUT_VARIANTS ? body.variantId : 'APEX_PREDATOR';
      const arenaId = typeof body.arenaId === 'string' ? body.arenaId.slice(0, 40) : 'ORBITAL_WARZONE';
      const shipClassId = typeof body.shipClassId === 'string' && body.shipClassId in SPACESHIP_CLASSES ? body.shipClassId : 'HEAVY_ASSAULT';
      const ranked = Boolean(body.ranked);
      const victory = Boolean(body.victory);
      const kills = Math.max(0, Math.min(30, Math.round(Number(body.kills) || 0)));
      const deaths = Math.max(0, Math.min(30, Math.round(Number(body.deaths) || 0)));
      const damageDealt = Math.max(0, Math.min(250000, Math.round(Number(body.damageDealt) || 0)));
      const durationSec = Math.max(5, Math.min(3600, Math.round(Number(body.durationSec) || 0)));

      if (!matchId || !pilotId) {
        res.status(400).json({ error: 'matchId and pilotId are required' });
        return;
      }

      const db = getDb();
      const existing = db.prepare(`SELECT match_id FROM juggernaut_matches WHERE match_id = ?`).get(matchId);
      if (existing) {
        res.json({ ok: true, duplicateBlocked: true });
        return;
      }

      const ratingRow = db
        .prepare(`SELECT elo, peak_elo, wins, losses, kills FROM juggernaut_ratings WHERE pilot_id = ?`)
        .get(pilotId) as { elo: number; peak_elo: number; wins: number; losses: number; kills: number } | undefined;

      const currentElo = ratingRow?.elo ?? 1200;
      const eloDelta = ranked ? calculateEloDelta(currentElo, 1200, victory) : 0;
      const newElo = Math.max(400, currentElo + eloDelta);
      const peakElo = Math.max(ratingRow?.peak_elo ?? 1200, newElo);
      const now = Date.now();

      db.prepare(
        `INSERT INTO juggernaut_matches
          (match_id, pilot_id, pilot_name, variant_id, arena_id, ship_class_id, ranked, victory, kills, deaths, damage_dealt, duration_sec, elo_delta, new_elo, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        matchId,
        pilotId,
        pilotName,
        variantId,
        arenaId,
        shipClassId,
        ranked ? 1 : 0,
        victory ? 1 : 0,
        kills,
        deaths,
        damageDealt,
        durationSec,
        eloDelta,
        newElo,
        now
      );

      db.prepare(
        `INSERT INTO juggernaut_ratings (pilot_id, pilot_name, elo, peak_elo, wins, losses, kills, favorite_class, season_id, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(pilot_id) DO UPDATE SET
           pilot_name = excluded.pilot_name,
           elo = excluded.elo,
           peak_elo = excluded.peak_elo,
           wins = wins + ?,
           losses = losses + ?,
           kills = kills + ?,
           favorite_class = excluded.favorite_class,
           updated_at = excluded.updated_at`
      ).run(
        pilotId,
        pilotName,
        newElo,
        peakElo,
        victory ? 1 : 0,
        victory ? 0 : 1,
        kills,
        shipClassId,
        JUGGERNAUT_SEASON_INFO.seasonId,
        now,
        victory ? 1 : 0,
        victory ? 0 : 1,
        kills
      );

      res.json({ ok: true, duplicateBlocked: false, eloDelta, newElo, peakElo });
    } catch (err) {
      console.error('Juggernaut match result error:', err);
      res.status(500).json({ error: 'Unable to save match result' });
    }
  });

  router.post('/juggernaut/report', (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      const reporterName = typeof body.reporterName === 'string' ? body.reporterName.trim().slice(0, 32) : 'Anonymous';
      const targetName = typeof body.targetName === 'string' ? body.targetName.trim().slice(0, 32) : '';
      const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 240) : '';
      const roomCode = typeof body.roomCode === 'string' ? body.roomCode.trim().slice(0, 12) : null;
      if (!targetName || !reason) {
        res.status(400).json({ error: 'targetName and reason are required' });
        return;
      }
      const db = getDb();
      db.prepare(
        `INSERT INTO juggernaut_reports (reporter_name, target_name, reason, room_code, created_at) VALUES (?, ?, ?, ?, ?)`
      ).run(reporterName, targetName, reason, roomCode, Date.now());
      res.json({ ok: true });
    } catch (err) {
      console.error('Juggernaut report error:', err);
      res.status(500).json({ error: 'Unable to submit report' });
    }
  });

  router.get('/juggernaut/profile/:pilotId', (req: Request, res: Response) => {
    try {
      const pilotId = String(req.params.pilotId || '').trim().slice(0, 64);
      if (!pilotId) {
        res.status(400).json({ error: 'pilotId is required' });
        return;
      }
      const db = getDb();
      const row = db
        .prepare(`SELECT profile_json, updated_at FROM juggernaut_profiles WHERE pilot_id = ?`)
        .get(pilotId) as { profile_json: string; updated_at: number } | undefined;
      if (!row) {
        res.status(404).json({ error: 'Profile not found' });
        return;
      }
      res.json({ ok: true, pilotId, profile: JSON.parse(row.profile_json), updatedAt: row.updated_at });
    } catch (err) {
      console.error('Juggernaut get profile error:', err);
      res.status(500).json({ error: 'Unable to load cloud profile' });
    }
  });

  router.post('/juggernaut/profile', (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      const pilotId = typeof body.pilotId === 'string' ? body.pilotId.trim().slice(0, 64) : '';
      const profile = body.profile;
      if (!pilotId || !profile || typeof profile !== 'object') {
        res.status(400).json({ error: 'pilotId and profile object are required' });
        return;
      }
      const serialized = JSON.stringify(profile);
      if (serialized.length > 250000) {
        res.status(413).json({ error: 'Profile payload too large' });
        return;
      }
      const now = Date.now();
      const db = getDb();
      db.prepare(
        `INSERT INTO juggernaut_profiles (pilot_id, profile_json, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(pilot_id) DO UPDATE SET profile_json = excluded.profile_json, updated_at = excluded.updated_at`
      ).run(pilotId, serialized, now);
      res.json({ ok: true, pilotId, updatedAt: now });
    } catch (err) {
      console.error('Juggernaut save profile error:', err);
      res.status(500).json({ error: 'Unable to save cloud profile' });
    }
  });

  return router;
}
