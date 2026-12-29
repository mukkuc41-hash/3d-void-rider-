/**
 * VOID-RIDER 3D — COMPOSITE PROCEDURAL SPACESHIP FACTORY (ALL 10 CLASSES)
 *
 * Strictly spaceships ONLY (zero humanoid robots, mechs, or ground vehicles).
 * Nose faces -Z, main thrusters face +Z.
 * Built with 6-14 composite parts per class (hulls, wings/sponsons, cockpits, nacelles,
 * turrets, reactor cores/rings, engine flares, shield shells, orbiting defense drones).
 * Includes real animated transformation pivots & zero-stat cosmetic theming.
 */
import * as THREE from 'three';
import {
  COSMETIC_MAP,
  ShipCosmeticPreset,
  SpaceshipClassDefinition,
  TransformationStageConfig,
} from './juggernautClasses';
import { ShipTransformRig } from './juggernautTypes';
import {
  createEnginePlumeMaterial,
  createFresnelShieldMaterial,
  getJuggernautHullPBR,
  isSharedResource,
} from './juggernautVisuals';

export interface BuiltJuggernautShip {
  group: THREE.Group;
  rig: ShipTransformRig;
}

function makeFinishProps(finish: ShipCosmeticPreset['finish']): {
  metalness: number;
  roughness: number;
  clearcoat: number;
} {
  switch (finish) {
    case 'MATTE_STEALTH':
      return { metalness: 0.45, roughness: 0.92, clearcoat: 0.08 };
    case 'PEARL_GLOSS':
      return { metalness: 0.72, roughness: 0.42, clearcoat: 0.85 };
    case 'BRUSHED_TITANIUM':
      return { metalness: 0.98, roughness: 0.68, clearcoat: 0.3 };
    default:
      return { metalness: 0.88, roughness: 0.62, clearcoat: 0.4 };
  }
}

