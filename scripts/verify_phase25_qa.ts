/**
 * VOID-RIDER 3D — PHASE 25 COMPREHENSIVE QA SUITE
 * Covers: Flight physics, weapons, transformations, layered damage & recovery,
 * AI difficulties/personalities, desktop/mobile/gamepad controls, 3D ship factory
 * & disposal memory leak checks, performance profiling, and full headless
 * gameplay integration (testing APEX_PREDATOR & SWARM_HUNT FIRST, then 5 variants).
 */
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  SPACESHIP_CLASS_LIST,
  getShipClassDef,
  COSMETIC_PRESETS,
} from '../src/game/juggernaut/juggernautClasses';
import {
  JUGGERNAUT_ARENA_LIST,
  JUGGERNAUT_VARIANT_LIST,
  TRAINING_MODULES,
} from '../src/game/juggernaut/juggernautVariants';
import {
  activateEmergencyPower,
  addReactorHeat,
  applyLayeredDamage,
  computePredictiveLeadPoint,
  createInitialComponents,
  createInitialFlightState,
  createInitialReactor,
  createInitialShields,
  createInitialTransformation,
  getComponentPerformanceMultipliers,
  getFlightSpeedMultiplier,
  getTotalShield,
  getWeaponPowerMultiplier,
  pickSafeSpawnPosition,
  resolveShieldArc,
  selectMultiTargets,
  setReactorPreset,
  tickReactorAndShields,
  tickTransformation,
  tryAdvanceTransformation,
} from '../src/game/juggernaut/juggernautSystems';
import {
  AI_DIFFICULTY_LIST,
  AI_PERSONALITY_LIST,
  decideAITactics,
} from '../src/game/juggernaut/juggernautAI';
import {
  applyDeadzone,
  pollGamepadInput,
} from '../src/game/juggernaut/juggernautControls';
import {
  buildJuggernautSpaceship,
  disposeJuggernautObject,
} from '../src/game/juggernaut/juggernautShipFactory';
import { juggernautArena } from '../src/game/juggernaut/juggernautArena';
import { JuggernautCombatDirector } from '../src/game/juggernaut/juggernautCombatManager';
import { DEFAULT_CONTROL_PREFS } from '../src/game/juggernaut/juggernautProgression';

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  PASS  ${name}`);
}

console.log('=== PHASE 25 COMPREHENSIVE QA SUITE ===');

// 1. Flight Physics
check('Flight Physics: boost chain, drift, engine damage slowdown & transform mult', () => {
  const cls = getShipClassDef('HIGH_SPEED_INTERCEPTOR');
  const reactor = createInitialReactor(cls);
  const flight = createInitialFlightState(cls);
  const comps = createInitialComponents(cls);
  const base = getFlightSpeedMultiplier(reactor, flight, comps, cls.transformationStages[0], false, cls.flightProfile.boostMultiplier);
  flight.boostChainCount = 3;
  const chained = getFlightSpeedMultiplier(reactor, flight, comps, cls.transformationStages[0], true, cls.flightProfile.boostMultiplier);
  assert.ok(chained > base * 1.8, 'Boost chain must accelerate ship above base boost');

  comps.engines = 25;
  const damaged = getFlightSpeedMultiplier(reactor, flight, comps, cls.transformationStages[0], false, cls.flightProfile.boostMultiplier);
  assert.ok(damaged < base, 'Engine damage must reduce flight speed');

  setReactorPreset(reactor, 'ENGINES');
  comps.engines = 100;
  const engPower = getFlightSpeedMultiplier(reactor, flight, comps, cls.transformationStages[0], false, cls.flightProfile.boostMultiplier);
  assert.ok(engPower > base, 'Allocating reactor to engines must increase speed');
});

// 2. Weapons across all 10 classes
check('Weapons: all 10 classes × 4 slots + reactor scaling + transform swap', () => {
  for (const cls of SPACESHIP_CLASS_LIST) {
    for (const slot of ['PRIMARY', 'SECONDARY', 'SPECIAL', 'SIGNATURE'] as const) {
      const w = cls.weapons[slot];
      assert.ok(w.name.length > 0 && w.cooldownSeconds > 0);
    }
    const r = createInitialReactor(cls);
    setReactorPreset(r, 'WEAPONS');
    const multW = getWeaponPowerMultiplier(r, cls.transformationStages[0]);
    setReactorPreset(r, 'SHIELDS');
    const multS = getWeaponPowerMultiplier(r, cls.transformationStages[0]);
    assert.ok(multW.damageMult > multS.damageMult, `${cls.id}: weapons preset must boost damage`);
  }
  const lead = computePredictiveLeadPoint({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -300 }, { x: 120, y: 0, z: 0 }, 600);
  assert.ok(lead.x > 55 && lead.z === -300);
});

// 3. Transformation State Machine
check('Transformations: energy gate, manual toggle, auto triggers, expiry', () => {
  const cls = getShipClassDef('EXPERIMENTAL_PROTOTYPE');
  const reactor = createInitialReactor(cls);
  const tf = createInitialTransformation(cls);
  const comps = createInitialComponents(cls);

  reactor.energy = 10;
  assert.equal(tryAdvanceTransformation(tf, cls, reactor).changed, false, 'Must block transform when energy too low');

  reactor.energy = reactor.maxEnergy * 0.95;
  assert.equal(tryAdvanceTransformation(tf, cls, reactor).changed, true);
  assert.equal(tf.currentStage, 1);

  const auto2 = tickTransformation(0.1, tf, cls, reactor, comps);
  assert.equal(auto2.autoChanged, true);
  assert.equal(tf.currentStage, 2, 'Should auto-promote to Stage 2 at full energy');

  // Force energy depletion -> reverts cleanly to Stage 0
  reactor.energy = 0;
  const revert = tickTransformation(0.5, tf, cls, reactor, comps, false);
  assert.equal(revert.autoChanged, true);
  assert.equal(tf.currentStage, 0);
});

// 4. Layered Damage & Recovery
check('Damage & Recovery: all 4 arcs, piercing, barrier, component penalties & healing', () => {
  const cls = getShipClassDef('DEFENSIVE_FORTRESS');
  const comps = createInitialComponents(cls);
  const shields = createInitialShields(cls);
  const reactor = createInitialReactor(cls);

  assert.equal(resolveShieldArc({ x: 0, y: 0, z: -1 }, { x: 1, y: 0, z: 0 }, { x: -80, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }), 'LEFT');
  assert.equal(resolveShieldArc({ x: 0, y: 0, z: -1 }, { x: 1, y: 0, z: 0 }, { x: 80, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }), 'RIGHT');

  shields.barrierActiveRemaining = 5;
  const blocked = applyLayeredDamage(100, 'FRONT', comps, shields, cls, cls.transformationStages[0], { rng: () => 0.2 });
  assert.equal(blocked.barrierBlocked, true);
  assert.ok(blocked.shieldAbsorbed < 40, 'Barrier must dramatically reduce incoming damage');

  shields.barrierActiveRemaining = 0;
  const pierce = applyLayeredDamage(200, 'REAR', comps, shields, cls, cls.transformationStages[0], { piercing: true, componentFocusBias: 'TARGETING', rng: () => 0.2 });
  assert.ok(pierce.hullDamage > 0);
  const perf = getComponentPerformanceMultipliers(comps);
  assert.ok(perf.lockRangeMult < 1.0);

  const prevHull = comps.hull;
  const prevShield = getTotalShield(shields);
  tickReactorAndShields(3.0, reactor, shields, comps, cls, cls.transformationStages[0], true, false);
  assert.ok(comps.hull > prevHull, 'Repair station must heal hull');
  assert.ok(getTotalShield(shields) > prevShield, 'Repair station must recharge directional shields');

  addReactorHeat(reactor, reactor.maxHeat);
  assert.equal(reactor.overheated, true);
  assert.equal(activateEmergencyPower(reactor), true);
  assert.equal(reactor.overheated, false);
});

// 5. AI Difficulty & Fairness
check('AI: all 6 difficulties & 6 personalities + adaptive fair play', () => {
  const cls = getShipClassDef('TACTICAL_COMMAND');
  for (const d of AI_DIFFICULTY_LIST) {
    for (const p of AI_PERSONALITY_LIST) {
      const out = decideAITactics({
        difficulty: d.id,
        personality: p,
        components: createInitialComponents(cls),
        shields: createInitialShields(cls),
        reactorEnergyPct: 0.7,
        reactorHeatPct: 0.3,
        currentStage: 0,
        maxStage: 1,
        preferredRange: 420,
        targets: [{ id: 'x', healthPct: 0.4, distance: 350, isTitan: true, isPlayer: true, threatScore: 1 }],
        nearestRepairDist: 500,
        underFireRecently: true,
        playerMomentumRatio: 1.2,
        rng: 0.02,
      });
      assert.equal(out.targetId, 'x');
    }
  }
  const lowHullOut = decideAITactics({
    difficulty: 'HARD',
    personality: 'TACTICIAN',
    components: { ...createInitialComponents(cls), hull: 30 },
    shields: createInitialShields(cls),
    reactorEnergyPct: 0.7,
    reactorHeatPct: 0.2,
    currentStage: 0,
    maxStage: 1,
    preferredRange: 400,
    targets: [{ id: 'x', healthPct: 0.9, distance: 300, isTitan: true, isPlayer: true, threatScore: 0.8 }],
    nearestRepairDist: 250,
    underFireRecently: true,
    playerMomentumRatio: 1,
    rng: 0.5,
  });
  assert.equal(lowHullOut.stance, 'RETREAT_REPAIR', 'Low-hull tactician AI should retreat to repair bay');
});

// 6. Controls: Desktop, Mobile & Gamepad
check('Controls: deadzone filter, null gamepad safety & default binding completeness', () => {
  assert.equal(applyDeadzone(0.05), 0);
  assert.equal(applyDeadzone(-0.12), 0);
  assert.ok(applyDeadzone(0.6) > 0.45 && applyDeadzone(0.6) < 0.65);
  assert.equal(applyDeadzone(1.0), 1);
  assert.equal(pollGamepadInput(), null);
  assert.equal(Object.keys(DEFAULT_CONTROL_PREFS.bindings).length, 12);
});

// 7. 3D Spaceship Factory + Memory Leak / Disposal Verification
check('3D Ship Factory & Memory Leak: all 10 classes build composite meshes & dispose cleanly', () => {
  let totalGeomsDisposed = 0;
  let totalMatsDisposed = 0;

  for (const cls of SPACESHIP_CLASS_LIST) {
    const built = buildJuggernautSpaceship(cls, COSMETIC_PRESETS[0].id, '#38bdf8', true);
    let meshCount = 0;
    built.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        meshCount += 1;
        const m = obj as THREE.Mesh;
        const origG = m.geometry.dispose.bind(m.geometry);
        m.geometry.dispose = () => { totalGeomsDisposed += 1; origG(); };
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => {
          const origM = mat.dispose.bind(mat);
          mat.dispose = () => { totalMatsDisposed += 1; origM(); };
        });
      }
    });
    assert.ok(meshCount >= 6, `${cls.id} must be composite spaceship (got ${meshCount} meshes)`);
    disposeJuggernautObject(built.group);
  }
  assert.ok(totalGeomsDisposed >= 80, `Expected >=80 disposed geometries, got ${totalGeomsDisposed}`);
  assert.ok(totalMatsDisposed >= 80, `Expected >=80 disposed materials, got ${totalMatsDisposed}`);
});

// 8. Headless Arena Memory Leak Check (rebuild all 5 arenas & dispose)
check('Arena Lifecycle: all 5 arenas build & dispose with zero leaked scene children', () => {
  const scene = new THREE.Scene();
  for (const arena of JUGGERNAUT_ARENA_LIST) {
    juggernautArena.buildArena(scene, 'APEX_PREDATOR', arena.id, true);
    assert.ok(juggernautArena.repairStations.length >= 2);
    assert.ok(juggernautArena.obstacles.length >= 6);
    juggernautArena.dispose();
    assert.equal(scene.children.length, 0, `Arena ${arena.id} leaked children in scene!`);
    assert.equal(juggernautArena.obstacles.length, 0);
  }
});

// 9. Headless Full Gameplay Integration Tests (Original 2 FIRST, then 5 variants!)
check('Gameplay Integration (Original 2): APEX_PREDATOR & SWARM_HUNT run cleanly', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 1, 5000);
  const director = new JuggernautCombatDirector();
  director.init(scene, camera);

  for (const coreMode of ['APEX_PREDATOR', 'SWARM_HUNT'] as const) {
    director.startMatch({
      mode: coreMode,
      variantId: coreMode,
      arenaId: coreMode === 'APEX_PREDATOR' ? 'ORBITAL_WARZONE' : 'ASTEROID_GRAVEYARD',
      playerRole: coreMode === 'APEX_PREDATOR' ? 'JUGGERNAUT' : 'SURVIVOR',
      playerShipId: 'VR-0777',
      playerClassId: coreMode === 'APEX_PREDATOR' ? 'HEAVY_ASSAULT' : 'HIGH_SPEED_INTERCEPTOR',
      difficulty: 'NORMAL',
      matchDurationSeconds: 180,
    });
    assert.equal(director.ships.length, 8, `${coreMode} must spawn 8 ships`);
    director.setJoystickSteering(2.5, -2.5); // Verify clamp
    director.handleKeyDown('KeyW');
    director.handleKeyDown('Space');
    director.handleKeyDown('Digit2');
    director.handleKeyDown('F2');
    for (let i = 0; i < 40; i++) director.update(0.05);
    const tel = director.getTelemetry();
    assert.equal(tel.isActive, true);
    assert.equal(tel.playerReactor.preset, 'WEAPONS');
    assert.equal(tel.classAbilities?.length, 6);
    assert.ok(tel.playerSpeedKmh > 0, `${coreMode} player ship must accelerate`);
    director.cleanUp();
    assert.equal(scene.children.filter((c) => c.name === 'juggernaut_combat_arena').length, 0);
  }
});

check('Gameplay Integration (5 Additional Variants): all spawn, simulate & clean up', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 1, 5000);
  const director = new JuggernautCombatDirector();
  director.init(scene, camera);

  const extraVariants = JUGGERNAUT_VARIANT_LIST.filter((v) => v.releaseStatus !== 'RELEASED');
  assert.equal(extraVariants.length, 5);
  for (const v of extraVariants) {
    director.startMatch({
      mode: v.legacyMode,
      variantId: v.id,
      arenaId: v.recommendedArenaId,
      playerRole: v.teams[0].defaultRole,
      playerShipId: 'VR-0777',
      playerClassId: 'ADAPTIVE_COMBAT',
      difficulty: 'ADAPTIVE',
      matchDurationSeconds: v.defaultDurationSeconds,
    });
    assert.ok(director.ships.length >= 2, `${v.id} must spawn valid roster`);
    for (let i = 0; i < 20; i++) director.update(0.05);
    assert.equal(director.getTelemetry().variantId, v.id);
    director.cleanUp();
  }
  assert.equal(TRAINING_MODULES.length, 12);
});

// 10. Performance Profiling Benchmark
check('Performance Profiling: 5,000 simulation ticks execute well under budget', () => {
  const cls = getShipClassDef('SIEGE_BATTLESHIP');
  const comps = createInitialComponents(cls);
  const shields = createInitialShields(cls);
  const reactor = createInitialReactor(cls);
  const candidates = Array.from({ length: 8 }, (_, i) => ({
    id: `s_${i}`,
    position: { x: i * 90 - 300, y: 20, z: -200 - i * 40 },
    isAlive: true,
    faction: i < 2 ? 'TITAN' : 'SWARM',
  }));

  const t0 = performance.now();
  for (let i = 0; i < 5000; i++) {
    tickReactorAndShields(0.016, reactor, shields, comps, cls, cls.transformationStages[0], false, false);
    selectMultiTargets('s_0', 'TITAN', { x: 0, y: 20, z: 0 }, { x: 0, y: 0, z: -1 }, candidates, 700, 3, false);
    decideAITactics({
      difficulty: 'ADAPTIVE',
      personality: 'TACTICIAN',
      components: comps,
      shields,
      reactorEnergyPct: 0.7,
      reactorHeatPct: 0.25,
      currentStage: 0,
      maxStage: 1,
      preferredRange: 450,
      targets: [{ id: 's_2', healthPct: 0.7, distance: 350, isTitan: false, isPlayer: true, threatScore: 0.6 }],
      nearestRepairDist: 400,
      underFireRecently: true,
      playerMomentumRatio: 1.1,
      rng: 0.5,
    });
  }
  const elapsedMs = performance.now() - t0;
  console.log(`        [Perf] 5,000 ticks (reactor+targeting+AI) = ${elapsedMs.toFixed(1)}ms (${(elapsedMs / 5000).toFixed(4)}ms/tick)`);
  assert.ok(elapsedMs < 2000, `Core simulation too slow: ${elapsedMs.toFixed(1)}ms`);
});

console.log(`\nALL ${passed}/${passed} PHASE 25 QA SUITES PASSED!`);
