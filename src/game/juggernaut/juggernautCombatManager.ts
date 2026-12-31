/**
 * VOID-RIDER 3D — UPGRADED JUGGERNAUT SPACE COMBAT DIRECTOR
 *
 * Unifies:
 * - 7 Match Variants (2 RELEASED core + 5 VALIDATED expandable variants)
 * - 10 Procedural Spaceship Classes (spaceships ONLY — zero robots/mechs)
 * - 5 Full-3D Space Arenas with repair bays, protection domes, turrets, destructibles & events
 * - Multi-stage Transformations (manual + auto triggers + animated 3D geometry)
 * - Hybrid 3D Flight Physics (momentum, drift, barrel roll, evade, boost chains, braking)
 * - Modular Weapons (Primary/Secondary/Special/Signature, predictive lead, multi-target)
 * - Directional Shields, Reactor Energy Distribution, Layered Component Damage & Recovery
 * - 6 Fair AI Difficulties & Personalities (zero secret stat cheating)
 * - Optional Training Centre (12 modules), Spectator Cameras, Replay Recording & Playback
 * - Universal Limited Life System (`lifeSystem.ts`) + Elo/Progression/Analytics (`juggernautProgression.ts`)
 */
import * as THREE from 'three';
import {
  ClassAbilitySlotState,
  CombatBeamEffect,
  CombatCameraMode,
  CombatNotification,
  CombatProjectile,
  CombatShipState,
  FlightAssistMode,
  JuggernautCombatMode,
  JuggernautCombatTelemetry,
  JuggernautFaction,
  JuggernautMatchConfig,
  JuggernautMatchStats,
  JuggernautRole,
  SpectatorCameraMode,
  TeamScoreEntry,
} from './juggernautTypes';
import {
  deriveCatalogFlightTuning,
  GeneratedActiveAbility,
  GeneratedUltimateAbility,
  getShipAbilityLoadout,
  validateFiveAbilityActivation,
} from './juggernautAbilityGenerator';
import { CENTRAL_SHIP_CATALOG, getShipDefinition } from '../shipCatalog';
import { juggernautArena } from './juggernautArena';
import {
  getShipClassDef,
  getUpgradeMultiplier,
  SPACESHIP_CLASS_LIST,
  SpaceshipClassId,
  WeaponSlotType,
} from './juggernautClasses';
import {
  getArenaConfig,
  getVariantConfig,
  JuggernautArenaId,
  JuggernautVariantConfig,
  JuggernautVariantId,
  TRAINING_MODULES,
} from './juggernautVariants';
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
  createInitialWeaponRuntimes,
  getComponentPerformanceMultipliers,
  getFlightSpeedMultiplier,
  getMaxTotalShield,
  getTotalShield,
  getWeaponPowerMultiplier,
  pickSafeSpawnPosition,
  ReactorPreset,
  resolveShieldArc,
  selectMultiTargets,
  setReactorPreset,
  tickReactorAndShields,
  tickTransformation,
  tryAdvanceTransformation,
} from './juggernautSystems';
import {
  assignPersonality,
  decideAITactics,
  JuggernautAIDifficulty,
  normalizeDifficulty,
} from './juggernautAI';
import {
  applyMatchCompletion,
  JuggernautReplayData,
  loadJuggernautProfile,
  ReplayHighlightEvent,
  saveReplay,
  submitMatchResultToCloud,
  syncProfileToCloud,
} from './juggernautProgression';
import {
  buildJuggernautSpaceship,
  disposeJuggernautObject,
  updateShipTransformationVisuals,
} from './juggernautShipFactory';
import { juggernautAudio } from './juggernautAudio';
import {
  pollGamepadInput,
  registerGamepadLifecycleListeners,
  resetGamepadState,
  triggerGamepadVibration,
} from './juggernautControls';
import {
  FLIGHT_ASSIST_PRESETS,
  FlightManoeuvreId,
  FlightSettingsProfile,
  loadFlightSettings,
  MANOEUVRE_DEFINITIONS,
  saveFlightSettings,
} from './juggernautFlightConfig';
import {
  computeEffectiveFlightParams,
  createInitialFlightPhysicsRuntime,
  createZeroSixAxisInput,
  FlightPhysicsRuntime,
  resetFlightPhysicsState,
  stepSixAxisFlight,
  tryActivateBoostOverdrive,
  tryTriggerManoeuvre,
} from './juggernautFlightPhysics';
import { detectSoftwareWebGL } from '../rendering/RenderPipelineManager';
import { sound } from '../audio';
import { lifeSystem } from '../lifeSystem';
import { getSharedProjectileMaterial, isSharedResource } from './juggernautVisuals';

// Pre-allocated GC-free math temporaries
const _vFwd = new THREE.Vector3();
const _vRight = new THREE.Vector3();
const _vUpBasis = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _vTemp = new THREE.Vector3();
const _vTemp2 = new THREE.Vector3();
const _vOffset = new THREE.Vector3();
const _vLead = new THREE.Vector3();
const _qTemp = new THREE.Quaternion();
const _qCur = new THREE.Quaternion();
const _mLook = new THREE.Matrix4();
const _projVec = new THREE.Vector3();
const _sparkDummy = new THREE.Object3D();
const _sparkColor = new THREE.Color();
const _basisScratch = { fx: 0, fy: 0, fz: -1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 };
const _sixAxisInput = createZeroSixAxisInput();

const MAX_SPARKS = 180;
interface SparkParticle {
  active: boolean;
  px: number; py: number; pz: number;
  vx: number; vy: number; vz: number;
  life: number; maxLife: number;
  size: number;
  r: number; g: number; b: number;
}
interface ShockwaveRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

const SPAWN_CANDIDATES: THREE.Vector3[] = [
  new THREE.Vector3(0, 48, -620),
  new THREE.Vector3(0, 48, 620),
  new THREE.Vector3(-620, 60, 0),
  new THREE.Vector3(620, 60, 0),
  new THREE.Vector3(-440, 75, -440),
  new THREE.Vector3(440, 75, -440),
  new THREE.Vector3(-440, 75, 440),
  new THREE.Vector3(440, 75, 440),
];

export class JuggernautCombatDirector {
  public isActive = false;
  public isPaused = false;
  public isMatchOver = false;
  private isSoftwareGl = false;

  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  public combatGroup: THREE.Group;

  // Match Config
  public currentConfig: JuggernautMatchConfig = {
    mode: 'APEX_PREDATOR',
    variantId: 'APEX_PREDATOR',
    arenaId: 'ORBITAL_WARZONE',
    playerRole: 'JUGGERNAUT',
    playerShipId: 'VR-0777',
    playerClassId: 'HEAVY_ASSAULT',
    difficulty: 'NORMAL',
    matchDurationSeconds: 180,
    shrinkingBoundary: false,
    ranked: false,
  };
  private activeVariant: JuggernautVariantConfig = getVariantConfig('APEX_PREDATOR');
  private activeVariantId: JuggernautVariantId = 'APEX_PREDATOR';
  private activeArenaId: JuggernautArenaId = 'ORBITAL_WARZONE';
  private activeDifficulty: JuggernautAIDifficulty = 'NORMAL';
  private matchId = '';
  private elapsedMatchSec = 0;

  public timeRemaining = 180;
  public totalMatchDuration = 180;
  private isOvertime = false;
  private isTraining = false;
  private infiniteEnergyTraining = false;
  private trainingObjectiveHint = '';

  // Entities
  public playerShip: CombatShipState | null = null;
  public ships: CombatShipState[] = [];
  private sharedTeamLives: Record<string, number> = {};
  private projectiles: CombatProjectile[] = [];
  private beams: CombatBeamEffect[] = [];

  // Notifications & Feedback
  private notifications: CombatNotification[] = [];
  private damageFlashTimer = 0;
  private arenaEventFlashTimer = 0;
  public finalStats: JuggernautMatchStats | null = null;

