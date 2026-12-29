/**
 * VOID-RIDER 3D — JUGGERNAUT PROCEDURAL PBR TEXTURES, SHADERS & SHARED RESOURCE CACHE
 *
 * Zero external assets (0 404s). Headless-Node safe (pure DataTexture + GLSL).
 * Follows Three.js r160+ color-space standards:
 * - Albedo / Emissive -> THREE.SRGBColorSpace
 * - Normal / Roughness / Metalness -> THREE.NoColorSpace (linear)
 *
 * Shared textures, geometries, and projectile materials are tagged with
 * `userData.sharedResource = true` so per-entity disposal never breaks active meshes.
 */
import * as THREE from 'three';

export interface JuggernautHullPBR {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  metalnessMap: THREE.DataTexture;
  emissiveMap: THREE.DataTexture;
}

const SHARED_TAG = 'sharedResource';

function markShared<T extends THREE.Texture | THREE.BufferGeometry | THREE.Material>(res: T): T {
  (res as unknown as { userData: Record<string, unknown> }).userData = {
    ...((res as unknown as { userData?: Record<string, unknown> }).userData || {}),
    [SHARED_TAG]: true,
  };
  return res;
}

export function isSharedResource(res: unknown): boolean {
  if (!res || typeof res !== 'object') return false;
  const ud = (res as { userData?: Record<string, unknown> }).userData;
  return Boolean(ud && ud[SHARED_TAG]);
}

function hash2D(x: number, y: number, seed = 4219): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function valueNoisePeriodic(x: number, y: number, period: number, seed = 4219): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const wrap = (k: number) => ((k % period) + period) % period;
  const x0 = wrap(xi);
  const x1 = wrap(xi + 1);
  const y0 = wrap(yi);
  const y1 = wrap(yi + 1);
  const a = hash2D(x0, y0, seed);
  const b = hash2D(x1, y0, seed);
  const c = hash2D(x0, y1, seed);
  const d = hash2D(x1, y1, seed);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbmPeriodic(u: number, v: number, baseFreq: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let freq = baseFreq;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * valueNoisePeriodic(u * freq, v * freq, freq, seed + o * 131);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / (norm || 1);
}

let cachedHullPBR: JuggernautHullPBR | null = null;
const projectileMatCache = new Map<string, THREE.MeshBasicMaterial>();
const sharedGeomCache = new Map<string, THREE.BufferGeometry>();

