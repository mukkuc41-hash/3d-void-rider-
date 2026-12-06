import * as THREE from 'three';
import { MassiveBlackHoleEnvironment, BlackHoleQuality } from './environment/massiveBlackHoleEnvironment';
import { proceduralPBR } from './rendering/ProceduralPBRTextures';

export { MassiveBlackHoleEnvironment, type BlackHoleQuality };

const _bhToCenter = new THREE.Vector3();
const _bhForward = new THREE.Vector3(0, 0, 1);
const _planetCollisionTarget = new THREE.Vector3(-1440, 500, -3240);

export type SingularityPhase =
  | 'RACING'
  | 'GRAVITY_SURGE'
  | 'SINGULARITY_INSTABILITY'
  | 'COLLAPSE'
  | 'ESCAPE'
  | 'FINISH';

export interface SingularityTelemetry {
  phase: SingularityPhase;
  distanceToHorizon: number;
  gravityPull: number;
  slingshotActive: boolean;
  slingshotMultiplier: number;
  escapePortalActive: boolean;
  escapePortalDistance: number;
  timeRemaining: number;
  warningAlert: string | null;
  tidalStress?: number;
  gravitationalPull?: number;
}

/**
 * 01 — SINGULARITY RUN
 * Exclusive Black Hole Systems:
 * - BlackHoleManager
 * - GravityFieldManager
 * - EventHorizonManager
 * - GravityWaveManager
 * - SlingshotManager
 * - GravityZoneManager
 * - GravityShieldManager
 * - AccretionDiskManager
 * - BlackHoleHazardManager
 * - BlackHoleRespawnManager
 * 
 * NOTE: These systems are ONLY active during Mode 01 (SINGULARITY_RUN).
 */

export class AccretionDiskManager {
  public mesh: THREE.Mesh;
  private material: THREE.ShaderMaterial;
  private rotationSpeed = 0.8;

  constructor(scene: THREE.Scene, radius: number = 380) {
    const geom = new THREE.RingGeometry(radius * 0.45, radius * 1.5, 64, 8);
    // Custom swirling accretion disk shader — Sagittarius A* Golden-Yellow & Crimson Red
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        innerColor: { value: new THREE.Color(0xffd700) }, // Sgr A* Radiant Golden-Yellow
        outerColor: { value: new THREE.Color(0xc91200) }, // Sgr A* Deep Crimson Red
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform vec3 innerColor;
        uniform vec3 outerColor;
        varying vec2 vUv;
        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        void main() {
          vec2 uvCentered = vUv - 0.5;
          float dist = length(uvCentered) * 2.0;
          float angle = atan(uvCentered.y, uvCentered.x);
          float keplerShear = 1.6 / pow(max(dist, 0.16), 1.15);
          float swirlAngle = angle - time * keplerShear;
          float fbm = vnoise(vec2(cos(swirlAngle) * 3.5 + dist * 6.0, sin(swirlAngle) * 3.5 - time * 0.7)) * 0.65
                    + vnoise(vec2(angle * 4.0 + dist * 14.0, time * 1.4)) * 0.35;
          float spiral = sin(angle * 6.0 + dist * 12.0 - time * 3.2 + fbm * 2.5) * 0.5 + 0.5;
          // 3-knot orbital perturbation (Sagittarius A* signature) + view-fixed Doppler beaming
          float sgrAKnots = pow(0.5 + 0.5 * sin(angle * 3.0 - time * 2.0), 3.0);
          float doppler = 0.65 + 0.55 * sin(angle + 0.4);
          float envelope = smoothstep(0.12, 0.36, dist) * smoothstep(1.0, 0.56, dist);
          float alpha = envelope * (0.52 + 0.48 * (spiral * 0.6 + fbm * 0.4));
          vec3 col = mix(innerColor, outerColor, smoothstep(0.15, 0.92, dist));
          col += vec3(1.0, 0.92, 0.42) * (pow(spiral, 3.0) * 0.75 + sgrAKnots * 0.65);
          col *= doppler;
          gl_FragColor = vec4(clamp(col, 0.0, 2.2), clamp(alpha * 0.92, 0.0, 0.95));
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });

    this.mesh = new THREE.Mesh(geom, this.material);
    this.mesh.rotation.x = Math.PI / 2.3;
    scene.add(this.mesh);
  }

  public update(dt: number) {
    this.material.uniforms.time.value += dt * this.rotationSpeed;
    this.mesh.rotation.z += dt * 0.25;
  }

  public setIntensity(instability: number) {
    this.rotationSpeed = 0.8 + instability * 1.8;
  }

  public dispose(scene: THREE.Scene) {
    scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}

export class EventHorizonManager {
  public mesh: THREE.Mesh;
  public horizonRadius: number;
  private pulseTimer = 0;
  private auraMat: THREE.ShaderMaterial;

