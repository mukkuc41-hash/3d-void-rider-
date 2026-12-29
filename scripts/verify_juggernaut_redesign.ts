/**
 * VOID-RIDER 3D — JUGGERNAUT REDESIGN AUTOMATED VERIFICATION SUITE (PHASE 25)
 */
import assert from 'node:assert/strict';
import {
  SPACESHIP_CLASS_LIST,
  COSMETIC_PRESETS,
  getShipClassDef,
  getUpgradeMultiplier,
} from '../src/game/juggernaut/juggernautClasses';
import {
  JUGGERNAUT_VARIANT_LIST,
  JUGGERNAUT_ARENA_LIST,
  TRAINING_MODULES,
} from '../src/game/juggernaut/juggernautVariants';
import {
  createInitialComponents,
  createInitialFlightState,
  createInitialReactor,
  createInitialShields,
  createInitialTransformation,
  applyLayeredDamage,
  resolveShieldArc,
  getComponentPerformanceMultipliers,
  setReactorPreset,
  addReactorHeat,
  activateEmergencyPower,
  tickReactorAndShields,
  tryAdvanceTransformation,
  tickTransformation,
  computePredictiveLeadPoint,
  selectMultiTargets,
  pickSafeSpawnPosition,
  getTotalShield,
} from '../src/game/juggernaut/juggernautSystems';
import {
  AI_DIFFICULTY_LIST,
  AI_PERSONALITY_LIST,
  decideAITactics,
} from '../src/game/juggernaut/juggernautAI';
import {
  createDefaultJuggernautProfile,
  applyMatchCompletion,
  calculateEloDelta,
  unlockShipClass,
  upgradeShipClass,
} from '../src/game/juggernaut/juggernautProgression';
import { resolveLifeRegistryKey, LIFE_CONFIG_SEEDS } from '../src/game/lifeSystem';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  PASS  ${name}`);
}

console.log('=== VOID-RIDER 3D JUGGERNAUT REDESIGN VERIFICATION ===');

test('1. All 7 Match Variants defined (2 RELEASED + 5 VALIDATED) & lifeSystem wired', () => {
  assert.equal(JUGGERNAUT_VARIANT_LIST.length, 7);
  const released = JUGGERNAUT_VARIANT_LIST.filter((v) => v.releaseStatus === 'RELEASED').map((v) => v.id);
  assert.deepEqual(released.sort(), ['APEX_PREDATOR', 'SWARM_HUNT']);
  for (const v of JUGGERNAUT_VARIANT_LIST) {
    assert.ok(v.teams.length >= 1);
    assert.ok(v.victoryConditions.length >= 1);
    const key = resolveLifeRegistryKey(
      'JUGGERNAUT_COMBAT',
      v.id === 'APEX_PREDATOR' || v.id === 'SWARM_HUNT' ? `${v.id}::${v.teams[0].defaultRole}` : v.id
    );
    assert.ok(LIFE_CONFIG_SEEDS[key], `Missing lifeSystem seed for ${v.id} (${key})`);
  }
});

test('2. All 10 Spaceship Classes defined with 4 weapon slots & transformations', () => {
  assert.equal(SPACESHIP_CLASS_LIST.length, 10);
  for (const c of SPACESHIP_CLASS_LIST) {
    assert.ok(c.weapons.PRIMARY && c.weapons.SECONDARY && c.weapons.SPECIAL && c.weapons.SIGNATURE);
    assert.ok(c.transformationStages.length >= 2);
    assert.ok(c.coreStats.maxHull > 0 && c.coreStats.maxShieldTotal > 0);
    assert.ok(getUpgradeMultiplier(c, 5) > getUpgradeMultiplier(c, 0));
  }
  assert.ok(COSMETIC_PRESETS.length >= 5);
  // Ensure cosmetics contain zero stat fields
  for (const p of COSMETIC_PRESETS) {
    assert.equal((p as any).damageBonus, undefined);
    assert.equal((p as any).speedBonus, undefined);
  }
});

test('3. Directional Shields, Armor Mitigation & Layered Component Damage', () => {
  const cls = getShipClassDef('HEAVY_ASSAULT');
  const comps = createInitialComponents(cls);
  const shields = createInitialShields(cls);
  const arcFront = resolveShieldArc({ x: 0, y: 0, z: -1 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: -100 }, { x: 0, y: 0, z: 0 });
  const arcRear = resolveShieldArc({ x: 0, y: 0, z: -1 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 100 }, { x: 0, y: 0, z: 0 });
  assert.equal(arcFront, 'FRONT');
  assert.equal(arcRear, 'REAR');

  const r1 = applyLayeredDamage(50, 'FRONT', comps, shields, cls, cls.transformationStages[0], { rng: () => 0.1 });
  assert.equal(r1.shieldAbsorbed, 50);
  assert.equal(r1.hullDamage, 0);

  const r2 = applyLayeredDamage(300, 'REAR', comps, shields, cls, cls.transformationStages[0], {
    componentFocusBias: 'ENGINES',
    rng: () => 0.1,
  });
  assert.ok(r2.armorMitigated > 0);
  assert.ok(r2.hullDamage > 0);
  assert.ok(comps.engines < 100);
  const perf = getComponentPerformanceMultipliers(comps);
  assert.ok(perf.speedMult < 1.0, 'Damaged engines must reduce ship speed');
});

test('4. Reactor Energy Distribution, Overheat Lockout & Emergency Power', () => {
  const cls = getShipClassDef('ENERGY_CRUISER');
  const reactor = createInitialReactor(cls);
  const shields = createInitialShields(cls);
  const comps = createInitialComponents(cls);

  for (const preset of ['BALANCED', 'WEAPONS', 'SHIELDS', 'ENGINES'] as const) {
    const d = setReactorPreset(reactor, preset);
    assert.equal(d.weapons + d.shields + d.engines, 100);
  }
  const overheated = addReactorHeat(reactor, reactor.maxHeat + 10);
  assert.equal(overheated, true);
  assert.equal(reactor.overheated, true);

  assert.equal(activateEmergencyPower(reactor), true);
  assert.equal(reactor.overheated, false);
  assert.equal(reactor.emergencyPowerActive, true);

  const shieldBefore = getTotalShield(shields);
  shields.front = Math.max(0, shields.front - 40);
  tickReactorAndShields(2.0, reactor, shields, comps, cls, cls.transformationStages[0], true, true);
  assert.ok(getTotalShield(shields) > shieldBefore - 40, 'Repair station & regen must recover shields');
});

test('5. Multi-Stage Transformation Manual & Auto Triggers', () => {
  const cls = getShipClassDef('HEAVY_ASSAULT');
  const reactor = createInitialReactor(cls);
  const tf = createInitialTransformation(cls);
  const comps = createInitialComponents(cls);

  const shift = tryAdvanceTransformation(tf, cls, reactor);
  assert.equal(shift.changed, true);
  assert.equal(tf.currentStage, 1);

  // Trigger AUTO_LOW_HULL stage 2
  comps.hull = comps.maxHull * 0.25;
  const autoRes = tickTransformation(0.1, tf, cls, reactor, comps);
  assert.equal(autoRes.autoChanged, true);
  assert.equal(tf.currentStage, 2);
});

test('6. Predictive Lead, Multi-Target Selection & Anti-Spawn-Camp Selector', () => {
  const lead = computePredictiveLeadPoint(
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: -200 },
    { x: 100, y: 0, z: 0 },
    400
  );
  assert.ok(lead.x > 40, 'Predictive lead must offset along target velocity');

  const targets = selectMultiTargets(
    'me',
    'ALPHA',
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: -1 },
    [
      { id: 'ally', position: { x: 0, y: 0, z: -100 }, isAlive: true, faction: 'ALPHA' },
      { id: 'e1', position: { x: 0, y: 0, z: -250 }, isAlive: true, faction: 'BETA' },
      { id: 'e2', position: { x: 40, y: 0, z: -300 }, isAlive: true, faction: 'BETA' },
      { id: 'behind', position: { x: 0, y: 0, z: 200 }, isAlive: true, faction: 'BETA' },
    ],
    600,
    3,
    false
  );
  assert.equal(targets.length, 2);
  assert.equal(targets[0].id, 'e1');

  const spawn = pickSafeSpawnPosition(
    [{ x: -500, y: 40, z: 0 }, { x: 500, y: 40, z: 0 }],
    [{ x: -480, y: 40, z: 0 }]
  );
  assert.equal(spawn.x, 500);
});

test('7. All 6 AI Difficulties & Personalities (Zero Stat Cheats)', () => {
  assert.equal(AI_DIFFICULTY_LIST.length, 6);
  assert.equal(AI_PERSONALITY_LIST.length, 6);
  const cls = getShipClassDef('LONG_RANGE_DESTROYER');
  const easy = decideAITactics({
    difficulty: 'EASY',
    personality: 'SNIPER',
    components: createInitialComponents(cls),
    shields: createInitialShields(cls),
    reactorEnergyPct: 0.8,
    reactorHeatPct: 0.2,
    currentStage: 0,
    maxStage: 1,
    preferredRange: 500,
    targets: [{ id: 't1', healthPct: 0.6, distance: 450, isTitan: true, isPlayer: true, threatScore: 0.8 }],
    nearestRepairDist: 600,
    underFireRecently: true,
    playerMomentumRatio: 1.5,
    rng: 0.01,
  });
  const insane = decideAITactics({
    difficulty: 'INSANE',
    personality: 'SNIPER',
    components: createInitialComponents(cls),
    shields: createInitialShields(cls),
    reactorEnergyPct: 0.8,
    reactorHeatPct: 0.2,
    currentStage: 0,
    maxStage: 1,
    preferredRange: 500,
    targets: [{ id: 't1', healthPct: 0.6, distance: 450, isTitan: true, isPlayer: true, threatScore: 0.8 }],
    nearestRepairDist: 600,
    underFireRecently: true,
    playerMomentumRatio: 1.5,
    rng: 0.01,
  });
  assert.ok(insane.effectiveLeadAccuracy > easy.effectiveLeadAccuracy);
  assert.ok(insane.effectiveSpreadRad < easy.effectiveSpreadRad);
});

test('8. All 5 Space Arenas & 12 Optional Training Modules', () => {
  assert.equal(JUGGERNAUT_ARENA_LIST.length, 5);
  assert.equal(TRAINING_MODULES.length, 12);
  for (const a of JUGGERNAUT_ARENA_LIST) {
    assert.ok(a.repairStationCount >= 2);
    assert.ok(a.destructibleCount >= 6);
    assert.ok(a.dynamicEvents.length >= 2);
  }
});

test('9. Progression, Elo Rating, Unlocks, Upgrades & Duplicate-Reward Protection', () => {
  const profile = createDefaultJuggernautProfile();
  assert.ok(calculateEloDelta(1200, 1200, true) > 0);
  assert.ok(calculateEloDelta(1200, 1200, false) < 0);

  const r1 = applyMatchCompletion(profile, {
    matchId: 'match_unique_1',
    variantId: 'APEX_PREDATOR',
    arenaId: 'ORBITAL_WARZONE',
    shipClassId: 'HEAVY_ASSAULT',
    difficulty: 'HARD',
    ranked: true,
    victory: true,
    reason: 'Won',
    durationSec: 120,
    kills: 3,
    deaths: 0,
    damageDealt: 1800,
    damageTaken: 400,
    componentHits: 4,
    transformationsUsed: 2,
    accuracyPercent: 64,
  });
  assert.equal(r1.applied, true);
  assert.ok(r1.eloDelta > 0);

  const rDup = applyMatchCompletion(profile, {
    matchId: 'match_unique_1',
    variantId: 'APEX_PREDATOR',
    arenaId: 'ORBITAL_WARZONE',
    shipClassId: 'HEAVY_ASSAULT',
    difficulty: 'HARD',
    ranked: true,
    victory: true,
    reason: 'Won',
    durationSec: 120,
    kills: 3,
    deaths: 0,
    damageDealt: 1800,
    damageTaken: 400,
    componentHits: 4,
    transformationsUsed: 2,
    accuracyPercent: 64,
  });
  assert.equal(rDup.duplicateBlocked, true);
  assert.equal(rDup.creditsEarned, 0);

  profile.level = 5;
  profile.credits = 5000;
  assert.equal(unlockShipClass(profile, 'TACTICAL_COMMAND').ok, true);
  assert.equal(upgradeShipClass(profile, 'HEAVY_ASSAULT').ok, true);
});

test('10. Flight Runtime Initialization Check', () => {
  const cls = getShipClassDef('HIGH_SPEED_INTERCEPTOR');
  const fl = createInitialFlightState(cls);
  assert.equal(fl.boostMax, cls.flightProfile.boostCapacity);
  assert.equal(fl.boostChainCount, 0);
});

console.log(`\nALL ${passed}/10 JUGGERNAUT REDESIGN TESTS PASSED!`);
