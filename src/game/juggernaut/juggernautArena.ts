/**
 * VOID-RIDER 3D — 5 EXPANDABLE FULL-3D SPACE ARENAS (PHASE 11 & 20)
 *
 * Arenas: ORBITAL_WARZONE, ASTEROID_GRAVEYARD, TITAN_FOUNDRY, VOID_FRONTIER, COLOSSUS_ARENA
 * Features:
 * - InstancedMesh asteroids/stars for crisp 60fps & software WebGL compatibility
 * - Moving orbital hazards & spinning foundry/gate structures
 * - Destructible relay pylons with HP & explosion state
 * - Interactive Repair Stations (heal hull/armor/components)
 * - Temporary Protection Zones (damage shield domes triggered by dynamic events)
 * - Automated Defensive Turrets firing warning/flak pulses
 * - Real 3D obstacle collision detection (replaces old stub)
 * - Clean resource disposal
 */
import * as THREE from 'three';
import { proceduralPBR } from '../rendering/ProceduralPBRTextures';
import {
  getArenaConfig,
  JuggernautArenaConfig,
  JuggernautArenaEventDef,
  JuggernautArenaId,
} from './juggernautVariants';
import { disposeJuggernautObject } from './juggernautShipFactory';
import {
  createFresnelShieldMaterial,
  createNebulaSkyDomeMaterial,
  createPlanetAtmosphereMaterial,
} from './juggernautVisuals';

export interface ArenaObstacle {
  id: string;
  position: THREE.Vector3;
  radius: number;
  height: number;
  mesh: THREE.Object3D;
  kind: 'STATIC' | 'MOVING' | 'DESTRUCTIBLE' | 'TURRET';
  isRotating?: boolean;
  rotationSpeed?: number;
  orbitAngle?: number;
  orbitRadius?: number;
  orbitSpeed?: number;
  hp?: number;
  maxHp?: number;
  destroyed?: boolean;
  turretCooldown?: number;
}

export interface ArenaRepairStation {
  id: string;
  position: THREE.Vector3;
  radius: number;
  mesh: THREE.Group;
  ringMesh: THREE.Mesh;
}

export interface ArenaProtectionZone {
  id: string;
  position: THREE.Vector3;
  radius: number;
  active: boolean;
  mesh: THREE.Mesh;
}

export interface PlatformCollisionResult {
  onPlatform: boolean;
  isSurfaceContact: boolean;
  isNearEdge: boolean;
  isFallingOff: boolean;
  distanceToEdge: number;
  altitudeAboveDeck: number;
}

export interface ArenaEventState {
  def: JuggernautArenaEventDef;
  remainingSec: number;
}

export class JuggernautArena {
  public arenaGroup: THREE.Group;
  public activeArenaId: JuggernautArenaId = 'ORBITAL_WARZONE';
  public activeConfig: JuggernautArenaConfig = getArenaConfig('ORBITAL_WARZONE');

  // Dimensions
  public platformRadius: number = 1450;
  public readonly deckElevation: number = 0;
  public readonly platformThickness: number = 65;
  public rimRadius: number = 1485;
  public baseRadius: number = 1500;
  public currentRadius: number = 1500;
  public minRadius: number = 820;
  public maxVerticalLimit: number = 460;
  public minFallLimit: number = -320;

  // Interactive world elements
  public obstacles: ArenaObstacle[] = [];
  public repairStations: ArenaRepairStation[] = [];
  public protectionZones: ArenaProtectionZone[] = [];
  public activeEvent: ArenaEventState | null = null;
  private eventClock = 0;
  private nextEventIndex = 0;

  // Visuals
  private boundaryMesh: THREE.Mesh | null = null;
  private boundaryMaterial: THREE.MeshBasicMaterial | null = null;
  private rotatingParts: THREE.Object3D[] = [];
  private instancedAsteroids: THREE.InstancedMesh | null = null;
  private nebulaMat: THREE.ShaderMaterial | null = null;
  private shieldZoneMats: THREE.ShaderMaterial[] = [];
  private planetMesh: THREE.Mesh | null = null;
  private planetCloudMesh: THREE.Mesh | null = null;

  constructor() {
    this.arenaGroup = new THREE.Group();
    this.arenaGroup.name = 'juggernaut_combat_arena';
  }

