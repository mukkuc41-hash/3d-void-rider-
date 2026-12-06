import React, { useRef, useEffect, useState } from 'react';
import {
  Eye,
  Play,
  RotateCcw,
  Compass,
  AlertTriangle,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
  Flame,
  Shield,
  Layers,
} from 'lucide-react';
import { BlackHoleSubmodeConfig } from '../game/blackHoleSubmodes';
import {
  COSMIC_40_EVENT_PAIRS,
  CosmicEventPairData,
  CosmicEventElement,
} from '../game/catastrophe/cosmicEventElementsCatalog';
import { sound } from '../game/audio';

interface WholeBlackHoleViewProps {
  submode: BlackHoleSubmodeConfig;
  onClose?: () => void;
  onLaunchRace?: (useWholeBlackHoleCam: boolean) => void;
  isInline?: boolean;
  initialEventIndex?: number;
}

export const WholeBlackHoleView: React.FC<WholeBlackHoleViewProps> = ({
  submode,
  onClose,
  onLaunchRace,
  isInline = false,
  initialEventIndex = 4, // Default to Event 4: Planetary Collision as highlighted by user
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraPreset, setCameraPreset] = useState<'WIDE' | 'ORBITAL' | 'HORIZON'>('WIDE');
  const [zoomLevel, setZoomLevel] = useState<number>(1.0);
  const [orbitAngle, setOrbitAngle] = useState<number>(0.2);
  const [pitchAngle, setPitchAngle] = useState<number>(0.28);
  const [selectedEventIndex, setSelectedEventIndex] = useState<number>(initialEventIndex);
  const [activeTab, setActiveTab] = useState<'ELEMENTS' | 'SUBMODE' | 'ROUTES_ENV'>('ELEMENTS');

  const isDragging = useRef<boolean>(false);
  const lastMousePos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const activeEventData: CosmicEventPairData =
    COSMIC_40_EVENT_PAIRS[selectedEventIndex] || COSMIC_40_EVENT_PAIRS[4];

  // Camera preset handler
  const selectPreset = (preset: 'WIDE' | 'ORBITAL' | 'HORIZON') => {
    sound.playMenuClick();
    setCameraPreset(preset);
    if (preset === 'WIDE') {
      setZoomLevel(0.9);
      setPitchAngle(0.3);
      setOrbitAngle(0.2);
    } else if (preset === 'ORBITAL') {
      setZoomLevel(1.35);
      setPitchAngle(0.12);
      setOrbitAngle(0.8);
    } else if (preset === 'HORIZON') {
      setZoomLevel(2.1);
      setPitchAngle(0.04);
      setOrbitAngle(1.4);
    }
  };

  const handlePrevEvent = () => {
    sound.playMenuClick();
    setSelectedEventIndex(prev => (prev > 1 ? prev - 1 : 40));
  };

  const handleNextEvent = () => {
    sound.playMenuClick();
    setSelectedEventIndex(prev => (prev < 40 ? prev + 1 : 1));
  };

  // Canvas Relativistic Black Hole & 2-Element Simulation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let time = 0;

    // Pre-baked 64x64 radial glow sprites (zero per-frame shadowBlur / gradient allocations)
    const createGlowSprite = (innerRgba: string, midRgba: string, outerRgba: string): HTMLCanvasElement => {
      const sp = document.createElement('canvas');
      sp.width = 64;
      sp.height = 64;
      const sctx = sp.getContext('2d');
      if (sctx) {
        const g = sctx.createRadialGradient(32, 32, 1, 32, 32, 32);
        g.addColorStop(0, innerRgba);
        g.addColorStop(0.32, midRgba);
        g.addColorStop(0.7, outerRgba);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        sctx.fillStyle = g;
        sctx.fillRect(0, 0, 64, 64);
      }
      return sp;
    };

    const goldGlowSprite = createGlowSprite(
      'rgba(255, 252, 210, 1.0)',
      'rgba(255, 215, 50, 0.85)',
      'rgba(245, 158, 11, 0.25)'
    );
    const orangeGlowSprite = createGlowSprite(
      'rgba(255, 230, 170, 0.95)',
      'rgba(249, 115, 22, 0.78)',
      'rgba(220, 38, 38, 0.22)'
    );
    const rubyGlowSprite = createGlowSprite(
      'rgba(255, 160, 120, 0.9)',
      'rgba(220, 38, 38, 0.72)',
      'rgba(127, 29, 29, 0.18)'
    );
    const cyanGlowSprite = createGlowSprite(
      'rgba(224, 242, 254, 0.95)',
      'rgba(56, 189, 248, 0.78)',
      'rgba(2, 132, 199, 0.2)'
    );

    // Accretion disk particles — Sagittarius A* Red & Yellow Thermal Spectrum
    const particleCount = 280;
    const diskParticles = Array.from({ length: particleCount }, () => {
      const radius = 55 + Math.pow(Math.random(), 1.5) * 165;
      const angle = Math.random() * Math.PI * 2;
      const speed = (180 / Math.pow(radius, 0.7)) * 0.012;
      const size = 1.2 + Math.random() * 2.6;
      const normR = Math.max(0, Math.min(1, (radius - 55) / 165));
      const sprite =
        normR < 0.28 ? goldGlowSprite : normR < 0.65 ? orangeGlowSprite : rubyGlowSprite;
      return { radius, angle, speed, size, sprite, opacity: 0.45 + Math.random() * 0.55 };
    });

    // Spaghettified Stream Particles for Element 1 & 2
    const spaghettifiedParticles = Array.from({ length: 90 }, (_, i) => ({
      angle: Math.random() * Math.PI * 2,
      distRatio: Math.random(),
      speed: 0.015 + Math.random() * 0.03,
      size: 1.5 + Math.random() * 2.5,
      isElement1: i % 2 === 0,
    }));

    const render = () => {
      time += 0.016;

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const scale = (zoomLevel * Math.min(w, h)) / 360;

      // 1. Deep Space Starfield & Singularity Backdrop
      const bgGrad = ctx.createRadialGradient(cx, cy, 10 * scale, cx, cy, 260 * scale);
      bgGrad.addColorStop(0, '#000002');
      bgGrad.addColorStop(0.3, '#030012');
      bgGrad.addColorStop(0.7, '#070324');
      bgGrad.addColorStop(1, '#020008');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Background ambient stars
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      for (let s = 0; s < 36; s++) {
        const sx = (Math.sin(s * 99 + time * 0.05) * 0.5 + 0.5) * w;
        const sy = (Math.cos(s * 77 + time * 0.05) * 0.5 + 0.5) * h;
        ctx.fillRect(sx, sy, 1.2, 1.2);
      }

      // 2. Relativistic Polar Jet Beams (Warm Synchrotron Radiation)
      ctx.save();
      ctx.translate(cx, cy);
      const jetGradTop = ctx.createLinearGradient(0, 0, 0, -220 * scale);
      jetGradTop.addColorStop(0, 'rgba(255, 190, 20, 0.65)');
      jetGradTop.addColorStop(0.4, 'rgba(239, 68, 68, 0.28)');
      jetGradTop.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = jetGradTop;
      ctx.beginPath();
      ctx.moveTo(-12 * scale, 0);
      ctx.lineTo(-45 * scale, -220 * scale);
      ctx.lineTo(45 * scale, -220 * scale);
      ctx.lineTo(12 * scale, 0);
      ctx.fill();

      const jetGradBottom = ctx.createLinearGradient(0, 0, 0, 220 * scale);
      jetGradBottom.addColorStop(0, 'rgba(255, 190, 20, 0.65)');
      jetGradBottom.addColorStop(0.4, 'rgba(239, 68, 68, 0.28)');
      jetGradBottom.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = jetGradBottom;
      ctx.beginPath();
      ctx.moveTo(-12 * scale, 0);
      ctx.lineTo(-45 * scale, 220 * scale);
      ctx.lineTo(45 * scale, 220 * scale);
      ctx.lineTo(12 * scale, 0);
      ctx.fill();
      ctx.restore();

      // 3. Gravitational Lensing Arc (Multi-pass additive bloom without Canvas2D shadowBlur bottleneck)
      const lensRadius = 82 * scale;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath();
      ctx.arc(0, -6 * scale, lensRadius, Math.PI * 0.95, Math.PI * 2.05);
      const lensGrad = ctx.createLinearGradient(-lensRadius, 0, lensRadius, 0);
      lensGrad.addColorStop(0, 'rgba(220, 38, 38, 0.75)');
      lensGrad.addColorStop(0.4, 'rgba(255, 215, 0, 0.95)');
      lensGrad.addColorStop(0.7, 'rgba(249, 115, 22, 0.85)');
      lensGrad.addColorStop(1, 'rgba(185, 28, 28, 0.65)');
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.24)';
      ctx.lineWidth = 26 * scale;
      ctx.stroke();
      ctx.strokeStyle = lensGrad;
      ctx.lineWidth = 12 * scale;
      ctx.stroke();
      ctx.restore();

      // 4. Rear Half of Accretion Disk (Fast Sprite Blitting)
      const diskAspect = Math.max(0.15, Math.sin(pitchAngle));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < diskParticles.length; i++) {
        const p = diskParticles[i];
        p.angle += p.speed;
        const currentAngle = p.angle + orbitAngle;
        const px = Math.cos(currentAngle) * p.radius * scale;
        const py = Math.sin(currentAngle) * p.radius * scale * diskAspect;

        if (py < 0) {
          const doppler = Math.sin(currentAngle) * 0.4 + 0.6;
          const spriteSize = p.size * scale * 5.2;
          ctx.globalAlpha = Math.min(1, p.opacity * doppler);
          ctx.drawImage(
            p.sprite,
            px - spriteSize * 0.5,
            py - spriteSize * 0.5,
            spriteSize,
            spriteSize
          );
        }
      }
      ctx.restore();

      // 5. The Event Horizon (The Absolute Singularity Sphere)
      const eventHorizonRadius = 48 * scale;
      ctx.save();
      ctx.translate(cx, cy);

      // Photon Sphere (Outer soft halo + intense golden ring)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath();
      ctx.arc(0, 0, eventHorizonRadius + 3.5 * scale, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.28)';
      ctx.lineWidth = 11 * scale;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 225, 65, 0.98)';
      ctx.lineWidth = 3.2 * scale;
      ctx.stroke();

      // Sagittarius A* Signature: 3 Bright Luminous Emission Knots (pre-baked sprite)
      const knotDrawSize = 38 * scale;
      for (let k = 0; k < 3; k++) {
        const knotAngle = k * ((Math.PI * 2) / 3) + time * 0.45 + orbitAngle * 0.4;
        const kx = Math.cos(knotAngle) * (eventHorizonRadius + 3.5 * scale);
        const ky = Math.sin(knotAngle) * (eventHorizonRadius + 3.5 * scale) * diskAspect;
        ctx.globalAlpha = 0.92;
        ctx.drawImage(
          goldGlowSprite,
          kx - knotDrawSize * 0.5,
          ky - knotDrawSize * 0.5,
          knotDrawSize,
          knotDrawSize
        );
      }
      ctx.restore();

      // True Black Event Horizon
      ctx.beginPath();
      ctx.arc(0, 0, eventHorizonRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#000000';
      ctx.fill();
      ctx.restore();

      // 6. Front Half of Accretion Disk (Sagittarius A* Radiant Yellow to Fiery Crimson)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalCompositeOperation = 'lighter';

      ctx.beginPath();
      ctx.ellipse(0, 0, 130 * scale, 130 * scale * diskAspect, 0, 0, Math.PI * 2);
      const ringGlow = ctx.createLinearGradient(-130 * scale, 0, 130 * scale, 0);
      ringGlow.addColorStop(0, 'rgba(185, 28, 28, 0.58)');
      ringGlow.addColorStop(0.25, 'rgba(234, 88, 12, 0.78)');
      ringGlow.addColorStop(0.65, 'rgba(255, 215, 0, 0.9)');
      ringGlow.addColorStop(1, 'rgba(251, 146, 60, 0.55)');
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.18)';
      ctx.lineWidth = 40 * scale;
      ctx.stroke();
      ctx.strokeStyle = ringGlow;
      ctx.lineWidth = 22 * scale;
      ctx.stroke();

      for (let i = 0; i < diskParticles.length; i++) {
        const p = diskParticles[i];
        const currentAngle = p.angle + orbitAngle;
        const px = Math.cos(currentAngle) * p.radius * scale;
        const py = Math.sin(currentAngle) * p.radius * scale * diskAspect;

        if (py >= 0) {
          const doppler = Math.sin(currentAngle) * 0.4 + 0.6;
          const spriteSize = p.size * scale * 6.0;
          ctx.globalAlpha = Math.min(1, p.opacity * doppler);
          ctx.drawImage(
            p.sprite,
            px - spriteSize * 0.5,
            py - spriteSize * 0.5,
            spriteSize,
            spriteSize
          );
        }
      }
      ctx.restore();

      // 7. Active 2-ELEMENT SIMULATION (Keplerian Orbit, Mutual Revolution, Collision & Spaghettification)
      const e1 = activeEventData.element1;
      const e2 = activeEventData.element2;

      ctx.save();
      ctx.translate(cx, cy);

      // Event cycle progress (0 to 1 over 12 seconds preview)
      const cycleDuration = 12.0;
      const cycleT = (time % cycleDuration) / cycleDuration;
      const distToCollision = Math.abs(cycleT - e1.collisionTimeRatio);
      const isColliding = distToCollision < 0.08;

      // Keplerian orbit of barycenter around black hole
      const bhOrbitRadius = 155 * scale;
      const bhOrbitSpeed = 0.35 + selectedEventIndex * 0.015;
      const bhAngle = time * bhOrbitSpeed + orbitAngle;
      const bcX = Math.cos(bhAngle) * bhOrbitRadius;
      const bcY = Math.sin(bhAngle) * bhOrbitRadius * diskAspect * 1.2;

      // Orbital guide ellipse
      ctx.beginPath();
      ctx.ellipse(0, 0, bhOrbitRadius, bhOrbitRadius * diskAspect * 1.2, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.25)';
      ctx.lineWidth = 1.2 * scale;
      ctx.setLineDash([4 * scale, 4 * scale]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Mutual revolution around barycenter
      const revSpeed = 1.2 + selectedEventIndex * 0.05;
      const revAngle = time * revSpeed;
      const sepDist = (18 + distToCollision * 70) * scale;

      const p1x = bcX + Math.cos(revAngle) * sepDist * 0.55;
      const p1y = bcY + Math.sin(revAngle) * sepDist * 0.35;

      const p2x = bcX - Math.cos(revAngle) * sepDist * 0.55;
      const p2y = bcY - Math.sin(revAngle) * sepDist * 0.35;

      // Spaghettification progress
      const spaghProgress = Math.min(1.0, (cycleT / 0.85) * e1.spaghettificationRate * 1.2);

      // Collision Shockwave Ring
      if (isColliding) {
        const shockRadius = (8 + (1.0 - distToCollision / 0.08) * 36) * scale;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.beginPath();
        ctx.arc(bcX, bcY, shockRadius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(234, 88, 12, 0.35)';
        ctx.lineWidth = 10 * scale;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.9)';
        ctx.lineWidth = 3 * scale;
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 237, 213, 0.35)';
        ctx.fill();
        ctx.restore();

        // Flash text
        ctx.fillStyle = '#ffedd5';
        ctx.font = `bold ${Math.max(9, Math.round(10 * scale))}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillText('COLLISION SHOCKWAVE', bcX, bcY - shockRadius - 6);
      }

      // Draw Spaghettified Particle Filaments Streaming into Black Hole (Fast Sprite Blit)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < spaghettifiedParticles.length; i++) {
        const sp = spaghettifiedParticles[i];
        sp.distRatio += sp.speed * (0.8 + spaghProgress * 1.2);
        if (sp.distRatio > 1.0) sp.distRatio = 0.0;

        const sourceX = sp.isElement1 ? p1x : p2x;
        const sourceY = sp.isElement1 ? p1y : p2y;

        const curX = sourceX * (1.0 - sp.distRatio);
        const curY = sourceY * (1.0 - sp.distRatio);
        const spriteSize = sp.size * scale * (1.0 - sp.distRatio * 0.5) * 4.8;

        ctx.globalAlpha = Math.max(0.1, 0.88 - sp.distRatio * 0.6);
        ctx.drawImage(
          sp.isElement1 ? orangeGlowSprite : cyanGlowSprite,
          curX - spriteSize * 0.5,
          curY - spriteSize * 0.5,
          spriteSize,
          spriteSize
        );
      }
      ctx.restore();

      // Render Element 1 (Tidally Stretched along Vector to Singularity)
      const toBH1Angle = Math.atan2(-p1y, -p1x);
      ctx.save();
      ctx.translate(p1x, p1y);
      ctx.rotate(toBH1Angle);

      const r1 = Math.max(5, (e1.radius / 18) * scale);
      const stretch1X = r1 * (1.0 + spaghProgress * 2.2);
      const compress1Y = r1 / Math.sqrt(1.0 + spaghProgress * 2.2);

      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(orangeGlowSprite, -stretch1X * 1.8, -compress1Y * 1.8, stretch1X * 3.6, compress1Y * 3.6);
      ctx.globalCompositeOperation = 'source-over';
      ctx.beginPath();
      ctx.ellipse(0, 0, stretch1X, compress1Y, 0, 0, Math.PI * 2);
      ctx.fillStyle = `#${e1.color.toString(16).padStart(6, '0')}`;
      ctx.fill();
      ctx.restore();

      // Render Element 2 (Tidally Stretched along Vector to Singularity)
      const toBH2Angle = Math.atan2(-p2y, -p2x);
      ctx.save();
      ctx.translate(p2x, p2y);
      ctx.rotate(toBH2Angle);

      const r2 = Math.max(5, (e2.radius / 18) * scale);
      const stretch2X = r2 * (1.0 + spaghProgress * 2.2);
      const compress2Y = r2 / Math.sqrt(1.0 + spaghProgress * 2.2);

      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(cyanGlowSprite, -stretch2X * 1.8, -compress2Y * 1.8, stretch2X * 3.6, compress2Y * 3.6);
      ctx.globalCompositeOperation = 'source-over';
      ctx.beginPath();
      ctx.ellipse(0, 0, stretch2X, compress2Y, 0, 0, Math.PI * 2);
      ctx.fillStyle = `#${e2.color.toString(16).padStart(6, '0')}`;
      ctx.fill();
      ctx.restore();

      // Floating labels for Element 1 and Element 2
      ctx.font = `bold ${Math.max(8, Math.round(9 * scale))}px monospace`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(`1: ${e1.name.toUpperCase()}`, p1x, p1y + r1 + 12);
      ctx.fillStyle = '#fde047';
      ctx.fillText(`1: ${e1.name.toUpperCase()}`, p1x, p1y + r1 + 12);
      ctx.strokeText(`2: ${e2.name.toUpperCase()}`, p2x, p2y + r2 + 12);
      ctx.fillStyle = '#67e8f9';
      ctx.fillText(`2: ${e2.name.toUpperCase()}`, p2x, p2y + r2 + 12);

      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animId);
  }, [zoomLevel, orbitAngle, pitchAngle, selectedEventIndex, activeEventData]);

  // Mouse drag rotate controls
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDragging.current = true;
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging.current) return;
    const dx = e.clientX - lastMousePos.current.x;
    const dy = e.clientY - lastMousePos.current.y;
    lastMousePos.current = { x: e.clientX, y: e.clientY };

    setOrbitAngle(prev => prev + dx * 0.01);
    setPitchAngle(prev => Math.max(0.08, Math.min(1.2, prev - dy * 0.008)));
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  return (
    <div
      className={`rounded-2xl border border-purple-500/40 bg-[#050914]/95 overflow-hidden flex flex-col ${
        isInline ? 'p-3 mt-3' : 'relative w-full max-w-5xl p-5 shadow-[0_0_50px_rgba(168,85,247,0.3)]'
      }`}
    >
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-purple-500/30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-purple-900/60 border border-purple-400 flex items-center justify-center text-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.4)]">
            <Eye className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] font-mono font-black text-purple-400 tracking-widest uppercase flex items-center gap-1.5">
              <span>WHOLE BLACK HOLE CAMERA • 40-EVENT 2-ELEMENT SIMULATOR</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            </div>
            <h3 className="text-sm sm:text-base font-ui font-black uppercase text-white tracking-wide">
              SUBMODE {submode.number}: {submode.name}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Preset Buttons */}
          <div className="flex items-center gap-1 bg-black/60 rounded-xl p-1 border border-purple-500/30">
            <button
              onClick={() => selectPreset('WIDE')}
              className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold transition-all ${
                cameraPreset === 'WIDE'
                  ? 'bg-purple-600 text-white shadow-[0_0_10px_rgba(168,85,247,0.5)]'
                  : 'text-purple-300 hover:text-white'
              }`}
            >
              WIDE SYSTEM
            </button>
            <button
              onClick={() => selectPreset('ORBITAL')}
              className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold transition-all ${
                cameraPreset === 'ORBITAL'
                  ? 'bg-purple-600 text-white shadow-[0_0_10px_rgba(168,85,247,0.5)]'
                  : 'text-purple-300 hover:text-white'
              }`}
            >
              ORBITAL PLANE
            </button>
            <button
              onClick={() => selectPreset('HORIZON')}
              className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold transition-all ${
                cameraPreset === 'HORIZON'
                  ? 'bg-purple-600 text-white shadow-[0_0_10px_rgba(168,85,247,0.5)]'
                  : 'text-purple-300 hover:text-white'
              }`}
            >
              HORIZON
            </button>
          </div>

          {onClose && (
            <button
              onClick={() => {
                sound.playMenuClick();
                onClose();
              }}
              className="p-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Viewport & Telemetry Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 mt-3">
        {/* Left: Interactive Canvas Viewport */}
        <div className="lg:col-span-7 flex flex-col gap-2">
          <div className="relative aspect-[16/9] min-h-[260px] sm:min-h-[300px] rounded-2xl overflow-hidden border border-purple-500/30 bg-black">
            <canvas
              ref={canvasRef}
              className="w-full h-full cursor-grab active:cursor-grabbing"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            />

            {/* Top-Left Live HUD Badge */}
            <div className="absolute top-2 left-2 pointer-events-none flex flex-col gap-1">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/85 border border-amber-500/40 text-[9px] font-mono font-bold text-amber-200 backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <span>SAGITTARIUS A* EHT THERMAL MATRIX // EVENT {activeEventData.eventIndex}</span>
              </div>
              <div className="text-[9px] font-mono text-cyan-400/90 pl-1">
                CLICK & DRAG TO ROTATE VIEW
              </div>
            </div>

            {/* Bottom-Right Zoom Controls */}
            <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-black/80 rounded-xl p-1 border border-purple-500/40">
              <button
                onClick={() => setZoomLevel(prev => Math.min(2.5, prev + 0.2))}
                className="p-1.5 rounded-lg text-purple-300 hover:text-white hover:bg-purple-900/40"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setZoomLevel(prev => Math.max(0.6, prev - 0.2))}
                className="p-1.5 rounded-lg text-purple-300 hover:text-white hover:bg-purple-900/40"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  setZoomLevel(1.0);
                  setOrbitAngle(0.2);
                  setPitchAngle(0.28);
                }}
                className="p-1.5 rounded-lg text-purple-300 hover:text-white hover:bg-purple-900/40"
                title="Reset Angle"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 40-Event Scroller Bar */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-purple-950/30 border border-purple-500/30 text-xs font-mono">
            <div className="flex items-center gap-1.5">
              <button
                onClick={handlePrevEvent}
                className="p-1 rounded-lg bg-black/60 border border-purple-500/40 text-purple-300 hover:text-white hover:border-purple-400"
                title="Previous Event"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-bold text-white uppercase">
                EVENT {activeEventData.eventIndex}/40:
              </span>
              <span className="text-[11px] font-bold text-amber-300 truncate max-w-[150px] sm:max-w-[200px]">
                {activeEventData.eventId.replace(/_/g, ' ').toUpperCase()}
              </span>
              <button
                onClick={handleNextEvent}
                className="p-1 rounded-lg bg-black/60 border border-purple-500/40 text-purple-300 hover:text-white hover:border-purple-400"
                title="Next Event"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5, 8, 15, 20, 27, 40].map(idx => (
                <button
                  key={idx}
                  onClick={() => {
                    sound.playMenuClick();
                    setSelectedEventIndex(idx);
                  }}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all ${
                    selectedEventIndex === idx
                      ? 'bg-amber-500 text-black shadow-[0_0_8px_#f59e0b]'
                      : 'bg-black/50 text-purple-300 hover:text-white'
                  }`}
                >
                  {idx}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: 2-Element Details & Strategy Panel */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3">
          <div className="space-y-2 bg-[#081222]/95 border border-purple-500/30 rounded-2xl p-3.5 text-xs font-mono">
            {/* Tab switch between 2-Elements and Submode info */}
            <div className="flex items-center justify-between pb-2 border-b border-purple-500/30">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setActiveTab('ELEMENTS')}
                  className={`px-2 py-1 rounded-lg text-[9px] sm:text-[10px] font-bold transition-all ${
                    activeTab === 'ELEMENTS'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  2-ELEMENTS
                </button>
                <button
                  onClick={() => setActiveTab('SUBMODE')}
                  className={`px-2 py-1 rounded-lg text-[9px] sm:text-[10px] font-bold transition-all ${
                    activeTab === 'SUBMODE'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  SUBMODE
                </button>
                <button
                  onClick={() => setActiveTab('ROUTES_ENV')}
                  className={`px-2 py-1 rounded-lg text-[9px] sm:text-[10px] font-bold transition-all ${
                    activeTab === 'ROUTES_ENV'
                      ? 'bg-purple-500/30 text-purple-300 border border-purple-500/60 shadow-[0_0_8px_rgba(168,85,247,0.4)]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  ROUTES & CLOCK
                </button>
              </div>

              <div className="text-[10px] font-bold text-purple-400">
                EVT #{activeEventData.eventIndex}
              </div>
            </div>

            {activeTab === 'ELEMENTS' ? (
              <div className="space-y-2.5 pt-1">
                {/* Element 1 Card */}
                <div className="p-2.5 rounded-xl bg-black/60 border border-amber-500/40 text-[11px] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-300 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                      ELEMENT 1: {activeEventData.element1.name}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-950/80 text-[9px] text-amber-200 border border-amber-500/30 font-bold">
                      {activeEventData.element1.type}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-300 leading-snug">
                    <span className="text-amber-200/80 font-bold">REAL APPEARANCE: </span>
                    {activeEventData.element1.realAppearance}
                  </div>
                  <div className="text-[10px] text-slate-400 flex justify-between pt-0.5 border-t border-slate-800">
                    <span>ORBIT RADIUS: {activeEventData.element1.initialOrbitRadius}M</span>
                    <span className="text-amber-300">
                      PARTICLES: {activeEventData.element1.particleCount}
                    </span>
                  </div>
                </div>

                {/* Element 2 Card */}
                <div className="p-2.5 rounded-xl bg-black/60 border border-cyan-500/40 text-[11px] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-cyan-400" />
                      ELEMENT 2: {activeEventData.element2.name}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-cyan-950/80 text-[9px] text-cyan-200 border border-cyan-500/30 font-bold">
                      {activeEventData.element2.type}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-300 leading-snug">
                    <span className="text-cyan-200/80 font-bold">REAL APPEARANCE: </span>
                    {activeEventData.element2.realAppearance}
                  </div>
                  <div className="text-[10px] text-slate-400 flex justify-between pt-0.5 border-t border-slate-800">
                    <span>ORBIT RADIUS: {activeEventData.element2.initialOrbitRadius}M</span>
                    <span className="text-cyan-300">
                      PARTICLES: {activeEventData.element2.particleCount}
                    </span>
                  </div>
                </div>

                {/* Real Event Occurrence Narrative */}
                <div className="p-2.5 rounded-xl bg-purple-950/40 border border-purple-500/30 text-[10px] text-purple-200/90 leading-relaxed">
                  <div className="font-bold text-purple-300 flex items-center gap-1 mb-1">
                    <Flame className="w-3 h-3 text-amber-400" />
                    <span>REAL OCCURRENCE & SPAGHETTIFICATION:</span>
                  </div>
                  {activeEventData.eventOccurrenceNarrative}
                </div>

                {/* How this helps complete the event */}
                <div className="p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-[10px] text-emerald-200 leading-relaxed">
                  <div className="font-bold text-emerald-300 flex items-center gap-1 mb-1">
                    <Shield className="w-3 h-3 text-emerald-400" />
                    <span>COMPLETION STRATEGY:</span>
                  </div>
                  {activeEventData.completionStrategy}
                </div>
              </div>
            ) : activeTab === 'SUBMODE' ? (
              <div className="space-y-2 pt-1 text-[11px]">
                <div className="flex justify-between border-b border-slate-800 pb-1">
                  <span className="text-slate-400">GRAVITY FIELD:</span>
                  <span className="font-bold text-purple-300">
                    {submode.dangerProfile.gravityStrength.toFixed(2)}x EARTH
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-800 pb-1">
                  <span className="text-slate-400">EVENT HORIZON:</span>
                  <span className="font-bold text-white">
                    {submode.dangerProfile.eventHorizonRadius} KM
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-800 pb-1">
                  <span className="text-slate-400">TIDAL FORCE:</span>
                  <span className="font-bold text-amber-300">
                    {(submode.dangerProfile.tidalForce * 100).toFixed(0)}% SHEAR
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-800 pb-1">
                  <span className="text-slate-400">SPACETIME WARP:</span>
                  <span className="font-bold text-cyan-300">
                    {(submode.dangerProfile.distortionStrength * 100).toFixed(0)}% METRIC
                  </span>
                </div>

                <div className="mt-2 text-[10px] text-purple-200/80 leading-relaxed bg-purple-950/40 p-2.5 rounded-xl border border-purple-500/30">
                  <span className="font-bold text-purple-300 block mb-0.5">SUBMODE OBJECTIVE:</span>
                  {submode.objective}
                </div>
              </div>
            ) : (
              <div className="space-y-2 pt-1 text-[11px]">
                {/* Expanded Multi-Route Network Card */}
                <div className="p-2.5 rounded-xl bg-black/60 border border-cyan-500/40 space-y-1">
                  <div className="font-bold text-cyan-300 flex items-center justify-between text-[10px]">
                    <span>EXPANDED ROUTE SYSTEM</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-200 border border-cyan-500/30">3 CONNECTED BRANCHES</span>
                  </div>
                  <div className="text-[10px] text-slate-300 space-y-0.5">
                    <div><span className="text-cyan-400 font-bold">ROUTE ALPHA: </span>Orbital Accelerator (+120 KM/H Boost Gates)</div>
                    <div><span className="text-amber-400 font-bold">ROUTE BETA: </span>Accretion Slingshot Chasm & Plasma Hazards</div>
                    <div><span className="text-purple-400 font-bold">ROUTE GAMMA: </span>Megastructure Hyper-Tunnel Conduit</div>
                  </div>
                </div>

                {/* Dynamic Cosmic Environments Card */}
                <div className="p-2.5 rounded-xl bg-black/60 border border-purple-500/40 space-y-1">
                  <div className="font-bold text-purple-300 flex items-center justify-between text-[10px]">
                    <span>4 DYNAMIC COSMIC ENVIRONMENTS</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-950 text-purple-200 border border-purple-500/30">KEY: [E]</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-[9px]">
                    <div className="p-1 rounded bg-blue-950/40 border border-blue-500/30 text-blue-200">
                      <span className="font-bold block">1. CRYO-NEBULA</span>
                      Azure mist & stardust
                    </div>
                    <div className="p-1 rounded bg-amber-950/40 border border-amber-500/30 text-amber-200">
                      <span className="font-bold block">2. SOLAR INFERNO</span>
                      Coronal flares & amber winds
                    </div>
                    <div className="p-1 rounded bg-fuchsia-950/40 border border-fuchsia-500/30 text-fuchsia-200">
                      <span className="font-bold block">3. MAGNETAR VOID</span>
                      Violet EMP arcs & supernova
                    </div>
                    <div className="p-1 rounded bg-rose-950/40 border border-rose-500/30 text-rose-200">
                      <span className="font-bold block">4. EVENT HORIZON</span>
                      Relativistic crimson redshift
                    </div>
                  </div>
                </div>

                {/* Quantum Countdown Clock Card */}
                <div className="p-2.5 rounded-xl bg-black/60 border border-emerald-500/40 space-y-1">
                  <div className="font-bold text-emerald-300 flex items-center justify-between text-[10px]">
                    <span>QUANTUM COUNTDOWN CLOCK</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-200 border border-emerald-500/30">08:00 / 05:00 / 03:00</span>
                  </div>
                  <div className="text-[10px] text-slate-300 leading-snug">
                    Millisecond digital clock with audio tick-scheduler, danger status alerts, and overhead 3D holographic gantry displays along the track.
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Launch Buttons */}
          {onLaunchRace && (
            <div className="space-y-2">
              <button
                onClick={() => {
                  sound.playMenuClick();
                  onLaunchRace(true);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white font-ui font-black uppercase text-xs flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(168,85,247,0.4)] transition-all cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>LAUNCH WITH WHOLE BLACK HOLE VIEW</span>
              </button>

              <button
                onClick={() => {
                  sound.playMenuClick();
                  onLaunchRace(false);
                }}
                className="w-full py-2 px-3 rounded-xl bg-slate-900 border border-slate-700 hover:border-purple-500 text-slate-300 hover:text-white font-mono text-[11px] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>LAUNCH WITH STANDARD CHASE CAM</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
