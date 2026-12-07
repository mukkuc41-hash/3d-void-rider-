import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCw, Pause, Play, Rocket } from 'lucide-react';
import { createProceduralShipMesh } from '../../game/shipMeshGenerator';
import { getShipDefinition, RARITY_CONFIG } from '../../game/shipCatalog';
import { garagePersistence } from '../../game/garagePersistence';

interface ShipShowcase3DProps {
  shipId: string;
  primaryColor?: string;
  secondaryColor?: string;
  className?: string;
}

export const ShipShowcase3D: React.FC<ShipShowcase3DProps> = ({
  shipId,
  primaryColor,
  secondaryColor,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [webglError, setWebglError] = useState(false);

  const autoRotateRef = useRef(true);
  const yawRef = useRef(0.65);
  const pitchRef = useRef(0.24);
  const zoomRef = useRef(6.8);
  const draggingRef = useRef(false);
  const lastPtrRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  const shipDef = getShipDefinition(shipId);
  const rarityStyle = RARITY_CONFIG[shipDef.rarity] || RARITY_CONFIG.COMMON;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    let shipGroup: THREE.Group | null = null;
    let animId = 0;

    try {
      const width = canvas.clientWidth || 420;
      const height = canvas.clientHeight || 280;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);

      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.25;

      try {
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envScene = new RoomEnvironment();
        envTarget = pmrem.fromScene(envScene, 0.04);
        scene.environment = envTarget.texture;
        envScene.dispose();
        pmrem.dispose();
      } catch {
        // Ignore if PMREM fails on constrained context
      }

      const hemi = new THREE.HemisphereLight(0x7dd3fc, 0x090d1a, 1.35);
      scene.add(hemi);
      const key = new THREE.DirectionalLight(0xfff5e8, 2.3);
      key.position.set(5, 9, 6);
      scene.add(key);
      const cyanRim = new THREE.PointLight(0x22d3ee, 4.5, 22);
      cyanRim.position.set(-5, 3, 4);
      scene.add(cyanRim);
      const purpleRim = new THREE.PointLight(0xa855f7, 3.6, 22);
      purpleRim.position.set(5, -2, -4);
      scene.add(purpleRim);

      // Holographic turntable ring
      const ringGeo = new THREE.RingGeometry(2.35, 2.52, 64);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.y = -1.1;
      scene.add(ringMesh);

      const outerRingGeo = new THREE.RingGeometry(2.95, 3.04, 64);
      const outerRingMat = new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.35,
      });
      const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
      outerRing.rotation.x = Math.PI / 2;
      outerRing.position.y = -1.12;
      scene.add(outerRing);

      const custom = garagePersistence.getShipCustomization(shipDef.id);
      shipGroup = createProceduralShipMesh(shipDef.id, {
        primaryColorHex: primaryColor || custom.primaryColor || shipDef.primaryColor,
        secondaryColorHex: secondaryColor || custom.secondaryColor || shipDef.secondaryColor,
        accentColorHex: custom.accentColor || shipDef.accentColor,
        engineColorHex: custom.engineColor || shipDef.engineColor,
        energyColorHex: custom.energyColor || shipDef.energyColor,
        beamColorHex: custom.beamColor || shipDef.beamColor,
        emissiveIntensity: custom.emissiveIntensity,
        decalType: custom.decal,
        thrusterFlameColor: custom.thrusterFlameColor,
        cockpitSkin: custom.cockpitSkin,
        engineType: custom.engineType,
        exhaustStyle: custom.exhaustStyle,
        glowIntensity: custom.glowIntensity,
      });
      shipGroup.position.y = 0.05;
      scene.add(shipGroup);

      const handleContextLost = (ev: Event) => {
        ev.preventDefault();
        setWebglError(true);
      };
      canvas.addEventListener('webglcontextlost', handleContextLost);

      const handleResize = () => {
        if (!canvas || !renderer) return;
        const w = canvas.clientWidth || 420;
        const h = canvas.clientHeight || 280;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };
      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(canvas);

      let t = 0;
      const tick = () => {
        animId = requestAnimationFrame(tick);
        t += 0.016;
        if (autoRotateRef.current && !draggingRef.current) {
          yawRef.current += 0.008;
        }
        if (shipGroup) {
          shipGroup.position.y = Math.sin(t * 1.8) * 0.09;
        }
        const r = zoomRef.current;
        const p = Math.max(-0.35, Math.min(0.85, pitchRef.current));
        const y = yawRef.current;
        camera.position.set(
          r * Math.cos(p) * Math.sin(y),
          r * Math.sin(p) + 0.55,
          r * Math.cos(p) * Math.cos(y)
        );
        camera.lookAt(0, -0.05, 0);
        renderer?.render(scene, camera);
      };
      tick();

      return () => {
        cancelAnimationFrame(animId);
        resizeObserver.disconnect();
        canvas.removeEventListener('webglcontextlost', handleContextLost);
        scene.traverse(obj => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry?.dispose();
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const mat of mats) {
              if (!mat) continue;
              for (const val of Object.values(mat)) {
                if (val instanceof THREE.Texture) val.dispose();
              }
              mat.dispose();
            }
          }
        });
        envTarget?.dispose();
        renderer?.dispose();
      };
    } catch {
      setWebglError(true);
    }
  }, [shipDef.id, primaryColor, secondaryColor]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = true;
    lastPtrRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPtrRef.current.x;
    const dy = e.clientY - lastPtrRef.current.y;
    lastPtrRef.current = { x: e.clientX, y: e.clientY };
    yawRef.current -= dx * 0.011;
    pitchRef.current = Math.max(-0.35, Math.min(0.85, pitchRef.current + dy * 0.008));
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    zoomRef.current = Math.max(4.4, Math.min(10.0, zoomRef.current + e.deltaY * 0.004));
  };

  return (
    <div
      className={`relative rounded-2xl overflow-hidden border border-cyan-500/25 bg-[radial-gradient(ellipse_at_center,rgba(14,116,144,0.22)_0%,rgba(6,11,26,0.94)_75%)] ${className}`}
    >
      {webglError ? (
        <div className="w-full h-full min-h-[240px] flex flex-col items-center justify-center gap-2 p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
            <Rocket className="w-7 h-7" />
          </div>
          <div className="text-base font-ui font-bold text-white">{shipDef.name}</div>
          <div className="text-xs font-mono text-slate-400">{shipDef.class} · {shipDef.id}</div>
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
        />
      )}

      {/* Top Overlay: Ship Identity */}
      <div className="pointer-events-none absolute top-3 left-3.5 right-3.5 flex items-start justify-between gap-2">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-300/90">
            {shipDef.class} · {shipDef.id}
          </div>
          <div className="text-base sm:text-lg font-ui font-black text-white leading-tight">
            {shipDef.name}
          </div>
        </div>

        <span
          className="px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider"
          style={{
            color: rarityStyle.color,
            borderColor: rarityStyle.border,
            backgroundColor: rarityStyle.bg,
          }}
        >
          {shipDef.rarity}
        </span>
      </div>

      {/* Bottom Controls */}
      <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2 pointer-events-none">
        <span className="text-[11px] font-mono text-slate-400">
          Drag to orbit · Scroll to zoom
        </span>
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => setAutoRotate(r => !r)}
            className="vr-glass-tile rounded-lg min-h-[32px] px-2.5 py-1 text-[11px] font-mono text-slate-200 hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            {autoRotate ? <Pause className="w-3 h-3 text-cyan-300" /> : <Play className="w-3 h-3 text-cyan-300" />}
            <span>{autoRotate ? 'Spinning' : 'Paused'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              yawRef.current = 0.65;
              pitchRef.current = 0.24;
              zoomRef.current = 6.8;
            }}
            className="vr-glass-tile rounded-lg min-h-[32px] min-w-[32px] flex items-center justify-center text-slate-200 hover:text-white cursor-pointer"
            title="Reset Camera"
            aria-label="Reset 3D camera"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