  public buildArena(
    scene: THREE.Scene,
    mode: 'APEX_PREDATOR' | 'SWARM_HUNT',
    arenaId?: JuggernautArenaId,
    isSoftwareGl = false
  ) {
    this.dispose();
    const resolvedId: JuggernautArenaId =
      arenaId ?? (mode === 'SWARM_HUNT' ? 'ASTEROID_GRAVEYARD' : 'ORBITAL_WARZONE');
    this.activeArenaId = resolvedId;
    this.activeConfig = getArenaConfig(resolvedId);

    this.platformRadius = this.activeConfig.platformRadius;
    this.rimRadius = this.platformRadius + 35;
    this.baseRadius = this.platformRadius + 50;
    this.currentRadius = this.baseRadius;
    this.maxVerticalLimit = this.activeConfig.maxAltitude;
    this.minFallLimit = this.activeConfig.minAltitude;
    this.eventClock = 0;
    this.nextEventIndex = 0;
    this.activeEvent = null;

    this.arenaGroup.clear();
    this.obstacles = [];
    this.repairStations = [];
    this.protectionZones = [];
    this.rotatingParts = [];
    this.shieldZoneMats = [];
    this.nebulaMat = null;
    this.planetMesh = null;
    this.planetCloudMesh = null;

    scene.fog = new THREE.FogExp2(this.activeConfig.fogHex, this.activeConfig.fogDensity);

    this.buildLighting();
    this.buildPlatformDeck();
    this.buildBoundary();
    this.buildArenaArchitecture(isSoftwareGl);
    this.buildAsteroidsInstanced(isSoftwareGl);
    this.buildDestructibles();
    this.buildRepairStations();
    this.buildProtectionZones();
    this.buildDefensiveTurrets();
    this.buildMovingHazards();
    this.buildCosmicBackdrop(isSoftwareGl);

    scene.add(this.arenaGroup);
  }

  private buildLighting() {
    const cfg = this.activeConfig;
    // Balanced cinematic orbital lighting so PBR armor bevels, normal maps & rims pop cleanly
    const ambient = new THREE.AmbientLight(0x1b2738, 1.05);
    const hemi = new THREE.HemisphereLight(new THREE.Color(cfg.accentSecondaryHex), 0x060912, 1.15);

    const key = new THREE.DirectionalLight(0xfff4e0, 3.1);
    key.position.set(820, 1450, 620);
    key.castShadow = false; // Crisp software/hardware parity without heavy shadow maps

    const fill = new THREE.DirectionalLight(new THREE.Color(cfg.accentSecondaryHex), 1.45);
    fill.position.set(-980, 520, 860);

    const rim = new THREE.DirectionalLight(new THREE.Color(cfg.accentPrimaryHex), 1.85);
    rim.position.set(120, 460, -1350);

    this.arenaGroup.add(ambient, hemi, key, fill, rim);
  }

