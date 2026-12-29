/**
 * Comprehensive Automated Verification Suite — Universal Limited Life System
 *
 * Tests:
 *  1. Coverage of ALL 21 main game modes
 *  2. Coverage of ALL 10 Black Hole submodes (independent configurations)
 *  3. Juggernaut Combat (all 4 mode/role combinations + legacy)
 *  4. Convoy Guardian (Saviour & Hunters + objective failure without life loss)
 *  5. Time Trial & all additional playable experiences
 *  6. Configurable starting & maximum lives + runtime overrides
 *  7. Atomic life deduction, duplicate event-ID rejection, animation-lock guard
 *  8. Non-negative life floor & elimination at 0 lives
 *  9. Respawn allowed while lives > 0 vs blocked at 0 lives
 * 10. Strict knockout mode (SURVIVAL_ELIMINATION = 1 life, respawnEnabled = false)
 * 11. Retry / Reset restores starting lives without cross-mode leakage
 * 12. StopSession prevents life state leaking between modes
 * 13. Independent per-player life managers (multiplayer isolation)
 * 14. Authoritative server sync reconciliation & idempotency
 */

import assert from 'node:assert/strict';
import {
  LIFE_CONFIG_SEEDS,
  LimitedLifeManager,
  getAllRegisteredLifeConfigs,
  getLifeConfigSeed,
  resolveLifeRegistryKey,
} from '../src/game/lifeSystem';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`  FAIL  ${name}\n        ${err?.message || err}`);
  }
}

console.log('\n=== VOID-RIDER 3D UNIVERSAL LIMITED LIFE SYSTEM VERIFICATION ===\n');

const ALL_21_MODES = [
  'SINGULARITY_RUN',
  'NEON_CIRCUIT',
  'ASTEROID_RUN',
  'WORMHOLE_EXPRESS',
  'SOLAR_STORM',
  'GRAVITY_FREE',
  'PLASMA_STORM',
  'SKYLINE_RUSH',
  'DEBRIS_SURVIVAL',
  'QUANTUM_TIME_TRIAL',
  'ENERGY_HEIST',
  'DRONE_ASSAULT',
  'COLLAPSING_TRACK',
  'RING_RUNNER',
  'HYPERSPACE_SPRINT',
  'RIVAL_DUEL',
  'RELAY_RACE',
  'SURVIVAL_ELIMINATION',
  'COSMIC_TREASURE_HUNT',
  'VOID_CHAMPIONSHIP',
  'BLACK_HOLE',
];

const ALL_10_BH_SUBMODES = [
  'SINGULARITY_DESCENT',
  'GRAVITY_SLINGSHOT',
  'BLACK_HOLE_STORM',
  'COLLAPSING_ORBIT',
  'BLACK_HOLE_TREASURE_HUNT',
  'BLACK_HOLE_WARZONE',
  'EVENT_HORIZON_RUN',
  'BLACK_HOLE_MAZE',
  'SINGULARITY_RIVAL',
  'FINAL_COLLAPSE',
];

test('All 21 main game modes are independently registered', () => {
  for (const mode of ALL_21_MODES) {
    assert.ok(LIFE_CONFIG_SEEDS[mode], `Missing registry entry for mode: ${mode}`);
    const cfg = getLifeConfigSeed(mode);
    assert.equal(cfg.modeId, mode);
    assert.ok(cfg.startingLives >= 1 && cfg.startingLives <= cfg.maximumLives);
    assert.ok(cfg.failureConditions.length > 0);
  }
});

test('All 10 Black Hole submodes are independently registered by ID and number', () => {
  ALL_10_BH_SUBMODES.forEach((sub, idx) => {
    const keyById = resolveLifeRegistryKey('BLACK_HOLE', sub);
    const keyByNum = resolveLifeRegistryKey('BLACK_HOLE', idx + 1);
    assert.equal(keyById, `BLACK_HOLE::${sub}`);
    assert.equal(keyByNum, `BLACK_HOLE::${sub}`);
    assert.ok(LIFE_CONFIG_SEEDS[keyById], `Missing BH submode: ${sub}`);
    assert.equal(LIFE_CONFIG_SEEDS[keyById].category, 'BLACK_HOLE_SUBMODE');
  });
});

