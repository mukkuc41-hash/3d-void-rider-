/**
 * VOID-RIDER 3D — PROCEDURAL PBR TEXTURE & MATERIAL LIBRARY
 *
 * Generates zero-dependency, seamless, anisotropic PBR texture suites on boot:
 * 1. Aerospace Titanium Hull Armor (Albedo, Normal, Roughness, Metalness)
 * 2. Carbon-Basalt Track Surface (Albedo, Normal, Roughness)
 * 3. Cratered Basalt Asteroid (Albedo, Normal, Roughness)
 * 4. Exoplanet / Gas Giant Equirectangular Map + Cloud Layer + Night Lights
 * 5. Planetary Ring Radial Cassini-Division Map
 * 6. Soft Radial Optical Glow Sprite (replaces harsh square PointsMaterial pixels)
 *
 * All textures follow strict Three.js r160+ color space standards:
 * - Albedo / Emissive maps -> THREE.SRGBColorSpace
 * - Data maps (Normal / Roughness / Metalness / AO) -> THREE.NoColorSpace
 */
import * as THREE from 'three';

export interface PBRTextureSet {
  map?: THREE.Texture;
  normalMap?: THREE.Texture;
  roughnessMap?: THREE.Texture;
  metalnessMap?: THREE.Texture;
  emissiveMap?: THREE.Texture;
  alphaMap?: THREE.Texture;
}

function hash2D(x: number, y: number, seed = 1337): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function valueNoisePeriodic(x: number, y: number, period: number, seed = 1337): number {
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
    sum += amp * valueNoisePeriodic(u * freq, v * freq, freq, seed + o * 97);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / (norm || 1);
}