export function buildJuggernautSpaceship(
  classDef: SpaceshipClassDefinition,
  cosmeticId?: string,
  factionAccentHex?: string,
  isSoftwareGl = false
): BuiltJuggernautShip {
  const cosmetic =
    (cosmeticId && COSMETIC_MAP[cosmeticId]) ||
    COSMETIC_MAP[classDef.defaultCosmeticId] ||
    COSMETIC_MAP.cosmetic_cobalt_vanguard;

  const { metalness, roughness, clearcoat } = makeFinishProps(cosmetic.finish);
  const hullPBR = getJuggernautHullPBR();
  const group = new THREE.Group();
  group.name = `jugg_ship_${classDef.id}`;

  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(cosmetic.primaryColor),
    map: hullPBR.map,
    normalMap: hullPBR.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: hullPBR.roughnessMap,
    metalnessMap: hullPBR.metalnessMap,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: hullPBR.emissiveMap,
    emissiveIntensity: 0.85,
    metalness,
    roughness,
    clearcoat,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.35,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cosmetic.secondaryColor),
    map: hullPBR.map,
    normalMap: hullPBR.normalMap,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughnessMap: hullPBR.roughnessMap,
    metalnessMap: hullPBR.metalnessMap,
    metalness: Math.min(1.0, metalness + 0.08),
    roughness: Math.min(1.0, roughness + 0.14),
    envMapIntensity: 1.25,
  });
  const accentColor = new THREE.Color(factionAccentHex || cosmetic.accentColor);
  const reactorColor = new THREE.Color(cosmetic.reactorGlowColor);

  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.85,
    metalness: 0.65,
    roughness: 0.22,
  });
  const nozzleMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.94,
    roughness: 0.28,
    envMapIntensity: 1.5,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x061428,
    emissive: accentColor,
    emissiveIntensity: 0.22,
    metalness: 0.12,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
    envMapIntensity: 2.0,
  });
  const reactorMat = new THREE.MeshStandardMaterial({
    color: reactorColor,
    emissive: reactorColor,
    emissiveIntensity: 2.1,
    metalness: 0.2,
    roughness: 0.12,
  });
  const outerPlumeMat = createEnginePlumeMaterial(cosmetic.engineTrailColor, 0xe0f2fe);
  const innerPlumeMat = createEnginePlumeMaterial(0x7dd3fc, 0xffffff);
  const navRedMat = new THREE.MeshBasicMaterial({ color: 0xff3b5c });
  const navCyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const rig: ShipTransformRig = {
    engineFlares: [],
    emissiveMaterials: [accentMat, reactorMat],
    plumeMaterials: [outerPlumeMat, innerPlumeMat],
    baseLeftWingRotZ: 0,
    baseRightWingRotZ: 0,
    basePodOffset: 2.4,
  };

  const addFlare = (x: number, y: number, z: number, r = 0.55, len = 2.6) => {
    const segs = isSoftwareGl ? 10 : 14;
    // Armored thruster nozzle collar + incandescent rim
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 1.18, r * 1.32, 0.72, segs, 1, false),
      nozzleMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(x, y, z - 0.15);
    group.add(collar);

    const coreDisk = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, segs), innerPlumeMat);
    coreDisk.position.set(x, y, z + 0.2);
    group.add(coreDisk);

    // Outer volumetric Mach-diamond ion exhaust plume
    const outerGeom = new THREE.ConeGeometry(r * 1.08, len * 1.45, segs, 1, true);
    outerGeom.rotateX(Math.PI / 2);
    const outerFlare = new THREE.Mesh(outerGeom, outerPlumeMat);
    outerFlare.position.set(x, y, z + len * 0.62);
    group.add(outerFlare);
    rig.engineFlares.push(outerFlare);

    // Inner white-hot high-velocity core plume
    const innerGeom = new THREE.ConeGeometry(r * 0.54, len * 0.92, segs, 1, true);
    innerGeom.rotateX(Math.PI / 2);
    const innerFlare = new THREE.Mesh(innerGeom, innerPlumeMat);
    innerFlare.position.set(x, y, z + len * 0.42);
    group.add(innerFlare);
    rig.engineFlares.push(innerFlare);
  };

  const addNavBeacons = (spanX: number, y: number, z: number) => {
    const beaconGeom = new THREE.SphereGeometry(0.16, 6, 6);
    const port = new THREE.Mesh(beaconGeom, navRedMat);
    port.position.set(-spanX, y, z);
    const stbd = new THREE.Mesh(beaconGeom, navCyanMat);
    stbd.position.set(spanX, y, z);
    group.add(port, stbd);
  };

  const addCockpit = (y: number, z: number, sx = 1.15, sy = 0.65, sz = 2.2) => {
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(1, isSoftwareGl ? 12 : 16, 10), glassMat);
    canopy.scale.set(sx, sy, sz);
    canopy.position.set(0, y, z);
    group.add(canopy);
  };

  const addReactorCore = (y: number, z: number, r = 0.72) => {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(r, 1), reactorMat);
    core.position.set(0, y, z);
    group.add(core);
    rig.reactorCore = core;
  };

  const leftWingPivot = new THREE.Group();
  const rightWingPivot = new THREE.Group();
  const podLeft = new THREE.Group();
  const podRight = new THREE.Group();
  group.add(leftWingPivot, rightWingPivot, podLeft, podRight);
  rig.leftWingPivot = leftWingPivot;
  rig.rightWingPivot = rightWingPivot;
  rig.podLeft = podLeft;
  rig.podRight = podRight;

  // ── Build distinct silhouette per class (strictly spaceships) ────────────
  switch (classDef.archetypeShape) {
    case 'DREADNOUGHT': {
      // Heavy Assault Battleship — wide armored prow + twin broadside nacelles
      const fuselage = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 9.6), primaryMat);
      const bow = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.0, 4), primaryMat);
      bow.rotation.x = -Math.PI / 2;
      bow.rotation.z = Math.PI / 4;
      bow.position.set(0, 0, -6.7);
      const spine = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 7.2), secondaryMat);
      spine.position.set(0, 1.0, 0.4);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 2.2), secondaryMat);
      bridge.position.set(0, 1.5, 1.8);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 8.8), accentMat);
      trim.position.set(0, 0.15, -0.3);
      group.add(fuselage, bow, spine, bridge, trim);
      addCockpit(1.65, 1.1, 0.85, 0.42, 1.2);
      addReactorCore(0.3, 4.6, 0.85);

      const lw = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 5.2), primaryMat);
      lw.position.set(-2.1, 0, 0.5);
      const lwCannon = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 4.6, 8), accentMat);
      lwCannon.rotation.x = Math.PI / 2;
      lwCannon.position.set(-3.4, 0.25, -1.8);
      leftWingPivot.position.set(-1.5, 0, 0.2);
      leftWingPivot.add(lw, lwCannon);

      const rw = lw.clone();
      rw.position.x = 2.1;
      const rwCannon = lwCannon.clone();
      rwCannon.position.x = 3.4;
      rightWingPivot.position.set(1.5, 0, 0.2);
      rightWingPivot.add(rw, rwCannon);

      const pl = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 5.8), secondaryMat);
      const pr = pl.clone();
      podLeft.position.set(-2.6, -0.1, 1.4);
      podRight.position.set(2.6, -0.1, 1.4);
      rig.basePodOffset = 2.6;
      podLeft.add(pl);
      podRight.add(pr);
      addFlare(-2.6, 0, 4.4, 0.62, 3.0);
      addFlare(2.6, 0, 4.4, 0.62, 3.0);
      addFlare(0, 0.2, 4.9, 0.78, 3.4);
      break;
    }

    case 'FORTRESS_HEX': {
      // Defensive Fortress Ship — wide hexagonal armored bastion with shield ring
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.4, 1.8, 6), primaryMat);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.5, 1.2, 6), secondaryMat);
      upper.position.y = 1.2;
      const bow = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 4.2), primaryMat);
      bow.position.set(0, -0.1, -3.5);
      const shieldRing = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.22, 8, 24), accentMat);
      shieldRing.rotation.x = Math.PI / 2;
      group.add(hull, upper, bow, shieldRing);
      rig.reactorRing = shieldRing;
      addCockpit(1.8, -0.6, 1.2, 0.55, 1.4);
      addReactorCore(1.2, 0.4, 1.0);

      const plateL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.0, 5.2), primaryMat);
      plateL.position.set(-0.7, 0, 0);
      const plateR = plateL.clone();
      plateR.position.x = 0.7;
      leftWingPivot.position.set(-3.8, 0, 0);
      rightWingPivot.position.set(3.8, 0, 0);
      leftWingPivot.add(plateL);
      rightWingPivot.add(plateR);
      podLeft.position.set(-2.4, 0.1, 3.2);
      podRight.position.set(2.4, 0.1, 3.2);
      rig.basePodOffset = 2.4;
      const emitterL = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), reactorMat);
      podLeft.add(emitterL);
      podRight.add(emitterL.clone());
      addFlare(-2.2, 0, 3.8, 0.65, 2.6);
      addFlare(2.2, 0, 3.8, 0.65, 2.6);
      addFlare(0, 0, 4.4, 0.8, 2.9);
      break;
    }

    case 'NEEDLE_INTERCEPTOR': {
      // High-Speed Interceptor — sleek dart fuselage & swept razor wings
      const body = new THREE.Mesh(new THREE.ConeGeometry(1.15, 9.2, 6), primaryMat);
      body.rotation.x = -Math.PI / 2;
      body.position.set(0, 0, -0.8);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 3.6), secondaryMat);
      tail.position.set(0, 0, 2.6);
      const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.6, 3.4), accentMat);
      dorsal.position.set(0, 0.9, 2.2);
      group.add(body, tail, dorsal);
      addCockpit(0.55, -0.8, 0.65, 0.36, 1.6);
      addReactorCore(0.1, 3.9, 0.45);

      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, -1.6);
      wingShape.lineTo(4.6, 1.8);
      wingShape.lineTo(4.2, 2.6);
      wingShape.lineTo(0, 1.2);
      wingShape.closePath();
      const wingGeom = new THREE.ExtrudeGeometry(wingShape, { depth: 0.18, bevelEnabled: false });
      wingGeom.rotateX(Math.PI / 2);
      const lw = new THREE.Mesh(wingGeom, primaryMat);
      const rw = lw.clone();
      rw.scale.x = -1;
      leftWingPivot.position.set(0.8, 0, 0.6);
      rightWingPivot.position.set(-0.8, 0, 0.6);
      leftWingPivot.add(rw);
      rightWingPivot.add(lw);
      addFlare(-0.65, 0, 4.3, 0.4, 3.2);
      addFlare(0.65, 0, 4.3, 0.4, 3.2);
      break;
    }

    case 'RAIL_DESTROYER': {
      // Long-Range Destroyer — twin elongated spinal rail barrels
      const core = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.1, 7.6), secondaryMat);
      core.position.set(0, 0, 1.2);
      const railL = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.6, 11.4), primaryMat);
      railL.position.set(-0.85, 0.1, -2.0);
      const railR = railL.clone();
      railR.position.x = 0.85;
      const coilL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 9.6), accentMat);
      coilL.position.set(-0.55, 0.1, -2.2);
      const coilR = coilL.clone();
      coilR.position.x = 0.55;
      group.add(core, railL, railR, coilL, coilR);
      addCockpit(0.75, 0.8, 0.8, 0.4, 1.5);
      addReactorCore(0.1, 4.5, 0.62);

      const stabL = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.28, 2.8), primaryMat);
      stabL.position.set(-1.8, 0, 0);
      const stabR = stabL.clone();
      stabR.position.x = 1.8;
      leftWingPivot.position.set(-1.1, 0, 2.2);
      rightWingPivot.position.set(1.1, 0, 2.2);
      leftWingPivot.add(stabL);
      rightWingPivot.add(stabR);
      podLeft.position.set(-1.8, 0.1, -1.5);
      podRight.position.set(1.8, 0.1, -1.5);
      rig.basePodOffset = 1.8;
      const railPod = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 5.2, 8), accentMat);
      railPod.rotation.x = Math.PI / 2;
      podLeft.add(railPod);
      podRight.add(railPod.clone());
      addFlare(-0.9, 0, 4.9, 0.46, 2.8);
      addFlare(0.9, 0, 4.9, 0.46, 2.8);
      break;
    }

    case 'COMMAND_CARRIER': {
      // Tactical Command Ship — broad twin-deck carrier + sensor halo
      const hull = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.2, 8.8), primaryMat);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, 6.2), secondaryMat);
      deck.position.set(0, 0.85, -0.5);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.3, 2.6), secondaryMat);
      tower.position.set(0, 1.65, 2.0);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.14, 8, 28), accentMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 0.3, -1.2);
      group.add(hull, deck, tower, halo);
      rig.reactorRing = halo;
      addCockpit(1.8, 0.8, 1.0, 0.42, 1.1);
      addReactorCore(0.1, 4.2, 0.72);

      const bayL = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.75, 5.4), primaryMat);
      bayL.position.set(-1.4, -0.1, 0);
      const bayR = bayL.clone();
      bayR.position.x = 1.4;
      leftWingPivot.position.set(-2.2, 0, 0.6);
      rightWingPivot.position.set(2.2, 0, 0.6);
      leftWingPivot.add(bayL);
      rightWingPivot.add(bayR);
      addFlare(-2.8, 0, 4.0, 0.5, 2.6);
      addFlare(2.8, 0, 4.0, 0.5, 2.6);
      addFlare(0, 0, 4.5, 0.65, 2.9);
      break;
    }

    case 'RING_CRUISER': {
      // Energy Cruiser — glowing vertical torus reactor encircling sleek hull
      const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.3, 9.8, 10), primaryMat);
      spine.rotation.x = Math.PI / 2;
      const prow = new THREE.Mesh(new THREE.ConeGeometry(1.05, 3.2, 8), accentMat);
      prow.rotation.x = -Math.PI / 2;
      prow.position.z = -6.0;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.34, 12, 32), secondaryMat);
      ring.position.set(0, 0, 0.5);
      const ringGlow = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.14, 8, 32), reactorMat);
      ringGlow.position.set(0, 0, 0.5);
      const ringGroup = new THREE.Group();
      ringGroup.add(ring, ringGlow);
      group.add(spine, prow, ringGroup);
      rig.reactorRing = ringGroup;
      addCockpit(0.75, -1.5, 0.72, 0.42, 1.35);
      addReactorCore(0, 4.5, 0.7);

      const pylonL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 2.8), primaryMat);
      pylonL.position.set(-1.3, 0, 0);
      const pylonR = pylonL.clone();
      pylonR.position.x = 1.3;
      leftWingPivot.position.set(-1.1, 0, 0.5);
      rightWingPivot.position.set(1.1, 0, 0.5);
      leftWingPivot.add(pylonL);
      rightWingPivot.add(pylonR);
      addFlare(0, 0, 5.1, 0.72, 3.3);
      break;
    }

    case 'STEALTH_DELTA': {
      // Stealth Predator — sharp angular stealth flying-wing
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, -5.8);
      wingShape.lineTo(5.8, 2.8);
      wingShape.lineTo(3.2, 3.8);
      wingShape.lineTo(0, 2.2);
      wingShape.lineTo(-3.2, 3.8);
      wingShape.lineTo(-5.8, 2.8);
      wingShape.closePath();
      const wingGeom = new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.65,
        bevelEnabled: true,
        bevelThickness: 0.16,
        bevelSize: 0.16,
        bevelSegments: 2,
      });
      wingGeom.rotateX(Math.PI / 2);
      wingGeom.translate(0, 0.32, 0);
      const hull = new THREE.Mesh(wingGeom, primaryMat);
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 5.6), secondaryMat);
      ridge.position.set(0, 0.5, -0.3);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 6.2), accentMat);
      strip.position.set(0, 0.84, -0.8);
      group.add(hull, ridge, strip);
      addCockpit(0.68, -1.6, 0.68, 0.35, 1.5);
      addReactorCore(0, 2.5, 0.45);

      const finL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 2.4), accentMat);
      finL.rotation.z = 0.55;
      finL.position.set(-2.0, 0.55, 2.2);
      const finR = finL.clone();
      finR.rotation.z = -0.55;
      finR.position.x = 2.0;
      leftWingPivot.add(finL);
      rightWingPivot.add(finR);
      addFlare(-1.3, 0, 3.4, 0.35, 2.2);
      addFlare(1.3, 0, 3.4, 0.35, 2.2);
      break;
    }

    case 'SIEGE_CATAMARAN': {
      // Siege Battleship — colossal twin-hull artillery catamaran
      const cross = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.2, 4.4), secondaryMat);
      cross.position.set(0, 0.1, 1.8);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 3.0), primaryMat);
      bridge.position.set(0, 1.2, 2.2);
      const mortar = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 4.8, 10), accentMat);
      mortar.rotation.x = Math.PI / 2;
      mortar.position.set(0, 0.8, -1.5);
      group.add(cross, bridge, mortar);
      addCockpit(1.65, 1.2, 0.95, 0.45, 1.2);
      addReactorCore(0.2, 4.0, 0.95);

      const hullL = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.7, 11.2), primaryMat);
      hullL.position.set(-0.9, 0, -0.8);
      const hullR = hullL.clone();
      hullR.position.x = 0.9;
      podLeft.position.set(-2.9, 0, 0);
      podRight.position.set(2.9, 0, 0);
      rig.basePodOffset = 2.9;
      podLeft.add(hullL);
      podRight.add(hullR);
      addFlare(-3.8, 0, 4.9, 0.72, 3.2);
      addFlare(3.8, 0, 4.9, 0.72, 3.2);
      addFlare(0, 0.1, 4.4, 0.85, 3.5);
      break;
    }

    case 'ADAPTIVE_TRIWING': {
      // Adaptive Combat Ship — sleek central core + three pivoting combat wings
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 8.2, 8), primaryMat);
      body.rotation.x = Math.PI / 2;
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.2, 8), secondaryMat);
      nose.rotation.x = -Math.PI / 2;
      nose.position.z = -5.5;
      group.add(body, nose);
      addCockpit(0.75, -1.0, 0.75, 0.42, 1.45);
      addReactorCore(0, 3.8, 0.6);

      const wingGeom = new THREE.BoxGeometry(4.4, 0.28, 2.2);
      const lw = new THREE.Mesh(wingGeom, primaryMat);
      lw.position.set(-2.2, 0, 0);
      const rw = lw.clone();
      rw.position.x = 2.2;
      leftWingPivot.position.set(-0.9, 0, 0.6);
      rightWingPivot.position.set(0.9, 0, 0.6);
      leftWingPivot.add(lw);
      rightWingPivot.add(rw);
      const topFinPivot = new THREE.Group();
      const topFin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.4, 2.2), accentMat);
      topFin.position.set(0, 1.7, 0);
      topFinPivot.position.set(0, 0.8, 1.0);
      topFinPivot.add(topFin);
      group.add(topFinPivot);
      rig.topFinPivot = topFinPivot;
      addFlare(-0.65, 0, 4.4, 0.45, 2.9);
      addFlare(0.65, 0, 4.4, 0.45, 2.9);
      break;
    }

    case 'PROTO_SINGULARITY':
    default: {
      // Experimental Prototype — twin gyroscopic containment rings + hovering gravimetric core
      const coreHull = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.1, 7.6), secondaryMat);
      const prow = new THREE.Mesh(new THREE.OctahedronGeometry(1.45, 0), primaryMat);
      prow.scale.set(1.0, 0.65, 2.4);
      prow.position.set(0, 0, -4.6);
      const ringGroup = new THREE.Group();
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.2, 10, 32), reactorMat);
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.14, 10, 32), accentMat);
      r2.rotation.x = Math.PI / 3;
      ringGroup.add(r1, r2);
      ringGroup.position.set(0, 0, 0.4);
      group.add(coreHull, prow, ringGroup);
      rig.reactorRing = ringGroup;
      addCockpit(0.75, -1.6, 0.72, 0.4, 1.3);
      addReactorCore(0, 0.4, 1.05);

      const bladeL = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 1.8), primaryMat);
      bladeL.position.set(-2.2, 0, 0);
      const bladeR = bladeL.clone();
      bladeR.position.x = 2.2;
      leftWingPivot.position.set(-1.3, 0, 0.5);
      rightWingPivot.position.set(1.3, 0, 0.5);
      leftWingPivot.add(bladeL);
      rightWingPivot.add(bladeR);
      podLeft.position.set(-2.4, 0.6, -1.2);
      podRight.position.set(2.4, 0.6, -1.2);
      rig.basePodOffset = 2.4;
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), reactorMat);
      podLeft.add(orb);
      podRight.add(orb.clone());
      addFlare(-0.9, 0, 4.1, 0.48, 3.0);
      addFlare(0.9, 0, 4.1, 0.48, 3.0);
      addFlare(0, 0, 4.2, 0.68, 3.4);
      break;
    }
  }

  // Port/starboard aerospace wingtip navigation beacons (dramatically enhances scale & orientation readability)
  addNavBeacons(4.2, 0.25, 1.2);

  // Sleek Fresnel Hex Energy Shield shell (replaces wireframe sphere)
  const shieldGeom = new THREE.SphereGeometry(5.6, isSoftwareGl ? 18 : 26, isSoftwareGl ? 12 : 18);
  const shieldMat = createFresnelShieldMaterial(accentColor.getHex());
  const shieldShell = new THREE.Mesh(shieldGeom, shieldMat);
  group.add(shieldShell);
  rig.shieldShell = shieldShell;
  rig.shieldMaterial = shieldMat;

  // Orbiting defensive drones group (toggled visible when active)
  const droneGroup = new THREE.Group();
  droneGroup.visible = false;
  for (let i = 0; i < 3; i++) {
    const drone = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 1.8 })
    );
    const a = (i / 3) * Math.PI * 2;
    drone.position.set(Math.cos(a) * 5.2, 1.4, Math.sin(a) * 5.2);
    droneGroup.add(drone);
  }
  group.add(droneGroup);
  rig.droneGroup = droneGroup;

  group.scale.setScalar(classDef.coreStats.scale);
  return { group, rig };
}