  private buildPlatformDeck() {
    const cfg = this.activeConfig;
    const deckSet = proceduralPBR.getHangarDeckTextures(14, 14);
    const deckMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.deckColorHex).multiplyScalar(1.35),
      ...(deckSet.map ? { map: deckSet.map } : {}),
      ...(deckSet.normalMap ? { normalMap: deckSet.normalMap, normalScale: new THREE.Vector2(1.4, 1.4) } : {}),
      ...(deckSet.roughnessMap ? { roughnessMap: deckSet.roughnessMap } : {}),
      metalness: 0.78,
      roughness: 0.92,
      envMapIntensity: 1.3,
    });
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(this.platformRadius, this.platformRadius - 25, this.platformThickness, 64),
      deckMat
    );
    deck.position.y = -this.platformThickness / 2;
    this.arenaGroup.add(deck);

    // Outer armor rim with recessed glowing flight-deck ring
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: new THREE.Color(cfg.accentSecondaryHex),
      emissiveIntensity: 0.38,
      metalness: 0.9,
      roughness: 0.28,
      envMapIntensity: 1.5,
    });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(this.rimRadius - 12, 22, 12, 72), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -6;
    this.arenaGroup.add(rim);

    // Faction orientation strips (north/south) with polygonOffset to avoid Z-fighting
    const northStrip = new THREE.Mesh(
      new THREE.RingGeometry(420, 434, 64, 1, 0, Math.PI),
      new THREE.MeshBasicMaterial({
        color: cfg.accentPrimaryHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    northStrip.rotation.x = -Math.PI / 2;
    northStrip.rotation.z = Math.PI;
    northStrip.position.y = 1.6;

    const southStrip = new THREE.Mesh(
      new THREE.RingGeometry(420, 434, 64, 1, 0, Math.PI),
      new THREE.MeshBasicMaterial({
        color: cfg.accentSecondaryHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    southStrip.rotation.x = -Math.PI / 2;
    southStrip.position.y = 1.6;

    const outerTacticalRing = new THREE.Mesh(
      new THREE.RingGeometry(940, 948, 72),
      new THREE.MeshBasicMaterial({
        color: cfg.accentSecondaryHex,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    outerTacticalRing.rotation.x = -Math.PI / 2;
    outerTacticalRing.position.y = 1.5;

    const centerRing = new THREE.Mesh(
      new THREE.RingGeometry(180, 192, 64),
      new THREE.MeshBasicMaterial({
        color: cfg.accentSecondaryHex,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.y = 1.7;
    this.arenaGroup.add(northStrip, southStrip, outerTacticalRing, centerRing);
  }

  private buildBoundary() {
    this.boundaryMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(this.activeConfig.accentSecondaryHex),
      wireframe: true,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
    });
    this.boundaryMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(this.currentRadius, this.currentRadius, 520, 40, 4, true),
      this.boundaryMaterial
    );
    this.boundaryMesh.position.y = 180;
    this.arenaGroup.add(this.boundaryMesh);
  }

  private buildArenaArchitecture(isSoftwareGl: boolean) {
    const cfg = this.activeConfig;
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.8,
      roughness: 0.36,
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.accentPrimaryHex),
      emissive: new THREE.Color(cfg.accentPrimaryHex),
      emissiveIntensity: 1.5,
    });

    if (cfg.environmentType === 'COLOSSUS' || cfg.environmentType === 'VOID') {
      // Monumental overhead warp/colossus arches
      for (let i = 0; i < 3; i++) {
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(this.platformRadius * 0.92, 20, 8, isSoftwareGl ? 32 : 48, Math.PI),
          i === 1 ? glowMat : metalMat
        );
        arch.rotation.y = (i * Math.PI) / 3;
        arch.position.y = 40;
        this.arenaGroup.add(arch);
        if (cfg.environmentType === 'VOID') this.rotatingParts.push(arch);
      }
    } else if (cfg.environmentType === 'FOUNDRY') {
      // Industrial gantry cranes & furnace pillars around outer ring
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = this.platformRadius + 160;
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(85, 580, 85), metalMat);
        pillar.position.set(Math.cos(a) * r, 220, Math.sin(a) * r);
        const vent = new THREE.Mesh(new THREE.BoxGeometry(92, 42, 92), glowMat);
        vent.position.set(Math.cos(a) * r, 460, Math.sin(a) * r);
        this.arenaGroup.add(pillar, vent);
      }
    } else {
      // Orbital bastion spires
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const r = this.platformRadius + 240;
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(35, 95, 760, 8), metalMat);
        spire.position.set(Math.cos(a) * r, 240, Math.sin(a) * r);
        const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(34, 0), glowMat);
        beacon.position.set(Math.cos(a) * r, 645, Math.sin(a) * r);
        this.arenaGroup.add(spire, beacon);
        this.rotatingParts.push(beacon);
      }
    }
  }

  private buildAsteroidsInstanced(isSoftwareGl: boolean) {
    const count = isSoftwareGl
      ? Math.max(18, Math.floor(this.activeConfig.asteroidCount * 0.65))
      : this.activeConfig.asteroidCount;
    const geom = new THREE.DodecahedronGeometry(1, isSoftwareGl ? 1 : 2);
    // Subtle deterministic vertex cragginess for natural silhouette (same look across GPUs)
    const posAttr = geom.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      const disp = 0.84 + 0.30 * Math.abs(Math.sin(x * 3.1 + y * 2.3) * Math.cos(z * 2.7));
      posAttr.setXYZ(i, x * disp, y * disp, z * disp);
    }
    geom.computeVertexNormals();

    const rockSet = proceduralPBR.getAsteroidRockTextures();
    const mat = new THREE.MeshStandardMaterial({
      color: this.activeConfig.environmentType === 'ASTEROID' ? 0xb8a89a : 0x9aa9bd,
      ...(rockSet.map ? { map: rockSet.map } : {}),
      ...(rockSet.normalMap ? { normalMap: rockSet.normalMap, normalScale: new THREE.Vector2(1.8, 1.8) } : {}),
      ...(rockSet.roughnessMap ? { roughnessMap: rockSet.roughnessMap } : {}),
      metalness: 0.22,
      roughness: 0.96,
      envMapIntensity: 0.85,
    });
    const inst = new THREE.InstancedMesh(geom, mat, count);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = 540 + Math.random() * (this.platformRadius - 80);
      const y = 30 + Math.random() * 290;
      const sx = 14 + Math.random() * 34;
      const sy = 12 + Math.random() * 28;
      const sz = 14 + Math.random() * 32;
      dummy.position.set(Math.cos(a) * dist, y, Math.sin(a) * dist);
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      const shade = 0.62 + Math.random() * 0.48;
      const warm = (Math.random() - 0.5) * 0.08;
      tint.setRGB(shade + warm, shade, shade - warm * 0.6);
      inst.setColorAt(i, tint);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    this.instancedAsteroids = inst;
    this.arenaGroup.add(inst);
  }

  private buildDestructibles() {
    const count = this.activeConfig.destructibleCount;
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.78,
      roughness: 0.34,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xf97316,
      emissiveIntensity: 1.5,
    });

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.35;
      const r = 380 + (i % 2) * 310;
      const group = new THREE.Group();
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(18, 24, 95, 6), bodyMat);
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(22, 0), coreMat);
      node.position.y = 58;
      group.add(tower, node);
      const pos = new THREE.Vector3(Math.cos(a) * r, 48, Math.sin(a) * r);
      group.position.copy(pos);
      this.arenaGroup.add(group);
      this.obstacles.push({
        id: `destructible_${i}`,
        position: pos,
        radius: 30,
        height: 110,
        mesh: group,
        kind: 'DESTRUCTIBLE',
        hp: 120,
        maxHp: 120,
        destroyed: false,
      });
    }
  }

  private buildRepairStations() {
    const count = this.activeConfig.repairStationCount;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.PI / 2;
      const r = 640;
      const group = new THREE.Group();
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(64, 74, 16, 12),
        new THREE.MeshStandardMaterial({ color: 0x064e3b, metalness: 0.7, roughness: 0.3 })
      );
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(68, 4, 8, 32),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.85 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 22;
      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(58, 58, 120, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
      );
      beacon.position.y = 60;
      group.add(base, ring, beacon);
      const pos = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
      group.position.copy(pos);
      this.arenaGroup.add(group);
      this.repairStations.push({ id: `repair_${i}`, position: pos, radius: 95, mesh: group, ringMesh: ring });
    }
  }

  private buildProtectionZones() {
    const count = this.activeConfig.protectionZoneCount;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.1;
      const r = 480;
      const domeMat = createFresnelShieldMaterial(0x38bdf8);
      domeMat.uniforms.uOpacity.value = 0.62;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(95, 24, 16), domeMat);
      const pos = new THREE.Vector3(Math.cos(a) * r, 35, Math.sin(a) * r);
      dome.position.copy(pos);
      dome.visible = false;
      this.arenaGroup.add(dome);
      this.shieldZoneMats.push(domeMat);
      this.protectionZones.push({
        id: `shield_zone_${i}`,
        position: pos,
        radius: 95,
        active: false,
        mesh: dome,
      });
    }
  }

  private buildDefensiveTurrets() {
    const count = this.activeConfig.turretCount;
    const mat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.25 });
    const tipMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 1.6,
    });
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = 980;
      const group = new THREE.Group();
      const mount = new THREE.Mesh(new THREE.CylinderGeometry(20, 28, 60, 8), mat);
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(14, 14, 52), tipMat);
      barrel.position.set(0, 32, -16);
      group.add(mount, barrel);
      const pos = new THREE.Vector3(Math.cos(a) * r, 30, Math.sin(a) * r);
      group.position.copy(pos);
      this.arenaGroup.add(group);
      this.obstacles.push({
        id: `turret_${i}`,
        position: pos,
        radius: 32,
        height: 75,
        mesh: group,
        kind: 'TURRET',
        turretCooldown: 2 + i,
        hp: 180,
        maxHp: 180,
        destroyed: false,
      });
    }
  }

  private buildMovingHazards() {
    const count = this.activeConfig.movingHazardCount;
    const mat = new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      emissive: 0xf97316,
      emissiveIntensity: 0.9,
      metalness: 0.5,
      roughness: 0.4,
    });
    for (let i = 0; i < count; i++) {
      const orbitRadius = 320 + i * 190;
      const orbitAngle = (i / Math.max(1, count)) * Math.PI * 2;
      const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(26, 0), mat);
      const pos = new THREE.Vector3(
        Math.cos(orbitAngle) * orbitRadius,
        85 + (i % 2) * 55,
        Math.sin(orbitAngle) * orbitRadius
      );
      mesh.position.copy(pos);
      this.arenaGroup.add(mesh);
      this.obstacles.push({
        id: `hazard_${i}`,
        position: pos,
        radius: 28,
        height: 56,
        mesh,
        kind: 'MOVING',
        orbitAngle,
        orbitRadius,
        orbitSpeed: 0.22 + (i % 2) * 0.12,
      });
    }
  }

  private buildCosmicBackdrop(isSoftwareGl: boolean) {
    const cfg = this.activeConfig;

    // 1. Deep-space procedural GLSL nebula sky dome
    this.nebulaMat = createNebulaSkyDomeMaterial(cfg.accentPrimaryHex, cfg.accentSecondaryHex, cfg.accentSecondaryHex);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3750, 28, 18), this.nebulaMat);
    dome.renderOrder = -10;
    this.arenaGroup.add(dome);

    // 2. Soft-glow optical starfield with subtle astrophysical blue/white/gold temperature tints
    const starCount = isSoftwareGl ? 900 : 2200;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 2400 + Math.random() * 1200;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const t = Math.random();
      if (t < 0.25) {
        colors[i * 3] = 0.68; colors[i * 3 + 1] = 0.86; colors[i * 3 + 2] = 1.0;
      } else if (t < 0.4) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.9; colors[i * 3 + 2] = 0.72;
      } else {
        const b = 0.75 + Math.random() * 0.25;
        colors[i * 3] = b; colors[i * 3 + 1] = b; colors[i * 3 + 2] = Math.min(1, b * 1.06);
      }
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const glowSprite = proceduralPBR.getSoftGlowSprite();
    const stars = new THREE.Points(
      geom,
      new THREE.PointsMaterial({
        size: 16,
        map: glowSprite,
        vertexColors: true,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      })
    );
    this.arenaGroup.add(stars);

    // 3. Distant hero exoplanet with full PBR surface, clouds, Cassini rings & Rayleigh atmosphere halo
    const planetTex = proceduralPBR.getPlanetTextures();
    const planetPos = new THREE.Vector3(-1450, 320, -2450);
    const planetRadius = 760;

    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(planetRadius, isSoftwareGl ? 32 : 48, isSoftwareGl ? 24 : 32),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        ...(planetTex.surface.map ? { map: planetTex.surface.map } : {}),
        ...(planetTex.surface.normalMap ? { normalMap: planetTex.surface.normalMap, normalScale: new THREE.Vector2(1.2, 1.2) } : {}),
        ...(planetTex.surface.roughnessMap ? { roughnessMap: planetTex.surface.roughnessMap } : {}),
        ...(planetTex.surface.emissiveMap ? { emissiveMap: planetTex.surface.emissiveMap, emissive: new THREE.Color(0x38bdf8), emissiveIntensity: 0.45 } : {}),
        roughness: 0.9,
        metalness: 0.05,
      })
    );
    planet.position.copy(planetPos);
    this.planetMesh = planet;
    this.arenaGroup.add(planet);

    // Rotating translucent cloud layer
    const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(planetRadius * 1.018, isSoftwareGl ? 28 : 40, isSoftwareGl ? 20 : 28),
      new THREE.MeshStandardMaterial({
        map: planetTex.cloudMap,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        roughness: 0.95,
      })
    );
    clouds.position.copy(planetPos);
    this.planetCloudMesh = clouds;
    this.arenaGroup.add(clouds);

    // Rayleigh atmospheric limb glow halo
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(planetRadius * 1.09, isSoftwareGl ? 28 : 40, isSoftwareGl ? 20 : 28),
      createPlanetAtmosphereMaterial(cfg.accentSecondaryHex)
    );
    atmo.position.copy(planetPos);
    this.arenaGroup.add(atmo);

    // Iconic Cassini-division planetary ring (radial UV fix)
    const ringGeom = new THREE.RingGeometry(planetRadius * 1.26, planetRadius * 2.08, isSoftwareGl ? 48 : 80);
    const rPos = ringGeom.attributes.position;
    const rUv = ringGeom.attributes.uv;
    for (let i = 0; i < rPos.count; i++) {
      const rx = rPos.getX(i);
      const ry = rPos.getY(i);
      const rad = Math.hypot(rx, ry);
      const u = (rad - planetRadius * 1.26) / (planetRadius * 0.82);
      rUv.setXY(i, Math.max(0, Math.min(1, u)), 0.5);
    }
    const ring = new THREE.Mesh(
      ringGeom,
      new THREE.MeshBasicMaterial({
        map: planetTex.ringMap,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.position.copy(planetPos);
    ring.rotation.x = Math.PI * 0.42;
    ring.rotation.y = 0.28;
    this.arenaGroup.add(ring);
  }

  public update(dt: number, shrinkingEnabled = false, elapsedTime = 0): { triggeredEvent: JuggernautArenaEventDef | null } {
    let triggeredEvent: JuggernautArenaEventDef | null = null;

    if (shrinkingEnabled && this.currentRadius > this.minRadius) {
      this.currentRadius = Math.max(this.minRadius, this.currentRadius - dt * 2.2);
      if (this.boundaryMesh) {
        const s = this.currentRadius / this.baseRadius;
        this.boundaryMesh.scale.set(s, 1, s);
      }
    }

    for (const part of this.rotatingParts) {
      part.rotation.y += dt * 0.28;
    }

    if (this.planetMesh) this.planetMesh.rotation.y += dt * 0.004;
    if (this.planetCloudMesh) this.planetCloudMesh.rotation.y += dt * 0.009;
    if (this.nebulaMat) this.nebulaMat.uniforms.uTime.value = elapsedTime;
    for (const sm of this.shieldZoneMats) {
      sm.uniforms.uTime.value = elapsedTime;
    }

    for (const st of this.repairStations) {
      st.ringMesh.rotation.z += dt * 1.1;
      st.ringMesh.position.y = 20 + Math.sin(elapsedTime * 2.5) * 6;
    }

    // Moving orbital hazards
    for (const obs of this.obstacles) {
      if (obs.kind === 'MOVING' && obs.orbitRadius && obs.orbitSpeed !== undefined) {
        obs.orbitAngle = (obs.orbitAngle ?? 0) + obs.orbitSpeed * dt;
        obs.position.x = Math.cos(obs.orbitAngle) * obs.orbitRadius;
        obs.position.z = Math.sin(obs.orbitAngle) * obs.orbitRadius;
        obs.mesh.position.copy(obs.position);
        obs.mesh.rotation.y += dt * 1.3;
        obs.mesh.rotation.x += dt * 0.7;
      }
    }

    // Dynamic arena events cycle
    this.eventClock += dt;
    if (this.activeEvent) {
      this.activeEvent.remainingSec = Math.max(0, this.activeEvent.remainingSec - dt);
      if (this.activeEvent.remainingSec <= 0) {
        if (this.activeEvent.def.id === 'SHIELD_DOMES') {
          for (const z of this.protectionZones) {
            z.active = false;
            z.mesh.visible = false;
          }
        }
        this.activeEvent = null;
      }
    } else if (this.activeConfig.dynamicEvents.length > 0) {
      const next = this.activeConfig.dynamicEvents[this.nextEventIndex % this.activeConfig.dynamicEvents.length];
      if (this.eventClock >= next.intervalSec) {
        this.eventClock = 0;
        this.nextEventIndex += 1;
        this.activeEvent = { def: next, remainingSec: next.durationSec };
        triggeredEvent = next;
        if (next.id === 'SHIELD_DOMES') {
          for (const z of this.protectionZones) {
            z.active = true;
            z.mesh.visible = true;
          }
        }
      }
    }

    return { triggeredEvent };
  }

  public isInsideRepairStation(pos: THREE.Vector3): boolean {
    for (const st of this.repairStations) {
      const dx = pos.x - st.position.x;
      const dz = pos.z - st.position.z;
      if (dx * dx + dz * dz <= st.radius * st.radius && Math.abs(pos.y - st.position.y) < 120) {
        return true;
      }
    }
    return false;
  }

  public findNearestRepairStation(pos: THREE.Vector3): { position: THREE.Vector3; distance: number } | null {
    let best: { position: THREE.Vector3; distance: number } | null = null;
    for (const st of this.repairStations) {
      const d = pos.distanceTo(st.position);
      if (!best || d < best.distance) best = { position: st.position, distance: d };
    }
    return best;
  }

  public isInsideProtectionZone(pos: THREE.Vector3): boolean {
    for (const z of this.protectionZones) {
      if (!z.active) continue;
      if (pos.distanceTo(z.position) <= z.radius) return true;
    }
    return false;
  }

  public damageObstacleAt(pos: THREE.Vector3, radius: number, damage: number): ArenaObstacle | null {
    for (const obs of this.obstacles) {
      if (obs.destroyed || (obs.kind !== 'DESTRUCTIBLE' && obs.kind !== 'TURRET')) continue;
      const dx = pos.x - obs.position.x;
      const dy = pos.y - obs.position.y;
      const dz = pos.z - obs.position.z;
      const r = obs.radius + radius;
      if (dx * dx + dy * dy + dz * dz <= r * r) {
        obs.hp = Math.max(0, (obs.hp ?? 100) - damage);
        if (obs.hp <= 0) {
          obs.destroyed = true;
          obs.mesh.visible = false;
        }
        return obs;
      }
    }
    return null;
  }

  public checkPlatformCollision(pos: THREE.Vector3, shipRadius = 8): PlatformCollisionResult {
    const distFromCenter = Math.hypot(pos.x, pos.z);
    const onPlatform = distFromCenter <= this.platformRadius;
    const distanceToEdge = this.platformRadius - distFromCenter;
    const altitudeAboveDeck = pos.y - this.deckElevation;
    const isSurfaceContact = onPlatform && altitudeAboveDeck <= shipRadius + 2;
    const isNearEdge = onPlatform && distanceToEdge < 140;
    const isFallingOff = !onPlatform && pos.y < -20;

    return {
      onPlatform,
      isSurfaceContact,
      isNearEdge,
      isFallingOff,
      distanceToEdge,
      altitudeAboveDeck,
    };
  }

  public checkObstacleCollision(
    pos: THREE.Vector3,
    shipRadius: number
  ): { collided: boolean; pushVector: THREE.Vector3 } {
    for (const obs of this.obstacles) {
      if (obs.destroyed) continue;
      const dx = pos.x - obs.position.x;
      const dy = pos.y - obs.position.y;
      const dz = pos.z - obs.position.z;
      const minDist = obs.radius + shipRadius;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq < minDist * minDist && dSq > 0.001) {
        const d = Math.sqrt(dSq);
        const push = (minDist - d) + 2;
        return {
          collided: true,
          pushVector: new THREE.Vector3((dx / d) * push, (dy / d) * push, (dz / d) * push),
        };
      }
    }
    return { collided: false, pushVector: new THREE.Vector3() };
  }

  public isOutOfBounds(pos: THREE.Vector3): boolean {
    return (
      Math.hypot(pos.x, pos.z) > this.currentRadius ||
      pos.y < this.minFallLimit ||
      pos.y > this.maxVerticalLimit
    );
  }

  public dispose() {
    if (this.instancedAsteroids) {
      this.instancedAsteroids.dispose();
    }
    disposeJuggernautObject(this.arenaGroup);
    if (this.arenaGroup.parent) {
      this.arenaGroup.parent.remove(this.arenaGroup);
    }
    this.arenaGroup.clear();
    this.obstacles = [];
    this.repairStations = [];
    this.protectionZones = [];
    this.rotatingParts = [];
    this.shieldZoneMats = [];
    this.nebulaMat = null;
    this.planetMesh = null;
    this.planetCloudMesh = null;
    this.instancedAsteroids = null;
  }
}

export const juggernautArena = new JuggernautArena();
