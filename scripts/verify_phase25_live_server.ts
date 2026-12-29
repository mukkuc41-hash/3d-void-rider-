/**
 * VOID-RIDER 3D — PHASE 25 LIVE SERVER, CLOUD SYNC & MULTIPLAYER QA
 * Tests real HTTP SQLite persistence & real WebSocket matchmaking/sync on port 3000.
 */
import assert from 'node:assert/strict';
import WebSocket from 'ws';

const BASE = 'http://127.0.0.1:3000';
const WS_URL = 'ws://127.0.0.1:3000/ws';

async function waitForMsg(ws: WebSocket, predicate: (m: any) => boolean, timeoutMs = 4000): Promise<any> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('WS timeout waiting for message')), timeoutMs);
    const handler = (raw: WebSocket.RawData) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (predicate(msg)) {
          clearTimeout(timer);
          ws.off('message', handler);
          resolve(msg);
        }
      } catch {
        // ignore non-json
      }
    };
    ws.on('message', handler);
  });
}

async function run() {
  console.log('=== PHASE 25 LIVE SERVER & MULTIPLAYER QA ===');

  // 1. Health check
  const health = await (await fetch(`${BASE}/api/health`)).json();
  assert.equal(health.status, 'ok');
  console.log('  PASS  HTTP /api/health online');

  // 2. Cloud profile save & reload round-trip
  const pilotId = `qa_pilot_${Date.now()}`;
  const sampleProfile = { level: 4, credits: 7777, elo: 1280, preferredClassId: 'ENERGY_CRUISER' };
  const saveRes = await fetch(`${BASE}/api/juggernaut/profile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pilotId, profile: sampleProfile }),
  });
  const saveJson = await saveRes.json();
  assert.equal(saveRes.status, 200);
  assert.equal(saveJson.ok, true);

  const getRes = await fetch(`${BASE}/api/juggernaut/profile/${pilotId}`);
  const getJson = await getRes.json();
  assert.equal(getRes.status, 200);
  assert.equal(getJson.profile.credits, 7777);
  assert.equal(getJson.profile.preferredClassId, 'ENERGY_CRUISER');

  const missingRes = await fetch(`${BASE}/api/juggernaut/profile/nonexistent_pilot_xyz`);
  assert.equal(missingRes.status, 404);
  console.log('  PASS  Cloud Profile Sync POST/GET round-trip & 404 guard');

  // 3. Match result + Elo + duplicate-reward protection + history + report
  const matchId = `qa_match_${Date.now()}`;
  const mr1 = await (await fetch(`${BASE}/api/juggernaut/match-result`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      matchId,
      pilotId,
      pilotName: 'QAPilot',
      variantId: 'TITAN_CLASH',
      arenaId: 'COLOSSUS_ARENA',
      shipClassId: 'HEAVY_ASSAULT',
      ranked: true,
      victory: true,
      kills: 2,
      deaths: 0,
      damageDealt: 1450,
      durationSec: 112,
    }),
  })).json();
  assert.equal(mr1.ok, true);
  assert.equal(mr1.duplicateBlocked, false);
  assert.ok(mr1.eloDelta > 0);

  const mr2 = await (await fetch(`${BASE}/api/juggernaut/match-result`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      matchId,
      pilotId,
      pilotName: 'QAPilot',
      variantId: 'TITAN_CLASH',
      arenaId: 'COLOSSUS_ARENA',
      shipClassId: 'HEAVY_ASSAULT',
      ranked: true,
      victory: true,
      kills: 2,
      deaths: 0,
      damageDealt: 1450,
      durationSec: 112,
    }),
  })).json();
  assert.equal(mr2.duplicateBlocked, true);

  const hist = await (await fetch(`${BASE}/api/juggernaut/history?pilotId=${pilotId}`)).json();
  assert.ok(Array.isArray(hist.matches) && hist.matches.length === 1);

  const rep = await (await fetch(`${BASE}/api/juggernaut/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reporterName: 'QA1', targetName: 'QA2', reason: 'Test conduct report', roomCode: 'TEST01' }),
  })).json();
  assert.equal(rep.ok, true);
  console.log('  PASS  Match Result Elo, Duplicate Block, History & Conduct Report');

  // 4. Real WebSocket Matchmaking + Chat + Queue Isolation + Authoritative Sync
  const ws1 = new WebSocket(WS_URL);
  const ws2 = new WebSocket(WS_URL);
  const ws3 = new WebSocket(WS_URL);

  await Promise.all([
    waitForMsg(ws1, (m) => m.type === 'CONNECTED'),
    waitForMsg(ws2, (m) => m.type === 'CONNECTED'),
    waitForMsg(ws3, (m) => m.type === 'CONNECTED'),
  ]);

  const variantTag = `TITAN_CLASH_${Date.now()}`;
  const room1Promise = waitForMsg(ws1, (m) => m.type === 'ROOM_JOINED' || m.type === 'ROOM_UPDATED');
  ws1.send(JSON.stringify({ type: 'JUGGERNAUT_QUEUE', name: 'PilotOne', variantId: variantTag, arenaId: 'COLOSSUS_ARENA', ranked: false }));
  const r1 = await room1Promise;
  const code1 = r1.room?.code;
  assert.ok(code1, 'Queue 1 should create room');

  // Second casual player in same variant MUST join code1
  const joinPromise = waitForMsg(ws2, (m) => m.type === 'ROOM_JOINED' || m.type === 'ROOM_UPDATED');
  ws2.send(JSON.stringify({ type: 'JUGGERNAUT_QUEUE', name: 'PilotTwo', variantId: variantTag, arenaId: 'COLOSSUS_ARENA', ranked: false }));
  const r2 = await joinPromise;
  assert.equal(r2.room?.code, code1, 'Matchmaking must pair casual players into same room');

  // Third RANKED player MUST NOT be placed into the CASUAL room
  const rankedPromise = waitForMsg(ws3, (m) => m.type === 'ROOM_JOINED' || m.type === 'ROOM_UPDATED');
  ws3.send(JSON.stringify({ type: 'JUGGERNAUT_QUEUE', name: 'PilotThree', variantId: variantTag, arenaId: 'COLOSSUS_ARENA', ranked: true }));
  const r3 = await rankedPromise;
  assert.notEqual(r3.room?.code, code1, 'Ranked queue must be isolated from Casual queue');

  // Team/room chat broadcast sync
  const chatRecv = waitForMsg(ws2, (m) => m.type === 'JUGGERNAUT_CHAT' && m.text === 'Ready for clash!');
  ws1.send(JSON.stringify({ type: 'JUGGERNAUT_CHAT', text: 'Ready for clash!', teamOnly: true }));
  const chatMsg = await chatRecv;
  assert.equal(chatMsg.teamOnly, true);

  ws1.close();
  ws2.close();
  ws3.close();
  console.log('  PASS  WebSocket Matchmaking, Ranked/Casual Isolation & Chat Sync');
  console.log('\nALL LIVE SERVER & MULTIPLAYER QA CHECKS PASSED!');
}

run().catch((err) => {
  console.error('QA FAILED:', err);
  process.exit(1);
});