test('Juggernaut Combat variants & legacy mode are independently registered', () => {
  assert.equal(resolveLifeRegistryKey('JUGGERNAUT_COMBAT', 'APEX_PREDATOR::JUGGERNAUT'), 'JUGGERNAUT_APEX_JUGGERNAUT');
  assert.equal(resolveLifeRegistryKey('JUGGERNAUT_COMBAT', 'APEX_PREDATOR::HUNTER'), 'JUGGERNAUT_APEX_HUNTER');
  assert.equal(resolveLifeRegistryKey('JUGGERNAUT_COMBAT', 'SWARM_HUNT::BOSS'), 'JUGGERNAUT_SWARM_BOSS');
  assert.equal(resolveLifeRegistryKey('JUGGERNAUT_COMBAT', 'SWARM_HUNT::SURVIVOR'), 'JUGGERNAUT_SWARM_SURVIVOR');
  assert.ok(LIFE_CONFIG_SEEDS.JUGGERNAUT_LEGACY);
});

test('Convoy Guardian variants support objective failure without life loss', () => {
  const saviour = getLifeConfigSeed('CONVOY_GUARDIAN', 'SAVIOUR');
  const hunters = getLifeConfigSeed('CONVOY_GUARDIAN', 'HUNTERS');
  assert.equal(saviour.supportsObjectiveFailure, true);
  assert.equal(hunters.supportsObjectiveFailure, true);

  const mgr = new LimitedLifeManager();
  mgr.initSession('CONVOY_GUARDIAN', 'SAVIOUR');
  const before = mgr.getTelemetry().remainingLives;
  const afterObjFail = mgr.markObjectiveFailureWithoutLifeLoss();
  assert.equal(afterObjFail.remainingLives, before, 'Objective failure must NOT deduct player life');
  assert.equal(afterObjFail.livesConsumed, 0);
  assert.equal(afterObjFail.objectiveFailedWithoutLifeLoss, true);
});

test('Time Trial & additional experiences are registered', () => {
  for (const key of [
    'QUANTUM_TIME_TRIAL',
    'HYPERSPACE_GAUNTLET',
    'BOSS_DREADNOUGHT',
    'CUSTOM_TRACK',
    'STORY_MISSION',
    'MULTIPLAYER_RACE',
    'FREE_RIDE',
  ]) {
    assert.ok(LIFE_CONFIG_SEEDS[key], `Missing additional experience: ${key}`);
  }
  assert.equal(resolveLifeRegistryKey('TIME_TRIAL'), 'QUANTUM_TIME_TRIAL');
  assert.equal(resolveLifeRegistryKey('ELIMINATION'), 'SURVIVAL_ELIMINATION');
  assert.equal(resolveLifeRegistryKey('STANDARD'), 'NEON_CIRCUIT');
});

test('Atomic life deduction, duplicate event-ID rejection, and animation-lock guard', () => {
  const mgr = new LimitedLifeManager();
  mgr.initSession('NEON_CIRCUIT'); // 5 lives
  const r1 = mgr.deductLife('ASTEROID IMPACT', 'evt-1');
  assert.equal(r1.deducted, true);
  assert.equal(r1.remainingLives, 4);
  assert.equal(r1.respawnAllowed, true);
  assert.equal(r1.eliminated, false);

  // Same eventId rejected
  const rDup = mgr.deductLife('ASTEROID IMPACT', 'evt-1');
  assert.equal(rDup.deducted, false);
  assert.equal(rDup.duplicateBlocked, true);
  assert.equal(mgr.getRemainingLives(), 4);

  // Different event while still respawning (deductionLock active) rejected
  const rLocked = mgr.deductLife('BARRIER HIT', 'evt-2');
  assert.equal(rLocked.deducted, false);
  assert.equal(rLocked.duplicateBlocked, true);
  assert.equal(mgr.getRemainingLives(), 4);

  // After respawn completes, next life can be deducted
  mgr.completeRespawn();
  const rNext = mgr.deductLife('BARRIER HIT', 'evt-3');
  assert.equal(rNext.deducted, true);
  assert.equal(rNext.remainingLives, 3);
});

