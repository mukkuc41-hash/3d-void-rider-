/**
 * VOID-RIDER 3D — INTERACTIVE 3D SPACESHIP HANGAR PREVIEW
 *
 * Real Three.js PBR preview using RoomEnvironment + PMREMGenerator, software-WebGL detection,
 * pointer orbit drag, live transformation stage animation, cosmetic theming, and full disposal.
 */
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getShipClassDef, SpaceshipClassId } from '../../game/juggernaut/juggernautClasses';
import {
  buildJuggernautSpaceship,
  disposeJuggernautObject,
  updateShipTransformationVisuals,
} from '../../game/juggernaut/juggernautShipFactory';
import { detectSoftwareWebGL } from '../../game/rendering/RenderPipelineManager';

interface JuggernautHangarPreviewProps {
  classId: SpaceshipClassId;
  cosmeticId?: string;
  stageIndex: number;
  heightClass?: string;
}

export const JuggernautHangarPreview: React.FC<JuggernautHangarPreviewProps> = ({
  classId,
  cosmeticId,
  stageIndex,
  heightClass = 'h-64 sm:h-72',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageIndexRef = useRef(stageIndex);
  stageIndexRef.current = stageIndex;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const isSw = detectSoftwareWebGL();
    const width = el.clientWidth || 480;
    const height = el.clientHeight || 280;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSw,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#060d1c');

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 200);
    camera.position.set(16, 8, 22);

    const key = new THREE.DirectionalLight(0xfff4e0, 2.2);
    key.position.set(18, 24, 16);
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rim.position.set(-18, 8, -14);
    const hemi = new THREE.HemisphereLight(0x60a5fa, 0x0b1120, 0.9);
    scene.add(key, rim, hemi);

    // Hangar turntable deck
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(12, 13.5, 0.8, 36),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.78, roughness: 0.36 })
    );
    pad.position.y = -4.2;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(11.6, 0.12, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -3.7;
    scene.add(pad, ring);

    const classDef = getShipClassDef(classId);
    const built = buildJuggernautSpaceship(classDef, cosmeticId, undefined, isSw);
    const normScale = 1.15 / Math.max(0.85, classDef.coreStats.scale * 0.82);
    built.group.scale.setScalar(classDef.coreStats.scale * normScale);
    scene.add(built.group);

    let yaw = 0.65;
    let pitch = 0.25;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      yaw -= (e.clientX - lastX) * 0.009;
      pitch = Math.max(-0.2, Math.min(1.0, pitch + (e.clientY - lastY) * 0.006));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = () => {
      dragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      const w = el.clientWidth || 480;
      const h = el.clientHeight || 280;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      elapsed += dt;
      if (!dragging) yaw += dt * 0.32;

      const stageCfg =
        classDef.transformationStages[Math.min(stageIndexRef.current, classDef.transformationStages.length - 1)] ||
        classDef.transformationStages[0];
      updateShipTransformationVisuals(built.rig, stageCfg, dt, elapsed, { isBoosting: stageIndexRef.current > 0 });

      const dist = 23;
      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * dist,
        Math.sin(pitch) * dist + 2.5,
        Math.cos(yaw) * Math.cos(pitch) * dist
      );
      camera.lookAt(0, 0.2, 0);
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      disposeJuggernautObject(scene);
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, [classId, cosmeticId]);

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl border border-sky-400/25 bg-[#060d1c] ${heightClass}`}>
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute bottom-2 right-3 text-[10px] font-medium uppercase tracking-widest text-sky-300/60">
        Drag to Rotate · 3D Hangar
      </div>
    </div>
  );
};