/**
 * Smoothly animate ship wings, pods, reactor core, volumetric engine plumes,
 * Fresnel energy shields, and emissives using frame-rate independent exponential damping.
 */
export function updateShipTransformationVisuals(
  rig: ShipTransformRig | undefined,
  stageCfg: TransformationStageConfig,
  dt: number,
  elapsedSec: number,
  options?: {
    isBoosting?: boolean;
    dronesActive?: boolean;
    shieldFlashOpacity?: number;
    cloakActive?: boolean;
    hitFlash?: boolean;
  }
) {
  if (!rig) return;
  const safeDt = Math.max(0, Math.min(0.1, dt));
  const lerp = 1 - Math.exp(-5.8 * safeDt);
  const fastLerp = 1 - Math.exp(-10.5 * safeDt);
  const targetSpreadRad = (stageCfg.visualConfig.wingSpreadDeg * Math.PI) / 180;

  if (rig.leftWingPivot) {
    rig.leftWingPivot.rotation.z = THREE.MathUtils.lerp(
      rig.leftWingPivot.rotation.z,
      rig.baseLeftWingRotZ + targetSpreadRad,
      lerp
    );
  }
  if (rig.rightWingPivot) {
    rig.rightWingPivot.rotation.z = THREE.MathUtils.lerp(
      rig.rightWingPivot.rotation.z,
      rig.baseRightWingRotZ - targetSpreadRad,
      lerp
    );
  }
  if (rig.podLeft && rig.podRight) {
    const targetOffset = rig.basePodOffset + stageCfg.visualConfig.podOffset;
    rig.podLeft.position.x = THREE.MathUtils.lerp(rig.podLeft.position.x, -targetOffset, lerp);
    rig.podRight.position.x = THREE.MathUtils.lerp(rig.podRight.position.x, targetOffset, lerp);
  }
  if (rig.reactorCore) {
    const s = stageCfg.visualConfig.reactorScale * (0.95 + Math.sin(elapsedSec * 5) * 0.06);
    rig.reactorCore.scale.setScalar(THREE.MathUtils.lerp(rig.reactorCore.scale.x, s, lerp));
    rig.reactorCore.rotation.y += safeDt * (1.2 + stageCfg.stage * 1.4);
  }
  if (rig.reactorRing) {
    rig.reactorRing.rotation.z += safeDt * (0.6 + stageCfg.stage * 1.2);
  }
  const isBoosting = Boolean(options?.isBoosting);
  const boostScale = isBoosting ? 1.58 : 1.0;
  const flareScale = stageCfg.visualConfig.engineFlareScale * boostScale * (0.92 + Math.sin(elapsedSec * 22) * 0.09);
  for (const f of rig.engineFlares) {
    f.scale.set(
      THREE.MathUtils.lerp(f.scale.x, isBoosting ? 1.12 : 1.0, fastLerp),
      THREE.MathUtils.lerp(f.scale.y, isBoosting ? 1.12 : 1.0, fastLerp),
      THREE.MathUtils.lerp(f.scale.z, flareScale, fastLerp)
    );
  }

  if (rig.plumeMaterials) {
    const targetBoost = isBoosting ? 1.0 : 0.0;
    for (const pm of rig.plumeMaterials) {
      pm.uniforms.uTime.value = elapsedSec;
      pm.uniforms.uBoost.value = THREE.MathUtils.lerp(pm.uniforms.uBoost.value, targetBoost, fastLerp);
    }
  }

  for (const mat of rig.emissiveMaterials) {
    if (options?.hitFlash) {
      mat.emissiveIntensity = 4.0;
    } else {
      mat.emissiveIntensity = THREE.MathUtils.lerp(
        mat.emissiveIntensity,
        1.15 * stageCfg.visualConfig.glowIntensity,
        1 - Math.exp(-6.5 * safeDt)
      );
    }
  }

  if (rig.shieldMaterial) {
    const targetOp = options?.shieldFlashOpacity ?? 0;
    rig.shieldMaterial.uniforms.uTime.value = elapsedSec;
    rig.shieldMaterial.uniforms.uOpacity.value = THREE.MathUtils.lerp(
      rig.shieldMaterial.uniforms.uOpacity.value,
      targetOp,
      1 - Math.exp(-9.0 * safeDt)
    );
    rig.shieldMaterial.uniforms.uHitPulse.value = THREE.MathUtils.lerp(
      rig.shieldMaterial.uniforms.uHitPulse.value,
      options?.hitFlash ? 1.0 : 0.0,
      1 - Math.exp(-12.0 * safeDt)
    );
  } else if (rig.shieldShell) {
    const sm = rig.shieldShell.material as THREE.MeshBasicMaterial;
    const targetOp = options?.shieldFlashOpacity ?? 0;
    sm.opacity = THREE.MathUtils.lerp(sm.opacity, targetOp, 1 - Math.exp(-8.0 * safeDt));
  }

  if (rig.droneGroup) {
    rig.droneGroup.visible = Boolean(options?.dronesActive);
    if (rig.droneGroup.visible) {
      rig.droneGroup.rotation.y += safeDt * 1.8;
    }
  }
}

export function disposeJuggernautObject(root: THREE.Object3D | undefined) {
  if (!root) return;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !isSharedResource(mesh.geometry)) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => {
          if (!isSharedResource(m)) m.dispose();
        });
      } else if (!isSharedResource(mesh.material)) {
        mesh.material.dispose();
      }
    }
  });
}