function configureTexture(
  tex: THREE.DataTexture,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.DataTexture {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return markShared(tex);
}

/**
 * Generates a high-detail 512x512 seamless aerospace armor hull texture suite.
 * Neutral luminance albedo lets each ship class/livery color tint accurately while
 * preserving panel seams, cavity AO, micro-rivets, brushed grain, and deck lights.
 */
export function getJuggernautHullPBR(): JuggernautHullPBR {
  if (cachedHullPBR) return cachedHullPBR;

  const size = 256;
  const height = new Float32Array(size * size);
  const albedo = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const metal = new Uint8Array(size * size * 4);
  const emissive = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;

      // Brushed titanium directional micro-grain + subtle combat weathering
      const brush = fbmPeriodic(u * 2, v * 12, 8, 3, 173) * 0.12;
      const smudge = fbmPeriodic(u, v, 8, 4, 619);

      // Primary armor plate grid (4x4) with beveled edges
      const gx = (u * 4) % 1;
      const gy = (v * 4) % 1;
      const cellX = Math.floor(u * 4);
      const cellY = Math.floor(v * 4);
      const cellSeed = hash2D(cellX, cellY, 907);

      const distEdgeX = Math.min(gx, 1 - gx);
      const distEdgeY = Math.min(gy, 1 - gy);
      const minEdge = Math.min(distEdgeX, distEdgeY);

      // Secondary sub-panel split inside select plates
      const hasSubSplit = cellSeed > 0.35;
      const subEdge = hasSubSplit ? Math.abs(gx - 0.5) : 1.0;

      const isMajorSeam = minEdge < 0.022;
      const isMinorSeam = subEdge < 0.012 && minEdge > 0.05;
      const isBevel = !isMajorSeam && minEdge < 0.055;

      // Micro-rivets along plate corners
      const rx = gx < 0.5 ? gx - 0.07 : gx - 0.93;
      const ry = gy < 0.5 ? gy - 0.07 : gy - 0.93;
      const isRivet = (distEdgeX < 0.11 && distEdgeY < 0.11) && Math.hypot(rx, ry) < 0.017;

      // Louvered cooling vents inside occasional panels
      const isVentPlate = cellSeed > 0.78 && gx > 0.22 && gx < 0.78 && gy > 0.28 && gy < 0.72;
      const isVentSlot = isVentPlate && ((gy * 26) % 1) < 0.42;

      // Edge wear brightening (classic AAA sci-fi hull readability)
      const edgeWear = isBevel ? (1 - (minEdge - 0.022) / 0.033) * 0.14 : 0;

      let hVal = 0.52 + (cellSeed - 0.5) * 0.14 + brush + (smudge - 0.5) * 0.06;
      if (isMajorSeam) hVal = 0.06;
      else if (isMinorSeam) hVal = 0.24;
      else if (isVentSlot) hVal = 0.12;
      else if (isRivet) hVal += 0.26;
      else if (isBevel) hVal -= (1 - (minEdge - 0.022) / 0.033) * 0.16;
      height[y * size + x] = Math.max(0, Math.min(1, hVal));

      // Albedo (neutral cavity AO + subtle edge wear so ship tint color shines cleanly)
      let lum = 206 + (cellSeed - 0.5) * 28 + (smudge - 0.5) * 26 + edgeWear * 42;
      if (isMajorSeam) lum = 54;
      else if (isMinorSeam) lum = 104;
      else if (isVentSlot) lum = 36;
      else if (isRivet) lum = Math.min(255, lum + 32);
      const lb = Math.max(0, Math.min(255, Math.round(lum)));

      const o = (y * size + x) * 4;
      albedo[o] = lb;
      albedo[o + 1] = Math.min(255, Math.round(lb * 1.01));
      albedo[o + 2] = Math.min(255, Math.round(lb * 1.04));
      albedo[o + 3] = 255;

      // Roughness: polished bevels (0.18), brushed armor (0.28-0.46), gritty soot seams (0.86)
      let rF = 0.30 + smudge * 0.18 + (cellSeed - 0.5) * 0.08;
      if (isMajorSeam || isVentSlot) rF = 0.88;
      else if (isMinorSeam) rF = 0.72;
      else if (isBevel) rF = 0.18;
      else if (isRivet) rF = 0.22;
      const rB = Math.max(20, Math.min(245, Math.round(rF * 255)));
      rough[o] = rough[o + 1] = rough[o + 2] = rB;
      rough[o + 3] = 255;

      // Metalness: armor plates high metal (0.84-0.96), recessed seams lower (0.35)
      let mF = 0.86 + (1 - smudge) * 0.1;
      if (isMajorSeam || isVentSlot) mF = 0.32;
      else if (isMinorSeam) mF = 0.55;
      const mB = Math.max(0, Math.min(255, Math.round(mF * 255)));
      metal[o] = metal[o + 1] = metal[o + 2] = mB;
      metal[o + 3] = 255;

      // Subtle hull running lights & micro deck viewports along specific plates
      let eR = 0;
      let eG = 0;
      let eB = 0;
      const winCell = hash2D(cellX, cellY, 3313);
      if (!isMajorSeam && !isVentPlate && winCell > 0.82 && gy > 0.44 && gy < 0.54) {
        const winSlot = (gx * 8) % 1;
        if (winSlot > 0.25 && winSlot < 0.7 && gx > 0.15 && gx < 0.85) {
          const lit = hash2D(Math.floor(gx * 8) + cellX * 13, cellY, 5501) > 0.35;
          if (lit) {
            eR = 130;
            eG = 225;
            eB = 255;
          }
        }
      } else if (cellSeed < 0.12 && gx > 0.2 && gx < 0.8 && Math.abs(gy - 0.16) < 0.025) {
        // Fine technical warning/navigation hairline strip
        eR = 255;
        eG = 148;
        eB = 42;
      }
      emissive[o] = eR;
      emissive[o + 1] = eG;
      emissive[o + 2] = eB;
      emissive[o + 3] = 255;
    }
  }

  // Build tangent-space normal map from heightfield
  const nData = new Uint8Array(size * size * 4);
  const hAt = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)];
  const strength = 4.6;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (hAt(x - 1, y) - hAt(x + 1, y)) * strength;
      const dy = (hAt(x, y - 1) - hAt(x, y + 1)) * strength;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const o = (y * size + x) * 4;
      nData[o] = Math.round((dx * inv * 0.5 + 0.5) * 255);
      nData[o + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
      nData[o + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      nData[o + 3] = 255;
    }
  }

  cachedHullPBR = {
    map: configureTexture(new THREE.DataTexture(albedo, size, size, THREE.RGBAFormat), true, 1.5, 1.5),
    normalMap: configureTexture(new THREE.DataTexture(nData, size, size, THREE.RGBAFormat), false, 1.5, 1.5),
    roughnessMap: configureTexture(new THREE.DataTexture(rough, size, size, THREE.RGBAFormat), false, 1.5, 1.5),
    metalnessMap: configureTexture(new THREE.DataTexture(metal, size, size, THREE.RGBAFormat), false, 1.5, 1.5),
    emissiveMap: configureTexture(new THREE.DataTexture(emissive, size, size, THREE.RGBAFormat), true, 1.5, 1.5),
  };
  return cachedHullPBR;
}