test('Zero lives triggers permanent elimination and clamps at 0 (no negative lives)', () => {
  const mgr = new LimitedLifeManager();
  mgr.initSession('BLACK_HOLE', 'EVENT_HORIZON_RUN'); // 2 lives
  const r1 = mgr.deductLife('HORIZON SHEAR', 'bh-1');
  assert.equal(r1.remainingLives, 1);
  assert.equal(mgr.getTelemetry().isCritical, true);
  mgr.completeRespawn();

  const r2 = mgr.deductLife('HORIZON COLLAPSE', 'bh-2');
  assert.equal(r2.remainingLives, 0);
  assert.equal(r2.eliminated, true);
  assert.equal(r2.respawnAllowed, false);
  assert.equal(mgr.isEliminated(), true);

  // Subsequent destruction cannot push lives below 0
  const r3 = mgr.deductLife('EXTRA HIT', 'bh-3');
  assert.equal(r3.deducted, false);
  assert.equal(mgr.getRemainingLives(), 0);
  assert.equal(mgr.getTelemetry().livesConsumed, 2);
});

test('SURVIVAL_ELIMINATION is strict 1-life knockout with no respawn', () => {
  const mgr = new LimitedLifeManager();
  mgr.initSession('SURVIVAL_ELIMINATION');
  assert.equal(mgr.getRemainingLives(), 1);
  assert.equal(mgr.getConfig().respawnEnabled, false);
  const res = mgr.deductLife('ORBITAL CANNON', 'elim-1');
  assert.equal(res.eliminated, true);
  assert.equal(res.respawnAllowed, false);
  assert.equal(res.remainingLives, 0);
});

test('Retry resets configured starting lives cleanly and clears history/locks', () => {
  const mgr = new LimitedLifeManager();
  mgr.initSession('ASTEROID_RUN'); // 4 lives
  mgr.deductLife('HIT 1', 'a-1');
  mgr.completeRespawn();
  mgr.deductLife('HIT 2', 'a-2');
  assert.equal(mgr.getRemainingLives(), 2);

  const reset = mgr.resetSession();
  assert.equal(reset.remainingLives, 4);
  assert.equal(reset.livesConsumed, 0);
  assert.equal(reset.isEliminated, false);
  assert.equal(reset.lossHistory.length, 0);
});

test('Mode switching & runtime overrides do not leak across experiences', () => {
  const mgr = new LimitedLifeManager();
  mgr.setCustomOverride('DEBRIS_SURVIVAL', undefined, { startingLives: 7, maximumLives: 7 });
  mgr.initSession('DEBRIS_SURVIVAL');
  assert.equal(mgr.getRemainingLives(), 7);
  mgr.deductLife('DEBRIS', 'd-1');
  mgr.stopSession();
  assert.equal(mgr.isActive(), false);

  mgr.initSession('SINGULARITY_RUN');
  assert.equal(mgr.getRemainingLives(), 3);
  assert.equal(mgr.getTelemetry().livesConsumed, 0);
  assert.equal(mgr.getTelemetry().lossHistory.length, 0);
  mgr.clearCustomOverrides();
});

test('Independent multiplayer managers & authoritative server reconciliation', () => {
  const p1 = new LimitedLifeManager();
  const p2 = new LimitedLifeManager();
  p1.initSession('MULTIPLAYER_RACE');
  p2.initSession('MULTIPLAYER_RACE');

  p1.deductLife('COLLISION', 'p1-e1');
  assert.equal(p1.getRemainingLives(), 2);
  assert.equal(p2.getRemainingLives(), 3, 'Player 1 life loss must not affect Player 2');

  // Reconcile p2 from server snapshot
  p2.syncFromServer({ lives: 1, maxLives: 3, startingLives: 3, livesConsumed: 2, isEliminated: false, eventId: 'srv-p2-1', reason: 'WALL HIT' });
  assert.equal(p2.getRemainingLives(), 1);
  assert.equal(p2.getTelemetry().isCritical, true);
  // Replay same server eventId -> ignored
  p2.syncFromServer({ lives: 0, maxLives: 3, startingLives: 3, livesConsumed: 3, isEliminated: true, eventId: 'srv-p2-1', reason: 'DUP' });
  assert.equal(p2.getRemainingLives(), 1, 'Duplicate server eventId must be ignored');
});

test('All registered configs expose valid counts & metadata', () => {
  const all = getAllRegisteredLifeConfigs();
  assert.ok(all.length >= 43, `Expected >= 43 total registered experiences, got ${all.length}`);
  for (const cfg of all) {
    assert.ok(cfg.experienceName.length > 0);
    assert.ok(cfg.startingLives >= 1);
    assert.ok(cfg.maximumLives >= cfg.startingLives);
  }
});

console.log(`\nSummary: ${passed} passed, ${failed} failed (Total registered experiences: ${getAllRegisteredLifeConfigs().length})\n`);
if (failed > 0) process.exit(1);