/** Converts a seamless float heightfield (size x size, 0..1) into a crisp tangent-space Normal DataTexture */
function heightToNormalTexture(
  heights: Float32Array,
  size: number,
  strength: number,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const idx = (x: number, y: number) => (((y + size) % size) * size + ((x + size) % size));

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hL = heights[idx(x - 1, y)];
      const hR = heights[idx(x + 1, y)];
      const hD = heights[idx(x, y - 1)];
      const hU = heights[idx(x, y + 1)];

      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const nz = 1.0;
      const invLen = 1.0 / Math.sqrt(dx * dx + dy * dy + nz * nz);

      const offset = (y * size + x) * 4;
      data[offset] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      data[offset + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      data[offset + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      data[offset + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

class ProceduralPBRTexturesManager {
  private maxAnisotropy = 4;
  private initialized = false;
  private trackedTextures: THREE.Texture[] = [];

  private hullSet: PBRTextureSet | null = null;
  private trackSet: PBRTextureSet | null = null;
  private asteroidSet: PBRTextureSet | null = null;
  private planetSet: PBRTextureSet | null = null;
  private planetCloudMap: THREE.Texture | null = null;
  private planetRingMap: THREE.Texture | null = null;
  private particleGlowSprite: THREE.Texture | null = null;
  private hangarDeckSet: PBRTextureSet | null = null;
  private bhCoronaTexture: THREE.Texture | null = null;
  private spiralGalaxyTexture: THREE.Texture | null = null;

  public configure(renderer: THREE.WebGLRenderer) {
    const cap = renderer?.capabilities?.getMaxAnisotropy?.() || 4;
    this.maxAnisotropy = Math.min(16, Math.max(2, cap));
    this.initialized = true;
  }

  private register<T extends THREE.Texture>(tex: T): T {
    this.trackedTextures.push(tex);
    return tex;
  }

  private configureDataTex(tex: THREE.Texture, repeatX = 1, repeatY = 1, isColor = false): THREE.Texture {
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = this.maxAnisotropy;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return this.register(tex);
  }

  /**
   * 1. Aerospace Brushed Titanium Hull Plating (for Ships, Stations, Domes, Arena Megastructures)
   */
  public getHullArmorTextures(repeatX = 2, repeatY = 2): PBRTextureSet {
    if (this.hullSet) return this.hullSet;
    const size = 256;
    const height = new Float32Array(size * size);
    const roughData = new Uint8Array(size * size * 4);
    const metalData = new Uint8Array(size * size * 4);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        // Directional brushed micro-grain along fuselage
        const brush = fbmPeriodic(u * 1.5, v * 12, 8, 3, 101) * 0.14;
        const microWear = fbmPeriodic(u, v, 16, 3, 307);

        // Tech panel grid seams (major + sub-panel)
        const gx = Math.abs((u * 4) % 1 - 0.5);
        const gy = Math.abs((v * 4) % 1 - 0.5);
        const seam = gx > 0.482 || gy > 0.482 ? -0.42 : 0.0;

        // Corner micro-rivets inside panels
        const px = (u * 4) % 1;
        const py = (v * 4) % 1;
        const nearCorner =
          (px < 0.08 || px > 0.92) && (py < 0.08 || py > 0.92) &&
          Math.hypot((px < 0.5 ? px - 0.055 : px - 0.945), (py < 0.5 ? py - 0.055 : py - 0.945)) < 0.018;
        const rivet = nearCorner ? 0.28 : 0.0;

        // Subtle panel height offset
        const cellHash = hash2D(Math.floor(u * 4), Math.floor(v * 4), 55);
        const hVal = Math.max(0, Math.min(1, 0.5 + cellHash * 0.08 + brush + seam + rivet));
        height[y * size + x] = hVal;

        // Roughness: brushed panels 0.22-0.42, matte soot in seams 0.78
        const rVal = seam < 0 ? 205 : Math.round((0.20 + microWear * 0.24 + cellHash * 0.06) * 255);
        const mVal = seam < 0 ? 90 : Math.round((0.82 + (1 - microWear) * 0.16) * 255);

        const o = (y * size + x) * 4;
        roughData[o] = roughData[o + 1] = roughData[o + 2] = rVal;
        roughData[o + 3] = 255;
        metalData[o] = metalData[o + 1] = metalData[o + 2] = mVal;
        metalData[o + 3] = 255;
      }
    }

    const normalMap = this.register(heightToNormalTexture(height, size, 3.8, this.maxAnisotropy, repeatX, repeatY));
    const roughnessMap = this.configureDataTex(new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat), repeatX, repeatY, false);
    const metalnessMap = this.configureDataTex(new THREE.DataTexture(metalData, size, size, THREE.RGBAFormat), repeatX, repeatY, false);

    this.hullSet = { normalMap, roughnessMap, metalnessMap };
    return this.hullSet;
  }

  /**
   * 2. High-Speed Carbon-Basalt Racing Track Surface (anisotropic longitudinal weave + wear lanes)
   */
  public getTrackSurfaceTextures(): PBRTextureSet {
    if (this.trackSet) return this.trackSet;
    const size = 512;
    const height = new Float32Array(size * size);
    const albedoData = new Uint8Array(size * size * 4);
    const roughData = new Uint8Array(size * size * 4);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        // Carbon weave + basalt micro-grit
        const weave = (((x >> 2) + (y >> 2)) & 1) === 0 ? 0.06 : -0.06;
        const grit = fbmPeriodic(u, v, 24, 4, 809);
        // Transverse expansion joints
        const joint = Math.abs((v * 8) % 1 - 0.5) > 0.488 ? -0.35 : 0.0;
        // Longitudinal thruster slipstream polish in lanes
        const lanePolish =
          Math.exp(-Math.pow((u - 0.28) * 10, 2)) +
          Math.exp(-Math.pow((u - 0.50) * 10, 2)) +
          Math.exp(-Math.pow((u - 0.72) * 10, 2));

        height[y * size + x] = Math.max(0, Math.min(1, 0.5 + weave + (grit - 0.5) * 0.25 + joint));

        // Subtle charcoal-indigo composite base tint (keeps track colors clean while adding micro-contrast)
        const base = joint < 0 ? 18 : Math.round(32 + grit * 26 + lanePolish * 10);
        const o = (y * size + x) * 4;
        albedoData[o] = base;
        albedoData[o + 1] = Math.round(base * 1.08);
        albedoData[o + 2] = Math.round(base * 1.28);
        albedoData[o + 3] = 255;

        // Specular polish down racing lanes, gritty shoulders
        const rFloat = Math.max(0.10, Math.min(0.88, 0.46 - lanePolish * 0.26 + (grit - 0.5) * 0.25 + (joint < 0 ? 0.35 : 0)));
        const rByte = Math.round(rFloat * 255);
        roughData[o] = roughData[o + 1] = roughData[o + 2] = rByte;
        roughData[o + 3] = 255;
      }
    }

    const map = this.configureDataTex(new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat), 1, 1, true);
    const normalMap = this.register(heightToNormalTexture(height, size, 4.2, this.maxAnisotropy, 1, 1));
    const roughnessMap = this.configureDataTex(new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat), 1, 1, false);

    this.trackSet = { map, normalMap, roughnessMap };
    return this.trackSet;
  }

  /**
   * 3. Hangar / Juggernaut Armored Deck Plating (radial/hex industrial grip deck)
   */
  public getHangarDeckTextures(repeatX = 12, repeatY = 12): PBRTextureSet {
    if (this.hangarDeckSet) return this.hangarDeckSet;
    const size = 256;
    const height = new Float32Array(size * size);
    const roughData = new Uint8Array(size * size * 4);
    const albedoData = new Uint8Array(size * size * 4);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const tileU = (u * 2) % 1;
        const tileV = (v * 2) % 1;
        const seam = tileU < 0.03 || tileU > 0.97 || tileV < 0.03 || tileV > 0.97;
        const tread = (((x + y) % 16) < 3 && !seam) ? 0.14 : 0.0;
        const wear = fbmPeriodic(u, v, 10, 3, 444);

        height[y * size + x] = seam ? 0.12 : 0.55 + tread + (wear - 0.5) * 0.12;
        const lum = seam ? 26 : Math.round(52 + wear * 34 + tread * 40);
        const o = (y * size + x) * 4;
        albedoData[o] = lum;
        albedoData[o + 1] = Math.round(lum * 1.06);
        albedoData[o + 2] = Math.round(lum * 1.18);
        albedoData[o + 3] = 255;

        const rByte = seam ? 220 : Math.round((0.26 + wear * 0.34 - tread * 0.4) * 255);
        roughData[o] = roughData[o + 1] = roughData[o + 2] = Math.max(30, Math.min(245, rByte));
        roughData[o + 3] = 255;
      }
    }

    const map = this.configureDataTex(new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat), repeatX, repeatY, true);
    const normalMap = this.register(heightToNormalTexture(height, size, 4.5, this.maxAnisotropy, repeatX, repeatY));
    const roughnessMap = this.configureDataTex(new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat), repeatX, repeatY, false);

    this.hangarDeckSet = { map, normalMap, roughnessMap };
    return this.hangarDeckSet;
  }

  /**
   * 4. Cratered Space Basalt & Metallic Ore Veins (Asteroids & Debris)
   */
  public getAsteroidRockTextures(): PBRTextureSet {
    if (this.asteroidSet) return this.asteroidSet;
    const size = 256;
    const height = new Float32Array(size * size);
    const albedoData = new Uint8Array(size * size * 4);
    const roughData = new Uint8Array(size * size * 4);

    // Deterministic impact craters
    const craters: Array<{ cx: number; cy: number; r: number; depth: number }> = [];
    for (let c = 0; c < 22; c++) {
      craters.push({
        cx: hash2D(c, 1, 900),
        cy: hash2D(c, 2, 901),
        r: 0.04 + hash2D(c, 3, 902) * 0.11,
        depth: 0.25 + hash2D(c, 4, 903) * 0.45,
      });
    }

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const baseRock = fbmPeriodic(u, v, 8, 4, 711);
        const ridges = 1.0 - Math.abs(fbmPeriodic(u, v, 14, 3, 733) * 2 - 1);

        let craterOffset = 0;
        for (let c = 0; c < craters.length; c++) {
          const cr = craters[c];
          let dx = Math.abs(u - cr.cx);
          let dy = Math.abs(v - cr.cy);
          if (dx > 0.5) dx = 1 - dx;
          if (dy > 0.5) dy = 1 - dy;
          const d = Math.hypot(dx, dy) / cr.r;
          if (d < 1.28) {
            if (d < 0.85) {
              const bowl = 1 - (d / 0.85) * (d / 0.85);
              craterOffset -= bowl * cr.depth * 0.55;
            } else {
              const rim = Math.sin(((d - 0.85) / 0.43) * Math.PI);
              craterOffset += rim * cr.depth * 0.22;
            }
          }
        }

        const h = Math.max(0, Math.min(1, baseRock * 0.65 + ridges * 0.35 + craterOffset));
        height[y * size + x] = h;

        // Mineral silicate + faint metallic ore specks on ridges
        const isVein = ridges > 0.82 && baseRock > 0.48;
        const lum = Math.round(95 + h * 110);
        const o = (y * size + x) * 4;
        albedoData[o] = isVein ? Math.min(255, lum + 55) : lum;
        albedoData[o + 1] = isVein ? Math.min(255, lum + 42) : Math.round(lum * 0.98);
        albedoData[o + 2] = isVein ? Math.min(255, lum + 15) : Math.round(lum * 1.06);
        albedoData[o + 3] = 255;

        const rByte = isVein ? 75 : Math.round((0.68 + (1 - h) * 0.28) * 255);
        roughData[o] = roughData[o + 1] = roughData[o + 2] = rByte;
        roughData[o + 3] = 255;
      }
    }

    const map = this.configureDataTex(new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat), 2, 2, true);
    const normalMap = this.register(heightToNormalTexture(height, size, 6.0, this.maxAnisotropy, 2, 2));
    const roughnessMap = this.configureDataTex(new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat), 2, 2, false);

    this.asteroidSet = { map, normalMap, roughnessMap };
    return this.asteroidSet;
  }

  /**
   * 5. High-Resolution Equirectangular Gas Giant / Exoplanet Suite (Albedo, Bump/Normal, Cloud Deck, Night City/Bio Lights)
   */
  public getPlanetTextures(): {
    surface: PBRTextureSet;
    cloudMap: THREE.Texture;
    ringMap: THREE.Texture;
  } {
    if (this.planetSet && this.planetCloudMap && this.planetRingMap) {
      return {
        surface: this.planetSet,
        cloudMap: this.planetCloudMap,
        ringMap: this.planetRingMap,
      };
    }

    const w = 512;
    const h = 256;
    const height = new Float32Array(w * h);
    const albedoData = new Uint8Array(w * h * 4);
    const roughData = new Uint8Array(w * h * 4);
    const emissiveData = new Uint8Array(w * h * 4);
    const cloudData = new Uint8Array(w * h * 4);

    for (let y = 0; y < h; y++) {
      const v = y / h;
      const lat = (v - 0.5) * Math.PI;
      const polarFactor = Math.abs(Math.sin(lat));
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const warp = fbmPeriodic(u, v, 6, 4, 202);
        const jetStream = Math.sin(v * Math.PI * 14 + warp * 5.2) * 0.5 + 0.5;
        const detail = fbmPeriodic(u + warp * 0.08, v + warp * 0.04, 12, 4, 404);
        const stormEye = Math.exp(-((Math.pow((u - 0.62) * 6.5, 2)) + Math.pow((v - 0.58) * 11, 2)));

        const bandMix = jetStream * 0.6 + detail * 0.4;
        height[y * w + x] = bandMix;

        // Deep oceanic sapphire / cyan storm bands / violet twilight belts / polar ice tint
        let r = 10 + bandMix * 32 + stormEye * 150;
        let g = 38 + bandMix * 118 + stormEye * 70 + polarFactor * 45;
        let b = 88 + bandMix * 145 + stormEye * 110 + polarFactor * 65;

        // Warm ochre-gold equatorial dust belt accent
        const eqBelt = Math.exp(-Math.pow((v - 0.48) * 9, 2)) * detail;
        r += eqBelt * 95;
        g += eqBelt * 45;

        const o = (y * w + x) * 4;
        albedoData[o] = Math.min(255, Math.round(r));
        albedoData[o + 1] = Math.min(255, Math.round(g));
        albedoData[o + 2] = Math.min(255, Math.round(b));
        albedoData[o + 3] = 255;

        // Storm tops are matte clouds (rough ~0.75); lower methane oceans are glossy (~0.24)
        const rByte = Math.round((0.25 + bandMix * 0.52) * 255);
        roughData[o] = roughData[o + 1] = roughData[o + 2] = rByte;
        roughData[o + 3] = 255;

        // Bioluminescent / orbital megacity clusters along calm temperate latitudes
        const cityNoise = fbmPeriodic(u, v, 24, 3, 999);
        const cityGlow = cityNoise > 0.66 && polarFactor < 0.65 ? (cityNoise - 0.66) * 3.0 : 0;
        emissiveData[o] = Math.min(255, Math.round(cityGlow * 60));
        emissiveData[o + 1] = Math.min(255, Math.round(cityGlow * 210));
        emissiveData[o + 2] = Math.min(255, Math.round(cityGlow * 255));
        emissiveData[o + 3] = 255;

        // Cloud shell RGBA
        const cloudDensity = Math.max(0, Math.min(1, (fbmPeriodic(u + 0.3, v, 8, 4, 606) - 0.42) * 2.2));
        cloudData[o] = 225;
        cloudData[o + 1] = 242;
        cloudData[o + 2] = 255;
        cloudData[o + 3] = Math.round(cloudDensity * 195);
      }
    }

    const map = this.configureDataTex(new THREE.DataTexture(albedoData, w, h, THREE.RGBAFormat), 1, 1, true);
    const roughnessMap = this.configureDataTex(new THREE.DataTexture(roughData, w, h, THREE.RGBAFormat), 1, 1, false);
    const emissiveMap = this.configureDataTex(new THREE.DataTexture(emissiveData, w, h, THREE.RGBAFormat), 1, 1, true);

    // Custom planet normal map (non-square w x h)
    const nData = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const hL = height[y * w + ((x - 1 + w) % w)];
        const hR = height[y * w + ((x + 1) % w)];
        const hD = height[((y - 1 + h) % h) * w + x];
        const hU = height[((y + 1) % h) * w + x];
        const dx = (hL - hR) * 2.8;
        const dy = (hD - hU) * 2.8;
        const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        const o = (y * w + x) * 4;
        nData[o] = Math.round((dx * inv * 0.5 + 0.5) * 255);
        nData[o + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
        nData[o + 2] = Math.round((inv * 0.5 + 0.5) * 255);
        nData[o + 3] = 255;
      }
    }
    const normalMap = this.configureDataTex(new THREE.DataTexture(nData, w, h, THREE.RGBAFormat), 1, 1, false);

    const cloudMap = this.configureDataTex(new THREE.DataTexture(cloudData, w, h, THREE.RGBAFormat), 1, 1, true);

    // Planetary Ring 1D/2D radial Cassini-division optical texture
    const rw = 512;
    const rh = 4;
    const ringData = new Uint8Array(rw * rh * 4);
    for (let x = 0; x < rw; x++) {
      const t = x / (rw - 1);
      // Concentric ring bands + Cassini & Encke gaps
      const bands =
        Math.sin(t * 95) * 0.22 +
        Math.sin(t * 230) * 0.14 +
        Math.cos(t * 43) * 0.25 +
        0.55;
      const cassiniGap = Math.exp(-Math.pow((t - 0.62) * 28, 2));
      const enckeGap = Math.exp(-Math.pow((t - 0.84) * 55, 2));
      const edgeFade = Math.sin(t * Math.PI);
      const alpha = Math.max(0, Math.min(1, bands * edgeFade * (1 - cassiniGap * 0.92) * (1 - enckeGap * 0.85)));

      const rc = Math.round(135 + t * 85);
      const gc = Math.round(215 + bands * 30);
      const bc = Math.round(250);
      for (let y = 0; y < rh; y++) {
        const o = (y * rw + x) * 4;
        ringData[o] = rc;
        ringData[o + 1] = gc;
        ringData[o + 2] = bc;
        ringData[o + 3] = Math.round(alpha * 225);
      }
    }
    const ringMap = this.register(new THREE.DataTexture(ringData, rw, rh, THREE.RGBAFormat));
    ringMap.colorSpace = THREE.SRGBColorSpace;
    ringMap.wrapS = THREE.ClampToEdgeWrapping;
    ringMap.wrapT = THREE.RepeatWrapping;
    ringMap.anisotropy = this.maxAnisotropy;
    ringMap.needsUpdate = true;

    this.planetSet = { map, normalMap, roughnessMap, emissiveMap };
    this.planetCloudMap = cloudMap;
    this.planetRingMap = ringMap;

    return { surface: this.planetSet, cloudMap, ringMap };
  }

  /**
   * 6. Soft Optical Radial Glow Sprite (for thrusters, speed sparks, impact embers)
   */
  public getSoftGlowSprite(): THREE.Texture {
    if (this.particleGlowSprite) return this.particleGlowSprite;
    const size = 64;
    const data = new Uint8Array(size * size * 4);
    const half = (size - 1) * 0.5;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x - half) / half;
        const dy = (y - half) / half;
        const r = Math.min(1, Math.hypot(dx, dy));
        // Smooth optical Airy/Gaussian core + soft cyan-white halo
        const core = Math.exp(-r * r * 7.5);
        const halo = Math.pow(Math.max(0, 1 - r), 2.4) * 0.55;
        const alpha = Math.max(0, Math.min(1, core + halo));
        const tintBoost = core * 0.35 + 0.65;

        const o = (y * size + x) * 4;
        data[o] = Math.round(255 * (0.78 + 0.22 * core));
        data[o + 1] = Math.round(255 * (0.94 + 0.06 * core));
        data[o + 2] = Math.round(255 * Math.min(1, tintBoost + 0.35));
        data[o + 3] = Math.round(alpha * 255);
      }
    }
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    this.particleGlowSprite = this.register(tex);
    return tex;
  }

  /**
   * 7. Volumetric Sagittarius A* Coronal Haze Texture (DOM-free DataTexture)
   */
  public getVolumetricCoronaTexture(): THREE.Texture {
    if (this.bhCoronaTexture) return this.bhCoronaTexture;
    const size = 256;
    const data = new Uint8Array(size * size * 4);
    const half = (size - 1) * 0.5;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x - half) / half;
        const dy = (y - half) / half;
        const r = Math.min(1.2, Math.hypot(dx, dy));
        const angle = Math.atan2(dy, dx);
        const turb = fbmPeriodic((angle / (Math.PI * 2)) + 0.5, r * 0.85, 6, 3, 777);
        const radialFade = Math.max(0, 1 - r);
        const core = Math.exp(-r * r * 9.0);
        const mid = Math.pow(radialFade, 2.1) * (0.65 + 0.55 * turb);
        const alpha = Math.max(0, Math.min(1, core * 0.85 + mid * 0.65)) * (r < 1.0 ? 1.0 - Math.pow(r, 4.0) : 0.0);

        // Sgr A* Golden-Yellow core -> Fiery Orange -> Deep Ruby Crimson
        const red = Math.min(1, core * 1.1 + mid * 1.15);
        const green = Math.min(1, core * 0.94 + Math.pow(radialFade, 2.6) * 0.52);
        const blue = Math.min(1, core * 0.35 + Math.pow(core, 2.0) * 0.45);

        const o = (y * size + x) * 4;
        data[o] = Math.round(red * 255);
        data[o + 1] = Math.round(green * 255);
        data[o + 2] = Math.round(blue * 255);
        data[o + 3] = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
      }
    }
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    this.bhCoronaTexture = this.register(tex);
    return tex;
  }

  /**
   * 8. Distant Spiral Galaxy Texture (DOM-free DataTexture)
   */
  public getSpiralGalaxyTexture(): THREE.Texture {
    if (this.spiralGalaxyTexture) return this.spiralGalaxyTexture;
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    const half = (size - 1) * 0.5;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x - half) / half;
        const dy = (y - half) / half;
        const r = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const arm = Math.pow(0.5 + 0.5 * Math.cos(angle * 2.0 - Math.log(Math.max(0.05, r)) * 4.2), 2.2);
        const bulge = Math.exp(-r * r * 14.0);
        const disk = Math.max(0, 1.0 - r) * (0.25 + 0.75 * arm) * Math.exp(-r * 2.4);
        const alpha = Math.max(0, Math.min(1, (bulge * 0.85 + disk * 0.65) * (r < 1.0 ? 1.0 - r * r : 0.0)));

        const red = Math.min(1, bulge * 1.0 + disk * 0.55);
        const green = Math.min(1, bulge * 0.92 + disk * 0.72);
        const blue = Math.min(1, bulge * 0.82 + disk * 1.1);

        const o = (y * size + x) * 4;
        data[o] = Math.round(red * 255);
        data[o + 1] = Math.round(green * 255);
        data[o + 2] = Math.round(blue * 255);
        data[o + 3] = Math.round(alpha * 255);
      }
    }
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    this.spiralGalaxyTexture = this.register(tex);
    return tex;
  }

  public isReady(): boolean {
    return this.initialized;
  }

  public disposeAll() {
    for (const tex of this.trackedTextures) {
      tex.dispose();
    }
    this.trackedTextures = [];
    this.hullSet = null;
    this.trackSet = null;
    this.asteroidSet = null;
    this.planetSet = null;
    this.planetCloudMap = null;
    this.planetRingMap = null;
    this.particleGlowSprite = null;
    this.hangarDeckSet = null;
    this.bhCoronaTexture = null;
    this.spiralGalaxyTexture = null;
    this.initialized = false;
  }
}

export const proceduralPBR = new ProceduralPBRTexturesManager();