/**
 * Shared cached projectile material pool — eliminates per-shot material allocation & disposal.
 */
export function getSharedProjectileMaterial(hex: string, additive = true): THREE.MeshBasicMaterial {
  const key = `${hex}_${additive ? 'add' : 'norm'}`;
  const existing = projectileMatCache.get(key);
  if (existing) return existing;
  const mat = markShared(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(hex),
      transparent: additive,
      opacity: additive ? 0.96 : 1.0,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: !additive,
    })
  );
  projectileMatCache.set(key, mat);
  return mat;
}

export function getSharedGeometry(key: string, factory: () => THREE.BufferGeometry): THREE.BufferGeometry {
  const existing = sharedGeomCache.get(key);
  if (existing) return existing;
  const geom = markShared(factory());
  sharedGeomCache.set(key, geom);
  return geom;
}

/**
 * Sleek Fresnel Hex Energy Shield ShaderMaterial (replaces crude wireframe spheres).
 * Low-ALU GLSL 1.0 compatible with software WebGL & mobile GPUs.
 */
export function createFresnelShieldMaterial(colorHex: string | number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uTime: { value: 0 },
      uOpacity: { value: 0.0 },
      uHitPulse: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vNormalView = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uOpacity;
      uniform float uHitPulse;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;

      float hexGrid(vec2 p) {
        vec2 r = vec2(1.0, 1.73205);
        vec2 h = r * 0.5;
        vec2 a = mod(p, r) - h;
        vec2 b = mod(p - h, r) - h;
        vec2 g = dot(a, a) < dot(b, b) ? a : b;
        float d = max(abs(g.x), dot(abs(g), normalize(vec2(1.0, 1.73205))));
        return smoothstep(0.42, 0.49, d);
      }

      void main() {
        if (uOpacity <= 0.005) discard;
        vec3 viewDir = normalize(-vViewPos);
        float ndotv = abs(dot(normalize(vNormalView), viewDir));
        float fresnel = pow(1.0 - ndotv, 2.3);

        // Spherical hex lattice shimmer
        float lat = atan(vLocalPos.y, length(vLocalPos.xz));
        float lon = atan(vLocalPos.x, vLocalPos.z);
        float hex = hexGrid(vec2(lon * 4.5, lat * 6.0));
        float scan = smoothstep(0.75, 1.0, sin(vLocalPos.y * 1.4 - uTime * 3.8));

        vec3 col = mix(uColor, vec3(0.85, 0.96, 1.0), fresnel * 0.55 + uHitPulse * 0.5);
        float alpha = (fresnel * 0.85 + hex * 0.28 + scan * 0.22 + uHitPulse * 0.25) * uOpacity;
        gl_FragColor = vec4(col * (1.2 + uHitPulse * 1.1), clamp(alpha, 0.0, 0.95));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Volumetric Mach-Diamond Plasma Engine Plume ShaderMaterial.
 * Tapered additive exhaust cone with incandescent white-blue core & animated pulse rings.
 */
export function createEnginePlumeMaterial(outerHex: string | number, coreHex = 0xeff6ff): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uOuterColor: { value: new THREE.Color(outerHex) },
      uCoreColor: { value: new THREE.Color(coreHex) },
      uTime: { value: 0 },
      uBoost: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uOuterColor;
      uniform vec3 uCoreColor;
      uniform float uTime;
      uniform float uBoost;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        // vUv.y = 1 at base near thruster nozzle, 0 at tail tip (after cone rotation)
        float along = 1.0 - vUv.y;
        float coreFalloff = pow(max(0.0, abs(dot(normalize(vNormalView), normalize(-vViewPos)))), 1.45);
        float mach = 0.72 + 0.28 * sin(along * 26.0 - uTime * (24.0 + uBoost * 18.0));
        float tipFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float tailFade = pow(max(0.0, 1.0 - along), 1.05);

        vec3 col = mix(uOuterColor, uCoreColor, smoothstep(0.32, 0.82, coreFalloff * (1.0 - along * 0.55)));
        float intensity = (1.15 + uBoost * 0.85) * mach * coreFalloff * (tailFade * 0.85 + tipFade * 0.28);
        gl_FragColor = vec4(col * intensity, clamp(intensity, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Deep-space Nebula Sky Dome ShaderMaterial matching each arena's cinematic palette.
 */
export function createNebulaSkyDomeMaterial(
  primaryHex: string | number,
  secondaryHex: string | number,
  horizonHex: string | number
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uPrimary: { value: new THREE.Color(primaryHex) },
      uSecondary: { value: new THREE.Color(secondaryHex) },
      uHorizon: { value: new THREE.Color(horizonHex) },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uPrimary;
      uniform vec3 uSecondary;
      uniform vec3 uHorizon;
      uniform float uTime;
      varying vec3 vDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.04;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float drift = uTime * 0.004;

        // Tilted galactic dust plane
        float bandAxis = dot(d, normalize(vec3(0.35, 0.88, 0.25)));
        float milkyBand = exp(-bandAxis * bandAxis * 12.0);

        float n1 = fbm(d * 3.1 + vec3(drift, 0.0, drift * 0.6));
        float n2 = fbm(d * 6.2 - vec3(0.0, drift * 0.8, 0.5));
        float cloud = smoothstep(0.32, 0.86, n1 * 0.72 + n2 * 0.28);

        // Deep void navy base
        vec3 col = vec3(0.012, 0.022, 0.048);
        // Subtle horizon atmospheric scattering
        float horizonGlow = exp(-abs(d.y) * 5.2);
        col += uHorizon * horizonGlow * 0.14;
        // Nebula clouds & galactic ribbon
        col += mix(uSecondary, uPrimary, smoothstep(0.3, 0.78, n2)) * cloud * (0.20 + milkyBand * 0.28);
        // Crisp bright rift core
        col += vec3(0.45, 0.65, 1.0) * milkyBand * smoothstep(0.48, 0.88, n1) * 0.12;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
}

/**
 * Atmospheric Rayleigh Limb Glow Halo for the distant orbital planet.
 */
export function createPlanetAtmosphereMaterial(colorHex: string | number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uSunDir: { value: new THREE.Vector3(0.55, 0.68, 0.45).normalize() },
    },
    vertexShader: `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uSunDir;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        // BackSide normal faces away from camera; invert for true limb-facing angle
        float facing = clamp(dot(viewDir, -vWorldNormal), 0.0, 1.0);
        float limb = pow(clamp(0.76 - facing, 0.0, 1.0), 2.4) * 2.2;
        float sunLit = smoothstep(-0.35, 0.65, dot(vWorldNormal, uSunDir));
        float intensity = clamp(limb * (0.28 + 1.15 * sunLit), 0.0, 1.0);
        vec3 col = mix(uColor, vec3(0.88, 0.96, 1.0), clamp(limb * 0.55, 0.0, 1.0));
        gl_FragColor = vec4(col * intensity * 1.45, intensity * 0.92);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
  });
}