  // Input state
  private keysDown: Record<string, boolean> = {};
  private directionalInput = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    up: false,
    down: false,
  };
  private joystickSteerX = 0;
  private joystickPitchY = 0;
  private isTouchFiring = false;
  private isTouchBoosting = false;
  private isSecondaryHeld = false;
  private mouseYawRate = 0;
  private mousePitchRate = 0;
  private strafeInputX = 0;
  private verticalInputY = 0;
  private rightStickYaw = 0;
  private rightStickPitch = 0;

  // Unified HUD: Camera, Flight Assist, Targeting, Class 6-Slot Abilities & Ultimate
  private cameraMode: CombatCameraMode = 'THIRD_PERSON';
  private cameraZoom = 1.0;
  private freeCamAngle = 0;
  private flightAssistMode: FlightAssistMode = 'HYBRID';
  private targetLockEnabled = true;
  private manualTargetId: string | null = null;
  private driftGauge = 100;
  private ultimateCharge = 35; // Start partially charged for responsive combat feel
  private ultimateActiveRemaining = 0;
  private precisionLockRemaining = 0;
  private overchargeWeaponsRemaining = 0;
  private classAbilityCooldowns: Record<string, number> = {};
  private classAbilityActives: Record<string, number> = {};
  private shipAbilityCooldowns: Record<string, Record<string, number>> = {};
  private shipAbilityActives: Record<string, Record<string, number>> = {};
  private shipUltimateCharge: Record<string, number> = {};
  private lastGamepadConnected = false;
  private flightSettings: FlightSettingsProfile = loadFlightSettings();
  private playerFlightRuntime: FlightPhysicsRuntime | null = null;
  private gamepadSteerX = 0;
  private gamepadPitchY = 0;
  private gamepadRollInput = 0;
  private gamepadBrakeHeld = false;
  private gamepadDriftHeld = false;
  private gamepadBoostHeld = false;
  private gamepadFirePrimary = false;
  private gamepadFireSecondary = false;
  private boostToggleOn = false;
  private driftToggleOn = false;
  private brakeToggleOn = false;
  private boostBurstQueued = false;
  private overdriveQueued = false;
  private rollLeftTouch = false;
  private rollRightTouch = false;
  private lastActiveMaxSpeed = 380;
  private manualCameraOverrideTimer = 0;
  private disposeGamepadListeners: (() => void) | null = null;
  private windowBlurHandler: (() => void) | null = null;
  private visibilityHandler: (() => void) | null = null;

  // Spectator & Replay
  public spectatorMode: SpectatorCameraMode = 'NONE';
  private spectatorIndex = 0;
  private isReplayMode = false;
  private replayData: JuggernautReplayData | null = null;
  private replayPlaying = false;
  private replayTimeSec = 0;
  private replaySpeed = 1.0;
  private replayRecordTimer = 0;
  private recordedFrames: JuggernautReplayData['frames'] = [];
  private recordedHighlights: ReplayHighlightEvent[] = [];

  // Shared lightweight elongated laser/plasma projectile geometries (zero per-shot allocation)
  private projGeomSmall = new THREE.CylinderGeometry(0.32, 0.32, 8.8, 6);
  private projGeomHeavy = new THREE.CylinderGeometry(0.85, 0.65, 11.5, 8);
  private projGeomMissile = new THREE.ConeGeometry(1.1, 5.2, 6);
  private shockwaveGeom = new THREE.RingGeometry(4, 7.2, 32);

  // Pooled InstancedMesh impact sparks & explosion debris (single draw call)
  private sparkMesh: THREE.InstancedMesh | null = null;
  private sparks: SparkParticle[] = [];
  private sparkCursor = 0;
  private shockwaves: ShockwaveRing[] = [];

  // Smooth camera polish state
  private cameraShake = 0;
  private baseCameraFov = 62;

  constructor() {
    this.combatGroup = new THREE.Group();
    this.combatGroup.name = 'juggernaut_combat_entities';
    this.projGeomSmall.rotateX(Math.PI / 2);
    this.projGeomHeavy.rotateX(Math.PI / 2);
    this.projGeomMissile.rotateX(Math.PI / 2);
    this.shockwaveGeom.rotateX(-Math.PI / 2);

    for (let i = 0; i < MAX_SPARKS; i++) {
      this.sparks.push({
        active: false, px: 0, py: -9999, pz: 0,
        vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, size: 1, r: 1, g: 1, b: 1,
      });
    }
  }

  private ensureSparkPool() {
    if (!this.sparkMesh) {
      const geom = new THREE.OctahedronGeometry(0.85, 0);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      this.sparkMesh = new THREE.InstancedMesh(geom, mat, MAX_SPARKS);
      this.sparkMesh.frustumCulled = false;
      this.sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      _sparkDummy.position.set(0, -9999, 0);
      _sparkDummy.scale.setScalar(0.001);
      _sparkDummy.updateMatrix();
      for (let i = 0; i < MAX_SPARKS; i++) {
        this.sparkMesh.setMatrixAt(i, _sparkDummy.matrix);
        this.sparkMesh.setColorAt(i, _sparkColor.setHex(0xffffff));
      }
      this.sparkMesh.instanceMatrix.needsUpdate = true;
      if (this.sparkMesh.instanceColor) this.sparkMesh.instanceColor.needsUpdate = true;
    }
    if (this.sparkMesh.parent !== this.combatGroup) {
      this.combatGroup.add(this.sparkMesh);
    }
  }

  private spawnSparks(pos: THREE.Vector3, count: number, colorHex: number, speed = 140, size = 1.6, life = 0.55) {
    _sparkColor.setHex(colorHex);
    for (let i = 0; i < count; i++) {
      const s = this.sparks[this.sparkCursor];
      this.sparkCursor = (this.sparkCursor + 1) % MAX_SPARKS;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = speed * (0.35 + Math.random() * 0.85);
      s.active = true;
      s.px = pos.x;
      s.py = pos.y;
      s.pz = pos.z;
      s.vx = Math.sin(phi) * Math.cos(theta) * spd;
      s.vy = Math.cos(phi) * spd;
      s.vz = Math.sin(phi) * Math.sin(theta) * spd;
      s.life = life * (0.65 + Math.random() * 0.6);
      s.maxLife = s.life;
      s.size = size * (0.6 + Math.random() * 0.85);
      s.r = _sparkColor.r;
      s.g = _sparkColor.g;
      s.b = _sparkColor.b;
    }
  }

  private spawnShockwave(pos: THREE.Vector3, colorHex: number, maxScale = 16, duration = 0.65) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(this.shockwaveGeom, mat);
    mesh.position.copy(pos);
    mesh.scale.setScalar(0.5);
    this.combatGroup.add(mesh);
    this.shockwaves.push({ mesh, life: duration, maxLife: duration, maxScale });
  }

  private updateVfxPools(dt: number) {
    if (this.sparkMesh) {
      let dirty = false;
      for (let i = 0; i < MAX_SPARKS; i++) {
        const s = this.sparks[i];
        if (!s.active) continue;
        dirty = true;
        s.life -= dt;
        if (s.life <= 0) {
          s.active = false;
          _sparkDummy.position.set(0, -9999, 0);
          _sparkDummy.scale.setScalar(0.001);
          _sparkDummy.updateMatrix();
          this.sparkMesh.setMatrixAt(i, _sparkDummy.matrix);
          continue;
        }
        const damp = Math.exp(-2.8 * dt);
        s.vx *= damp;
        s.vy *= damp;
        s.vz *= damp;
        s.px += s.vx * dt;
        s.py += s.vy * dt;
        s.pz += s.vz * dt;
        const ratio = s.life / s.maxLife;
        _sparkDummy.position.set(s.px, s.py, s.pz);
        _sparkDummy.rotation.set(s.life * 6, s.life * 4, 0);
        _sparkDummy.scale.setScalar(Math.max(0.05, s.size * ratio));
        _sparkDummy.updateMatrix();
        this.sparkMesh.setMatrixAt(i, _sparkDummy.matrix);
        _sparkColor.setRGB(s.r * ratio, s.g * ratio, s.b * ratio);
        this.sparkMesh.setColorAt(i, _sparkColor);
      }
      if (dirty) {
        this.sparkMesh.instanceMatrix.needsUpdate = true;
        if (this.sparkMesh.instanceColor) this.sparkMesh.instanceColor.needsUpdate = true;
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.combatGroup.remove(sw.mesh);
        (sw.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
      } else {
        const t = 1 - sw.life / sw.maxLife;
        const eased = 1 - Math.pow(1 - t, 3);
        sw.mesh.scale.setScalar(0.5 + eased * sw.maxScale);
        (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
      }
    }
  }

  public init(scene: THREE.Scene, camera: THREE.Camera) {
    this.scene = scene;
    this.camera = camera as THREE.PerspectiveCamera;
    if (this.camera && typeof this.camera.fov === 'number') {
      this.baseCameraFov = this.camera.fov;
    }
    this.isSoftwareGl = detectSoftwareWebGL();
    this.ensureSparkPool();
    if (!scene.getObjectByName('juggernaut_combat_entities')) {
      scene.add(this.combatGroup);
    }
  }

  public startMatch(config: JuggernautMatchConfig) {
    this.cleanUp();
    this.isSoftwareGl = detectSoftwareWebGL();

    const profile = loadJuggernautProfile();
    juggernautAudio.setPreferences(
      profile.controls.sfxVolume,
      profile.controls.engineHumVolume,
      profile.controls.muted
    );

    const variantId: JuggernautVariantId = config.variantId || config.mode;
    this.activeVariantId = variantId;
    this.activeVariant = getVariantConfig(variantId);
    this.activeArenaId = config.arenaId || this.activeVariant.recommendedArenaId;
    this.activeDifficulty = normalizeDifficulty(config.difficulty);
    this.isTraining = Boolean(config.trainingModuleId);
    this.isReplayMode = Boolean(config.replayData);
    this.matchId = `jm_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    this.currentConfig = {
      ...config,
      variantId: this.activeVariantId,
      arenaId: this.activeArenaId,
      difficulty: this.activeDifficulty,
      mode: this.activeVariant.legacyMode,
      playerClassId: config.playerClassId || profile.preferredClassId,
      playerCosmeticId:
        config.playerCosmeticId ||
        profile.equippedCosmeticByClass[config.playerClassId || profile.preferredClassId],
    };

    const trainingDef = config.trainingModuleId
      ? TRAINING_MODULES.find((m) => m.id === config.trainingModuleId)
      : undefined;
    this.infiniteEnergyTraining = Boolean(trainingDef?.infiniteEnergy);
    this.trainingObjectiveHint = trainingDef?.objectiveHint || '';

    this.isActive = true;
    this.isPaused = false;
    this.isMatchOver = false;
    this.isOvertime = false;
    this.finalStats = null;
    this.elapsedMatchSec = 0;
    this.totalMatchDuration = config.trainingModuleId
      ? 600
      : config.matchDurationSeconds || this.activeVariant.defaultDurationSeconds;
    this.timeRemaining = this.totalMatchDuration;
    this.spectatorMode = 'NONE';
    this.cameraMode = 'THIRD_PERSON';
    this.cameraZoom = 1.0;
    this.freeCamAngle = 0;
    this.targetLockEnabled = true;
    this.manualTargetId = null;
    this.driftGauge = 100;
    this.ultimateCharge = this.infiniteEnergyTraining ? 100 : 35;
    this.ultimateActiveRemaining = 0;
    this.precisionLockRemaining = 0;
    this.overchargeWeaponsRemaining = 0;
    this.classAbilityCooldowns = {};
    this.classAbilityActives = {};
    this.strafeInputX = 0;
    this.verticalInputY = 0;
    this.rightStickYaw = 0;
    this.rightStickPitch = 0;
    this.recordedFrames = [];
    this.recordedHighlights = [];
    this.replayRecordTimer = 0;

    // Reload unified flight settings & reset transient toggle/input states
    this.flightSettings = loadFlightSettings();
    this.flightAssistMode = this.flightSettings.assist.preset;
    this.boostToggleOn = false;
    this.driftToggleOn = false;
    this.brakeToggleOn = false;
    this.boostBurstQueued = false;
    this.overdriveQueued = false;
    this.manualCameraOverrideTimer = 0;
    this.installInputSafetyListeners();

    // Shared team lives setup
    this.sharedTeamLives = {};
    for (const t of this.activeVariant.teams) {
      if (t.sharedTeamLives > 0) this.sharedTeamLives[t.faction] = t.sharedTeamLives;
    }

    // Initialize Universal Limited Life System cleanly
    const lifeSub =
      variantId === 'APEX_PREDATOR' || variantId === 'SWARM_HUNT'
        ? `${variantId}::${config.playerRole}`
        : variantId;
    lifeSystem.initSession('JUGGERNAUT_COMBAT', lifeSub);

    // Build selected 3D arena
    if (this.scene) {
      juggernautArena.buildArena(
        this.scene,
        this.activeVariant.legacyMode,
        this.activeArenaId,
        this.isSoftwareGl
      );
      if (!this.scene.getObjectByName('juggernaut_combat_entities')) {
        this.scene.add(this.combatGroup);
      }
    }

    if (this.isReplayMode && config.replayData) {
      this.startReplayInternal(config.replayData);
      return;
    }

    this.spawnVariantShips(trainingDef?.enemyCount, trainingDef?.startDamagedComponents);

    if (this.playerShip) {
      const pDef = getShipClassDef(this.playerShip.classId);
      this.playerFlightRuntime = createInitialFlightPhysicsRuntime(pDef);
      this.lastActiveMaxSpeed = pDef.flightProfile.maxSpeed;
    }

    const playerClassDef = getShipClassDef(this.currentConfig.playerClassId);
    juggernautAudio.startEngineHum(playerClassDef.weightClass === 'CAPITAL' ? 42 : 66);

    const arenaCfg = getArenaConfig(this.activeArenaId);
    this.addNotification(
      this.isTraining
        ? `TRAINING: ${trainingDef?.title.toUpperCase() || 'SANDBOX'}`
        : `${this.activeVariant.name.toUpperCase()} — ${arenaCfg.name.toUpperCase()}`,
      'ALERT',
      'text-sky-300'
    );
    sound.playAlarmAlert();
  }

  private startReplayInternal(replay: JuggernautReplayData) {
    this.replayData = replay;
    this.replayPlaying = true;
    this.replayTimeSec = 0;
    this.replaySpeed = 1.0;
    this.spectatorMode = 'FOLLOW_TITAN';
    this.ships = [];

    const first = replay.frames[0];
    if (!first) return;
    for (const fs of first.ships) {
      const classDef = getShipClassDef(fs.classId);
      const built = buildJuggernautSpaceship(classDef, undefined, undefined, this.isSoftwareGl);
      built.group.position.set(fs.x, fs.y, fs.z);
      built.group.rotation.set(fs.rx, fs.ry, fs.rz);
      this.combatGroup.add(built.group);

      const ship: CombatShipState = {
        id: fs.id,
        name: fs.name,
        role: fs.isPlayer ? 'JUGGERNAUT' : 'HUNTER',
        faction: fs.faction as JuggernautFaction,
        isPlayer: fs.isPlayer,
        shipDefId: fs.classId,
        classId: fs.classId,
        cosmeticId: classDef.defaultCosmeticId,
        personality: 'TACTICIAN',
        isTitan: classDef.weightClass === 'CAPITAL',
        upgradeLevel: 0,
        position: new THREE.Vector3(fs.x, fs.y, fs.z),
        rotation: new THREE.Euler(fs.rx, fs.ry, fs.rz),
        velocity: new THREE.Vector3(),
        forward: new THREE.Vector3(0, 0, -1),
        health: fs.hullPct,
        maxHealth: 100,
        shield: fs.shieldPct,
        maxShield: 100,
        shieldRegenRate: 0,
        components: createInitialComponents(classDef),
        shields: createInitialShields(classDef),
        reactor: createInitialReactor(classDef),
        transformation: createInitialTransformation(classDef),
        flight: createInitialFlightState(classDef),
        weaponSlots: createInitialWeaponRuntimes(classDef),
        livesRemaining: 1,
        maxLives: 1,
        respawnTimer: 0,
        spawnInvulnTimer: 0,
        isEliminatedPermanently: false,
        isAlive: fs.isAlive,
        isDisabled: false,
        reviveProgress: 0,
        maxSpeed: 0,
        turnSpeed: 0,
        acceleration: 0,
        boostMultiplier: 1,
        isBoosting: false,
        boostCharge: 100,
        primaryDamage: 0,
        primaryFireRate: 0,
        fireCooldown: 0,
        attackRange: 0,
        abilities: {},
        mesh: built.group,
        rig: built.rig,
        hitFlashTimer: 0,
        underFireTimer: 0,
        aiDecisionTimer: 0,
        aiStance: 'ENGAGE',
        aiDesiredRange: 300,
        kills: 0,
        deaths: 0,
        damageDealt: 0,
        damageTaken: 0,
        componentHits: 0,
        shotsFired: 0,
        shotsHit: 0,
        transformationsUsed: 0,
        revivesDone: 0,
      };
      this.ships.push(ship);
      if (fs.isPlayer) this.playerShip = ship;
    }
    this.addNotification('REPLAY PLAYBACK ENGAGED', 'ALERT', 'text-purple-300');
  }

  private spawnVariantShips(trainingEnemyCount?: number, startDamaged?: boolean) {
    this.ships = [];
    const profile = loadJuggernautProfile();
    const playerClassId: SpaceshipClassId = this.currentConfig.playerClassId || profile.preferredClassId;
    const playerUpgrade = profile.masteryByClass[playerClassId]?.upgradeLevel || 0;

    if (this.isTraining) {
      // Player in South facing North
      const playerShip = this.createShipEntity({
        id: 'player_ship',
        name: `PILOT (${getShipClassDef(playerClassId).codename})`,
        role: 'JUGGERNAUT',
        faction: 'ALPHA',
        isPlayer: true,
        classId: playerClassId,
        cosmeticId: this.currentConfig.playerCosmeticId,
        isTitan: false,
        upgradeLevel: playerUpgrade,
        position: new THREE.Vector3(0, 40, 320),
        rotationY: 0,
        lives: 9,
        healthScale: 1.2,
        shieldScale: 1.2,
        accentHex: '#38bdf8',
      });
      if (startDamaged) {
        playerShip.components.engines = 42;
        playerShip.components.weapons = 48;
        playerShip.components.targeting = 45;
        playerShip.components.hull = Math.round(playerShip.components.maxHull * 0.52);
        playerShip.components.armor = Math.round(playerShip.components.maxArmor * 0.35);
      }
      this.ships.push(playerShip);
      this.playerShip = playerShip;

      const count = trainingEnemyCount ?? 2;
      for (let i = 0; i < count; i++) {
        const angle = ((i - (count - 1) / 2) * 0.45);
        const enemyClass: SpaceshipClassId =
          i === 0 ? 'HIGH_SPEED_INTERCEPTOR' : i % 2 === 0 ? 'HEAVY_ASSAULT' : 'LONG_RANGE_DESTROYER';
        const enemy = this.createShipEntity({
          id: `training_bot_${i}`,
          name: `SPARRING DRONE #${i + 1}`,
          role: 'HUNTER',
          faction: 'BETA',
          isPlayer: false,
          classId: enemyClass,
          isTitan: false,
          upgradeLevel: 0,
          position: new THREE.Vector3(Math.sin(angle) * 320, 45 + i * 18, -320 - i * 60),
          rotationY: Math.PI,
          lives: 5,
          healthScale: 0.75,
          shieldScale: 0.7,
          accentHex: '#f97316',
          seedIdx: i,
        });
        this.ships.push(enemy);
      }
      return;
    }

    // Standard / Variant spawning based on activeVariant.teams
    let playerAssigned = false;
    let globalIdx = 0;
    const isFFA = this.activeVariantId === 'TITAN_DOMINION';

    for (let tIdx = 0; tIdx < this.activeVariant.teams.length; tIdx++) {
      const team = this.activeVariant.teams[tIdx];
      const slotCount = team.maxSlots;
      for (let s = 0; s < slotCount; s++) {
        const matchesPreferredRole =
          this.currentConfig.playerRole === team.defaultRole ||
          (this.activeVariantId === 'TITAN_CLASH' && tIdx === 0) ||
          (this.activeVariantId === 'DOUBLE_THREAT' && this.currentConfig.playerRole === team.defaultRole) ||
          (isFFA && s === 0) ||
          (this.activeVariantId === 'TRIPLE_FACTION' && tIdx === 0 && s === 0) ||
          (this.activeVariantId === 'TITAN_SURVIVAL' && tIdx === 0 && s === 0);

        const isPlayer = !playerAssigned && matchesPreferredRole;
        if (isPlayer) playerAssigned = true;

        const chosenClass: SpaceshipClassId = isPlayer
          ? playerClassId
          : this.pickAIClassForTeam(team.isTitanTeam, globalIdx);

        // Clean ring/formation placement
        let pos: THREE.Vector3;
        let rotY: number;
        if (isFFA) {
          const a = (s / Math.max(1, slotCount)) * Math.PI * 2;
          pos = new THREE.Vector3(Math.cos(a) * 560, 45 + (s % 2) * 28, Math.sin(a) * 560);
          rotY = Math.atan2(pos.x, pos.z);
        } else if (this.activeVariant.teams.length === 3) {
          const baseAngle = (tIdx / 3) * Math.PI * 2;
          const spread = (s - (slotCount - 1) / 2) * 0.22;
          const a = baseAngle + spread;
          pos = new THREE.Vector3(Math.cos(a) * 580, 40 + (s % 2) * 20, Math.sin(a) * 580);
          rotY = Math.atan2(pos.x, pos.z);
        } else {
          const northSide = tIdx === 0;
          const zBase = northSide ? -520 : 520;
          const xSpacing = slotCount > 1 ? 125 : 0;
          const x = (s - (slotCount - 1) / 2) * xSpacing;
          pos = new THREE.Vector3(x, 38 + (s % 2) * 22, zBase + (Math.abs(x) > 180 ? (northSide ? -40 : 40) : 0));
          rotY = northSide ? Math.PI : 0;
        }

        const playerCatalogId = this.currentConfig.playerShipId;
        const aiCatalogShip =
          CENTRAL_SHIP_CATALOG[(globalIdx * 47 + 13) % CENTRAL_SHIP_CATALOG.length];
        const shipDefId = isPlayer
          ? playerCatalogId && playerCatalogId.trim().length > 0
            ? playerCatalogId
            : chosenClass
          : aiCatalogShip?.id || chosenClass;
        const resolvedLoadout = getShipAbilityLoadout(shipDefId);
        const label = isPlayer
          ? `${resolvedLoadout.shipName} (YOU)`
          : `${team.isTitanTeam ? 'TITAN' : team.label.split(' ')[0].toUpperCase()} #${s + 1} · ${resolvedLoadout.shipName.split(' ')[0]}`;

        const ship = this.createShipEntity({
          id: isPlayer ? 'player_ship' : `ai_${team.id.toLowerCase()}_${s}`,
          name: label,
          role: team.defaultRole,
          faction: isFFA ? (`FFA` as JuggernautFaction) : team.faction,
          isPlayer,
          classId: chosenClass,
          shipDefId,
          cosmeticId: isPlayer ? this.currentConfig.playerCosmeticId : undefined,
          isTitan: team.isTitanTeam,
          upgradeLevel: isPlayer ? playerUpgrade : 0,
          position: pos,
          rotationY: rotY,
          lives: team.individualLives,
          healthScale: team.healthScale,
          shieldScale: team.shieldScale,
          accentHex: team.colorHex,
          seedIdx: globalIdx,
        });

        this.ships.push(ship);
        if (isPlayer) this.playerShip = ship;
        globalIdx += 1;
      }
    }

    // Fallback guarantee: always assign player ship
    if (!this.playerShip && this.ships.length > 0) {
      this.ships[0].isPlayer = true;
      this.playerShip = this.ships[0];
    }
  }

  private pickAIClassForTeam(isTitanTeam: boolean, seedIdx: number): SpaceshipClassId {
    const titanPool: SpaceshipClassId[] = [
      'HEAVY_ASSAULT',
      'DEFENSIVE_FORTRESS',
      'SIEGE_BATTLESHIP',
      'ENERGY_CRUISER',
      'EXPERIMENTAL_PROTOTYPE',
    ];
    const hunterPool: SpaceshipClassId[] = [
      'HIGH_SPEED_INTERCEPTOR',
      'LONG_RANGE_DESTROYER',
      'STEALTH_PREDATOR',
      'TACTICAL_COMMAND',
      'ADAPTIVE_COMBAT',
    ];
    const pool = isTitanTeam ? titanPool : hunterPool;
    return pool[Math.abs(seedIdx) % pool.length];
  }

  private createShipEntity(params: {
    id: string;
    name: string;
    role: JuggernautRole;
    faction: JuggernautFaction;
    isPlayer: boolean;
    classId: SpaceshipClassId;
    shipDefId?: string;
    cosmeticId?: string;
    isTitan: boolean;
    upgradeLevel: number;
    position: THREE.Vector3;
    rotationY: number;
    lives: number;
    healthScale: number;
    shieldScale: number;
    accentHex: string;
    seedIdx?: number;
  }): CombatShipState {
    const classDef = getShipClassDef(params.classId);
    const upgradeMult = getUpgradeMultiplier(classDef, params.upgradeLevel);
    const resolvedShipDefId = params.shipDefId || params.classId;
    // Blend individual catalog ship stats so every spacecraft preserves its own flight & combat identity
    const catalogDef =
      resolvedShipDefId.startsWith('VR-') ? getShipDefinition(resolvedShipDefId) : null;
    const tuning = catalogDef ? deriveCatalogFlightTuning(catalogDef) : null;

    const built = buildJuggernautSpaceship(classDef, params.cosmeticId, params.accentHex, this.isSoftwareGl);
    built.group.position.copy(params.position);
    built.group.rotation.set(0, params.rotationY, 0, 'YXZ');
    this.combatGroup.add(built.group);

    const components = createInitialComponents(
      classDef,
      params.healthScale * (tuning?.hullMult ?? 1),
      upgradeMult
    );
    if (tuning) {
      components.maxArmor = Math.round(components.maxArmor * tuning.armorMult);
      components.armor = components.maxArmor;
    }
    const shields = createInitialShields(classDef, params.shieldScale * upgradeMult * (tuning?.shieldMult ?? 1));
    const reactor = createInitialReactor(classDef);
    if (tuning) {
      reactor.maxEnergy = Math.round(reactor.maxEnergy * tuning.energyMult);
      reactor.energy = reactor.maxEnergy;
      reactor.maxHeat = Math.round(reactor.maxHeat * tuning.coolingMult);
    }
    const transformation = createInitialTransformation(classDef);
    const flight = createInitialFlightState(classDef);
    if (tuning) {
      flight.boostMax = Math.round(flight.boostMax * tuning.boostCapMult);
      flight.boostCharge = flight.boostMax;
    }
    const weaponSlots = createInitialWeaponRuntimes(classDef);

    const abilities: CombatShipState['abilities'] = {};
    for (const slot of ['SECONDARY', 'SPECIAL', 'SIGNATURE'] as WeaponSlotType[]) {
      const w = classDef.weapons[slot];
      abilities[slot.toLowerCase()] = {
        id: slot.toLowerCase(),
        name: w.name,
        description: w.description,
        cooldownSeconds: w.cooldownSeconds,
        currentCooldown: 0,
        keyLabel: w.keyLabel,
        slot,
        ammo: w.ammoCapacity > 0 ? w.ammoCapacity : undefined,
        maxAmmo: w.ammoCapacity > 0 ? w.ammoCapacity : undefined,
      };
    }

    const totalShield = getTotalShield(shields);
    const maxTotalShield = getMaxTotalShield(shields);

    return {
      id: params.id,
      name: params.name,
      role: params.role,
      faction: params.faction,
      isPlayer: params.isPlayer,
      shipDefId: resolvedShipDefId,
      classId: params.classId,
      cosmeticId: params.cosmeticId || classDef.defaultCosmeticId,
      personality: assignPersonality(params.seedIdx ?? 0),
      isTitan: params.isTitan,
      upgradeLevel: params.upgradeLevel,
      position: params.position.clone(),
      rotation: new THREE.Euler(0, params.rotationY, 0, 'YXZ'),
      velocity: new THREE.Vector3(),
      forward: new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, params.rotationY, 0, 'YXZ')),
      health: components.hull,
      maxHealth: components.maxHull,
      shield: totalShield,
      maxShield: maxTotalShield,
      shieldRegenRate: classDef.coreStats.shieldRegenRate,
      components,
      shields,
      reactor,
      transformation,
      flight,
      weaponSlots,
      livesRemaining: params.lives,
      maxLives: params.lives,
      respawnTimer: 0,
      spawnInvulnTimer: 2.0,
      isEliminatedPermanently: false,
      isAlive: true,
      isDisabled: false,
      reviveProgress: 0,
      maxSpeed: classDef.flightProfile.maxSpeed * (tuning?.maxSpeedMult ?? 1),
      turnSpeed: classDef.flightProfile.yawRate * (tuning?.turnMult ?? 1),
      acceleration: classDef.flightProfile.acceleration * (tuning?.accelMult ?? 1),
      boostMultiplier: classDef.flightProfile.boostMultiplier,
      isBoosting: false,
      boostCharge: flight.boostCharge,
      primaryDamage: classDef.weapons.PRIMARY.damage * upgradeMult,
      primaryFireRate: classDef.weapons.PRIMARY.fireRate,
      fireCooldown: 0,
      attackRange: classDef.coreStats.lockRange,
      abilities,
      mesh: built.group,
      rig: built.rig,
      hitFlashTimer: 0,
      underFireTimer: 0,
      aiDecisionTimer: 0,
      aiStance: 'ENGAGE',
      aiDesiredRange: classDef.coreStats.lockRange * 0.65,
      kills: 0,
      deaths: 0,
      damageDealt: 0,
      damageTaken: 0,
      componentHits: 0,
      shotsFired: 0,
      shotsHit: 0,
      transformationsUsed: 0,
      revivesDone: 0,
    };
  }

  public update(deltaSeconds: number): JuggernautCombatTelemetry {
    if (!this.isActive || this.isPaused) return this.getTelemetry();
    const dt = Math.min(0.05, Math.max(0.001, deltaSeconds));
    this.elapsedMatchSec += dt;

    if (this.isReplayMode) {
      this.updateReplay(dt);
      return this.getTelemetry();
    }

    if (this.damageFlashTimer > 0) this.damageFlashTimer = Math.max(0, this.damageFlashTimer - dt);
    if (this.arenaEventFlashTimer > 0) this.arenaEventFlashTimer = Math.max(0, this.arenaEventFlashTimer - dt);

    if (!this.isMatchOver) {
      if (!this.isTraining) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      }

      const { triggeredEvent } = juggernautArena.update(
        dt,
        Boolean(this.currentConfig.shrinkingBoundary),
        this.elapsedMatchSec
      );
      if (triggeredEvent) {
        this.addNotification(
          `EVENT: ${triggeredEvent.name.toUpperCase()} — ${triggeredEvent.description}`,
          'EVENT',
          'text-amber-300'
        );
      }

      // Tick player & AI exact 5-ability cooldowns, active buffs, ultimate charge & automatic passives
      for (const k of Object.keys(this.classAbilityCooldowns)) {
        if (this.classAbilityCooldowns[k] > 0) {
          this.classAbilityCooldowns[k] = Math.max(0, this.classAbilityCooldowns[k] - dt);
        }
      }
      for (const k of Object.keys(this.classAbilityActives)) {
        if (this.classAbilityActives[k] > 0) {
          this.classAbilityActives[k] = Math.max(0, this.classAbilityActives[k] - dt);
        }
      }
      if (this.precisionLockRemaining > 0) this.precisionLockRemaining = Math.max(0, this.precisionLockRemaining - dt);
      if (this.overchargeWeaponsRemaining > 0) this.overchargeWeaponsRemaining = Math.max(0, this.overchargeWeaponsRemaining - dt);

      const playerLoadout = this.playerShip ? getShipAbilityLoadout(this.playerShip.shipDefId) : null;
      if (this.ultimateActiveRemaining > 0) {
        this.ultimateActiveRemaining = Math.max(0, this.ultimateActiveRemaining - dt);
      } else {
        const rateMult = playerLoadout?.ultimate.chargeRateMultiplier ?? 1.0;
        this.ultimateCharge = Math.min(100, this.ultimateCharge + (this.infiniteEnergyTraining ? 25 : 3.2 * rateMult) * dt);
      }

      // Tick cooldowns, actives, ultimate charge, and exact automatic passive for EVERY alive ship (player & AI)
      for (const s of this.ships) {
        if (!s.isAlive) continue;
        const cds = this.shipAbilityCooldowns[s.id];
        if (cds) {
          for (const k of Object.keys(cds)) {
            if (cds[k] > 0) cds[k] = Math.max(0, cds[k] - dt);
          }
        }
        const acts = this.shipAbilityActives[s.id];
        if (acts) {
          for (const k of Object.keys(acts)) {
            if (acts[k] > 0) acts[k] = Math.max(0, acts[k] - dt);
          }
        }
        const loadout = getShipAbilityLoadout(s.shipDefId);
        if (!s.isPlayer) {
          const prevUlt = this.shipUltimateCharge[s.id] ?? 20;
          this.shipUltimateCharge[s.id] = Math.min(100, prevUlt + 2.6 * loadout.ultimate.chargeRateMultiplier * dt);
        }
        const pStrength = loadout.passive.strength || 2.5;
        switch (loadout.passive.effectKind) {
          case 'ARMOR_PLATING':
            if (s.underFireTimer <= 0) {
              s.components.armor = Math.min(s.components.maxArmor, s.components.armor + pStrength * dt);
            }
            break;
          case 'BASTION_REGEN':
            if (s.components.armor > s.components.maxArmor * 0.5) {
              s.shields.front = Math.min(s.shields.maxPerArc, s.shields.front + pStrength * 0.85 * dt);
              s.shields.rear = Math.min(s.shields.maxPerArc, s.shields.rear + pStrength * 0.85 * dt);
              s.shields.left = Math.min(s.shields.maxPerArc, s.shields.left + pStrength * 0.85 * dt);
              s.shields.right = Math.min(s.shields.maxPerArc, s.shields.right + pStrength * 0.85 * dt);
            }
            break;
          case 'SLIPSTREAM_CHAIN':
            if (s.flight.isDrifting || s.flight.boostChainCount > 0) {
              s.flight.boostCharge = Math.min(s.flight.boostMax, s.flight.boostCharge + Math.max(6, pStrength) * dt);
            }
            break;
          case 'RAIL_CAPACITOR':
            s.reactor.energy = Math.min(s.reactor.maxEnergy, s.reactor.energy + pStrength * dt);
            break;
          case 'FLEET_LINK': {
            const allyNear = this.ships.some(
              (other) => other.isAlive && other.id !== s.id && other.faction === s.faction && other.position.distanceTo(s.position) < 420
            );
            if (allyNear) s.reactor.energy = Math.min(s.reactor.maxEnergy, s.reactor.energy + Math.max(3.8, pStrength) * dt);
            break;
          }
          case 'REACTOR_FLOW':
            s.reactor.heat = Math.max(0, s.reactor.heat - Math.max(5.5, pStrength) * dt);
            break;
          case 'LOW_SIGNATURE':
            s.flight.evadeCooldown = Math.max(0, s.flight.evadeCooldown - 0.5 * dt);
            break;
          case 'SIEGE_STABILIZER':
            s.components.armor = Math.min(s.components.maxArmor, s.components.armor + pStrength * 0.85 * dt);
            break;
          case 'ADAPTIVE_CORE':
            s.components.engines = Math.min(100, s.components.engines + pStrength * 0.8 * dt);
            s.components.weapons = Math.min(100, s.components.weapons + pStrength * 0.8 * dt);
            break;
          case 'SINGULARITY_SIPHON':
            s.reactor.energy = Math.min(s.reactor.maxEnergy, s.reactor.energy + pStrength * 0.9 * dt);
            s.shields.front = Math.min(s.shields.maxPerArc, s.shields.front + pStrength * 0.5 * dt);
            break;
        }
      }

      this.pollGamepadForPlayer();
      this.updateShips(dt);
      this.updateProjectiles(dt);
      this.updateBeams(dt);
      this.updateVfxPools(dt);
      this.updateArenaTurrets(dt);
      this.recordReplaySnapshot(dt);

      if (!this.isTraining) {
        this.evaluateVictoryConditions();
      }
    }

    this.updateCamera(dt);
    this.syncAudio();
    return this.getTelemetry();
  }

  private installInputSafetyListeners() {
    if (typeof window === 'undefined') return;
    if (!this.disposeGamepadListeners) {
      this.disposeGamepadListeners = registerGamepadLifecycleListeners((connected, name) => {
        this.lastGamepadConnected = connected;
        if (!connected) {
          this.gamepadSteerX = 0;
          this.gamepadPitchY = 0;
          this.gamepadRollInput = 0;
          this.gamepadBrakeHeld = false;
          this.gamepadDriftHeld = false;
          this.gamepadBoostHeld = false;
          this.gamepadFirePrimary = false;
          this.gamepadFireSecondary = false;
          this.addNotification('GAMEPAD DISCONNECTED', 'WARNING', 'text-amber-300');
        } else {
          this.addNotification(`GAMEPAD: ${name.slice(0, 22).toUpperCase()}`, 'ABILITY', 'text-purple-300');
        }
      });
    }
    if (!this.windowBlurHandler) {
      this.windowBlurHandler = () => this.releaseAllInputs();
      window.addEventListener('blur', this.windowBlurHandler);
    }
    if (!this.visibilityHandler && typeof document !== 'undefined') {
      this.visibilityHandler = () => {
        if (document.hidden) this.releaseAllInputs();
      };
      document.addEventListener('visibilitychange', this.visibilityHandler);
    }
  }

  public releaseAllInputs() {
    this.keysDown = {};
    this.directionalInput.forward = false;
    this.directionalInput.backward = false;
    this.directionalInput.left = false;
    this.directionalInput.right = false;
    this.directionalInput.up = false;
    this.directionalInput.down = false;
    this.joystickSteerX = 0;
    this.joystickPitchY = 0;
    this.strafeInputX = 0;
    this.verticalInputY = 0;
    this.rightStickYaw = 0;
    this.rightStickPitch = 0;
    this.mouseYawRate = 0;
    this.mousePitchRate = 0;
    this.isTouchFiring = false;
    this.isTouchBoosting = false;
    this.isSecondaryHeld = false;
    this.rollLeftTouch = false;
    this.rollRightTouch = false;
    this.gamepadSteerX = 0;
    this.gamepadPitchY = 0;
    this.gamepadRollInput = 0;
    this.gamepadBrakeHeld = false;
    this.gamepadDriftHeld = false;
    this.gamepadBoostHeld = false;
    this.gamepadFirePrimary = false;
    this.gamepadFireSecondary = false;
    this.boostToggleOn = false;
    this.driftToggleOn = false;
    this.brakeToggleOn = false;
    this.boostBurstQueued = false;
    this.overdriveQueued = false;
  }

  public reloadFlightSettings(next?: FlightSettingsProfile) {
    this.flightSettings = next ? next : loadFlightSettings();
    this.flightAssistMode = this.flightSettings.assist.preset;
  }

  private pollGamepadForPlayer() {
    const pad = pollGamepadInput(this.flightSettings.gamepad);
    this.lastGamepadConnected = Boolean(pad);
    if (!pad || !this.playerShip || !this.playerShip.isAlive) {
      this.gamepadSteerX = 0;
      this.gamepadPitchY = 0;
      this.gamepadRollInput = 0;
      this.gamepadBrakeHeld = false;
      this.gamepadDriftHeld = false;
      this.gamepadBoostHeld = false;
      this.gamepadFirePrimary = false;
      this.gamepadFireSecondary = false;
      return;
    }
    this.gamepadSteerX = pad.steerX;
    this.gamepadPitchY = pad.pitchY;
    this.rightStickYaw = pad.rightStickX;
    this.rightStickPitch = pad.rightStickY;
    this.gamepadRollInput = (pad.rollLeft ? 1 : 0) - (pad.rollRight ? 1 : 0);
    this.gamepadFirePrimary = pad.firePrimary;
    this.gamepadFireSecondary = pad.fireSecondary;
    this.gamepadBoostHeld = pad.boost;
    this.gamepadDriftHeld = pad.drift;
    this.gamepadBrakeHeld = pad.brake;
    if (pad.transformPressed) this.triggerTransformation();
    if (pad.specialPressed) this.triggerClassAbility(1);
    if (pad.signaturePressed) this.triggerClassAbility(2);
    if (pad.barrelRollPressed) this.triggerBarrelRoll(1);
    if (pad.evadePressed) this.triggerEvade();
    if (pad.reverseTurnPressed) this.triggerManoeuvre('REVERSE_TURN');
    if (pad.cameraSwitchPressed) this.cycleCameraMode();
    if (pad.targetLockPressed) this.toggleTargetLock();
    if (pad.cycleTargetPressed) this.cycleTarget();
  }

  private updateShips(dt: number) {
    const solarSurge = juggernautArena.activeEvent?.def.id === 'SOLAR_SURGE';
    const lowGravRift = juggernautArena.activeEvent?.def.id === 'LOW_GRAV_RIFT';
    const isFFA = this.activeVariantId === 'TITAN_DOMINION';

    for (const ship of this.ships) {
      if (ship.isEliminatedPermanently) continue;

      if (!ship.isAlive) {
        if (ship.respawnTimer > 0) {
          ship.respawnTimer = Math.max(0, ship.respawnTimer - dt);
          if (ship.respawnTimer === 0 && ship.livesRemaining > 0) {
            this.respawnShip(ship);
          }
        }
        continue;
      }

      const classDef = getShipClassDef(ship.classId);
      const inRepair = juggernautArena.isInsideRepairStation(ship.position);
      const inProtection = juggernautArena.isInsideProtectionZone(ship.position);
      if (inProtection) {
        ship.shields.barrierActiveRemaining = Math.max(ship.shields.barrierActiveRemaining, 0.25);
      }

      // Tick transformation & reactor/shields/components
      const tfRes = tickTransformation(
        dt,
        ship.transformation,
        classDef,
        ship.reactor,
        ship.components,
        ship.isPlayer && this.infiniteEnergyTraining
      );
      if (tfRes.autoChanged && ship.isPlayer) {
        juggernautAudio.playTransform(tfRes.config.audioCue);
        this.addNotification(
          `FORM: ${tfRes.config.name.toUpperCase()}`,
          'TRANSFORM',
          'text-purple-300'
        );
      }

      tickReactorAndShields(
        dt,
        ship.reactor,
        ship.shields,
        ship.components,
        classDef,
        tfRes.config,
        inRepair,
        solarSurge
      );

      // Update weapon cooldowns & reloads
      for (const slot of ['PRIMARY', 'SECONDARY', 'SPECIAL', 'SIGNATURE'] as WeaponSlotType[]) {
        const rt = ship.weaponSlots[slot];
        rt.cooldown = Math.max(0, rt.cooldown - dt);
        if (rt.isReloading) {
          rt.reloadTimer = Math.max(0, rt.reloadTimer - dt);
          if (rt.reloadTimer === 0) {
            rt.isReloading = false;
            rt.ammo = rt.maxAmmo;
          }
        }
        const ab = ship.abilities[slot.toLowerCase()];
        if (ab) {
          ab.currentCooldown = rt.cooldown;
          if (rt.maxAmmo > 0) ab.ammo = rt.ammo;
        }
      }

      // Update timers
      ship.spawnInvulnTimer = Math.max(0, ship.spawnInvulnTimer - dt);
      ship.hitFlashTimer = Math.max(0, ship.hitFlashTimer - dt);
      ship.underFireTimer = Math.max(0, ship.underFireTimer - dt);
      ship.flight.barrelRollTimer = Math.max(0, ship.flight.barrelRollTimer - dt);
      ship.flight.barrelRollCooldown = Math.max(0, ship.flight.barrelRollCooldown - dt);
      ship.flight.evadeTimer = Math.max(0, ship.flight.evadeTimer - dt);
      ship.flight.evadeCooldown = Math.max(0, ship.flight.evadeCooldown - dt);
      ship.flight.cloakRemaining = Math.max(0, ship.flight.cloakRemaining - dt);
      if (ship.flight.boostChainTimer > 0) {
        ship.flight.boostChainTimer = Math.max(0, ship.flight.boostChainTimer - dt);
        if (ship.flight.boostChainTimer === 0) ship.flight.boostChainCount = 0;
      }

      // Execute Player vs AI controls
      if (ship.isPlayer && this.spectatorMode === 'NONE') {
        this.updatePlayerShip(ship, classDef, tfRes.config, dt, lowGravRift);
      } else {
        this.updateAIShip(ship, classDef, tfRes.config, dt, isFFA);
      }

      // Keep ship above deck and inside arena bounds
      const plat = juggernautArena.checkPlatformCollision(ship.position, 10 * classDef.coreStats.scale);
      if (plat.isSurfaceContact) {
        ship.position.y = Math.max(ship.position.y, 12 * classDef.coreStats.scale);
        if (ship.velocity.y < 0) ship.velocity.y *= -0.25;
      }
      const distXZ = Math.hypot(ship.position.x, ship.position.z);
      if (distXZ > juggernautArena.currentRadius - 25) {
        const pull = (juggernautArena.currentRadius - 25) / distXZ;
        ship.position.x *= pull;
        ship.position.z *= pull;
        ship.velocity.x *= -0.45;
        ship.velocity.z *= -0.45;
      }
      ship.position.y = Math.max(12, Math.min(juggernautArena.maxVerticalLimit - 15, ship.position.y));

      // Real obstacle collision resolution
      const obsCol = juggernautArena.checkObstacleCollision(ship.position, 9 * classDef.coreStats.scale);
      if (obsCol.collided) {
        ship.position.add(obsCol.pushVector);
        ship.velocity.multiplyScalar(0.55);
      }

      // Sync legacy scalars for existing HUD & callers
      ship.health = ship.components.hull;
      ship.maxHealth = ship.components.maxHull;
      ship.shield = getTotalShield(ship.shields);
      ship.maxShield = getMaxTotalShield(ship.shields);
      ship.boostCharge = ship.flight.boostCharge;

      // Sync 3D mesh + animated transformation rig (including active manoeuvre roll/flip)
      if (ship.mesh) {
        ship.mesh.position.copy(ship.position);
        ship.mesh.rotation.copy(ship.rotation);
        if (ship.isPlayer && this.playerFlightRuntime) {
          const mr = this.playerFlightRuntime.manoeuvre;
          if (Math.abs(mr.rollSpinRad) > 0.001) ship.mesh.rotateZ(mr.rollSpinRad);
          if (Math.abs(mr.flipPitchRad) > 0.001) ship.mesh.rotateX(mr.flipPitchRad);
        } else if (ship.flight.barrelRollTimer > 0) {
          const rollRatio = 1 - ship.flight.barrelRollTimer / 0.55;
          ship.mesh.rotateZ(rollRatio * Math.PI * 2 * ship.flight.barrelRollDirection);
        }
        ship.mesh.visible = ship.isAlive && (ship.isPlayer || ship.flight.cloakRemaining <= 0);
        updateShipTransformationVisuals(ship.rig, tfRes.config, dt, this.elapsedMatchSec, {
          isBoosting: ship.isBoosting,
          dronesActive: ship.shields.dronesActiveRemaining > 0,
          shieldFlashOpacity: ship.hitFlashTimer > 0 ? 0.55 : ship.shields.barrierActiveRemaining > 0 ? 0.35 : 0,
          hitFlash: ship.hitFlashTimer > 0,
        });
      }
    }
  }

  private updatePlayerShip(
    ship: CombatShipState,
    classDef: ReturnType<typeof getShipClassDef>,
    stageCfg: (typeof classDef.transformationStages)[number],
    dt: number,
    lowGravRift: boolean
  ) {
    if (!this.playerFlightRuntime) {
      this.playerFlightRuntime = createInitialFlightPhysicsRuntime(classDef);
    }
    const rt = this.playerFlightRuntime;
    const cfg = this.flightSettings;
    const b = cfg.bindings;
    const classicMode = cfg.bindingPreset === 'CLASSIC';

    // Gather unified 6-axis inputs across Keyboard, Mouse, Mobile Touch & Gamepad
    const fwdPressed = Boolean(
      this.keysDown[b.thrustForward] || this.keysDown['ArrowUp'] || this.directionalInput.forward
    );
    const revPressed = Boolean(
      this.keysDown[b.thrustReverse] || this.keysDown['ArrowDown'] || this.directionalInput.backward
    );
    const leftPressed = Boolean(
      this.keysDown[b.strafeLeft] || this.keysDown['ArrowLeft'] || this.directionalInput.left
    );
    const rightPressed = Boolean(
      this.keysDown[b.strafeRight] || this.keysDown['ArrowRight'] || this.directionalInput.right
    );
    const upPressed = Boolean(this.keysDown[b.verticalUp] || this.directionalInput.up);
    const downPressed = Boolean(this.keysDown[b.verticalDown] || this.directionalInput.down);
    const rollLPressed = Boolean(this.keysDown[b.rollLeft] || this.rollLeftTouch);
    const rollRPressed = Boolean(this.keysDown[b.rollRight] || this.rollRightTouch);

    const boostHeld = cfg.boostHoldMode
      ? Boolean(this.keysDown[b.boost] || this.keysDown['ShiftRight'] || this.isTouchBoosting || this.gamepadBoostHeld)
      : this.boostToggleOn || this.isTouchBoosting || this.gamepadBoostHeld;
    const driftHeld = cfg.driftHoldMode
      ? Boolean(this.keysDown[b.drift] || this.keysDown['AltRight'] || this.gamepadDriftHeld || ship.flight.isDrifting)
      : this.driftToggleOn || this.gamepadDriftHeld || ship.flight.isDrifting;
    const brakeHeld = cfg.brakeHoldMode
      ? Boolean(this.keysDown[b.brake] || this.gamepadBrakeHeld || ship.flight.isBraking)
      : this.brakeToggleOn || this.gamepadBrakeHeld || ship.flight.isBraking;

    const firePrimary = Boolean(
      this.keysDown[b.firePrimary] || (classicMode ? this.keysDown['Space'] : false) || this.isTouchFiring || this.gamepadFirePrimary
    );
    const fireSecondary = Boolean(
      this.keysDown[b.fireSecondary] || this.isSecondaryHeld || this.gamepadFireSecondary
    );

    const yawSign = cfg.invertYaw ? -1 : 1;
    const pitchSign = cfg.invertPitch ? -1 : 1;
    const strafeSign = cfg.invertStrafe ? -1 : 1;

    // Compose zero-GC SixAxisInputCommand
    // Flight joystick drives full 2D X + Z movement (UP/DOWN = forward/reverse, LEFT/RIGHT = strafe left/right, smooth diagonals).
    // Vertical Y (UP/DN buttons), yaw, and pitch (AIM/CAM stick) remain untouched.
    const stickFwd = -this.joystickPitchY * cfg.mobile.joystickSensitivity;
    const stickStrafe = this.joystickSteerX * cfg.mobile.joystickSensitivity;
    _sixAxisInput.forward = THREE.MathUtils.clamp(
      (fwdPressed ? 1 : 0) - (revPressed ? 1 : 0) + stickFwd - this.gamepadPitchY * 0.9,
      -1,
      1
    );
    // In PRO mode, A/D strafe laterally; in CLASSIC mode, A/D yaw smoothly
    const rawStrafeKey = (rightPressed ? 1 : 0) - (leftPressed ? 1 : 0);
    _sixAxisInput.strafe = THREE.MathUtils.clamp(
      ((classicMode ? 0 : rawStrafeKey) + stickStrafe + this.strafeInputX + this.gamepadSteerX) * strafeSign,
      -1,
      1
    );
    _sixAxisInput.vertical = THREE.MathUtils.clamp(
      (upPressed ? 1 : 0) - (downPressed ? 1 : 0) + this.verticalInputY,
      -1,
      1
    );
    const rawYaw = (classicMode ? -rawStrafeKey : 0) - this.rightStickYaw * 0.85;
    const rawPitch = -this.rightStickPitch * 0.8;

    _sixAxisInput.yaw = THREE.MathUtils.clamp(rawYaw * yawSign * cfg.flightSensitivity, -1.5, 1.5);
    _sixAxisInput.pitch = THREE.MathUtils.clamp(rawPitch * pitchSign * cfg.flightSensitivity, -1.5, 1.5);
    _sixAxisInput.roll = THREE.MathUtils.clamp(
      ((rollLPressed ? 1 : 0) - (rollRPressed ? 1 : 0) + this.gamepadRollInput) * cfg.flightSensitivity,
      -1,
      1
    );
    _sixAxisInput.boostHeld = boostHeld;
    _sixAxisInput.boostBurstPressed = this.boostBurstQueued;
    _sixAxisInput.overdrivePressed = this.overdriveQueued;
    _sixAxisInput.driftHeld = driftHeld;
    _sixAxisInput.brakeHeld = brakeHeld;
    _sixAxisInput.hasMouseAim = Math.abs(this.mouseYawRate) > 0.0001 || Math.abs(this.mousePitchRate) > 0.0001;
    _sixAxisInput.mouseYawDelta = this.mouseYawRate * yawSign;
    _sixAxisInput.mousePitchDelta = this.mousePitchRate * pitchSign;

    this.boostBurstQueued = false;
    this.overdriveQueued = false;

    // Frame-rate independent exponential decay on transient mouse look delta
    const mouseDecay = Math.exp(-18 * dt);
    this.mouseYawRate *= mouseDecay;
    this.mousePitchRate *= mouseDecay;

    // Compute local ship basis vectors (zero allocations)
    _vFwd.set(0, 0, -1).applyEuler(ship.rotation).normalize();
    _vRight.set(1, 0, 0).applyEuler(ship.rotation).normalize();
    _vUpBasis.set(0, 1, 0).applyEuler(ship.rotation).normalize();
    _basisScratch.fx = _vFwd.x; _basisScratch.fy = _vFwd.y; _basisScratch.fz = _vFwd.z;
    _basisScratch.rx = _vRight.x; _basisScratch.ry = _vRight.y; _basisScratch.rz = _vRight.z;
    _basisScratch.ux = _vUpBasis.x; _basisScratch.uy = _vUpBasis.y; _basisScratch.uz = _vUpBasis.z;

    const effParams = computeEffectiveFlightParams(
      classDef,
      stageCfg,
      ship.reactor,
      ship.components,
      cfg.arcadeRealisticBalance,
      {
        lowGravRift,
        ultimateActive: this.ultimateActiveRemaining > 0,
      }
    );
    const catalogDef = ship.shipDefId?.startsWith('VR-') ? getShipDefinition(ship.shipDefId) : null;
    if (catalogDef) {
      const tuning = deriveCatalogFlightTuning(catalogDef);
      effParams.maxSpeed *= tuning.maxSpeedMult;
      effParams.reverseMaxSpeed *= tuning.maxSpeedMult;
      effParams.acceleration *= tuning.accelMult;
      effParams.strafeThrust *= tuning.accelMult;
      effParams.verticalThrust *= tuning.accelMult;
      effParams.yawRate *= tuning.turnMult;
      effParams.pitchRate *= tuning.turnMult;
      effParams.rollRate *= tuning.turnMult;
      effParams.angularAccel *= tuning.turnMult;
      effParams.driftIntensity *= tuning.driftMult;
    }

    const stepRes = stepSixAxisFlight(
      dt,
      _sixAxisInput,
      ship.rotation,
      ship.velocity,
      _basisScratch,
      rt,
      effParams,
      cfg.assist,
      ship.transformation,
      ship.reactor,
      this.infiniteEnergyTraining
    );

    if (stepRes.overheatedNow) {
      juggernautAudio.playOverheatWarning();
      this.addNotification('BOOSTER OVERHEATED — COOLING', 'WARNING', 'text-amber-300');
      triggerGamepadVibration(220, 0.3, 0.6, cfg.gamepad.vibrationEnabled);
    }

    // Recompute updated forward vector and integrate world position
    _vFwd.set(0, 0, -1).applyEuler(ship.rotation).normalize();
    ship.forward.copy(_vFwd);
    ship.position.addScaledVector(ship.velocity, dt);

    // Sync legacy flight runtime scalars so existing HUD & systems stay aligned
    this.lastActiveMaxSpeed = stepRes.activeMaxSpeed;
    this.driftGauge = rt.drift.gauge;
    ship.isBoosting = rt.boost.isBoosting;
    ship.boostCharge = rt.boost.charge;
    ship.flight.boostCharge = rt.boost.charge;
    ship.flight.boostMax = rt.boost.maxCharge;
    ship.flight.boostChainCount = rt.boost.chainCount;
    ship.flight.boostChainTimer = rt.boost.chainTimer;
    ship.flight.isDrifting = rt.drift.active;
    if (rt.manoeuvre.invulnRemaining > 0) {
      ship.spawnInvulnTimer = Math.max(ship.spawnInvulnTimer, rt.manoeuvre.invulnRemaining);
    }

    // Firing
    if (firePrimary) this.fireWeaponSlot(ship, 'PRIMARY');
    if (fireSecondary) this.fireWeaponSlot(ship, 'SECONDARY');
  }

  private updateAIShip(
    ship: CombatShipState,
    classDef: ReturnType<typeof getShipClassDef>,
    stageCfg: (typeof classDef.transformationStages)[number],
    dt: number,
    isFFA: boolean
  ) {
    const perf = getComponentPerformanceMultipliers(ship.components);
    const nearestRepair = juggernautArena.findNearestRepairStation(ship.position);

    const targets = this.ships
      .filter((o) => o.isAlive && o.id !== ship.id && (isFFA || o.faction !== ship.faction))
      .map((o) => ({
        id: o.id,
        healthPct: o.components.hull / Math.max(1, o.components.maxHull),
        distance: ship.position.distanceTo(o.position),
        isTitan: o.isTitan,
        isPlayer: o.isPlayer,
        threatScore: o.damageDealt / 500 + (o.isTitan ? 0.8 : 0.2),
      }));

    const playerHullRatio =
      this.playerShip && this.playerShip.damageDealt > 0
        ? this.playerShip.damageDealt / Math.max(150, this.playerShip.damageTaken + 150)
        : 1.0;

    const decision = decideAITactics({
      difficulty: this.activeDifficulty,
      personality: ship.personality,
      components: ship.components,
      shields: ship.shields,
      reactorEnergyPct: ship.reactor.energy / Math.max(1, ship.reactor.maxEnergy),
      reactorHeatPct: ship.reactor.heat / Math.max(1, ship.reactor.maxHeat),
      currentStage: ship.transformation.currentStage,
      maxStage: ship.transformation.maxStage,
      preferredRange: classDef.coreStats.lockRange * 0.65,
      targets,
      nearestRepairDist: nearestRepair?.distance ?? Infinity,
      underFireRecently: ship.underFireTimer > 0,
      playerMomentumRatio: playerHullRatio,
      rng: Math.random(),
    });

    ship.aiStance = decision.stance;
    ship.aiDesiredRange = decision.desiredRange;
    if (ship.reactor.preset !== decision.recommendedReactor) {
      setReactorPreset(ship.reactor, decision.recommendedReactor);
    }

    if (decision.shouldTransform) {
      tryAdvanceTransformation(ship.transformation, classDef, ship.reactor);
    }
    if (decision.shouldEvade && ship.flight.evadeCooldown <= 0) {
      ship.flight.evadeCooldown = classDef.flightProfile.evadeCooldown;
      _vRight.set(1, 0, 0).applyEuler(ship.rotation);
      ship.velocity.addScaledVector(_vRight, (Math.random() < 0.5 ? -1 : 1) * 260);
    }

    let aimPos: THREE.Vector3 | null = null;
    const targetShip = decision.targetId ? this.ships.find((s) => s.id === decision.targetId) : null;

    if (decision.stance === 'RETREAT_REPAIR' && nearestRepair) {
      aimPos = nearestRepair.position;
    } else if (targetShip) {
      const lead = computePredictiveLeadPoint(
        ship.position,
        targetShip.position,
        targetShip.velocity,
        classDef.weapons.PRIMARY.projectileSpeed || 800
      );
      _vLead.set(lead.x, lead.y, lead.z);
      aimPos = _vTemp2.copy(targetShip.position).lerp(_vLead, decision.effectiveLeadAccuracy);
    }

    const aiCatalogDef = ship.shipDefId?.startsWith('VR-') ? getShipDefinition(ship.shipDefId) : null;
    const aiTuning = aiCatalogDef ? deriveCatalogFlightTuning(aiCatalogDef) : null;
    if (aimPos) {
      _vTemp.subVectors(aimPos, ship.position);
      const dist = _vTemp.length();
      if (dist > 1) {
        _mLook.lookAt(ship.position, aimPos, _vUp);
        _qTemp.setFromRotationMatrix(_mLook);
        _qCur.setFromEuler(ship.rotation);
        _qCur.slerp(_qTemp, Math.min(1, dt * classDef.flightProfile.yawRate * perf.turnMult * (aiTuning?.turnMult ?? 1)));
        ship.rotation.setFromQuaternion(_qCur, 'YXZ');
      }

      _vFwd.set(0, 0, -1).applyEuler(ship.rotation).normalize();
      _vRight.set(1, 0, 0).applyEuler(ship.rotation).normalize();
      ship.forward.copy(_vFwd);

      const speedMult = getFlightSpeedMultiplier(
        ship.reactor,
        ship.flight,
        ship.components,
        stageCfg,
        decision.shouldBoost,
        classDef.flightProfile.boostMultiplier
      );
      const maxSpd = classDef.flightProfile.maxSpeed * speedMult * (aiTuning?.maxSpeedMult ?? 1);
      const aiAccel = classDef.flightProfile.acceleration * (aiTuning?.accelMult ?? 1);
      const aiStrafe = classDef.flightProfile.strafeThrust * (aiTuning?.accelMult ?? 1);

      if (decision.stance === 'RETREAT_REPAIR' || dist > decision.desiredRange) {
        ship.velocity.addScaledVector(_vFwd, aiAccel * dt);
      } else if (decision.stance === 'KITE' || dist < decision.desiredRange * 0.55) {
        ship.velocity.addScaledVector(_vFwd, -aiAccel * 0.7 * dt);
        ship.velocity.addScaledVector(_vRight, aiStrafe * 0.85 * dt);
      } else {
        ship.velocity.addScaledVector(_vRight, aiStrafe * 0.65 * dt);
      }
      ship.velocity.multiplyScalar(Math.pow(0.76, dt * 2));
      if (ship.velocity.length() > maxSpd) ship.velocity.setLength(maxSpd);
      ship.position.addScaledVector(ship.velocity, dt);

      if (targetShip && decision.stance !== 'RETREAT_REPAIR') {
        const toTarget = _vTemp.subVectors(targetShip.position, ship.position).normalize();
        const aligned = _vFwd.dot(toTarget) > 0.82;
        if (aligned) {
          if (decision.shouldFirePrimary) {
            this.fireWeaponSlot(ship, 'PRIMARY', targetShip, decision.effectiveSpreadRad);
          }
          if (decision.shouldFireSecondary) {
            this.fireWeaponSlot(ship, 'SECONDARY', targetShip, decision.effectiveSpreadRad);
          }
          if (decision.shouldUseSpecial) this.triggerShipFiveAbility(ship, Math.random() < 0.5 ? 1 : 2, targetShip);
          if (decision.shouldUseSignature) {
            const ultReady = (this.shipUltimateCharge[ship.id] ?? 0) >= 100;
            this.triggerShipFiveAbility(ship, ultReady ? 4 : 3, targetShip);
          }
        }
      }
    }
  }

  public fireWeaponSlot(
    ship: CombatShipState,
    slot: WeaponSlotType,
    explicitTarget?: CombatShipState | null,
    spreadOverrideRad?: number
  ): boolean {
    if (!ship.isAlive || this.isMatchOver || ship.reactor.overheated) return false;
    const classDef = getShipClassDef(ship.classId);
    const w = classDef.weapons[slot];
    const rt = ship.weaponSlots[slot];
    if (rt.cooldown > 0 || rt.isReloading) return false;
    if (w.ammoCapacity > 0 && rt.ammo <= 0) {
      rt.isReloading = true;
      rt.reloadTimer = w.reloadSeconds;
      return false;
    }

    const energyCost = ship.isPlayer && this.infiniteEnergyTraining ? 0 : w.energyCost;
    if (ship.reactor.energy < energyCost) return false;

    const stageCfg = classDef.transformationStages[ship.transformation.currentStage] ?? classDef.transformationStages[0];
    const wMult = getWeaponPowerMultiplier(ship.reactor, stageCfg);
    const perf = getComponentPerformanceMultipliers(ship.components);

    const swap = stageCfg.weaponSwapOverride?.slot === slot ? stageCfg.weaponSwapOverride : undefined;
    const delivery = swap?.delivery ?? w.delivery;
    const playerBuffDmg = ship.isPlayer ? (this.ultimateActiveRemaining > 0 ? 1.45 : 1) * (this.overchargeWeaponsRemaining > 0 ? 1.25 : 1) : 1;
    const playerBuffRate = ship.isPlayer ? (this.ultimateActiveRemaining > 0 ? 1.35 : 1) * (this.overchargeWeaponsRemaining > 0 ? 1.3 : 1) : 1;
    const finalDmg = w.damage * wMult.damageMult * (swap?.damageMult ?? 1) * playerBuffDmg;
    const cooldown = w.cooldownSeconds / Math.max(0.45, wMult.fireRateMult * perf.fireRateMult * (swap?.fireRateMult ?? 1) * playerBuffRate);

    rt.cooldown = cooldown;
    ship.reactor.energy = Math.max(0, ship.reactor.energy - energyCost);
    if (!(ship.isPlayer && this.infiniteEnergyTraining)) {
      const overheatedNow = addReactorHeat(ship.reactor, w.heatPerShot);
      if (overheatedNow && ship.isPlayer) {
        juggernautAudio.playOverheatWarning();
        this.addNotification('REACTOR OVERHEATED — VENTING HEAT', 'WARNING', 'text-red-400');
      }
    }
    if (w.ammoCapacity > 0) {
      rt.ammo = Math.max(0, rt.ammo - 1);
      if (rt.ammo === 0) {
        rt.isReloading = true;
        rt.reloadTimer = w.reloadSeconds;
      }
    }

    if (ship.isPlayer) {
      juggernautAudio.playWeapon(delivery);
    }

    // Handle utility/defensive pulses
    if (delivery === 'PULSE') {
      this.handlePulseWeapon(ship, classDef, w, finalDmg);
      return true;
    }

    const isFFA = this.activeVariantId === 'TITAN_DOMINION';
    const lockTargets = selectMultiTargets(
      ship.id,
      ship.faction,
      ship.position,
      ship.forward,
      this.ships,
      classDef.coreStats.lockRange * stageCfg.statMultipliers.lockRange * perf.lockRangeMult,
      classDef.coreStats.maxMultiTargets,
      isFFA
    );
    const chosenTarget = explicitTarget || lockTargets[0] || null;

    if (delivery === 'BEAM') {
      this.spawnBeamWeapon(ship, chosenTarget, w.range, finalDmg, Boolean(w.piercing));
      return true;
    }

    // Projectiles / Rail / Siege / Missiles
    const bursts = w.burstCount ?? 1;
    const baseSpread = (w.spreadRad ?? 0.01) + perf.spreadPenaltyRad + (spreadOverrideRad ?? 0);
    for (let b = 0; b < bursts; b++) {
      const dir = ship.forward.clone();
      if (chosenTarget && !spreadOverrideRad) {
        const lead = computePredictiveLeadPoint(ship.position, chosenTarget.position, chosenTarget.velocity, w.projectileSpeed || 800);
        dir.set(lead.x - ship.position.x, lead.y - ship.position.y, lead.z - ship.position.z).normalize();
      }
      if (baseSpread > 0) {
        dir.x += (Math.random() - 0.5) * baseSpread;
        dir.y += (Math.random() - 0.5) * baseSpread;
        dir.z += (Math.random() - 0.5) * baseSpread;
        dir.normalize();
      }

      const colorHex = ship.isPlayer ? stageCfg.visualConfig.accentColorHex : '#f97316';
      const geom = delivery === 'MISSILE' ? this.projGeomMissile : delivery === 'SIEGE' ? this.projGeomHeavy : this.projGeomSmall;
      const mesh = new THREE.Mesh(geom, getSharedProjectileMaterial(colorHex, true));
      const startPos = ship.position.clone().addScaledVector(ship.forward, 11 * classDef.coreStats.scale);
      mesh.position.copy(startPos);
      _vTemp.copy(startPos).add(dir);
      mesh.lookAt(_vTemp);
      this.combatGroup.add(mesh);

      this.projectiles.push({
        id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ownerId: ship.id,
        ownerRole: ship.role,
        faction: ship.faction,
        position: startPos,
        velocity: dir.multiplyScalar(w.projectileSpeed || 720),
        damage: finalDmg,
        radius: delivery === 'SIEGE' ? 4.5 : delivery === 'MISSILE' ? 3.2 : 2.2,
        lifetime: Math.max(0.8, w.range / Math.max(200, w.projectileSpeed || 720)),
        color: new THREE.Color(colorHex),
        mesh,
        isHeavy: delivery === 'SIEGE' || delivery === 'RAIL',
        piercing: w.piercing,
        homing: w.homing,
        targetId: chosenTarget?.id,
        splashRadius: w.splashRadius,
      });
      ship.shotsFired += 1;
    }

    return true;
  }

  private handlePulseWeapon(
    ship: CombatShipState,
    classDef: ReturnType<typeof getShipClassDef>,
    w: (typeof classDef.weapons)[WeaponSlotType],
    finalDmg: number
  ) {
    // Support / defensive / utility specials
    if (w.id.includes('barrier') || w.id.includes('bulwark') || w.id.includes('phase_shift')) {
      ship.shields.barrierActiveRemaining = 7.0;
      ship.shields.emergencyProtectionRemaining = w.id.includes('phase_shift') ? 3.5 : 0;
      ship.flight.boostCharge = ship.flight.boostMax;
      if (ship.isPlayer) this.addNotification(`${w.name.toUpperCase()} ONLINE`, 'ABILITY', 'text-cyan-300');
    } else if (w.id.includes('repair') || w.id.includes('drone') || w.id.includes('omni')) {
      ship.shields.dronesActiveRemaining = 9.0;
      ship.components.hull = Math.min(ship.components.maxHull, ship.components.hull + ship.components.maxHull * 0.22);
      ship.components.armor = Math.min(ship.components.maxArmor, ship.components.armor + ship.components.maxArmor * 0.25);
      ship.components.engines = Math.min(100, ship.components.engines + 35);
      ship.components.weapons = Math.min(100, ship.components.weapons + 35);
      ship.components.targeting = Math.min(100, ship.components.targeting + 35);
      if (ship.isPlayer) {
        juggernautAudio.playRepairPulse();
        this.addNotification('REPAIR DRONES & SYSTEMS RESTORED', 'REPAIR', 'text-emerald-300');
      }
    } else if (w.id.includes('cloak')) {
      ship.flight.cloakRemaining = 6.0;
      if (ship.isPlayer) this.addNotification('PHASE CLOAK ACTIVE', 'ABILITY', 'text-purple-300');
    } else if (w.id.includes('reactor_surge')) {
      ship.reactor.energy = Math.min(ship.reactor.maxEnergy, ship.reactor.energy + ship.reactor.maxEnergy * 0.65);
      ship.reactor.heat = 0;
      ship.reactor.overheated = false;
      if (ship.isPlayer) this.addNotification('REACTOR SURGE COMPLETE', 'ABILITY', 'text-amber-300');
    } else if (w.id.includes('warp_dash')) {
      ship.velocity.addScaledVector(ship.forward, 480);
      ship.flight.evadeTimer = 0.5;
    } else if (w.id.includes('squad_aegis')) {
      for (const ally of this.ships) {
        if (!ally.isAlive || ally.faction !== ship.faction) continue;
        if (ally.position.distanceTo(ship.position) <= (w.range || 340)) {
          ally.shields.front = Math.min(ally.shields.maxPerArc, ally.shields.front + ally.shields.maxPerArc * 0.5);
          ally.shields.rear = Math.min(ally.shields.maxPerArc, ally.shields.rear + ally.shields.maxPerArc * 0.5);
          ally.shields.left = Math.min(ally.shields.maxPerArc, ally.shields.left + ally.shields.maxPerArc * 0.5);
          ally.shields.right = Math.min(ally.shields.maxPerArc, ally.shields.right + ally.shields.maxPerArc * 0.5);
        }
      }
      if (ship.isPlayer) this.addNotification('FLEET SHIELD PULSE DISCHARGED', 'ABILITY', 'text-teal-300');
    }

    // Offensive AoE shockwaves
    if (finalDmg > 0 && w.splashRadius) {
      const isFFA = this.activeVariantId === 'TITAN_DOMINION';
      for (const target of this.ships) {
        if (!target.isAlive || target.id === ship.id) continue;
        if (!isFFA && target.faction === ship.faction) continue;
        const dist = target.position.distanceTo(ship.position);
        if (dist <= w.splashRadius) {
          this.inflictDamage(ship, target, finalDmg * (1 - (dist / w.splashRadius) * 0.45), ship.position, w.piercing);
          const push = _vTemp.subVectors(target.position, ship.position).normalize().multiplyScalar(220);
          target.velocity.add(push);
        }
      }
    }
  }

  private spawnBeamWeapon(
    ship: CombatShipState,
    target: CombatShipState | null,
    range: number,
    damage: number,
    piercing: boolean
  ) {
    const start = ship.position.clone().addScaledVector(ship.forward, 8);
    const end = target
      ? target.position.clone()
      : ship.position.clone().addScaledVector(ship.forward, range);

    const geom = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 });
    const line = new THREE.Line(geom, mat);
    this.combatGroup.add(line);
    this.beams.push({ id: `beam_${Date.now()}_${Math.random()}`, line, lifetime: 0.18, maxLifetime: 0.18 });

    ship.shotsFired += 1;
    if (target && target.position.distanceTo(ship.position) <= range) {
      ship.shotsHit += 1;
      this.inflictDamage(ship, target, damage, ship.position, piercing);
    }
  }

  private updateProjectiles(dt: number) {
    const isFFA = this.activeVariantId === 'TITAN_DOMINION';
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.lifetime -= dt;
      if (p.lifetime <= 0) {
        this.removeProjectileAt(i);
        continue;
      }

      if (p.homing && p.targetId) {
        const tgt = this.ships.find((s) => s.id === p.targetId && s.isAlive);
        if (tgt) {
          _vTemp.subVectors(tgt.position, p.position).normalize().multiplyScalar(p.velocity.length());
          p.velocity.lerp(_vTemp, Math.min(1, dt * 3.8));
        }
      }

      p.position.addScaledVector(p.velocity, dt);
      if (p.mesh) {
        p.mesh.position.copy(p.position);
      }

      // Check destructible arena obstacles
      const obsHit = juggernautArena.damageObstacleAt(p.position, p.radius + 6, p.damage);
      if (obsHit) {
        if (obsHit.destroyed) {
          this.spawnSparks(obsHit.position, 28, 0xf97316, 220, 2.8, 0.85);
          this.spawnShockwave(obsHit.position, 0xfb923c, 12, 0.55);
          this.cameraShake = Math.max(this.cameraShake, 0.9);
          this.addNotification('RELAY PYLON DESTROYED', 'EVENT', 'text-amber-300');
        } else {
          this.spawnSparks(p.position, 6, 0xfbbf24, 120, 1.3, 0.35);
        }
        this.removeProjectileAt(i);
        continue;
      }

      // Check ship hits
      let hitSomething = false;
      for (const s of this.ships) {
        if (!s.isAlive || s.id === p.ownerId) continue;
        if (!isFFA && s.faction === p.faction) continue;
        const classDef = getShipClassDef(s.classId);
        const hitRadius = 9 * classDef.coreStats.scale + p.radius;
        if (p.position.distanceToSquared(s.position) <= hitRadius * hitRadius) {
          const attacker = this.ships.find((a) => a.id === p.ownerId) || null;
          if (attacker) attacker.shotsHit += 1;
          this.inflictDamage(attacker, s, p.damage, p.position, p.piercing);
          if (p.splashRadius && attacker) {
            for (const other of this.ships) {
              if (!other.isAlive || other.id === s.id || other.id === p.ownerId) continue;
              if (!isFFA && other.faction === p.faction) continue;
              if (other.position.distanceTo(p.position) <= p.splashRadius) {
                this.inflictDamage(attacker, other, p.damage * 0.45, p.position, false);
              }
            }
          }
          hitSomething = true;
          break;
        }
      }
      if (hitSomething) {
        this.removeProjectileAt(i);
      }
    }
  }

  private removeProjectileAt(idx: number) {
    const p = this.projectiles[idx];
    if (p.mesh) {
      this.combatGroup.remove(p.mesh);
      if (!isSharedResource(p.mesh.material)) {
        (p.mesh.material as THREE.Material).dispose();
      }
    }
    this.projectiles.splice(idx, 1);
  }

  private updateBeams(dt: number) {
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.lifetime -= dt;
      if (b.lifetime <= 0) {
        this.combatGroup.remove(b.line);
        b.line.geometry.dispose();
        (b.line.material as THREE.Material).dispose();
        this.beams.splice(i, 1);
      } else {
        (b.line.material as THREE.LineBasicMaterial).opacity = b.lifetime / b.maxLifetime;
      }
    }
  }

  private updateArenaTurrets(dt: number) {
    for (const obs of juggernautArena.obstacles) {
      if (obs.kind !== 'TURRET' || obs.destroyed) continue;
      obs.turretCooldown = Math.max(0, (obs.turretCooldown ?? 2) - dt);
      if (obs.turretCooldown <= 0) {
        const nearest = this.ships.find((s) => s.isAlive && s.position.distanceTo(obs.position) < 420);
        if (nearest) {
          obs.turretCooldown = 3.2;
          const dir = _vTemp.subVectors(nearest.position, obs.position).normalize();
          const mesh = new THREE.Mesh(this.projGeomSmall, getSharedProjectileMaterial('#f97316', true));
          mesh.position.copy(obs.position).add(_vOffset.set(0, 32, 0));
          _vTemp2.copy(mesh.position).add(dir);
          mesh.lookAt(_vTemp2);
          this.combatGroup.add(mesh);
          this.projectiles.push({
            id: `tur_${Date.now()}_${Math.random()}`,
            ownerId: obs.id,
            ownerRole: 'BOSS',
            faction: 'BOSS',
            position: mesh.position.clone(),
            velocity: dir.clone().multiplyScalar(520),
            damage: 14,
            radius: 2.2,
            lifetime: 1.5,
            color: new THREE.Color(0xf97316),
            mesh,
          });
        }
      }
    }
  }

  private inflictDamage(
    attacker: CombatShipState | null,
    target: CombatShipState,
    rawDamage: number,
    hitFromPos: THREE.Vector3,
    piercing = false
  ) {
    if (!target.isAlive || target.spawnInvulnTimer > 0 || this.isMatchOver) return;
    const classDef = getShipClassDef(target.classId);
    const stageCfg =
      classDef.transformationStages[target.transformation.currentStage] ?? classDef.transformationStages[0];

    _vFwd.set(0, 0, -1).applyEuler(target.rotation);
    _vRight.set(1, 0, 0).applyEuler(target.rotation);
    const arc = resolveShieldArc(_vFwd, _vRight, hitFromPos, target.position);

    const report = applyLayeredDamage(rawDamage, arc, target.components, target.shields, classDef, stageCfg, {
      piercing,
    });

    target.hitFlashTimer = 0.16;
    target.underFireTimer = 2.5;
    target.damageTaken += report.hullDamage + report.shieldAbsorbed;
    this.spawnSparks(
      hitFromPos,
      report.shieldAbsorbed > report.hullDamage ? 8 : 11,
      report.shieldAbsorbed > report.hullDamage ? 0x38bdf8 : 0xfb923c,
      150,
      1.45,
      0.38
    );

    if (attacker) {
      attacker.damageDealt += report.hullDamage + report.shieldAbsorbed;
      if (report.damagedComponent) {
        attacker.componentHits += 1;
        this.recordedHighlights.push({
          timeSec: this.elapsedMatchSec,
          label: `${attacker.name} damaged ${target.name} ${report.damagedComponent}`,
          type: 'COMPONENT',
        });
      }
    }

    if (attacker?.isPlayer && this.ultimateActiveRemaining <= 0) {
      this.ultimateCharge = Math.min(100, this.ultimateCharge + Math.max(1.2, (report.hullDamage + report.shieldAbsorbed) * 0.08));
    }

    if (target.isPlayer) {
      this.damageFlashTimer = 0.25;
      this.cameraShake = Math.max(this.cameraShake, Math.min(1.8, 0.35 + rawDamage * 0.02));
      if (this.ultimateActiveRemaining <= 0) {
        this.ultimateCharge = Math.min(100, this.ultimateCharge + Math.max(0.6, (report.hullDamage + report.shieldAbsorbed) * 0.04));
      }
      juggernautAudio.playShieldHit();
    }

    if (report.destroyed) {
      this.handleShipDestruction(target, attacker);
    }
  }

  private handleShipDestruction(victim: CombatShipState, killer: CombatShipState | null) {
    victim.isAlive = false;
    victim.deaths += 1;
    victim.livesRemaining = Math.max(0, victim.livesRemaining - 1);
    if (this.sharedTeamLives[victim.faction] !== undefined && this.sharedTeamLives[victim.faction] > 0) {
      this.sharedTeamLives[victim.faction] = Math.max(0, this.sharedTeamLives[victim.faction] - 1);
    }

    if (killer) {
      killer.kills += 1;
    }

    if (victim.mesh) victim.mesh.visible = false;
    this.spawnSparks(victim.position, 44, 0xf97316, 290, 3.2, 1.05);
    this.spawnSparks(victim.position, 18, 0x38bdf8, 220, 2.2, 0.72);
    this.spawnShockwave(victim.position, victim.isTitan ? 0xef4444 : 0x38bdf8, victim.isTitan ? 28 : 16, 0.78);
    this.cameraShake = Math.max(this.cameraShake, victim.isPlayer ? 2.6 : 1.45);
    sound.playExplosion();

    this.recordedHighlights.push({
      timeSec: this.elapsedMatchSec,
      label: `${killer ? killer.name : 'Arena'} eliminated ${victim.name}`,
      type: 'KILL',
    });

    this.addNotification(
      `${victim.name} DESTROYED${killer ? ` BY ${killer.name}` : ''}`,
      'KILL',
      victim.isPlayer ? 'text-red-400' : 'text-emerald-300'
    );

    if (victim.isPlayer && !this.isTraining) {
      const lifeRes = lifeSystem.deductLife(
        `Destroyed by ${killer?.name || 'hostile fire'}`,
        `jugg_death_${victim.deaths}_${Date.now()}`
      );
      if (lifeRes.eliminated || victim.livesRemaining <= 0) {
        victim.isEliminatedPermanently = true;
        this.spectatorMode = 'FOLLOW_TITAN';
      } else {
        victim.respawnTimer = this.currentConfig.ranked
          ? this.activeVariant.competitiveDestructionSec
          : this.activeVariant.cinematicDestructionSec;
      }
    } else if (victim.livesRemaining > 0 && (this.sharedTeamLives[victim.faction] === undefined || this.sharedTeamLives[victim.faction] > 0)) {
      victim.respawnTimer = 2.4;
    } else {
      victim.isEliminatedPermanently = true;
    }
  }

  private respawnShip(ship: CombatShipState) {
    const enemies = this.ships
      .filter((s) => s.isAlive && s.faction !== ship.faction)
      .map((s) => ({ x: s.position.x, y: s.position.y, z: s.position.z }));
    const chosen = pickSafeSpawnPosition(
      SPAWN_CANDIDATES.map((v) => ({ x: v.x, y: v.y, z: v.z })),
      enemies,
      260
    );
    const classDef = getShipClassDef(ship.classId);
    ship.position.set(chosen.x, chosen.y, chosen.z);
    ship.velocity.set(0, 0, 0);
    ship.components = createInitialComponents(classDef, 1, getUpgradeMultiplier(classDef, ship.upgradeLevel));
    ship.shields = createInitialShields(classDef, getUpgradeMultiplier(classDef, ship.upgradeLevel));
    ship.reactor = createInitialReactor(classDef);
    ship.isAlive = true;
    ship.spawnInvulnTimer = 3.0;
    if (ship.isPlayer && this.playerFlightRuntime) {
      resetFlightPhysicsState(this.playerFlightRuntime, true);
      this.releaseAllInputs();
    }
    if (ship.mesh) {
      ship.mesh.position.copy(ship.position);
      ship.mesh.visible = true;
    }
  }

  private evaluateVictoryConditions() {
    const aliveShips = this.ships.filter((s) => s.isAlive || (!s.isEliminatedPermanently && s.livesRemaining > 0));
    const isFFA = this.activeVariantId === 'TITAN_DOMINION';

    if (isFFA) {
      if (aliveShips.length <= 1) {
        const winner = aliveShips[0];
        this.finishMatch(Boolean(winner?.isPlayer), winner?.faction || 'FFA', winner?.isPlayer ? 'Last Dominion Captain Standing' : 'Eliminated in Titan Dominion');
        return;
      }
    } else {
      const aliveFactions = new Set(aliveShips.map((s) => s.faction));
      if (aliveFactions.size <= 1) {
        const winningFaction = Array.from(aliveFactions)[0] || this.activeVariant.teams[0].faction;
        const playerWon = this.playerShip?.faction === winningFaction;
        this.finishMatch(playerWon, winningFaction, playerWon ? 'Enemy fleet eliminated!' : 'Your faction was eliminated.');
        return;
      }
    }

    if (this.timeRemaining <= 0) {
      if (!this.isOvertime && this.activeVariant.allowOvertime) {
        this.isOvertime = true;
        this.timeRemaining = this.activeVariant.overtimeSeconds || 30;
        this.addNotification('OVERTIME — SUDDEN DEATH ENGAGED!', 'ALERT', 'text-amber-300');
        return;
      }

      // Score-based tie-breaker
      const playerDmg = this.playerShip?.damageDealt ?? 0;
      const bestEnemy = this.ships
        .filter((s) => !s.isPlayer && (isFFA || s.faction !== this.playerShip?.faction))
        .reduce((max, s) => Math.max(max, s.damageDealt), 0);

      const isSurvivalMode = this.activeVariantId === 'SWARM_HUNT' || this.activeVariantId === 'TITAN_SURVIVAL';
      const playerWon = isSurvivalMode && this.playerShip?.role === 'SURVIVOR' && this.playerShip.isAlive
        ? true
        : playerDmg >= bestEnemy;

      this.finishMatch(
        playerWon,
        playerWon ? (this.playerShip?.faction || 'TITAN') : 'BOSS',
        isSurvivalMode ? 'Survived until extraction timer expired!' : 'Match timer expired — decided by combat score.'
      );
    }
  }

  private finishMatch(victory: boolean, winningFaction: JuggernautFaction, reason: string) {
    if (this.isMatchOver) return;
    this.isMatchOver = true;
    this.damageFlashTimer = 0;

    if (victory) juggernautAudio.playVictory();
    else juggernautAudio.playDefeat();

    const p = this.playerShip;
    const accuracy = p && p.shotsFired > 0 ? Math.min(100, Math.round((p.shotsHit / p.shotsFired) * 100)) : 0;

    const profile = loadJuggernautProfile();
    const reward = applyMatchCompletion(profile, {
      matchId: this.matchId,
      variantId: this.activeVariantId,
      arenaId: this.activeArenaId,
      shipClassId: p?.classId || 'HEAVY_ASSAULT',
      difficulty: this.activeDifficulty,
      ranked: Boolean(this.currentConfig.ranked),
      victory,
      reason,
      durationSec: Math.round(this.elapsedMatchSec),
      kills: p?.kills ?? 0,
      deaths: p?.deaths ?? 0,
      damageDealt: Math.round(p?.damageDealt ?? 0),
      damageTaken: Math.round(p?.damageTaken ?? 0),
      componentHits: p?.componentHits ?? 0,
      transformationsUsed: p?.transformationsUsed ?? 0,
      accuracyPercent: accuracy,
    });

    // Persist replay snapshot
    const replayId = `rep_${this.matchId}`;
    this.recordedHighlights.push({
      timeSec: this.elapsedMatchSec,
      label: victory ? 'VICTORY' : 'DEFEAT',
      type: victory ? 'VICTORY' : 'DEFEAT',
    });
    const replay: JuggernautReplayData = {
      id: replayId,
      createdAt: Date.now(),
      variantId: this.activeVariantId,
      arenaId: this.activeArenaId,
      durationSec: Math.max(1, Math.round(this.elapsedMatchSec)),
      winnerFaction: winningFaction,
      frames: this.recordedFrames,
      highlights: this.recordedHighlights,
    };
    saveReplay(profile, replay);

    const factionSummary = Array.from(new Set(this.ships.map((s) => s.faction))).map((f) => {
      const members = this.ships.filter((s) => s.faction === f);
      return {
        faction: f,
        kills: members.reduce((a, b) => a + b.kills, 0),
        damage: Math.round(members.reduce((a, b) => a + b.damageDealt, 0)),
        alive: members.filter((m) => m.isAlive || m.livesRemaining > 0).length,
        sharedLives: this.sharedTeamLives[f] ?? 0,
      };
    });

    const lifeTel = lifeSystem.getTelemetry();
    this.finalStats = {
      matchId: this.matchId,
      mode: this.activeVariant.legacyMode,
      variantId: this.activeVariantId,
      arenaId: this.activeArenaId,
      playerClassId: p?.classId,
      playerRole: this.currentConfig.playerRole,
      winningFaction,
      victory,
      reason,
      matchTimeSeconds: Math.round(this.elapsedMatchSec),
      totalDamageDealt: Math.round(p?.damageDealt ?? 0),
      totalDamageTaken: Math.round(p?.damageTaken ?? 0),
      shipsEliminated: p?.kills ?? 0,
      shipsRemaining: this.ships.filter((s) => s.isAlive).length,
      revivesCompleted: p?.revivesDone ?? 0,
      accuracyPercent: accuracy,
      creditsEarned: reward.creditsEarned,
      xpEarned: reward.xpEarned,
      eloDelta: reward.eloDelta,
      newElo: reward.newElo,
      componentHits: p?.componentHits ?? 0,
      transformationsUsed: p?.transformationsUsed ?? 0,
      deaths: p?.deaths ?? 0,
      ranked: Boolean(this.currentConfig.ranked),
      startingLives: lifeTel.startingLives,
      maxLives: lifeTel.maximumLives,
      livesConsumed: lifeTel.livesConsumed,
      remainingLives: lifeTel.remainingLives,
      eliminatedByLives: lifeTel.isEliminated,
      replayId,
      factionSummary,
    };

    // Real SQLite cloud sync (best-effort in browser environments; silently ignored if offline/Node)
    if (typeof window !== 'undefined' && this.currentConfig.playerShipId) {
      const pilotId = this.currentConfig.playerShipId;
      void submitMatchResultToCloud({
        matchId: this.matchId,
        pilotId,
        pilotName: p?.name || pilotId,
        variantId: this.activeVariantId,
        arenaId: this.activeArenaId,
        shipClassId: p?.classId || 'HEAVY_ASSAULT',
        ranked: Boolean(this.currentConfig.ranked),
        victory,
        kills: p?.kills ?? 0,
        deaths: p?.deaths ?? 0,
        damageDealt: Math.round(p?.damageDealt ?? 0),
        durationSec: Math.round(this.elapsedMatchSec),
      });
      void syncProfileToCloud(pilotId, profile);
    }
  }

  private recordReplaySnapshot(dt: number) {
    this.replayRecordTimer += dt;
    if (this.replayRecordTimer < 0.25) return;
    this.replayRecordTimer = 0;
    if (this.recordedFrames.length >= 600) return;
    this.recordedFrames.push({
      timeSec: Number(this.elapsedMatchSec.toFixed(2)),
      ships: this.ships.map((s) => ({
        id: s.id,
        name: s.name,
        classId: s.classId,
        faction: s.faction,
        isPlayer: s.isPlayer,
        x: Math.round(s.position.x),
        y: Math.round(s.position.y),
        z: Math.round(s.position.z),
        rx: Number(s.rotation.x.toFixed(3)),
        ry: Number(s.rotation.y.toFixed(3)),
        rz: Number(s.rotation.z.toFixed(3)),
        hullPct: Math.round((s.components.hull / Math.max(1, s.components.maxHull)) * 100),
        shieldPct: Math.round((getTotalShield(s.shields) / Math.max(1, getMaxTotalShield(s.shields))) * 100),
        stage: s.transformation.currentStage,
        isAlive: s.isAlive,
      })),
    });
  }

  private updateReplay(dt: number) {
    if (!this.replayData || this.replayData.frames.length === 0) return;
    if (this.replayPlaying) {
      this.replayTimeSec += dt * this.replaySpeed;
      if (this.replayTimeSec >= this.replayData.durationSec) {
        this.replayTimeSec = 0;
      }
    }
    let frame = this.replayData.frames[0];
    for (const f of this.replayData.frames) {
      if (f.timeSec <= this.replayTimeSec) frame = f;
      else break;
    }
    for (const fs of frame.ships) {
      const ship = this.ships.find((s) => s.id === fs.id);
      if (!ship) continue;
      ship.position.set(fs.x, fs.y, fs.z);
      ship.rotation.set(fs.rx, fs.ry, fs.rz);
      ship.isAlive = fs.isAlive;
      if (ship.mesh) {
        ship.mesh.position.copy(ship.position);
        ship.mesh.rotation.copy(ship.rotation);
        ship.mesh.visible = fs.isAlive;
      }
    }
    this.updateCamera(dt);
  }

  private updateCamera(dt: number) {
    if (!this.camera) return;
    const safeDt = Math.max(0, Math.min(0.1, dt));
    let targetShip = this.playerShip;
    const useSpectator = this.spectatorMode !== 'NONE' || this.cameraMode === 'SPECTATOR';
    if (useSpectator) {
      if (this.spectatorMode === 'FOLLOW_TITAN' || (this.cameraMode === 'SPECTATOR' && this.spectatorMode === 'NONE')) {
        targetShip = this.ships.find((s) => s.isAlive && s.isTitan) || this.ships.find((s) => s.isAlive) || this.playerShip;
      } else {
        const alive = this.ships.filter((s) => s.isAlive);
        if (alive.length > 0) targetShip = alive[this.spectatorIndex % alive.length];
      }
    }

    const scale = getShipClassDef(targetShip.classId).coreStats.scale;
    const zoom = Math.max(0.55, Math.min(2.0, this.cameraZoom));
    const speedRatio = Math.min(1.5, targetShip.velocity.length() / Math.max(1, targetShip.maxSpeed));
    const rt = targetShip.isPlayer ? this.playerFlightRuntime : null;
    const isDrifting = Boolean(rt?.drift.active);
    const isOverdrive = Boolean(rt?.boost.overdriveActive);
    const isTransforming = Boolean(targetShip.transformation.isTransforming);
    const activeManoeuvre = rt?.manoeuvre.activeId ?? null;

    _vFwd.set(0, 0, -1).applyEuler(targetShip.rotation).normalize();
    _vRight.set(1, 0, 0).applyEuler(targetShip.rotation).normalize();

    const desiredCamPos = _vTemp.copy(targetShip.position);
    const lookTarget = _vTemp2.copy(targetShip.position);

    if (this.manualCameraOverrideTimer > 0) {
      this.manualCameraOverrideTimer = Math.max(0, this.manualCameraOverrideTimer - safeDt);
    }

    const speedPullback = speedRatio * 5.2 * scale;
    const transformPullback = isTransforming ? 7.5 * scale : 0;
    const driftShift = isDrifting && rt ? THREE.MathUtils.clamp(rt.drift.slipAngleDeg / 55, 0, 1) * (rt.angVelYaw >= 0 ? -1 : 1) * 5.5 * scale : 0;

    if (this.cameraMode === 'COCKPIT' && !useSpectator) {
      desiredCamPos.addScaledVector(_vFwd, 4.5 * scale).add(_vOffset.set(0, 2.2 * scale, 0));
      lookTarget.addScaledVector(_vFwd, 120 * scale);
      this.camera.position.lerp(desiredCamPos, 1 - Math.exp(-16 * safeDt));
    } else if (this.cameraMode === 'COMBAT' && !useSpectator) {
      const dist = (18 * scale + speedPullback * 0.7 + transformPullback * 0.6 + (targetShip.isBoosting ? 4.5 : 0)) * zoom;
      desiredCamPos
        .addScaledVector(_vFwd, -dist)
        .addScaledVector(_vRight, 4.2 * scale + driftShift * 0.6)
        .add(_vOffset.set(0, 6.5 * scale, 0));
      if (this.manualTargetId && this.manualCameraOverrideTimer <= 0) {
        const tgt = this.ships.find((s) => s.id === this.manualTargetId && s.isAlive);
        if (tgt) {
          lookTarget.addScaledVector(_vFwd, 36 * scale).lerp(tgt.position, 0.28);
        } else {
          lookTarget.addScaledVector(_vFwd, 42 * scale);
        }
      } else {
        lookTarget.addScaledVector(_vFwd, 42 * scale);
      }
      this.camera.position.lerp(desiredCamPos, 1 - Math.exp(-9.5 * safeDt));
    } else if (this.cameraMode === 'CINEMATIC') {
      this.freeCamAngle += safeDt * (isTransforming ? 0.85 : 0.32);
      const orbitDist = (38 * scale + transformPullback) * zoom;
      desiredCamPos.set(
        targetShip.position.x + Math.sin(this.freeCamAngle) * orbitDist,
        targetShip.position.y + 14 * scale,
        targetShip.position.z + Math.cos(this.freeCamAngle) * orbitDist
      );
      lookTarget.copy(targetShip.position).addScaledVector(_vFwd, 6 * scale);
      this.camera.position.lerp(desiredCamPos, 1 - Math.exp(-4.5 * safeDt));
    } else if (this.cameraMode === 'FREE') {
      this.freeCamAngle += (this.rightStickYaw || 0) * safeDt * 2.2 * this.flightSettings.cameraSensitivity;
      const orbitDist = 44 * scale * zoom;
      desiredCamPos.set(
        targetShip.position.x + Math.sin(this.freeCamAngle) * orbitDist,
        targetShip.position.y + 20 * scale + (this.rightStickPitch || 0) * 18,
        targetShip.position.z + Math.cos(this.freeCamAngle) * orbitDist
      );
      lookTarget.copy(targetShip.position);
      this.camera.position.lerp(desiredCamPos, 1 - Math.exp(-5.0 * safeDt));
    } else {
      const dist = (26 * scale + speedPullback + transformPullback + (targetShip.isBoosting ? 7.5 : 0) + (isOverdrive ? 5 : 0)) * zoom;
      const height = (10 * scale + (isTransforming ? 2.5 : 0)) * zoom;
      desiredCamPos
        .addScaledVector(_vFwd, -dist)
        .addScaledVector(_vRight, driftShift)
        .add(_vOffset.set(0, height, 0));
      lookTarget.addScaledVector(_vFwd, 18 * scale + speedRatio * 10);
      this.camera.position.lerp(desiredCamPos, 1 - Math.exp(-7.6 * safeDt));
    }

    // Subtle damped camera shake on impacts & manoeuvre surges
    if (this.cameraShake > 0.005) {
      this.camera.position.x += (Math.random() - 0.5) * this.cameraShake;
      this.camera.position.y += (Math.random() - 0.5) * this.cameraShake;
      this.cameraShake *= Math.exp(-8.5 * safeDt);
    } else {
      this.cameraShake = 0;
    }

    // Dynamic FOV widening for speed, boost, overdrive & manoeuvres
    if (typeof this.camera.fov === 'number' && typeof this.camera.updateProjectionMatrix === 'function') {
      const targetFov =
        this.baseCameraFov +
        speedRatio * 4.5 +
        (targetShip.isBoosting ? 7.0 : 0) +
        (isOverdrive ? 5.5 : 0) +
        (activeManoeuvre === 'BOOST_DASH' || activeManoeuvre === 'BOOST_CHAIN' ? 4.0 : 0);
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 1 - Math.exp(-5.8 * safeDt));
        this.camera.updateProjectionMatrix();
      }
    }

    this.camera.lookAt(lookTarget);
  }

  private syncAudio() {
    if (!this.playerShip) return;
    const spdRatio = this.playerShip.velocity.length() / Math.max(1, this.playerShip.maxSpeed);
    juggernautAudio.updateEngineHum(
      spdRatio,
      this.playerShip.isBoosting,
      this.playerShip.transformation.currentStage
    );
  }

  // ── Public Player Controls (Preserves All Existing Method Signatures) ────
  public setDirectionalInput(input: Partial<{ forward: boolean; backward: boolean; left: boolean; right: boolean; up: boolean; down: boolean }>) {
    this.directionalInput = { ...this.directionalInput, ...input };
  }

  public handleKeyDown(code: string) {
    const wasDown = Boolean(this.keysDown[code]);
    this.keysDown[code] = true;
    if (wasDown) return; // Prevent held-key repeat from spamming manoeuvres/toggles

    const cfg = this.flightSettings;
    const b = cfg.bindings;

    if (code === b.pause || code === 'KeyP' || code === 'Escape') {
      this.setPaused(!this.isPaused);
      return;
    }
    if (this.isPaused) return;

    if (code === 'Digit1') this.triggerClassAbility(1);
    else if (code === 'Digit2') this.triggerClassAbility(2);
    else if (code === 'Digit3') this.triggerClassAbility(3);
    else if (code === 'Digit4') this.triggerClassAbility(4);
    else if (code === 'F1' || code === 'Numpad1') this.setPlayerReactorPreset('BALANCED');
    else if (code === 'F2' || code === 'Numpad2') this.setPlayerReactorPreset('WEAPONS');
    else if (code === 'F3' || code === 'Numpad3') this.setPlayerReactorPreset('SHIELDS');
    else if (code === 'F4' || code === 'Numpad4') this.setPlayerReactorPreset('ENGINES');
    else if (code === b.boost && !cfg.boostHoldMode) {
      this.boostToggleOn = !this.boostToggleOn;
    } else if (code === b.drift && !cfg.driftHoldMode) {
      this.driftToggleOn = !this.driftToggleOn;
      if (this.playerShip) this.playerShip.flight.isDrifting = this.driftToggleOn;
    } else if (code === b.brake && !cfg.brakeHoldMode) {
      this.brakeToggleOn = !this.brakeToggleOn;
      if (this.playerShip) this.playerShip.flight.isBraking = this.brakeToggleOn;
    } else if (code === b.cameraSwitch) this.cycleCameraMode();
    else if (code === b.toggleLock) this.toggleTargetLock();
    else if (code === b.cycleTarget) this.cycleTarget();
    else if (code === b.autoLevel) this.triggerAutoLevel();
    else if (code === b.transform) this.triggerTransformation();
    else if (code === b.barrelRoll) {
      const dir: -1 | 1 = this.keysDown[b.strafeLeft] ? -1 : 1;
      this.triggerManoeuvre(dir < 0 ? 'BARREL_ROLL_LEFT' : 'BARREL_ROLL_RIGHT');
    } else if (code === b.evade) {
      if (this.keysDown[b.verticalUp]) this.triggerManoeuvre('VERTICAL_DODGE_UP');
      else if (this.keysDown[b.verticalDown]) this.triggerManoeuvre('VERTICAL_DODGE_DOWN');
      else if (this.keysDown[b.strafeLeft]) this.triggerManoeuvre('EVASIVE_LEFT');
      else if (this.keysDown[b.strafeRight]) this.triggerManoeuvre('EVASIVE_RIGHT');
      else this.triggerEvade();
    } else if (code === b.reverseTurn) this.triggerManoeuvre('REVERSE_TURN');
    else if (code === b.vectorChange) this.triggerManoeuvre('VECTOR_CHANGE');
    else if (code === b.emergencyManoeuvre) this.triggerManoeuvre('EMERGENCY_MANOEUVRE');
    else if (code === b.overdrive) this.triggerBoostOverdrive();
    else if (code === b.countermeasure) this.triggerCountermeasure();
    else if (code === b.emergencyPower) this.triggerEmergencyPower();
    else if (code === b.drift && cfg.driftHoldMode) {
      this.triggerManoeuvre('COMBAT_DRIFT');
    }
  }

  public handleKeyUp(code: string) {
    this.keysDown[code] = false;
  }

  public handleMouseAim(deltaX: number, deltaY: number, sensitivity?: number) {
    const sens = sensitivity ?? this.flightSettings.mouseSensitivity;
    this.mouseYawRate = THREE.MathUtils.clamp(-deltaX * 0.011 * sens, -3.2, 3.2);
    this.mousePitchRate = THREE.MathUtils.clamp(-deltaY * 0.009 * sens, -2.6, 2.6);
    if (this.cameraMode === 'FREE') this.manualCameraOverrideTimer = 2.0;
  }

  public setRollTouchInput(dir: -1 | 0 | 1) {
    this.rollLeftTouch = dir < 0;
    this.rollRightTouch = dir > 0;
  }

  public setJoystickSteering(steerX: number, pitchY: number) {
    this.joystickSteerX = Math.max(-1, Math.min(1, steerX));
    this.joystickPitchY = Math.max(-1, Math.min(1, pitchY));
  }

  public setFiringState(firing: boolean) {
    this.isTouchFiring = firing;
  }

  public setSecondaryFiringState(firing: boolean) {
    this.isSecondaryHeld = firing;
  }

  public setBoostingState(boosting: boolean) {
    this.isTouchBoosting = boosting;
  }

  public setDriftState(drifting: boolean) {
    this.driftToggleOn = drifting;
    if (this.playerShip) this.playerShip.flight.isDrifting = drifting;
    if (this.playerFlightRuntime) this.playerFlightRuntime.drift.active = drifting;
  }

  public setBrakeState(braking: boolean) {
    this.brakeToggleOn = braking;
    if (this.playerShip) this.playerShip.flight.isBraking = braking;
  }

  public setStrafeInput(x: number, y: number) {
    this.strafeInputX = Math.max(-1, Math.min(1, x));
    this.verticalInputY = Math.max(-1, Math.min(1, y));
  }

  public setRightStickLook(yaw: number, pitch: number) {
    this.rightStickYaw = Math.max(-1, Math.min(1, yaw));
    this.rightStickPitch = Math.max(-1, Math.min(1, pitch));
    if (Math.abs(yaw) > 0.1 || Math.abs(pitch) > 0.1) {
      this.manualCameraOverrideTimer = 1.2;
    }
  }

  public setPaused(paused: boolean) {
    this.isPaused = paused;
    if (paused) this.releaseAllInputs();
  }

  public setCameraMode(mode: CombatCameraMode) {
    this.cameraMode = mode;
    this.manualCameraOverrideTimer = 2.0;
    if (mode === 'SPECTATOR') {
      if (this.spectatorMode === 'NONE') this.spectatorMode = 'FOLLOW_TITAN';
    } else {
      this.spectatorMode = 'NONE';
    }
    this.addNotification(`CAMERA: ${mode.replace('_', ' ')}`, 'ABILITY', 'text-sky-300');
  }

  public cycleCameraMode() {
    const order: CombatCameraMode[] = ['THIRD_PERSON', 'COCKPIT', 'COMBAT', 'CINEMATIC', 'FREE'];
    const idx = order.indexOf(this.cameraMode);
    this.setCameraMode(order[(idx + 1) % order.length]);
  }

  public adjustCameraZoom(delta: number) {
    this.cameraZoom = Math.max(0.6, Math.min(1.8, Number((this.cameraZoom + delta).toFixed(2))));
    this.manualCameraOverrideTimer = 1.5;
  }

  public setFlightAssistMode(mode: FlightAssistMode) {
    this.flightAssistMode = mode;
    this.flightSettings.assist = { ...FLIGHT_ASSIST_PRESETS[mode] };
    saveFlightSettings(this.flightSettings);
    this.addNotification(`FLIGHT ASSIST: ${mode}`, 'ABILITY', 'text-cyan-300');
  }

  public triggerAutoLevel() {
    if (!this.playerShip) return;
    this.playerShip.rotation.x = 0;
    this.playerShip.rotation.z = 0;
    if (this.playerFlightRuntime) {
      this.playerFlightRuntime.manualRollOffset = 0;
      this.playerFlightRuntime.bankAngle = 0;
      this.playerFlightRuntime.angVelPitch = 0;
      this.playerFlightRuntime.angVelRoll = 0;
    }
    this.addNotification('ATTITUDE AUTO-LEVELED', 'ABILITY', 'text-emerald-300');
  }

  public toggleTargetLock() {
    this.targetLockEnabled = !this.targetLockEnabled;
    if (!this.targetLockEnabled) this.manualTargetId = null;
    this.addNotification(this.targetLockEnabled ? 'TARGET LOCK ENGAGED' : 'TARGET LOCK CLEARED', 'ABILITY', 'text-sky-300');
  }

  public cycleTarget() {
    if (!this.playerShip) return;
    const isFFA = this.activeVariantId === 'TITAN_DOMINION';
    const enemies = this.ships.filter(
      (s) => s.isAlive && !s.isPlayer && (isFFA || s.faction !== this.playerShip?.faction)
    );
    if (enemies.length === 0) return;
    this.targetLockEnabled = true;
    const curIdx = this.manualTargetId ? enemies.findIndex((e) => e.id === this.manualTargetId) : -1;
    const next = enemies[(curIdx + 1) % enemies.length];
    this.manualTargetId = next.id;
    this.addNotification(`TARGET: ${next.name.toUpperCase()}`, 'ABILITY', 'text-red-300');
  }

  public triggerDrones() {
    if (!this.playerShip || !this.playerShip.isAlive) return;
    const classDef = getShipClassDef(this.playerShip.classId);
    if (!classDef.hasDefensiveDrones) {
      this.addNotification('CLASS HAS NO DRONE BAY', 'WARNING', 'text-amber-300');
      return;
    }
    this.playerShip.shields.dronesActiveRemaining = 9.0;
    this.playerShip.components.hull = Math.min(this.playerShip.components.maxHull, this.playerShip.components.hull + this.playerShip.components.maxHull * 0.14);
    juggernautAudio.playRepairPulse();
    this.addNotification('DEFENSIVE DRONES DEPLOYED', 'REPAIR', 'text-emerald-300');
  }

  /**
   * Switches the player's active spaceship mid-session and reloads its exact 5-ability loadout,
   * clearing stale cooldowns so the previous ship's abilities never linger.
   */
  public switchPlayerShip(shipDefId: string, overrideClassId?: SpaceshipClassId): void {
    const p = this.playerShip;
    if (!p) return;
    const loadout = getShipAbilityLoadout(shipDefId);
    const nextClassId = overrideClassId || loadout.recommendedChassisId;
    const nextClassDef = getShipClassDef(nextClassId);
    const nextCatalogDef = loadout.shipId.startsWith('VR-') ? getShipDefinition(loadout.shipId) : null;
    const nextTuning = nextCatalogDef ? deriveCatalogFlightTuning(nextCatalogDef) : null;
    p.shipDefId = loadout.shipId;
    p.classId = nextClassId;
    p.name = `${loadout.shipName} (YOU)`;
    p.maxSpeed = nextClassDef.flightProfile.maxSpeed * (nextTuning?.maxSpeedMult ?? 1);
    p.turnSpeed = nextClassDef.flightProfile.yawRate * (nextTuning?.turnMult ?? 1);
    p.acceleration = nextClassDef.flightProfile.acceleration * (nextTuning?.accelMult ?? 1);
    this.classAbilityCooldowns = {};
    this.classAbilityActives = {};
    this.ultimateCharge = Math.min(this.ultimateCharge, 35);
    this.ultimateActiveRemaining = 0;
    this.shipAbilityCooldowns[p.id] = {};
    this.shipAbilityActives[p.id] = {};
    this.currentConfig.playerShipId = loadout.shipId;
    this.currentConfig.playerClassId = nextClassId;
    this.addNotification(`SHIP LOADED: ${loadout.shipName.toUpperCase()}`, 'ABILITY', 'text-cyan-300');
  }

  public triggerClassAbility(slotIndex: number): boolean {
    if (!this.playerShip) return false;
    return this.triggerShipFiveAbility(this.playerShip, slotIndex);
  }

  /**
   * Unified authoritative 5-ability executor shared by BOTH Player AND AI spaceships.
   * Slot 1..3 = Active 1..3 | Slot 4 = Ultimate | Passive runs automatically every tick.
   */
  public triggerShipFiveAbility(
    p: CombatShipState,
    slotIndex: number,
    explicitTarget?: CombatShipState | null
  ): boolean {
    if (!p || !p.isAlive || this.isMatchOver) return false;
    if (slotIndex < 1 || slotIndex > 4) return false;

    const loadout = getShipAbilityLoadout(p.shipDefId);
    const ab: GeneratedActiveAbility | GeneratedUltimateAbility =
      slotIndex === 4 ? loadout.ultimate : loadout.actives[slotIndex - 1];
    if (!ab) return false;

    const isFFA = this.activeVariantId === 'TITAN_DOMINION';
    const targetCandidate =
      explicitTarget ||
      (p.isPlayer ? this.ships.find((s) => s.id === this.manualTargetId && s.isAlive && (isFFA || s.faction !== p.faction)) : null) ||
      this.ships
        .filter((s) => s.isAlive && s.id !== p.id && (isFFA || s.faction !== p.faction))
        .sort((a, b) => a.position.distanceTo(p.position) - b.position.distanceTo(p.position))[0] ||
      null;
    const targetDistance = targetCandidate ? targetCandidate.position.distanceTo(p.position) : undefined;

    const cds = p.isPlayer ? this.classAbilityCooldowns : (this.shipAbilityCooldowns[p.id] ??= {});
    const acts = p.isPlayer ? this.classAbilityActives : (this.shipAbilityActives[p.id] ??= {});
    const ultCharge = p.isPlayer ? this.ultimateCharge : (this.shipUltimateCharge[p.id] ?? 0);

    const validation = validateFiveAbilityActivation(ab, {
      shipAlive: p.isAlive,
      matchOver: this.isMatchOver,
      isTransforming: Boolean(p.transformation.isTransforming),
      currentCooldown: cds[ab.id] ?? 0,
      activeRemaining: acts[ab.id] ?? 0,
      energy: p.reactor.energy,
      overheated: p.reactor.overheated,
      ultimateCharge: ultCharge,
      infiniteEnergy: p.isPlayer && this.infiniteEnergyTraining,
      hasValidTarget: Boolean(targetCandidate),
      targetDistance,
    });

    if (!validation.canActivate) {
      if (p.isPlayer && validation.reason) {
        this.addNotification(validation.reason.toUpperCase(), 'WARNING', 'text-amber-300');
      }
      return false;
    }

    const classDef = getShipClassDef(p.classId);

    if ('isUltimate' in ab && ab.isUltimate) {
      if (p.isPlayer) {
        this.ultimateCharge = 0;
        this.ultimateActiveRemaining = ab.durationSeconds;
      } else {
        this.shipUltimateCharge[p.id] = 0;
      }
      acts[ab.id] = ab.durationSeconds;
      p.shields.front = p.shields.maxPerArc;
      p.shields.rear = p.shields.maxPerArc;
      p.shields.left = p.shields.maxPerArc;
      p.shields.right = p.shields.maxPerArc;
      p.shields.barrierActiveRemaining = Math.max(p.shields.barrierActiveRemaining, 6.5);
      p.reactor.energy = p.reactor.maxEnergy;
      p.reactor.heat = 0;
      p.reactor.overheated = false;
      p.flight.boostCharge = p.flight.boostMax;
      if (classDef.transformationStages.length > 1) {
        const apexIdx = classDef.transformationStages.length - 1;
        if (p.isPlayer) this.triggerTransformation(apexIdx);
        else tryAdvanceTransformation(p.transformation, classDef, p.reactor);
      }
      if (p.isPlayer) {
        juggernautAudio.playTransform('SHIFT_APEX');
        this.addNotification(`${ab.name}!`, 'TRANSFORM', 'text-amber-300');
      }
      return true;
    }

    const energyCost = p.isPlayer && this.infiniteEnergyTraining ? 0 : ab.energyCost;
    p.reactor.energy = Math.max(0, p.reactor.energy - energyCost);
    if (!(p.isPlayer && this.infiniteEnergyTraining) && ab.heatCost > 0) {
      addReactorHeat(p.reactor, ab.heatCost);
    }
    if ('cooldownSeconds' in ab) {
      cds[ab.id] = ab.cooldownSeconds;
    }
    if (ab.durationSeconds) acts[ab.id] = ab.durationSeconds;

    const effRange = ab.range ?? 290;
    const effStrength = ab.effectStrength ?? 1;

    switch (ab.effectType) {
      case 'DASH':
        p.velocity.addScaledVector(p.forward, Math.max(360, effStrength));
        p.flight.evadeTimer = 0.55;
        p.spawnInvulnTimer = Math.max(p.spawnInvulnTimer, 0.28);
        for (const pr of this.projectiles) if (pr.targetId === p.id) pr.targetId = undefined;
        break;
      case 'QUANTUM_SHIFT':
        p.position.addScaledVector(p.forward, Math.min(200, effRange));
        p.flight.evadeTimer = 0.45;
        for (const pr of this.projectiles) if (pr.targetId === p.id) pr.targetId = undefined;
        break;
      case 'BARRIER':
        p.shields.barrierActiveRemaining = ab.durationSeconds ?? 6;
        p.shields.front = Math.min(p.shields.maxPerArc, p.shields.front + p.shields.maxPerArc * 0.45);
        p.shields.rear = Math.min(p.shields.maxPerArc, p.shields.rear + p.shields.maxPerArc * 0.45);
        p.shields.left = Math.min(p.shields.maxPerArc, p.shields.left + p.shields.maxPerArc * 0.45);
        p.shields.right = Math.min(p.shields.maxPerArc, p.shields.right + p.shields.maxPerArc * 0.45);
        break;
      case 'REACTIVE_ARMOUR':
        p.shields.barrierActiveRemaining = Math.max(p.shields.barrierActiveRemaining, ab.durationSeconds ?? 6);
        p.components.armor = Math.min(p.components.maxArmor, p.components.armor + p.components.maxArmor * 0.16);
        break;
      case 'PRECISION_LOCK':
        if (p.isPlayer) {
          this.precisionLockRemaining = ab.durationSeconds ?? 7;
          this.targetLockEnabled = true;
        }
        p.reactor.heat = Math.max(0, p.reactor.heat - 35);
        p.reactor.overheated = false;
        break;
      case 'PLASMA_NOVA':
      case 'GRAV_PULL':
      case 'GRAVITY_ANCHOR':
      case 'SINGULARITY_FIELD':
      case 'BREACH_PULSE':
      case 'COUNTER_EVOLUTION': {
        const pull =
          ab.effectType === 'GRAV_PULL' ||
          ab.effectType === 'GRAVITY_ANCHOR' ||
          ab.effectType === 'SINGULARITY_FIELD';
        const dmg = Math.max(36, Math.min(115, effStrength));
        for (const tgt of this.ships) {
          if (!tgt.isAlive || tgt.id === p.id) continue;
          if (!isFFA && tgt.faction === p.faction) continue;
          if (tgt.position.distanceTo(p.position) <= effRange) {
            if (ab.effectType === 'BREACH_PULSE') {
              tgt.shields.front *= 0.65;
              tgt.shields.rear *= 0.65;
              tgt.components.armor = Math.max(0, tgt.components.armor - tgt.components.maxArmor * 0.15);
            }
            this.inflictDamage(p, tgt, dmg, p.position, false);
            const push = _vTemp.subVectors(tgt.position, p.position).normalize().multiplyScalar(pull ? -190 : 240);
            tgt.velocity.add(push);
          }
        }
        if (p.isPlayer) juggernautAudio.playWeapon('PULSE');
        break;
      }
      case 'SHADOW_DECOYS':
        if (p.isPlayer) this.triggerCountermeasure();
        p.flight.cloakRemaining = Math.max(p.flight.cloakRemaining, 2.2);
        for (const pr of this.projectiles) if (pr.targetId === p.id) pr.targetId = undefined;
        break;
      case 'REPAIR_PULSE':
        p.components.hull = Math.min(p.components.maxHull, p.components.hull + p.components.maxHull * 0.24);
        p.components.armor = Math.min(p.components.maxArmor, p.components.armor + p.components.maxArmor * 0.28);
        p.components.engines = Math.min(100, p.components.engines + 35);
        p.components.weapons = Math.min(100, p.components.weapons + 35);
        p.components.targeting = Math.min(100, p.components.targeting + 35);
        if (p.isPlayer) juggernautAudio.playRepairPulse();
        break;
      case 'DEPLOY_DRONES':
        p.shields.dronesActiveRemaining = ab.durationSeconds ?? 9;
        if (p.isPlayer) juggernautAudio.playRepairPulse();
        break;
      case 'EMP_PULSE':
        for (const tgt of this.ships) {
          if (!tgt.isAlive || tgt.id === p.id) continue;
          if (!isFFA && tgt.faction === p.faction) continue;
          if (tgt.position.distanceTo(p.position) <= effRange) {
            tgt.shields.front *= 0.45;
            tgt.shields.rear *= 0.45;
            tgt.shields.left *= 0.45;
            tgt.shields.right *= 0.45;
            this.inflictDamage(p, tgt, 35, p.position, false);
          }
        }
        if (p.isPlayer) juggernautAudio.playWeapon('PULSE');
        break;
      case 'ENERGY_SIPHON':
        if (targetCandidate) {
          const drained = Math.min(targetCandidate.shields.front + targetCandidate.shields.rear, Math.max(20, effStrength));
          targetCandidate.shields.front *= 0.72;
          targetCandidate.shields.rear *= 0.72;
          p.reactor.energy = Math.min(p.reactor.maxEnergy, p.reactor.energy + drained * 0.85);
          this.inflictDamage(p, targetCandidate, drained * 0.75, p.position, false);
        }
        break;
      case 'CLOAK':
        p.flight.cloakRemaining = ab.durationSeconds ?? 6;
        for (const pr of this.projectiles) if (pr.targetId === p.id) pr.targetId = undefined;
        break;
      case 'SILENT_APPROACH':
        p.reactor.heat = Math.max(0, p.reactor.heat - 32);
        p.flight.cloakRemaining = Math.max(p.flight.cloakRemaining, 2.5);
        p.flight.boostCharge = Math.min(p.flight.boostMax, p.flight.boostCharge + 24);
        break;
      case 'OVERCHARGE_WEAPONS':
      case 'TEMPORAL_ACCELERATION':
        if (p.isPlayer) this.overchargeWeaponsRemaining = Math.max(this.overchargeWeaponsRemaining, ab.durationSeconds ?? 6);
        p.flight.boostCharge = p.flight.boostMax;
        break;
      case 'MISSILE_SALVO':
      case 'SIEGE_BARRAGE':
        this.fireWeaponSlot(p, 'SECONDARY', targetCandidate);
        break;
      case 'RAIL_SNIPE':
        this.spawnBeamWeapon(p, targetCandidate, Math.max(classDef.coreStats.lockRange * 1.15, effRange), Math.max(92, Math.min(165, effStrength)), true);
        break;
      case 'REACTOR_SURGE':
        p.reactor.energy = Math.min(p.reactor.maxEnergy, p.reactor.energy + p.reactor.maxEnergy * 0.62);
        p.reactor.heat = 0;
        p.reactor.overheated = false;
        break;
      case 'POWER_REDISTRIBUTION': {
        const order: ReactorPreset[] = ['BALANCED', 'WEAPONS', 'SHIELDS', 'ENGINES'];
        const nextPreset = order[(order.indexOf(p.reactor.preset) + 1) % order.length];
        setReactorPreset(p.reactor, nextPreset);
        if (p.isPlayer) this.addNotification(`REACTOR: ${nextPreset}`, 'ABILITY', 'text-cyan-300');
        break;
      }
      case 'COMBAT_RECALIBRATION':
        p.reactor.heat = 0;
        p.reactor.overheated = false;
        p.shields.front = Math.min(p.shields.maxPerArc, p.shields.front + p.shields.maxPerArc * 0.28);
        p.shields.rear = Math.min(p.shields.maxPerArc, p.shields.rear + p.shields.maxPerArc * 0.28);
        p.flight.boostCharge = p.flight.boostMax;
        break;
      case 'FLEET_SHIELD':
        for (const ally of this.ships) {
          if (!ally.isAlive || ally.faction !== p.faction) continue;
          if (ally.position.distanceTo(p.position) <= effRange) {
            ally.shields.front = Math.min(ally.shields.maxPerArc, ally.shields.front + ally.shields.maxPerArc * 0.55);
            ally.shields.rear = Math.min(ally.shields.maxPerArc, ally.shields.rear + ally.shields.maxPerArc * 0.55);
            ally.shields.left = Math.min(ally.shields.maxPerArc, ally.shields.left + ally.shields.maxPerArc * 0.55);
            ally.shields.right = Math.min(ally.shields.maxPerArc, ally.shields.right + ally.shields.maxPerArc * 0.55);
          }
        }
        break;
      case 'ARMOR_BREAKER':
      case 'PREDATOR_MARK':
        if (targetCandidate) {
          targetCandidate.components.armor = Math.max(
            0,
            targetCandidate.components.armor - targetCandidate.components.maxArmor * (ab.effectType === 'ARMOR_BREAKER' ? 0.28 : 0.14)
          );
          this.inflictDamage(p, targetCandidate, ab.effectType === 'ARMOR_BREAKER' ? 48 : 30, p.position, false);
          if (p.isPlayer) this.addNotification(`${ab.name.toUpperCase()}: ${targetCandidate.name}`, 'ABILITY', 'text-red-300');
        }
        if (p.isPlayer) juggernautAudio.playWeapon('PULSE');
        break;
      case 'FORTRESS_MODE':
        p.shields.barrierActiveRemaining = Math.max(p.shields.barrierActiveRemaining, ab.durationSeconds ?? 6.5);
        p.velocity.multiplyScalar(0.35);
        p.shields.front = Math.min(p.shields.maxPerArc, p.shields.front + p.shields.maxPerArc * 0.35);
        p.shields.rear = Math.min(p.shields.maxPerArc, p.shields.rear + p.shields.maxPerArc * 0.35);
        p.components.armor = Math.min(p.components.maxArmor, p.components.armor + p.components.maxArmor * 0.12);
        break;
      case 'SHIELD_REFLECT':
        p.shields.barrierActiveRemaining = Math.max(p.shields.barrierActiveRemaining, ab.durationSeconds ?? 5);
        for (const tgt of this.ships) {
          if (!tgt.isAlive || tgt.id === p.id || (!isFFA && tgt.faction === p.faction)) continue;
          if (tgt.position.distanceTo(p.position) <= effRange) {
            const push = _vTemp.subVectors(tgt.position, p.position).normalize().multiplyScalar(220);
            tgt.velocity.add(push);
            this.inflictDamage(p, tgt, 36, p.position, false);
          }
        }
        if (p.isPlayer) juggernautAudio.playWeapon('PULSE');
        break;
      case 'VELOCITY_OVERDRIVE':
        if (p.isPlayer) {
          this.overchargeWeaponsRemaining = Math.max(this.overchargeWeaponsRemaining, ab.durationSeconds ?? 6);
          this.triggerBoostOverdrive();
        }
        p.flight.boostCharge = p.flight.boostMax;
        break;
      case 'VECTOR_BREAK':
        if (p.isPlayer) this.triggerManoeuvre('VECTOR_CHANGE');
        else p.velocity.copy(p.forward).multiplyScalar(p.velocity.length());
        break;
      case 'HYPERDRIVE_CHAIN':
        if (p.isPlayer && this.playerFlightRuntime) {
          this.playerFlightRuntime.boost.chainCount = Math.min(
            classDef.flightProfile.maxBoostChain,
            Math.max(1, this.playerFlightRuntime.boost.chainCount + 1)
          );
          this.playerFlightRuntime.boost.chainTimer = classDef.flightProfile.boostChainWindowSec + 2.5;
          this.playerFlightRuntime.boost.charge = this.playerFlightRuntime.boost.maxCharge;
          this.triggerManoeuvre('BOOST_CHAIN');
        }
        p.flight.boostCharge = p.flight.boostMax;
        break;
      case 'SENSOR_SCAN':
        if (p.isPlayer) {
          this.precisionLockRemaining = Math.max(this.precisionLockRemaining, ab.durationSeconds ?? 6);
          this.targetLockEnabled = true;
          if (targetCandidate && !this.manualTargetId) this.manualTargetId = targetCandidate.id;
        }
        break;
      case 'TARGET_ANALYSIS':
        if (p.isPlayer) this.precisionLockRemaining = Math.max(this.precisionLockRemaining, ab.durationSeconds ?? 6);
        if (targetCandidate) {
          targetCandidate.shields.front *= 0.72;
          targetCandidate.shields.rear *= 0.72;
          targetCandidate.shields.left *= 0.72;
          targetCandidate.shields.right *= 0.72;
        }
        break;
      case 'SQUADRON_COMMAND':
        for (const ally of this.ships) {
          if (!ally.isAlive || ally.faction !== p.faction) continue;
          if (ally.position.distanceTo(p.position) <= effRange) {
            ally.shields.front = Math.min(ally.shields.maxPerArc, ally.shields.front + ally.shields.maxPerArc * 0.28);
            ally.shields.rear = Math.min(ally.shields.maxPerArc, ally.shields.rear + ally.shields.maxPerArc * 0.28);
            ally.reactor.energy = Math.min(ally.reactor.maxEnergy, ally.reactor.energy + 25);
            ally.components.hull = Math.min(ally.components.maxHull, ally.components.hull + ally.components.maxHull * 0.1);
          }
        }
        break;
      default:
        break;
    }

    if (p.isPlayer) {
      this.addNotification(
        `${ab.name.toUpperCase()}`,
        'ABILITY',
        ab.accentColor === 'purple'
          ? 'text-purple-300'
          : ab.accentColor === 'emerald'
          ? 'text-emerald-300'
          : 'text-cyan-300'
      );
    }
    return true;
  }

  public triggerPlayerAbility(abilityId: string) {
    if (!this.playerShip || !this.playerShip.isAlive || this.isMatchOver) return;
    if (abilityId.startsWith('slot_')) {
      const slot = Number(abilityId.replace('slot_', ''));
      if (slot >= 1 && slot <= 4) {
        this.triggerClassAbility(slot);
        return;
      }
    }
    if (abilityId === 'secondary' || abilityId === 'missile') this.fireWeaponSlot(this.playerShip, 'SECONDARY');
    else if (abilityId === 'primary') this.fireWeaponSlot(this.playerShip, 'PRIMARY');
    else if (abilityId === 'special' || abilityId === 'shockwave' || abilityId === 'nova' || abilityId === 'dash')
      this.fireWeaponSlot(this.playerShip, 'SPECIAL');
    else if (abilityId === 'signature' || abilityId === 'bulwark' || abilityId === 'lunge')
      this.fireWeaponSlot(this.playerShip, 'SIGNATURE');
    else if (abilityId === 'transform') this.triggerTransformation();
    else if (abilityId === 'countermeasure') this.triggerCountermeasure();
    else if (abilityId === 'emergency') this.triggerEmergencyPower();
    else if (abilityId === 'drones') this.triggerDrones();
  }

  public triggerTransformation(targetStage?: number) {
    if (!this.playerShip || !this.playerShip.isAlive) return;
    const classDef = getShipClassDef(this.playerShip.classId);
    const res = tryAdvanceTransformation(this.playerShip.transformation, classDef, this.playerShip.reactor, targetStage);
    if (res.changed) {
      this.playerShip.transformationsUsed += 1;
      juggernautAudio.playTransform(res.config.audioCue);
      this.recordedHighlights.push({
        timeSec: this.elapsedMatchSec,
        label: `${this.playerShip.name} shifted to ${res.config.name}`,
        type: 'TRANSFORM',
      });
      this.addNotification(`TRANSFORM: ${res.config.name.toUpperCase()}`, 'TRANSFORM', 'text-purple-300');
    } else {
      this.addNotification('INSUFFICIENT REACTOR ENERGY', 'WARNING', 'text-amber-300');
    }
  }

  public triggerManoeuvre(id: FlightManoeuvreId): boolean {
    const p = this.playerShip;
    if (!p || !p.isAlive || this.isMatchOver || this.isPaused) return false;
    const classDef = getShipClassDef(p.classId);
    if (!this.playerFlightRuntime) {
      this.playerFlightRuntime = createInitialFlightPhysicsRuntime(classDef);
    }
    const stageCfg =
      classDef.transformationStages[p.transformation.currentStage] ?? classDef.transformationStages[0];
    const params = computeEffectiveFlightParams(
      classDef,
      stageCfg,
      p.reactor,
      p.components,
      this.flightSettings.arcadeRealisticBalance,
      { ultimateActive: this.ultimateActiveRemaining > 0 }
    );
    _vFwd.set(0, 0, -1).applyEuler(p.rotation).normalize();
    _vRight.set(1, 0, 0).applyEuler(p.rotation).normalize();
    _vUpBasis.set(0, 1, 0).applyEuler(p.rotation).normalize();
    _basisScratch.fx = _vFwd.x; _basisScratch.fy = _vFwd.y; _basisScratch.fz = _vFwd.z;
    _basisScratch.rx = _vRight.x; _basisScratch.ry = _vRight.y; _basisScratch.rz = _vRight.z;
    _basisScratch.ux = _vUpBasis.x; _basisScratch.uy = _vUpBasis.y; _basisScratch.uz = _vUpBasis.z;

    const res = tryTriggerManoeuvre(
      id,
      this.playerFlightRuntime,
      classDef,
      p.reactor,
      p.transformation,
      params,
      p.velocity,
      _basisScratch,
      this.infiniteEnergyTraining
    );
    if (!res.triggered) {
      if (res.reason === 'TRANSITION_LOCK') {
        this.addNotification('MANOEUVRE LOCKED DURING TRANSFORM', 'WARNING', 'text-amber-300');
      } else if (res.reason === 'OVERHEATED') {
        this.addNotification('BOOSTER OVERHEATED', 'WARNING', 'text-red-300');
      }
      return false;
    }
    if (res.clearLocks) {
      for (const pr of this.projectiles) {
        if (pr.targetId === p.id) pr.targetId = undefined;
      }
    }
    if (res.def) {
      juggernautAudio.playManoeuvre(res.def.audioCue);
      this.spawnSparks(p.position, 8, 0x38bdf8, 120, 1.3, 0.32);
      this.addNotification(res.def.label.toUpperCase(), 'ABILITY', 'text-cyan-300');
      triggerGamepadVibration(110, 0.25, 0.35, this.flightSettings.gamepad.vibrationEnabled);
    }
    return true;
  }

  public triggerBoostOverdrive(): boolean {
    const p = this.playerShip;
    if (!p || !p.isAlive || this.isMatchOver || this.isPaused) return false;
    const classDef = getShipClassDef(p.classId);
    if (!this.playerFlightRuntime) {
      this.playerFlightRuntime = createInitialFlightPhysicsRuntime(classDef);
    }
    const stageCfg =
      classDef.transformationStages[p.transformation.currentStage] ?? classDef.transformationStages[0];
    const params = computeEffectiveFlightParams(
      classDef,
      stageCfg,
      p.reactor,
      p.components,
      this.flightSettings.arcadeRealisticBalance,
      { ultimateActive: this.ultimateActiveRemaining > 0 }
    );
    const ok = tryActivateBoostOverdrive(
      this.playerFlightRuntime,
      p.reactor,
      params,
      p.transformation,
      this.infiniteEnergyTraining
    );
    if (ok) {
      juggernautAudio.playBoostOverdrive();
      this.spawnShockwave(p.position, 0x00e5ff, 12, 0.45);
      this.addNotification('BOOST OVERDRIVE ENGAGED', 'ABILITY', 'text-amber-300');
      triggerGamepadVibration(180, 0.35, 0.55, this.flightSettings.gamepad.vibrationEnabled);
    }
    return ok;
  }

  public triggerBarrelRoll(dir: -1 | 1 = 1) {
    this.triggerManoeuvre(dir < 0 ? 'BARREL_ROLL_LEFT' : 'BARREL_ROLL_RIGHT');
  }

  public triggerEvade() {
    this.triggerManoeuvre(Math.random() < 0.5 ? 'EVASIVE_LEFT' : 'EVASIVE_RIGHT');
  }

  public triggerCountermeasure() {
    if (!this.playerShip || !this.playerShip.isAlive) return;
    const sh = this.playerShip.shields;
    if (sh.countermeasuresRemaining <= 0 || sh.countermeasureCooldown > 0) return;
    sh.countermeasuresRemaining -= 1;
    sh.countermeasureCooldown = 6.0;
    for (const p of this.projectiles) {
      if (p.targetId === this.playerShip.id) p.targetId = undefined;
    }
    this.addNotification('COUNTERMEASURES DEPLOYED', 'ABILITY', 'text-sky-300');
  }

  public triggerEmergencyPower() {
    if (!this.playerShip || !this.playerShip.isAlive) return;
    if (activateEmergencyPower(this.playerShip.reactor)) {
      this.addNotification('EMERGENCY POWER ACTIVE', 'ABILITY', 'text-amber-300');
    }
  }

  public setPlayerReactorPreset(preset: ReactorPreset) {
    if (!this.playerShip) return;
    setReactorPreset(this.playerShip.reactor, preset);
    this.addNotification(`REACTOR: ${preset}`, 'ABILITY', 'text-sky-300');
  }

  public setSpectatorMode(mode: SpectatorCameraMode) {
    this.spectatorMode = mode;
    if (mode === 'FOLLOW_PLAYER') this.spectatorIndex += 1;
  }

  public setReplayControls(controls: { playing?: boolean; seekSec?: number; speed?: number }) {
    if (controls.playing !== undefined) this.replayPlaying = controls.playing;
    if (controls.seekSec !== undefined) this.replayTimeSec = Math.max(0, controls.seekSec);
    if (controls.speed !== undefined) this.replaySpeed = Math.max(0.25, Math.min(4, controls.speed));
  }

  private addNotification(text: string, type: CombatNotification['type'], colorClass: string) {
    this.notifications.unshift({
      id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text,
      type,
      timestamp: Date.now(),
      colorClass,
    });
    if (this.notifications.length > 5) this.notifications = this.notifications.slice(0, 5);
  }

  public getTelemetry(): JuggernautCombatTelemetry {
    const p = this.playerShip;
    const isFFA = this.activeVariantId === 'TITAN_DOMINION';
    const classDef = getShipClassDef(p?.classId);
    const bossOrTitan = this.ships.find((s) => s.isTitan && !s.isPlayer) || this.ships.find((s) => s.isTitan);

    let lockedTarget: JuggernautCombatTelemetry['lockedTarget'];
    let multiLockCount = 0;

    if (p && p.isAlive && this.targetLockEnabled) {
      const manual = this.manualTargetId
        ? this.ships.find((s) => s.id === this.manualTargetId && s.isAlive && (isFFA || s.faction !== p.faction))
        : undefined;
      const locks = selectMultiTargets(
        p.id,
        p.faction,
        p.position,
        p.forward,
        this.ships,
        classDef.coreStats.lockRange * (this.precisionLockRemaining > 0 ? 1.3 : 1),
        classDef.coreStats.maxMultiTargets,
        isFFA
      );
      multiLockCount = locks.length;
      const primary = manual || locks[0];
      if (primary) {
        let sx: number | undefined;
        let sy: number | undefined;
        let lsx: number | undefined;
        let lsy: number | undefined;
        if (this.camera) {
          _projVec.copy(primary.position).project(this.camera);
          if (_projVec.z < 1) {
            sx = (_projVec.x + 1) * 0.5;
            sy = (1 - _projVec.y) * 0.5;
          }
          const lead = computePredictiveLeadPoint(
            p.position,
            primary.position,
            primary.velocity,
            classDef.weapons.PRIMARY.projectileSpeed || 800
          );
          _projVec.set(lead.x, lead.y, lead.z).project(this.camera);
          if (_projVec.z < 1) {
            lsx = (_projVec.x + 1) * 0.5;
            lsy = (1 - _projVec.y) * 0.5;
          }
        }
        lockedTarget = {
          id: primary.id,
          name: primary.name,
          health: Math.round(primary.components.hull),
          maxHealth: Math.round(primary.components.maxHull),
          shield: Math.round(getTotalShield(primary.shields)),
          maxShield: Math.round(getMaxTotalShield(primary.shields)),
          distance: Math.round(p.position.distanceTo(primary.position)),
          screenX: sx,
          screenY: sy,
          leadScreenX: lsx,
          leadScreenY: lsy,
        };
      }
    }

    const distFromCenter = p ? Math.hypot(p.position.x, p.position.z) : 0;
    const distToEdge = juggernautArena.platformRadius - distFromCenter;
    const totalShield = p ? getTotalShield(p.shields) : 0;
    const maxTotalShield = p ? getMaxTotalShield(p.shields) : 100;

    return {
      isActive: this.isActive,
      isPaused: this.isPaused,
      mode: this.activeVariant.legacyMode,
      variantId: this.activeVariantId,
      arenaId: this.activeArenaId,
      arenaName: juggernautArena.activeConfig.name,
      difficulty: this.activeDifficulty,
      ranked: Boolean(this.currentConfig.ranked),
      isOvertime: this.isOvertime,
      isTraining: this.isTraining,
      trainingModuleId: this.currentConfig.trainingModuleId,
      trainingObjectiveHint: this.trainingObjectiveHint,
      activeArenaEvent: juggernautArena.activeEvent
        ? {
            name: juggernautArena.activeEvent.def.name,
            description: juggernautArena.activeEvent.def.description,
            remainingSec: Math.round(juggernautArena.activeEvent.remainingSec),
          }
        : null,
      playerRole: this.currentConfig.playerRole,
      playerFaction: p?.faction || 'TITAN',
      playerClassId: p?.classId || 'HEAVY_ASSAULT',
      timeRemainingSeconds: Math.round(this.timeRemaining),
      totalMatchSeconds: this.totalMatchDuration,
      playerHealth: Math.round(p?.components.hull ?? 0),
      playerMaxHealth: Math.round(p?.components.maxHull ?? 100),
      playerShield: Math.round(totalShield),
      playerMaxShield: Math.round(maxTotalShield),
      playerSpeedKmh: Math.round((p?.velocity.length() ?? 0) * 1.6),
      playerIsAlive: Boolean(p?.isAlive),
      playerIsDisabled: Boolean(p?.isDisabled),
      playerReviveProgress: p?.reviveProgress ?? 0,
      playerBoostCharge: Math.round(p?.flight.boostCharge ?? 0),
      playerBoostMax: Math.round(p?.flight.boostMax ?? 100),
      playerBoostChain: p?.flight.boostChainCount ?? 0,
      playerIsDrifting: Boolean(p?.flight.isDrifting),
      playerIsBraking: Boolean(p?.flight.isBraking),
      playerCloaked: Boolean(p && p.flight.cloakRemaining > 0),
      playerInRepairStation: Boolean(p && juggernautArena.isInsideRepairStation(p.position)),
      playerAbilities: p?.abilities || {},
      playerDirectionalShields: p
        ? {
            front: Math.round(p.shields.front),
            rear: Math.round(p.shields.rear),
            left: Math.round(p.shields.left),
            right: Math.round(p.shields.right),
            maxPerArc: p.shields.maxPerArc,
            lastHitArc: p.shields.lastHitArc,
            barrierActive: p.shields.barrierActiveRemaining > 0,
            emergencyActive: p.shields.emergencyProtectionRemaining > 0,
            dronesActive: p.shields.dronesActiveRemaining > 0,
            countermeasures: p.shields.countermeasuresRemaining,
          }
        : {
            front: 0,
            rear: 0,
            left: 0,
            right: 0,
            maxPerArc: 25,
            lastHitArc: null,
            barrierActive: false,
            emergencyActive: false,
            dronesActive: false,
            countermeasures: 0,
          },
      playerComponents: p ? { ...p.components } : createInitialComponents(classDef),
      playerReactor: p
        ? {
            energy: Math.round(p.reactor.energy),
            maxEnergy: Math.round(p.reactor.maxEnergy),
            heat: Math.round(p.reactor.heat),
            maxHeat: Math.round(p.reactor.maxHeat),
            overheated: p.reactor.overheated,
            emergencyPowerActive: p.reactor.emergencyPowerActive,
            emergencyPowerCooldown: Math.round(p.reactor.emergencyPowerCooldown),
            distribution: { ...p.reactor.distribution },
            preset: p.reactor.preset,
          }
        : {
            energy: 0,
            maxEnergy: 100,
            heat: 0,
            maxHeat: 100,
            overheated: false,
            emergencyPowerActive: false,
            emergencyPowerCooldown: 0,
            distribution: { weapons: 34, shields: 33, engines: 33 },
            preset: 'BALANCED',
          },
      playerTransformation: p ? { ...p.transformation } : createInitialTransformation(classDef),
      bossOrTitanShip: bossOrTitan
        ? {
            id: bossOrTitan.id,
            name: bossOrTitan.name,
            role: bossOrTitan.role,
            health: Math.round(bossOrTitan.components.hull),
            maxHealth: Math.round(bossOrTitan.components.maxHull),
            shield: Math.round(getTotalShield(bossOrTitan.shields)),
            maxShield: Math.round(getMaxTotalShield(bossOrTitan.shields)),
            stage: bossOrTitan.transformation.currentStage,
            isEnraged: bossOrTitan.transformation.currentStage > 0,
          }
        : undefined,
      allShips: this.ships.map((s) => {
        const dx = p ? (s.position.x - p.position.x) / 900 : 0;
        const dz = p ? (s.position.z - p.position.z) / 900 : 0;
        return {
          id: s.id,
          name: s.name,
          role: s.role,
          faction: s.faction,
          classId: s.classId,
          isPlayer: s.isPlayer,
          isTitan: s.isTitan,
          health: Math.round(s.components.hull),
          maxHealth: Math.round(s.components.maxHull),
          shield: Math.round(getTotalShield(s.shields)),
          maxShield: Math.round(getMaxTotalShield(s.shields)),
          livesRemaining: s.livesRemaining,
          maxLives: s.maxLives,
          stage: s.transformation.currentStage,
          isAlive: s.isAlive,
          isDisabled: s.isDisabled,
          distanceToPlayer: p ? Math.round(p.position.distanceTo(s.position)) : 0,
          relX: Math.max(-1, Math.min(1, dx)),
          relZ: Math.max(-1, Math.min(1, dz)),
        };
      }),
      sharedTeamLives: { ...this.sharedTeamLives },
      lockedTarget,
      multiLockCount,
      maxMultiTargets: classDef.coreStats.maxMultiTargets,
      arenaRadius: juggernautArena.currentRadius,
      platformRadius: juggernautArena.platformRadius,
      deckElevation: juggernautArena.deckElevation,
      playerAltitude: Math.round(p?.position.y ?? 0),
      distanceFromCenter: Math.round(distFromCenter),
      distanceToPlatformEdge: Math.round(distToEdge),
      isNearBoundary: distFromCenter > juggernautArena.currentRadius - 150,
      isNearPlatformEdge: distToEdge < 140,
      isFallingOffPlatform: Boolean(p && p.position.y < -15),
      isOutOfBounds: Boolean(p && juggernautArena.isOutOfBounds(p.position)),
      spectatorMode: this.spectatorMode,
      isReplayMode: this.isReplayMode,
      replayTimeSec: this.isReplayMode ? Number(this.replayTimeSec.toFixed(1)) : undefined,
      replayDurationSec: this.replayData?.durationSec,
      replayPlaying: this.isReplayMode ? this.replayPlaying : undefined,
      replaySpeed: this.isReplayMode ? this.replaySpeed : undefined,
      notifications: this.notifications.slice(0, 4),
      playerDamageFlash: this.damageFlashTimer > 0,
      lifeTelemetry: lifeSystem.getTelemetry(),
      classAbilities: (() => {
        const loadout = getShipAbilityLoadout(p?.shipDefId);
        const allActionable: Array<GeneratedActiveAbility | GeneratedUltimateAbility> = [
          ...loadout.actives,
          loadout.ultimate,
        ];
        const isFFA = this.activeVariantId === 'TITAN_DOMINION';
        const tgt = p
          ? this.ships.find((s) => s.id === this.manualTargetId && s.isAlive && (isFFA || s.faction !== p.faction)) ||
            this.ships
              .filter((s) => s.isAlive && s.id !== p.id && (isFFA || s.faction !== p.faction))
              .sort((a, b) => a.position.distanceTo(p.position) - b.position.distanceTo(p.position))[0]
          : null;
        const tgtDist = p && tgt ? tgt.position.distanceTo(p.position) : undefined;
        return allActionable.map((ab): ClassAbilitySlotState => {
          const isUlt = 'isUltimate' in ab && ab.isUltimate;
          const cd = isUlt ? 0 : this.classAbilityCooldowns[ab.id] ?? 0;
          const activeRemaining = this.classAbilityActives[ab.id] ?? 0;
          const val = validateFiveAbilityActivation(ab, {
            shipAlive: Boolean(p?.isAlive),
            matchOver: this.isMatchOver,
            isTransforming: Boolean(p?.transformation.isTransforming),
            currentCooldown: cd,
            activeRemaining,
            energy: p?.reactor.energy ?? 0,
            overheated: Boolean(p?.reactor.overheated),
            ultimateCharge: this.ultimateCharge,
            infiniteEnergy: this.infiniteEnergyTraining,
            hasValidTarget: Boolean(tgt),
            targetDistance: tgtDist,
          });
          return {
            slotIndex: ab.slotIndex,
            id: ab.id,
            name: ab.name,
            shortName: ab.shortName,
            description: ab.description,
            cooldownSeconds: 'cooldownSeconds' in ab ? ab.cooldownSeconds : 0,
            currentCooldown: Number(cd.toFixed(1)),
            energyCost: ab.energyCost,
            heatCost: ab.heatCost,
            activeRemaining: Number(activeRemaining.toFixed(1)),
            isUltimate: Boolean(isUlt),
            ready: val.canActivate,
            iconKey: ab.iconKey,
            accentColor: ab.accentColor,
            keyLabel: ab.defaultKeyLabel,
            gamepadLabel: ab.gamepadLabel,
            activationType: ab.activationType,
            targetType: ab.targetType,
            status: val.status,
            statusReason: val.reason,
            range: ab.range,
            requiresTarget: 'requiresTarget' in ab ? Boolean(ab.requiresTarget) : false,
            targetValid: Boolean(tgt),
          };
        });
      })(),
      playerShipDefId: p?.shipDefId,
      playerShipName: p ? getShipAbilityLoadout(p.shipDefId).shipName : undefined,
      playerShipClassLabel: p ? getShipAbilityLoadout(p.shipDefId).shipClassLabel : undefined,
      shipHasEmp: p ? getShipAbilityLoadout(p.shipDefId).hasEmp : false,
      shipHasShieldAbility: p ? getShipAbilityLoadout(p.shipDefId).hasShieldAbility : false,
      passiveAbility: (() => {
        const loadout = getShipAbilityLoadout(p?.shipDefId);
        return {
          id: loadout.passive.id,
          name: loadout.passive.name,
          description: loadout.passive.description,
          triggerCondition: loadout.passive.triggerCondition,
          iconKey: loadout.passive.iconKey,
          active: Boolean(p?.isAlive),
        };
      })(),
      ultimateCharge: Math.round(this.ultimateCharge),
      ultimateActiveRemaining: Number(this.ultimateActiveRemaining.toFixed(1)),
      cameraMode: this.cameraMode,
      cameraZoom: this.cameraZoom,
      flightAssistMode: this.flightAssistMode,
      driftGauge: Math.round(this.driftGauge),
      throttlePct: p ? Math.min(100, Math.round((p.velocity.length() / Math.max(1, classDef.flightProfile.maxSpeed)) * 100)) : 0,
      pitchDeg: p ? Math.round((p.rotation.x * 180) / Math.PI) : 0,
      yawDeg: p ? Math.round((((p.rotation.y * 180) / Math.PI) % 360 + 360) % 360) : 0,
      rollDeg: p ? Math.round((p.rotation.z * 180) / Math.PI) : 0,
      headingDeg: p ? Math.round((((-p.rotation.y * 180) / Math.PI) % 360 + 360) % 360) : 0,
      strafeX: Number(this.strafeInputX.toFixed(2)),
      verticalY: Number(this.verticalInputY.toFixed(2)),
      teamScores: this.activeVariant.teams.map((t): TeamScoreEntry => {
        const members = this.ships.filter((s) => s.faction === t.faction);
        const label =
          this.activeVariantId === 'APEX_PREDATOR'
            ? t.isTitanTeam
              ? 'JUGGERNAUT'
              : 'HUNTERS'
            : this.activeVariantId === 'SWARM_HUNT'
            ? t.isTitanTeam
              ? 'BOSS'
              : 'SURVIVORS'
            : t.label.toUpperCase();
        return {
          faction: t.faction,
          label,
          aliveCount: members.filter((m) => m.isAlive || m.livesRemaining > 0).length,
          totalCount: members.length,
          kills: members.reduce((sum, m) => sum + m.kills, 0),
          colorHex: t.colorHex,
          isTitanSide: t.isTitanTeam,
        };
      }),
      collisionWarning: (() => {
        if (!p || !p.isAlive) return null;
        if (distToEdge < 140) return { active: true, distance: Math.max(0, Math.round(distToEdge)), source: 'BOUNDARY' as const };
        if (p.position.y < 24) return { active: true, distance: Math.max(0, Math.round(p.position.y)), source: 'FLOOR' as const };
        for (const obs of juggernautArena.obstacles) {
          if (obs.destroyed) continue;
          const d = p.position.distanceTo(obs.position) - obs.radius;
          if (d < 42) return { active: true, distance: Math.max(0, Math.round(d)), source: 'OBSTACLE' as const };
        }
        return null;
      })(),
      targetLocked: this.targetLockEnabled && Boolean(lockedTarget),
      connectionLabel: this.currentConfig.isMultiplayer ? 'MULTIPLAYER' : 'LOCAL AI',
      gamepadConnected: this.lastGamepadConnected,
      playerClassName: classDef.name,
      playerClassCodename: classDef.codename,
      totalPlayers: this.ships.length,
      alivePlayers: this.ships.filter((s) => s.isAlive).length,
      hasDefensiveDrones: classDef.hasDefensiveDrones,
      hasRepairAbility: classDef.hasRepairAbility,
      hasCloak: classDef.hasCloak,
      activeWeaponName: classDef.weapons.PRIMARY.name,
      secondaryAmmo: p?.weaponSlots.SECONDARY.ammo,
      secondaryMaxAmmo: p?.weaponSlots.SECONDARY.maxAmmo,
      secondaryCooldown: Number((p?.weaponSlots.SECONDARY.cooldown ?? 0).toFixed(1)),
      transformEnergyNeeded: classDef.transformationStages[1]?.minEnergyRequired ?? 35,
      transformMaxStage: Math.max(0, classDef.transformationStages.length - 1),
      precisionLockActive: this.precisionLockRemaining > 0,
      overchargeWeaponsActive: this.overchargeWeaponsRemaining > 0,
      playerMaxSpeedKmh: Math.round(this.lastActiveMaxSpeed * 1.6),
      boostHeatPct: Math.round(this.playerFlightRuntime?.boost.heat ?? 0),
      boostOverheated: Boolean(this.playerFlightRuntime?.boost.overheated),
      boostMode: this.playerFlightRuntime?.boost.mode ?? 'IDLE',
      overdriveActive: Boolean(this.playerFlightRuntime?.boost.overdriveActive),
      overdriveRemaining: Number((this.playerFlightRuntime?.boost.overdriveRemaining ?? 0).toFixed(1)),
      overdriveCooldown: Number((this.playerFlightRuntime?.boost.overdriveCooldown ?? 0).toFixed(1)),
      driftSlipAngleDeg: this.playerFlightRuntime?.drift.slipAngleDeg ?? 0,
      driftBoostAssisted: Boolean(this.playerFlightRuntime?.drift.boostAssisted),
      activeManoeuvre: this.playerFlightRuntime?.manoeuvre.activeId ?? null,
      activeManoeuvreLabel: this.playerFlightRuntime?.manoeuvre.activeId
        ? MANOEUVRE_DEFINITIONS[this.playerFlightRuntime.manoeuvre.activeId].shortLabel
        : null,
      manoeuvreCooldowns: this.playerFlightRuntime
        ? Object.fromEntries(
            Object.entries(this.playerFlightRuntime.manoeuvre.cooldowns).map(([k, v]) => [k, Number((v ?? 0).toFixed(1))])
          )
        : {},
      arcadeRealisticBalance: this.flightSettings.arcadeRealisticBalance,
      forwardInput: Number((this.playerFlightRuntime?.throttle ?? 0).toFixed(2)),
      assistStabilizing: Boolean(this.playerFlightRuntime?.assistStabilizing),
      assistAutoLeveling: Boolean(this.playerFlightRuntime?.assistAutoLeveling),
      assistAutoBraking: Boolean(this.playerFlightRuntime?.assistAutoBraking),
      isTransforming: Boolean(p?.transformation.isTransforming),
      isMatchOver: this.isMatchOver,
      finalStats: this.finalStats,
    };
  }

  public cleanUp() {
    this.isActive = false;
    this.isMatchOver = false;
    this.isReplayMode = false;
    juggernautAudio.stopEngineHum();
    for (const s of this.ships) {
      disposeJuggernautObject(s.mesh);
    }
    for (const p of this.projectiles) {
      if (p.mesh) {
        if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
        if (!isSharedResource(p.mesh.material)) {
          (p.mesh.material as THREE.Material).dispose();
        }
      }
    }
    for (const b of this.beams) {
      if (b.line.parent) b.line.parent.remove(b.line);
      b.line.geometry.dispose();
      (b.line.material as THREE.Material).dispose();
    }
    for (const sw of this.shockwaves) {
      if (sw.mesh.parent) sw.mesh.parent.remove(sw.mesh);
      (sw.mesh.material as THREE.Material).dispose();
    }
    this.shockwaves = [];
    for (const s of this.sparks) s.active = false;
    if (this.sparkMesh) {
      _sparkDummy.position.set(0, -9999, 0);
      _sparkDummy.scale.setScalar(0.001);
      _sparkDummy.updateMatrix();
      for (let i = 0; i < MAX_SPARKS; i++) {
        this.sparkMesh.setMatrixAt(i, _sparkDummy.matrix);
      }
      this.sparkMesh.instanceMatrix.needsUpdate = true;
    }
    this.cameraShake = 0;
    if (this.camera && typeof this.camera.fov === 'number' && typeof this.camera.updateProjectionMatrix === 'function') {
      this.camera.fov = this.baseCameraFov;
      this.camera.updateProjectionMatrix();
    }
    this.combatGroup.clear();
    if (this.sparkMesh) this.combatGroup.add(this.sparkMesh);
    juggernautArena.dispose();
    this.ships = [];
    this.projectiles = [];
    this.beams = [];
    this.notifications = [];
    this.playerShip = null;
    this.playerFlightRuntime = null;
    this.releaseAllInputs();
    resetGamepadState();
    if (this.disposeGamepadListeners) {
      this.disposeGamepadListeners();
      this.disposeGamepadListeners = null;
    }
    if (typeof window !== 'undefined' && this.windowBlurHandler) {
      window.removeEventListener('blur', this.windowBlurHandler);
      this.windowBlurHandler = null;
    }
    if (typeof document !== 'undefined' && this.visibilityHandler) {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    this.manualTargetId = null;
    this.classAbilityCooldowns = {};
    this.classAbilityActives = {};
    this.shipAbilityCooldowns = {};
    this.shipAbilityActives = {};
    this.shipUltimateCharge = {};
    this.ultimateActiveRemaining = 0;
    this.precisionLockRemaining = 0;
    this.overchargeWeaponsRemaining = 0;
  }
}

export const juggernautCombatManager = new JuggernautCombatDirector();
export { SPACESHIP_CLASS_LIST };