  constructor(scene: THREE.Scene, radius: number = 140) {
    this.horizonRadius = radius;
    const geom = new THREE.SphereGeometry(radius, 56, 40);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      wireframe: false,
      fog: false,
    });
    this.mesh = new THREE.Mesh(geom, mat);

    // Smooth Fresnel Photon Lensing Halo — Sagittarius A* incandescent fiery amber/red
    const auraGeom = new THREE.SphereGeometry(radius * 1.14, 48, 32);
    this.auraMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 1.0 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIntensity;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          float rim = pow(clamp(1.0 - abs(dot(normalize(vNormal), normalize(vViewPos))), 0.0, 1.0), 3.0);
          float pulse = 0.88 + 0.12 * sin(uTime * 3.5);
          vec3 col = mix(vec3(0.95, 0.22, 0.02), vec3(1.0, 0.88, 0.35), pow(rim, 1.8));
          gl_FragColor = vec4(col * 1.6 * uIntensity, clamp(rim * 0.85 * pulse, 0.0, 0.92));
        }
      `,
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const aura = new THREE.Mesh(auraGeom, this.auraMat);
    this.mesh.add(aura);

    scene.add(this.mesh);
  }

  public update(dt: number, phase: SingularityPhase) {
    this.pulseTimer += dt;
    this.auraMat.uniforms.uTime.value = this.pulseTimer;
    this.auraMat.uniforms.uIntensity.value = phase === 'COLLAPSE' ? 1.45 : 1.0;
    const scale = 1.0 + Math.sin(this.pulseTimer * 3) * (phase === 'COLLAPSE' ? 0.08 : 0.02);
    this.mesh.scale.set(scale, scale, scale);
  }

  public isConsumed(shipPos: THREE.Vector3, center: THREE.Vector3): boolean {
    return shipPos.distanceTo(center) < this.horizonRadius;
  }

  public dispose(scene: THREE.Scene) {
    scene.remove(this.mesh);
    this.mesh.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material?.dispose();
      }
    });
  }
}

export class GravityFieldManager {
  public center: THREE.Vector3;
  public baseG: number;

  constructor(center: THREE.Vector3 = new THREE.Vector3(0, -60, 0), baseG: number = 450) {
    this.center = center;
    this.baseG = baseG;
  }

  public calculatePull(shipPos: THREE.Vector3, phaseMultiplier: number = 1.0): THREE.Vector3 {
    _bhToCenter.subVectors(this.center, shipPos);
    const dist = Math.max(120, _bhToCenter.length());
    const force = (this.baseG * phaseMultiplier * 1000) / (dist * dist);
    return _bhToCenter.normalize().multiplyScalar(Math.min(force, 38)).clone();
  }
}

export class GravityWaveManager {
  private waves: THREE.Mesh[] = [];
  private waveTimer = 0;
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  public update(dt: number, center: THREE.Vector3, surgeActive: boolean) {
    this.waveTimer += dt;
    if (surgeActive && this.waveTimer > 2.5) {
      this.waveTimer = 0;
      this.spawnWave(center);
    }

    for (let i = this.waves.length - 1; i >= 0; i--) {
      const wave = this.waves[i];
      wave.scale.addScalar(dt * 3.5);
      const mat = wave.material as THREE.MeshBasicMaterial;
      mat.opacity -= dt * 0.45;
      if (mat.opacity <= 0) {
        this.scene.remove(wave);
        wave.geometry.dispose();
        mat.dispose();
        this.waves.splice(i, 1);
      }
    }
  }

  private spawnWave(center: THREE.Vector3) {
    const geom = new THREE.RingGeometry(140, 160, 48);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
    });
    const wave = new THREE.Mesh(geom, mat);
    wave.position.copy(center);
    wave.rotation.x = Math.PI / 2;
    this.scene.add(wave);
    this.waves.push(wave);
  }

  public dispose() {
    this.waves.forEach(w => {
      this.scene.remove(w);
      w.geometry.dispose();
      (w.material as THREE.Material)?.dispose();
    });
    this.waves = [];
  }
}

export class SlingshotManager {
  public slingshotActive = false;
  public slingshotMultiplier = 1.0;
  private alignmentBonusTimer = 0;

  public evaluateSlingshot(
    shipVelocity: THREE.Vector3,
    toSingularity: THREE.Vector3,
    tangentVelocity: number
  ): number {
    // Slingshot occurs when ship slings around the gravity curve tangentially
    const angle = shipVelocity.angleTo(toSingularity);
    const isPerpendicular = Math.abs(angle - Math.PI / 2) < 0.35;

    if (isPerpendicular && tangentVelocity > 180) {
      this.slingshotActive = true;
      this.slingshotMultiplier = 1.45;
      this.alignmentBonusTimer = 1.5;
      return 1.45;
    }

    if (this.alignmentBonusTimer > 0) {
      this.alignmentBonusTimer -= 0.016;
      return 1.25;
    }

    this.slingshotActive = false;
    this.slingshotMultiplier = 1.0;
    return 1.0;
  }
}

export class GravityZoneManager {
  public zones: { radius: number; color: number; label: string }[] = [
    { radius: 600, color: 0x00f0ff, label: 'OUTER GRAVITATIONAL SHELF' },
    { radius: 400, color: 0xffaa00, label: 'ACCRETION DRAG ZONE' },
    { radius: 240, color: 0xff0055, label: 'EVENT HORIZON PERIMETER' },
  ];

  public getCurrentZone(distance: number): string {
    for (const z of this.zones) {
      if (distance < z.radius) return z.label;
    }
    return 'STABLE SPACE';
  }
}

export class GravityShieldManager {
  public shieldActive = true;
  public shieldCharge = 100;

  public update(dt: number, pullForce: number) {
    if (pullForce > 20) {
      this.shieldCharge = Math.max(0, this.shieldCharge - dt * 8);
    } else {
      this.shieldCharge = Math.min(100, this.shieldCharge + dt * 12);
    }
  }
}

export class BlackHoleHazardManager {
  private hazards: THREE.Mesh[] = [];
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  public spawnInstabilityDebris(center: THREE.Vector3, count: number = 24) {
    for (let i = 0; i < count; i++) {
      const geom = new THREE.DodecahedronGeometry(3 + Math.random() * 5);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x221133,
        emissive: 0x660099,
        roughness: 0.7,
      });
      const mesh = new THREE.Mesh(geom, mat);
      const angle = (i / count) * Math.PI * 2;
      const r = 260 + Math.random() * 180;
      mesh.position.set(
        center.x + Math.cos(angle) * r,
        center.y + (Math.random() - 0.5) * 40,
        center.z + Math.sin(angle) * r
      );
      this.scene.add(mesh);
      this.hazards.push(mesh);
    }
  }

  public update(dt: number) {
    this.hazards.forEach(h => {
      h.rotation.x += dt * 0.5;
      h.rotation.y += dt * 0.8;
    });
  }

  public dispose() {
    this.hazards.forEach(h => {
      this.scene.remove(h);
      h.geometry.dispose();
      (h.material as THREE.Material)?.dispose();
    });
    this.hazards = [];
  }
}

export class BlackHoleRespawnManager {
  public findSafeRespawnPosition(center: THREE.Vector3, safeRadius: number = 420): THREE.Vector3 {
    return new THREE.Vector3(center.x + safeRadius, center.y + 10, center.z);
  }
}

/**
 * Master Controller for Mode 01 (SINGULARITY_RUN)
 */
export class BlackHoleManager {
  public scene: THREE.Scene;
  public accretionDisk: AccretionDiskManager;
  public eventHorizon: EventHorizonManager;
  public gravityField: GravityFieldManager;
  public gravityWaves: GravityWaveManager;
  public slingshot: SlingshotManager;
  public gravityZone: GravityZoneManager;
  public gravityShield: GravityShieldManager;
  public hazardManager: BlackHoleHazardManager;
  public respawnManager: BlackHoleRespawnManager;

  public currentPhase: SingularityPhase = 'RACING';
  public phaseTimer = 0;
  public escapePortal: THREE.Mesh | null = null;
  public escapePortalPosition = new THREE.Vector3(0, 0, -850);
  public isEscapeOpen = false;

  constructor(scene: THREE.Scene, center = new THREE.Vector3(0, -40, 0)) {
    this.scene = scene;
    this.gravityField = new GravityFieldManager(center);
    this.eventHorizon = new EventHorizonManager(scene, 130);
    this.accretionDisk = new AccretionDiskManager(scene, 420);
    this.gravityWaves = new GravityWaveManager(scene);
    this.slingshot = new SlingshotManager();
    this.gravityZone = new GravityZoneManager();
    this.gravityShield = new GravityShieldManager();
    this.hazardManager = new BlackHoleHazardManager(scene);
    this.respawnManager = new BlackHoleRespawnManager();

    this.createEscapePortal();
  }

  private createEscapePortal() {
    const geom = new THREE.TorusGeometry(32, 4, 24, 48);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x00ffcc,
      wireframe: true,
    });
    this.escapePortal = new THREE.Mesh(geom, mat);
    this.escapePortal.position.copy(this.escapePortalPosition);
    this.escapePortal.visible = false;
    this.scene.add(this.escapePortal);
  }

  public update(dt: number, shipPos: THREE.Vector3, currentSpeed: number): {
    gravityForce: THREE.Vector3;
    slingshotMult: number;
    telemetry: SingularityTelemetry;
    isConsumed: boolean;
    escaped: boolean;
  } {
    this.phaseTimer += dt;
    const center = this.gravityField.center;
    const distToCenter = shipPos.distanceTo(center);
    const distToHorizon = distToCenter - this.eventHorizon.horizonRadius;

    // Phase Progression
    if (this.phaseTimer < 18) {
      this.currentPhase = 'RACING';
    } else if (this.phaseTimer < 34) {
      this.currentPhase = 'GRAVITY_SURGE';
    } else if (this.phaseTimer < 52) {
      this.currentPhase = 'SINGULARITY_INSTABILITY';
      if (this.phaseTimer - dt < 34) {
        this.hazardManager.spawnInstabilityDebris(center, 28);
      }
    } else if (this.phaseTimer < 68) {
      this.currentPhase = 'COLLAPSE';
      this.isEscapeOpen = true;
      if (this.escapePortal) this.escapePortal.visible = true;
    } else {
      this.currentPhase = 'ESCAPE';
    }

    // Instability intensity
    const inst = this.currentPhase === 'COLLAPSE' ? 1.0 : this.currentPhase === 'SINGULARITY_INSTABILITY' ? 0.6 : 0.2;
    this.accretionDisk.setIntensity(inst);
    this.accretionDisk.update(dt);
    this.eventHorizon.update(dt, this.currentPhase);
    this.gravityWaves.update(dt, center, this.currentPhase === 'GRAVITY_SURGE' || this.currentPhase === 'COLLAPSE');
    this.hazardManager.update(dt);

    if (this.escapePortal && this.escapePortal.visible) {
      this.escapePortal.rotation.z += dt * 1.5;
    }

    // Gravity calculation
    const mult = this.currentPhase === 'COLLAPSE' ? 1.6 : this.currentPhase === 'GRAVITY_SURGE' ? 1.3 : 1.0;
    const gravityForce = this.gravityField.calculatePull(shipPos, mult);
    this.gravityShield.update(dt, gravityForce.length());

    // Slingshot evaluation (scratch vectors avoid per-frame allocations)
    _bhToCenter.subVectors(center, shipPos).normalize();
    const slingshotMult = this.slingshot.evaluateSlingshot(_bhForward, _bhToCenter, currentSpeed);

    // Escape trigger
    const escaped = !!(this.isEscapeOpen && this.escapePortal && shipPos.distanceTo(this.escapePortal.position) < 45);
    const isConsumed = this.eventHorizon.isConsumed(shipPos, center);

    const telemetry: SingularityTelemetry = {
      phase: this.currentPhase,
      distanceToHorizon: Math.max(0, Math.floor(distToHorizon)),
      gravityPull: Math.floor(gravityForce.length() * 10),
      slingshotActive: this.slingshot.slingshotActive,
      slingshotMultiplier: this.slingshot.slingshotMultiplier,
      escapePortalActive: this.isEscapeOpen,
      escapePortalDistance: this.escapePortal ? Math.floor(shipPos.distanceTo(this.escapePortal.position)) : 0,
      timeRemaining: Math.max(0, Math.floor(90 - this.phaseTimer)),
      warningAlert:
        isConsumed
          ? 'EVENT HORIZON CONSUMPTION IMMINENT!'
          : distToHorizon < 80
          ? 'CRITICAL GRAVITATIONAL PULL // ENGAGE THRUSTERS'
          : null,
    };

    return { gravityForce, slingshotMult, telemetry, isConsumed, escaped };
  }

  public dispose() {
    this.accretionDisk.dispose(this.scene);
    this.eventHorizon.dispose(this.scene);
    this.gravityWaves.dispose();
    this.hazardManager.dispose();
    if (this.escapePortal) {
      this.scene.remove(this.escapePortal);
      this.escapePortal.geometry.dispose();
      (this.escapePortal.material as THREE.Material)?.dispose();
    }
  }
}


/**
 * Final Collapse support for Mode 21 / Submode 10 (THE FINAL COLLAPSE).
 *
 * This controller is intentionally additive: the existing Singularity Run
 * systems above are preserved unchanged. It provides the state/timing and
 * non-destructive collapse-front data needed by the Mode 21 integration.
 */
export type FinalCollapsePhase =
  | 'FIVE_MINUTE_RACE'
  | 'SINGULARITY_FAILURE'
  | 'CRITICAL_GRAVITATIONAL_INSTABILITY'
  | 'EVACUATION_PROTOCOL'
  | 'TRACK_COLLAPSE'
  | 'SPAGHETTIFICATION'
  | 'PLANETARY_COLLISION'
  | 'DESTRUCTION_FRONT'
  | 'EMERGENCY_ROUTE'
  | 'TOWER_ENTRY'
  | 'TOWER_SEALED'
  | 'FINAL_COLLAPSE'
  | 'SURVIVED';

export interface FinalCollapseTelemetry {
  phase: FinalCollapsePhase;
  raceTimeRemaining: number;
  collapseProgress: number;
  destructionFrontDistance: number;
  safeZoneActive: boolean;
  towerEntryActive: boolean;
  towerSealed: boolean;
  objective: string;
  warning: string | null;
}

export interface FinalCollapsePhysicalState {
  towerRoot: THREE.Group | null;
  towerEntrance: THREE.Mesh | null;
  blastDoor: THREE.Mesh | null;
  collapseFront: THREE.Mesh | null;
  safeZoneCenter: THREE.Vector3;
  safeZoneRadius: number;
  towerEntryRadius: number;
  towerSealed: boolean;
}

export class FinalCollapseManager {
  public phase: FinalCollapsePhase = 'FIVE_MINUTE_RACE';
  public elapsed = 0;
  public readonly raceDuration = 300;
  public collapseProgress = 0;
  public destructionFrontDistance = Number.POSITIVE_INFINITY;
  public safeZoneActive = false;
  public towerEntryActive = false;
  public towerSealed = false;

  private phaseTimer = 0;
  private physicalState: FinalCollapsePhysicalState = {
    towerRoot: null,
    towerEntrance: null,
    blastDoor: null,
    collapseFront: null,
    safeZoneCenter: new THREE.Vector3(0, 0, -900),
    safeZoneRadius: 18,
    towerEntryRadius: 28,
    towerSealed: false,
  };


  /**
   * Creates the physical Final Collapse shelter once. This is deliberately
   * disabled until Submode 10 explicitly calls initializePhysicalShelter().
   */
  public initializePhysicalShelter(scene: THREE.Scene, safeZoneCenter: THREE.Vector3): void {
    this.disposePhysicalShelter(scene);

    const root = new THREE.Group();
    root.name = 'FinalCollapse_EvacuationTower';
    root.position.copy(safeZoneCenter);

    const hullTex = proceduralPBR.getHullArmorTextures(3, 3);
    const towerMat = new THREE.MeshStandardMaterial({
      color: 0x1e304d,
      normalMap: hullTex.normalMap,
      roughnessMap: hullTex.roughnessMap,
      metalnessMap: hullTex.metalnessMap,
      emissive: 0x07101c,
      metalness: 0.85,
      roughness: 0.3,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x38a3c4,
      normalMap: hullTex.normalMap,
      roughnessMap: hullTex.roughnessMap,
      metalnessMap: hullTex.metalnessMap,
      emissive: 0x063746,
      metalness: 0.9,
      roughness: 0.22,
    });

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(34, 42, 120, 12), towerMat);
    tower.position.y = 60;
    root.add(tower);

    const entrance = new THREE.Mesh(new THREE.BoxGeometry(34, 12, 20), frameMat);
    entrance.position.set(0, 6, 34);
    root.add(entrance);

    const basement = new THREE.Mesh(new THREE.BoxGeometry(28, 10, 34), towerMat);
    basement.position.set(0, 5, 20);
    root.add(basement);

    const doorMat = new THREE.MeshStandardMaterial({
      color: 0x1a2230,
      normalMap: hullTex.normalMap,
      roughnessMap: hullTex.roughnessMap,
      metalnessMap: hullTex.metalnessMap,
      emissive: 0x2a0610,
      metalness: 0.95,
      roughness: 0.24,
    });
    const blastDoor = new THREE.Mesh(new THREE.BoxGeometry(30, 9, 2.5), doorMat);
    blastDoor.position.set(0, 5, 30);
    root.add(blastDoor);

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(3, 3, 18, 16),
      new THREE.MeshBasicMaterial({ color: 0x00eaff })
    );
    beacon.position.y = 129;
    root.add(beacon);

    scene.add(root);

    this.physicalState.towerRoot = root;
    this.physicalState.towerEntrance = entrance;
    this.physicalState.blastDoor = blastDoor;
    this.physicalState.safeZoneCenter.copy(safeZoneCenter);
    this.physicalState.towerSealed = false;
  }

  /** Returns true while the player is physically inside the tower basement. */
  public isPlayerInsideSafeZone(playerPosition: THREE.Vector3): boolean {
    const c = this.physicalState.safeZoneCenter;
    return Math.hypot(playerPosition.x - c.x, playerPosition.z - (c.z + 20)) <= this.physicalState.safeZoneRadius
      && playerPosition.y >= -2 && playerPosition.y <= 18;
  }

  /** Closes the physical blast door after the player reaches the basement. */
  public sealPhysicalShelter(): void {
    this.physicalState.towerSealed = true;
    const door = this.physicalState.blastDoor;
    if (door) door.position.z = 30;
  }

  public getPhysicalState(): FinalCollapsePhysicalState {
    return { ...this.physicalState };
  }

  public disposePhysicalShelter(scene: THREE.Scene): void {
    const root = this.physicalState.towerRoot;
    if (!root) return;
    scene.remove(root);
    root.traverse(object => {
      const mesh = object as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        materials.forEach(material => material.dispose());
      }
    });
    this.physicalState.towerRoot = null;
    this.physicalState.towerEntrance = null;
    this.physicalState.blastDoor = null;
  }

  public start() {
    this.phase = 'FIVE_MINUTE_RACE';
    this.elapsed = 0;
    this.phaseTimer = 0;
    this.collapseProgress = 0;
    this.destructionFrontDistance = Number.POSITIVE_INFINITY;
    this.safeZoneActive = false;
    this.towerEntryActive = false;
    this.towerSealed = false;
    this.physicalState.towerSealed = false;
  }

  /**
   * Advance the five-minute race clock. The catastrophe starts only when the
   * full 300-second race window has elapsed; no early automatic destruction
   * is introduced here.
   */
  public update(dt: number) {
    if (this.phase === 'SURVIVED') return;

    const delta = Math.max(0, dt);
    this.elapsed += delta;
    this.phaseTimer += delta;

    if (this.phase === 'FIVE_MINUTE_RACE' && this.elapsed >= this.raceDuration) {
      this.phase = 'SINGULARITY_FAILURE';
      this.phaseTimer = 0;
    }

    if (this.phase !== 'FIVE_MINUTE_RACE') {
      this.collapseProgress = THREE.MathUtils.clamp(
        this.collapseProgress + delta / 120,
        0,
        1
      );
    }

    if (this.phase === 'SINGULARITY_FAILURE' && this.phaseTimer >= 2) {
      this.phase = 'CRITICAL_GRAVITATIONAL_INSTABILITY';
      this.phaseTimer = 0;
    } else if (this.phase === 'CRITICAL_GRAVITATIONAL_INSTABILITY' && this.phaseTimer >= 2) {
      this.phase = 'EVACUATION_PROTOCOL';
      this.phaseTimer = 0;
    }
  }

  public beginTrackCollapse() {
    this.phase = 'TRACK_COLLAPSE';
    this.phaseTimer = 0;
  }

  public beginSpaghettification() {
    this.phase = 'SPAGHETTIFICATION';
    this.phaseTimer = 0;
  }

  public beginPlanetaryCollision() {
    this.phase = 'PLANETARY_COLLISION';
    this.phaseTimer = 0;
  }

  public beginDestructionFront(distance: number) {
    this.phase = 'DESTRUCTION_FRONT';
    this.phaseTimer = 0;
    this.destructionFrontDistance = Math.max(0, distance);
  }

  public updateDestructionFront(distance: number) {
    this.destructionFrontDistance = Math.max(0, distance);
  }

  public beginEmergencyRoute() {
    this.phase = 'EMERGENCY_ROUTE';
    this.phaseTimer = 0;
    this.safeZoneActive = true;
  }

  public beginTowerEntry() {
    this.phase = 'TOWER_ENTRY';
    this.phaseTimer = 0;
    this.safeZoneActive = true;
    this.towerEntryActive = true;
  }

  public sealTower() {
    this.phase = 'TOWER_SEALED';
    this.phaseTimer = 0;
    this.towerEntryActive = false;
    this.towerSealed = true;
    this.safeZoneActive = true;
    this.sealPhysicalShelter();
  }

  public beginFinalCollapse() {
    this.phase = 'FINAL_COLLAPSE';
    this.phaseTimer = 0;
    this.safeZoneActive = true;
    this.towerEntryActive = false;
    this.towerSealed = true;
  }

  public markSurvived() {
    this.phase = 'SURVIVED';
    this.phaseTimer = 0;
    this.safeZoneActive = true;
    this.towerEntryActive = false;
    this.towerSealed = true;
  }

  public getTimeRemaining(): number {
    return Math.max(0, this.raceDuration - this.elapsed);
  }

  public getObjective(): string {
    if (this.phase === 'FIVE_MINUTE_RACE') return 'SURVIVE THE FIVE-MINUTE RACE';
    if (this.phase === 'SINGULARITY_FAILURE') return 'PREPARE FOR SINGULARITY FAILURE';
    if (this.phase === 'CRITICAL_GRAVITATIONAL_INSTABILITY') return 'ESCAPE THE GRAVITATIONAL INSTABILITY';
    if (this.phase === 'EVACUATION_PROTOCOL') return 'ALL RACERS — EVACUATE';
    if (this.phase === 'TOWER_ENTRY' || this.phase === 'EMERGENCY_ROUTE') return 'REACH THE SAFE ZONE';
    if (this.phase === 'TOWER_SEALED' || this.phase === 'FINAL_COLLAPSE' || this.phase === 'SURVIVED') return 'SAFE ZONE SECURED';
    return 'REACH THE SAFE ZONE';
  }

  public getWarning(): string | null {
    if (this.phase === 'SINGULARITY_FAILURE') return 'SINGULARITY FAILURE';
    if (this.phase === 'CRITICAL_GRAVITATIONAL_INSTABILITY') return 'CRITICAL GRAVITATIONAL INSTABILITY';
    if (this.phase === 'EVACUATION_PROTOCOL') return 'EVACUATION PROTOCOL ACTIVATED';
    if (this.phase === 'DESTRUCTION_FRONT') return 'DESTRUCTION FRONT APPROACHING';
    if (this.phase === 'FINAL_COLLAPSE') return 'THE FINAL COLLAPSE';
    return null;
  }

  public getTelemetry(): FinalCollapseTelemetry {
    return {
      phase: this.phase,
      raceTimeRemaining: Math.floor(this.getTimeRemaining()),
      collapseProgress: this.collapseProgress,
      destructionFrontDistance: this.destructionFrontDistance,
      safeZoneActive: this.safeZoneActive,
      towerEntryActive: this.towerEntryActive,
      towerSealed: this.towerSealed,
      objective: this.getObjective(),
      warning: this.getWarning(),
    };
  }
}

// =========================================================================
// MODE 21 — SUBMODE 10: THE FINAL COLLAPSE COSMIC VISUALS
// =========================================================================

/**
 * Supermassive Black Hole 3D Visual Asset:
 * Looming in deep space with event horizon, procedural plasma accretion disk,
 * photon ring, gravitational lensing, and accelerated collapse sequence.
 */
export class SupermassiveBlackHoleVisuals {
  public root: THREE.Group;
  public eventHorizonMesh: THREE.Mesh;
  public accretionMesh: THREE.Mesh;
  public photonRingMesh: THREE.Mesh;
  public gravitationalLensMesh: THREE.Mesh;
  public particles: THREE.Points;
  public environment: MassiveBlackHoleEnvironment;
  public instability = 0;
  public isCollapsing = false;

  constructor(scene: THREE.Scene, position = new THREE.Vector3(0, 180, -3500)) {
    this.environment = new MassiveBlackHoleEnvironment(scene, {
      position,
      quality: 'HIGH',
      submode10Optimized: true,
    });

    this.root = this.environment.root;
    this.eventHorizonMesh = this.environment.eventHorizonMesh;
    this.accretionMesh = this.environment.equatorialDiskMesh;
    this.photonRingMesh = this.environment.photonRingMesh;
    this.gravitationalLensMesh = this.environment.gravitationalLensMesh;
    this.particles = this.environment.orbitalPlasmaPoints;
  }

  public setQuality(quality: BlackHoleQuality): void {
    this.environment.setQuality(quality);
  }

  public setInstability(level: number): void {
    this.instability = level;
    this.environment.setInstability(level);
  }

  public setThermalShift(level: number): void {
    this.environment.setThermalShift(level);
  }

  public setPolarJetIntensity(level: number): void {
    this.environment.setPolarJetIntensity(level);
  }

  public triggerGravitationalWave(power = 1.0, color = 0xffb703): void {
    this.environment.triggerGravitationalWave(power, color);
  }

  public triggerCollapse(): void {
    this.isCollapsing = true;
    this.environment.triggerCollapse();
  }

  public setEventProgress(eventIndex: number): void {
    this.environment.setEventProgress(eventIndex);
  }

  public setDetonationProgress(progress: number): void {
    this.environment.setDetonationProgress(progress);
  }

  public update(dt: number, cameraPosition?: THREE.Vector3): void {
    this.environment.update(dt, cameraPosition);
  }

  public dispose(): void {
    this.environment.dispose();
  }
}

/**
 * Background Planetary Collision Visuals:
 * Distant celestial bodies that destabilize, collide, and generate a massive
 * non-graphic cosmic explosion with expanding debris cloud and shockwave ring.
 */
export class PlanetaryCollisionVisuals {
  public root: THREE.Group;
  public planetA: THREE.Mesh; // Gas giant
  public planetB: THREE.Mesh; // Colliding fractured planet
  public flashMesh: THREE.Mesh;
  public shockwaveMesh: THREE.Mesh;
  public debrisPoints: THREE.Points;
  private debrisVelocities: THREE.Vector3[] = [];
  public isCollided = false;
  private collisionTimer = 0;
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'PlanetaryCollisionSystem';

    const { surface, ringMap } = proceduralPBR.getPlanetTextures();
    const rockTex = proceduralPBR.getAsteroidRockTextures();

    // Planet A: Large Gas giant with PBR textures, atmosphere rim & Cassini rings
    const geoA = new THREE.SphereGeometry(260, 48, 36);
    const matA = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      map: surface.map,
      normalMap: surface.normalMap,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughnessMap: surface.roughnessMap,
      roughness: 0.72,
      metalness: 0.1,
      emissive: 0x1e3a8a,
      emissiveMap: surface.emissiveMap,
      emissiveIntensity: 0.55,
    });
    this.planetA = new THREE.Mesh(geoA, matA);
    this.planetA.position.set(-1500, 480, -3200);

    const atmoMesh = new THREE.Mesh(
      new THREE.SphereGeometry(274, 32, 24),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.2,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.planetA.add(atmoMesh);

    const ringInner = 310;
    const ringOuter = 490;
    const ringGeo = new THREE.RingGeometry(ringInner, ringOuter, 72, 2);
    const rPos = ringGeo.attributes.position;
    const rUv = ringGeo.attributes.uv;
    for (let i = 0; i < rPos.count; i++) {
      const vx = rPos.getX(i);
      const vy = rPos.getY(i);
      const rad = Math.hypot(vx, vy);
      rUv.setXY(i, THREE.MathUtils.clamp((rad - ringInner) / (ringOuter - ringInner), 0, 1), (Math.atan2(vy, vx) + Math.PI) / (Math.PI * 2));
    }
    rUv.needsUpdate = true;

    const ringMat = new THREE.MeshBasicMaterial({
      map: ringMap,
      color: 0x93c5fd,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
    const rings = new THREE.Mesh(ringGeo, ringMat);
    rings.rotation.x = Math.PI / 3;
    this.planetA.add(rings);
    this.root.add(this.planetA);

    // Planet B: Rocky red-hot fractured planet with PBR basalt crater maps
    const geoB = new THREE.SphereGeometry(170, 32, 24);
    const matB = new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      map: rockTex.map,
      normalMap: rockTex.normalMap,
      roughnessMap: rockTex.roughnessMap,
      roughness: 0.85,
      metalness: 0.2,
      emissive: 0x9a3412,
      emissiveIntensity: 0.6,
    });
    this.planetB = new THREE.Mesh(geoB, matB);
    this.planetB.position.set(-850, 720, -3500);
    this.root.add(this.planetB);

    // Blinding energy flash
    const flashGeo = new THREE.SphereGeometry(60, 24, 24);
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.flashMesh = new THREE.Mesh(flashGeo, flashMat);
    this.flashMesh.position.set(-1450, 490, -3250);
    this.root.add(this.flashMesh);

    // Expanding shockwave ring
    const swGeo = new THREE.RingGeometry(40, 75, 64);
    const swMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.shockwaveMesh = new THREE.Mesh(swGeo, swMat);
    this.shockwaveMesh.position.copy(this.flashMesh.position);
    this.root.add(this.shockwaveMesh);

    // 160 Debris explosion dust/rock particles
    const debrisCount = 160;
    const debrisPositions = new Float32Array(debrisCount * 3);
    for (let i = 0; i < debrisCount; i++) {
      debrisPositions[i * 3] = this.flashMesh.position.x;
      debrisPositions[i * 3 + 1] = this.flashMesh.position.y;
      debrisPositions[i * 3 + 2] = this.flashMesh.position.z;

      const dir = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2
      ).normalize().multiplyScalar(140 + Math.random() * 280);
      this.debrisVelocities.push(dir);
    }
    const debrisGeo = new THREE.BufferGeometry();
    debrisGeo.setAttribute('position', new THREE.BufferAttribute(debrisPositions, 3));
    const debrisMat = new THREE.PointsMaterial({
      color: 0xfb923c,
      size: 20,
      map: proceduralPBR.getSoftGlowSprite(),
      alphaTest: 0.005,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.debrisPoints = new THREE.Points(debrisGeo, debrisMat);
    this.debrisPoints.frustumCulled = false;
    this.root.add(this.debrisPoints);

    scene.add(this.root);
  }

  public triggerCollision() {
    this.isCollided = true;
    this.collisionTimer = 0;
  }

  public update(dt: number) {
    const delta = Math.max(0, dt);

    if (!this.isCollided) {
      this.planetA.rotation.y += delta * 0.04;
      this.planetB.rotation.y -= delta * 0.06;
    } else {
      this.collisionTimer += delta;

      if (this.collisionTimer < 1.4) {
        this.planetB.position.lerp(_planetCollisionTarget, delta * 2.5);
      } else {
        this.planetB.visible = false;
        const progress = (this.collisionTimer - 1.4) / 4.0;

        if (progress <= 1.0) {
          const flashScale = 1.0 + progress * 8.0;
          this.flashMesh.scale.set(flashScale, flashScale, flashScale);
          (this.flashMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1.0 - progress * 1.4);

          const swScale = 1.0 + progress * 24.0;
          this.shockwaveMesh.scale.set(swScale, swScale, swScale);
          (this.shockwaveMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.9 - progress);

          const posAttr = this.debrisPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
          const posArr = posAttr.array as Float32Array;
          for (let i = 0; i < this.debrisVelocities.length; i++) {
            posArr[i * 3] += this.debrisVelocities[i].x * delta;
            posArr[i * 3 + 1] += this.debrisVelocities[i].y * delta;
            posArr[i * 3 + 2] += this.debrisVelocities[i].z * delta;
          }
          posAttr.needsUpdate = true;
          (this.debrisPoints.material as THREE.PointsMaterial).opacity = Math.max(0, 1.0 - progress);
        }
      }
    }
  }

  public dispose() {
    this.scene.remove(this.root);
    this.root.traverse(o => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
        o.geometry?.dispose();
        if (Array.isArray(o.material)) o.material.forEach(m => m.dispose());
        else o.material?.dispose();
      }
    });
  }
}

/**
 * Binary Neutron Star Collision & Kilonova Visuals:
 * Twin ultra-dense rotating neutron stars spiraling inward along relativistic orbits,
 * emitting sweeping pulsar relativistic lighthouse beam cones, colliding in a blinding
 * emerald-gold / violet Kilonova detonation with expanding r-process nucleosynthesis
 * shockwave ring and incandescent gold/platinum spark particle clouds.
 */
export class NeutronStarCollisionVisuals {
  public root: THREE.Group;
  public starA: THREE.Mesh; // High-density cyan/white neutron star
  public starB: THREE.Mesh; // High-density violet/gold neutron star
  public beamA: THREE.Mesh; // Pulsar lighthouse beam
  public beamB: THREE.Mesh;
  public kilonovaFlashMesh: THREE.Mesh;
  public kilonovaShockwaveMesh: THREE.Mesh;
  public goldDebrisPoints: THREE.Points;
  private debrisVelocities: THREE.Vector3[] = [];
  public isMerged = false;
  private mergerTimer = 0;
  private orbitAngle = 0;
  private barycenter: THREE.Vector3;
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene, barycenter = new THREE.Vector3(1450, 620, -3100)) {
    this.scene = scene;
    this.barycenter = barycenter;
    this.root = new THREE.Group();
    this.root.name = 'NeutronStarCollisionSystem';
    this.root.position.copy(barycenter);

    // Star A: Cyan-white ultra-dense degenerate core
    const geoA = new THREE.SphereGeometry(95, 24, 24);
    const matA = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.2,
      metalness: 0.9,
      emissive: 0x0284c7,
      emissiveIntensity: 1.8,
    });
    this.starA = new THREE.Mesh(geoA, matA);
    this.root.add(this.starA);

    // Beam A: Pulsar lighthouse beam cone
    const beamGeo = new THREE.CylinderGeometry(240, 10, 1800, 16, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.beamA = new THREE.Mesh(beamGeo, beamMat);
    this.beamA.position.y = 900;
    this.starA.add(this.beamA);

    // Star B: Violet-gold magnetar core
    const geoB = new THREE.SphereGeometry(85, 24, 24);
    const matB = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      roughness: 0.2,
      metalness: 0.9,
      emissive: 0x7e22ce,
      emissiveIntensity: 1.8,
    });
    this.starB = new THREE.Mesh(geoB, matB);
    this.root.add(this.starB);

    // Beam B
    const beamMatB = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.beamB = new THREE.Mesh(beamGeo.clone(), beamMatB);
    this.beamB.position.y = 900;
    this.starB.add(this.beamB);

    // Kilonova Flash: Emerald-gold & Cherenkov violet pulse
    const flashGeo = new THREE.SphereGeometry(80, 24, 24);
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    });
    this.kilonovaFlashMesh = new THREE.Mesh(flashGeo, flashMat);
    this.root.add(this.kilonovaFlashMesh);

    // Kilonova Shockwave Ring (r-process expansion)
    const swGeo = new THREE.RingGeometry(60, 120, 64);
    const swMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    });
    this.kilonovaShockwaveMesh = new THREE.Mesh(swGeo, swMat);
    this.kilonovaShockwaveMesh.rotation.x = Math.PI / 2.3;
    this.root.add(this.kilonovaShockwaveMesh);

    // Gold/Platinum Nucleosynthesis Debris (180 particles)
    const debrisCount = 180;
    const debrisPositions = new Float32Array(debrisCount * 3);
    for (let i = 0; i < debrisCount; i++) {
      debrisPositions[i * 3] = 0;
      debrisPositions[i * 3 + 1] = 0;
      debrisPositions[i * 3 + 2] = 0;

      const dir = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2
      ).normalize().multiplyScalar(160 + Math.random() * 320);
      this.debrisVelocities.push(dir);
    }
    const debrisGeo = new THREE.BufferGeometry();
    debrisGeo.setAttribute('position', new THREE.BufferAttribute(debrisPositions, 3));
    const debrisMat = new THREE.PointsMaterial({
      color: 0xfacc15,
      size: 22,
      map: proceduralPBR.getSoftGlowSprite(),
      alphaTest: 0.005,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.goldDebrisPoints = new THREE.Points(debrisGeo, debrisMat);
    this.goldDebrisPoints.frustumCulled = false;
    this.root.add(this.goldDebrisPoints);

    scene.add(this.root);
  }

  public triggerMerger(): void {
    this.isMerged = true;
    this.mergerTimer = 0;
  }

  public update(dt: number): void {
    const delta = Math.max(0, dt);

    if (!this.isMerged) {
      this.orbitAngle += delta * 1.8;
      const radius = 280;
      this.starA.position.set(Math.cos(this.orbitAngle) * radius, Math.sin(this.orbitAngle * 0.5) * 40, Math.sin(this.orbitAngle) * radius);
      this.starB.position.set(-Math.cos(this.orbitAngle) * radius, -Math.sin(this.orbitAngle * 0.5) * 40, -Math.sin(this.orbitAngle) * radius);

      this.starA.rotation.y += delta * 6.5;
      this.starB.rotation.y += delta * 7.2;
    } else {
      this.mergerTimer += delta;

      if (this.mergerTimer < 0.9) {
        const pIn = this.mergerTimer / 0.9;
        this.orbitAngle += delta * 8.0;
        const curR = 280 * (1.0 - pIn);
        this.starA.position.set(Math.cos(this.orbitAngle) * curR, 0, Math.sin(this.orbitAngle) * curR);
        this.starB.position.set(-Math.cos(this.orbitAngle) * curR, 0, -Math.sin(this.orbitAngle) * curR);
      } else {
        this.starA.visible = false;
        this.starB.visible = false;
        const progress = (this.mergerTimer - 0.9) / 4.5;

        if (progress <= 1.0) {
          const flashScale = 1.0 + progress * 12.0;
          this.kilonovaFlashMesh.scale.set(flashScale, flashScale, flashScale);
          (this.kilonovaFlashMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1.0 - progress * 1.5);

          const swScale = 1.0 + progress * 28.0;
          this.kilonovaShockwaveMesh.scale.set(swScale, swScale, swScale);
          (this.kilonovaShockwaveMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.95 - progress);

          const posAttr = this.goldDebrisPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
          const posArr = posAttr.array as Float32Array;
          for (let i = 0; i < this.debrisVelocities.length; i++) {
            posArr[i * 3] += this.debrisVelocities[i].x * delta;
            posArr[i * 3 + 1] += this.debrisVelocities[i].y * delta;
            posArr[i * 3 + 2] += this.debrisVelocities[i].z * delta;
          }
          posAttr.needsUpdate = true;
          (this.goldDebrisPoints.material as THREE.PointsMaterial).opacity = Math.max(0, 1.0 - progress);
        }
      }
    }
  }

  public dispose(): void {
    this.scene.remove(this.root);
    this.root.traverse(o => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
        o.geometry?.dispose();
        if (Array.isArray(o.material)) o.material.forEach(m => m.dispose());
        else o.material?.dispose();
      }
    });
  }
}

/**
 * Dynamic Track Destruction & Spaghettification Visuals:
 * Chunks of the race track behind the player crack, stretch into elongated
 * shards toward the singularity vector, and plummet into the void.
 */
export class TrackDestructionVisuals {
  public root: THREE.Group;
  private fragments: {
    mesh: THREE.Mesh;
    velocity: THREE.Vector3;
    rotVelocity: THREE.Vector3;
    active: boolean;
    life: number;
  }[] = [];
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'TrackDestructionSystem';

    const geo = new THREE.BoxGeometry(16, 2.5, 30);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0x0284c7,
      emissiveIntensity: 0.5,
      metalness: 0.85,
      roughness: 0.25,
    });

    for (let i = 0; i < 36; i++) {
      const mesh = new THREE.Mesh(geo.clone(), mat.clone());
      mesh.visible = false;
      this.root.add(mesh);
      this.fragments.push({
        mesh,
        velocity: new THREE.Vector3(),
        rotVelocity: new THREE.Vector3(),
        active: false,
        life: 0,
      });
    }

    scene.add(this.root);
  }

  public spawnCollapseBehind(playerPos: THREE.Vector3, blackHolePos: THREE.Vector3, count = 2) {
    let spawned = 0;
    for (const f of this.fragments) {
      if (!f.active) {
        f.active = true;
        f.life = 0;
        f.mesh.visible = true;

        // Position 80-160 meters behind player
        f.mesh.position.set(
          playerPos.x + (Math.random() - 0.5) * 40,
          playerPos.y + (Math.random() - 0.5) * 10,
          playerPos.z + 90 + Math.random() * 80
        );

        // Tidal pull toward black hole
        const pullDir = blackHolePos.clone().sub(f.mesh.position).normalize();
        f.velocity.copy(pullDir).multiplyScalar(80 + Math.random() * 60);
        f.velocity.y -= 45; // Gravity drop

        f.rotVelocity.set(
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 4
        );

        spawned++;
        if (spawned >= count) break;
      }
    }
  }

  public update(dt: number, spaghettification = true) {
    const delta = Math.max(0, dt);
    for (const f of this.fragments) {
      if (f.active) {
        f.life += delta;
        f.mesh.position.addScaledVector(f.velocity, delta);
        f.mesh.rotation.x += f.rotVelocity.x * delta;
        f.mesh.rotation.y += f.rotVelocity.y * delta;
        f.mesh.rotation.z += f.rotVelocity.z * delta;

        // Spaghettification stretching effect!
        if (spaghettification) {
          const stretch = 1.0 + f.life * 1.8;
          f.mesh.scale.set(Math.max(0.2, 1.0 / stretch), Math.max(0.2, 1.0 / stretch), stretch);
        }

        if (f.life > 3.5 || f.mesh.position.y < -300) {
          f.active = false;
          f.mesh.visible = false;
        }
      }
    }
  }

  public dispose() {
    this.scene.remove(this.root);
    this.root.traverse(o => {
      if (o instanceof THREE.Mesh) {
        o.geometry?.dispose();
        if (Array.isArray(o.material)) o.material.forEach(m => m.dispose());
        else o.material?.dispose();
      }
    });
  }
}

/**
 * Holographic Warning System:
 * Physical neon holographic warning panels placed along the escape corridor.
 */
export class HolographicWarningSystem {
  public root: THREE.Group;
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'HolographicWarningSigns';
    scene.add(this.root);
  }

  public spawnSign(position: THREE.Vector3, text: string, subtext: string) {
    let signMat: THREE.MeshBasicMaterial;
    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = 'rgba(8, 4, 18, 0.85)';
        ctx.fillRect(0, 0, 512, 256);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 10;
        ctx.strokeRect(6, 6, 500, 244);

        ctx.fillStyle = '#f87171';
        ctx.font = 'bold 36px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(text, 256, 88);

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 24px monospace';
        ctx.fillText(subtext, 256, 160);
      }

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      signMat = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        side: THREE.DoubleSide,
      });
    } else {
      signMat = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      });
    }
    const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(42, 21), signMat);
    signMesh.position.copy(position);
    this.root.add(signMesh);
  }

  public dispose() {
    this.scene.remove(this.root);
    this.root.traverse(o => {
      if (o instanceof THREE.Mesh) {
        o.geometry?.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(m => {
          if (m && 'map' in m && m.map instanceof THREE.Texture) {
            m.map.dispose();
          }
          m?.dispose();
        });
      }
    });
  }
}
