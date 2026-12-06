/**
 * VOID-RIDER 3D — PHOTOREAL COSMIC SKYBOX, BLACKBODY STARS & ATMOSPHERIC PLANETS
 *
 * Replaces flat point-dot skyboxes and linear-gradient spheres with:
 * 1. Domain-warped 3D FBM Volumetric Nebula & Galactic Core Sky-Dome
 * 2. Blackbody Kelvin Starfield Shader (circular Airy disks, scintillation, diffraction spikes)
 * 3. Multi-layer Giant Exoplanet (Normal/Roughness/Night-Lights + Cloud Shell + Rayleigh/Mie Limb Halo + Radial Cassini Rings)
 * 4. Relativistic Wormhole Horizon & Doppler-Beamed Accretion Disk
 */
import * as THREE from 'three';
import { proceduralPBR } from './ProceduralPBRTextures';

const NEBULA_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vWorldDir = normalize(position);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const NEBULA_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uAccentA;
  uniform vec3 uAccentB;
  uniform vec3 uDeepVoid;
  uniform vec3 uSunDir;
  varying vec3 vWorldDir;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    return mix(
      mix(
        mix(hash31(i + vec3(0, 0, 0)), hash31(i + vec3(1, 0, 0)), f.x),
        mix(hash31(i + vec3(0, 1, 0)), hash31(i + vec3(1, 1, 0)), f.x),
        f.y
      ),
      mix(
        mix(hash31(i + vec3(0, 0, 1)), hash31(i + vec3(1, 0, 1)), f.x),
        mix(hash31(i + vec3(0, 1, 1)), hash31(i + vec3(1, 1, 1)), f.x),
        f.y
      ),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise3(p);
      p = p * 2.03 + vec3(1.7, 9.2, 4.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);

    // Tilted galactic plane band
    float plane = exp(-pow((dir.y * 0.85 + dir.x * 0.35 + dir.z * 0.22) * 2.6, 2.0));

    // Domain-warped cosmic gas filaments
    vec3 q = vec3(
      fbm(dir * 2.4 + vec3(0.0, uTime * 0.004, 0.0)),
      fbm(dir * 2.4 + vec3(5.2, 1.3, -uTime * 0.003)),
      fbm(dir * 2.4 + vec3(-2.1, 7.8, 3.4))
    );
    float neb = fbm(dir * 3.1 + q * 1.85);
    float dustRift = smoothstep(0.42, 0.76, fbm(dir * 4.8 + q * 1.1));

    // Ionized emission layers
    float emissionA = smoothstep(0.32, 0.88, neb) * (0.35 + plane * 0.85);
    float emissionB = smoothstep(0.45, 0.92, fbm(dir * 4.2 - q * 1.5)) * (0.28 + plane * 0.72);

    vec3 col = uDeepVoid;
    col += uAccentA * emissionA * 0.42;
    col += uAccentB * emissionB * 0.38;

    // Dark interstellar dust lanes occluding bright gas
    col *= (1.0 - dustRift * plane * 0.55);

    // Subtle distant stellar haze around primary sun azimuth
    float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
    col += mix(uAccentA, vec3(1.0, 0.92, 0.82), 0.65) * pow(sunDot, 22.0) * 0.45;
    col += vec3(1.0, 0.96, 0.9) * pow(sunDot, 260.0) * 1.8;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const STAR_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vTwinkle;
  varying float vSize;

  void main() {
    vColor = aColor;
    vTwinkle = 0.76 + 0.24 * sin(uTime * 1.6 + aPhase);
    vSize = aSize;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (1800.0 / max(200.0, -mvPosition.z)), 1.5, 22.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;
  varying float vSize;

  void main() {
    vec2 p = gl_PointCoord - vec2(0.5);
    float r = length(p) * 2.0;
    if (r > 1.0) discard;

    // Circular Airy-disk core + soft optical halo
    float core = exp(-r * r * 14.0);
    float halo = exp(-r * 4.2) * 0.42;

    // Faint diffraction cross spikes on brightest supergiants
    float spike = 0.0;
    if (vSize > 2.2) {
      float sx = exp(-abs(p.y) * 32.0) * exp(-abs(p.x) * 4.5);
      float sy = exp(-abs(p.x) * 32.0) * exp(-abs(p.y) * 4.5);
      spike = (sx + sy) * 0.35;
    }

    float intensity = (core + halo + spike) * vTwinkle;
    vec3 finalCol = mix(vColor, vec3(1.0), core * 0.65);
    gl_FragColor = vec4(finalCol * intensity * 1.35, clamp(intensity, 0.0, 1.0));
  }
`;

const ATMOSPHERE_VERT = /* glsl */ `
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const ATMOSPHERE_FRAG = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uAtmoColor;
  uniform vec3 uSunsetColor;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    // BackSide shell: normal points outward; rim peaks where viewDir grazes limb
    float rim = pow(clamp(1.0 - abs(dot(viewDir, vNormalWorld)), 0.0, 1.0), 3.4);
    float sunAlign = dot(vNormalWorld, normalize(uSunDir));
    float dayMask = smoothstep(-0.35, 0.55, sunAlign);
    float terminator = exp(-pow(sunAlign * 3.2, 2.0));

    vec3 col = mix(uAtmoColor, uSunsetColor, terminator * 0.45);
    float alpha = rim * (0.14 + dayMask * 0.86) * 0.92;
    gl_FragColor = vec4(col * 1.45, alpha);
  }
`;

export class CosmicAtmosphereSystem {
  public rootGroup: THREE.Group;
  private skyDomeMat: THREE.ShaderMaterial | null = null;
  private skyDomeMesh: THREE.Mesh | null = null;
  private starMat: THREE.ShaderMaterial | null = null;
  private starPoints: THREE.Points | null = null;

  public giantPlanetMesh: THREE.Mesh | null = null;
  private cloudShellMesh: THREE.Mesh | null = null;
  private atmoHaloMesh: THREE.Mesh | null = null;
  private atmoHaloMat: THREE.ShaderMaterial | null = null;
  public planetRingsMesh: THREE.Mesh | null = null;
  public wormholeAccretionGroup: THREE.Group | null = null;

  private sunDir = new THREE.Vector3(0.35, 0.65, 0.68).normalize();
  private targetAccentA = new THREE.Color(0x00b8ff);
  private targetAccentB = new THREE.Color(0x6d28d9);
  private targetDeepVoid = new THREE.Color(0x020612);

  constructor(scene: THREE.Scene, pixelRatio = 1.5) {
    this.rootGroup = new THREE.Group();
    this.rootGroup.name = 'CosmicAtmosphere_Root';

    this.buildSkyDome();
    this.buildBlackbodyStarfield(pixelRatio);
    this.buildExoplanetSystem();
    this.buildRelativisticWormhole();

    scene.add(this.rootGroup);
  }

  private buildSkyDome(): void {
    const geo = new THREE.SphereGeometry(3200, 48, 32);
    this.skyDomeMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uAccentA: { value: new THREE.Color(0x00b8ff) },
        uAccentB: { value: new THREE.Color(0x7c3aed) },
        uDeepVoid: { value: new THREE.Color(0x020612) },
        uSunDir: { value: this.sunDir.clone() },
      },
      vertexShader: NEBULA_VERT,
      fragmentShader: NEBULA_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDomeMesh = new THREE.Mesh(geo, this.skyDomeMat);
    this.skyDomeMesh.renderOrder = -100;
    this.skyDomeMesh.frustumCulled = false;
    this.rootGroup.add(this.skyDomeMesh);
  }

  private buildBlackbodyStarfield(pixelRatio: number): void {
    const starCount = 3800;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    const phases = new Float32Array(starCount);

    // Physical stellar temperature palette (O/B blue-white -> G solar white -> K/M amber-crimson)
    const spectralPalette = [
      new THREE.Color('#9bb8ff'), // O/B Hot Blue-White
      new THREE.Color('#cad8ff'), // A White-Blue
      new THREE.Color('#f8f7ff'), // F Crisp White
      new THREE.Color('#fff2d6'), // G Solar Cream
      new THREE.Color('#ffd2a1'), // K Amber Orange
      new THREE.Color('#ffad75'), // M Red Dwarf
    ];

    for (let i = 0; i < starCount; i++) {
      const r = 1450 + Math.random() * 1450;
      const theta = Math.random() * Math.PI * 2;
      // Slightly concentrate stars toward the galactic band
      const u = Math.random() * 2 - 1;
      const bandBias = Math.random() < 0.45 ? u * 0.35 : u;
      const phi = Math.acos(Math.max(-1, Math.min(1, bandBias)));

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const pick = Math.random();
      const col =
        pick < 0.16
          ? spectralPalette[0]
          : pick < 0.36
          ? spectralPalette[1]
          : pick < 0.62
          ? spectralPalette[2]
          : pick < 0.80
          ? spectralPalette[3]
          : pick < 0.93
          ? spectralPalette[4]
          : spectralPalette[5];

      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;

      const isBrightGiant = Math.random() > 0.965;
      sizes[i] = isBrightGiant ? 2.4 + Math.random() * 1.4 : 0.7 + Math.random() * 1.4;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.starMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.max(1, pixelRatio) },
      },
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });

    this.starPoints = new THREE.Points(geo, this.starMat);
    this.starPoints.renderOrder = -90;
    this.starPoints.frustumCulled = false;
    this.rootGroup.add(this.starPoints);
  }

  private buildExoplanetSystem(): void {
    const { surface, cloudMap, ringMap } = proceduralPBR.getPlanetTextures();
    const planetPos = new THREE.Vector3(160, 360, -1750);

    // 1. Primary Planet Sphere with Normal, Roughness & Night-Side Lights
    const planetGeo = new THREE.SphereGeometry(340, 64, 48);
    const planetMat = new THREE.MeshStandardMaterial({
      map: surface.map,
      normalMap: surface.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: surface.roughnessMap,
      roughness: 0.92,
      metalness: 0.08,
      emissive: new THREE.Color(0x38bdf8),
      emissiveMap: surface.emissiveMap,
      emissiveIntensity: 0.75,
    });
    this.giantPlanetMesh = new THREE.Mesh(planetGeo, planetMat);
    this.giantPlanetMesh.position.copy(planetPos);
    this.giantPlanetMesh.receiveShadow = true;
    this.rootGroup.add(this.giantPlanetMesh);

    // 2. Drifting Cloud Shell
    const cloudGeo = new THREE.SphereGeometry(346, 56, 40);
    const cloudMat = new THREE.MeshStandardMaterial({
      map: cloudMap,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      roughness: 0.85,
      metalness: 0.0,
    });
    this.cloudShellMesh = new THREE.Mesh(cloudGeo, cloudMat);
    this.cloudShellMesh.position.copy(planetPos);
    this.rootGroup.add(this.cloudShellMesh);

    // 3. Rayleigh/Mie Atmospheric Limb Scattering Halo
    const atmoGeo = new THREE.SphereGeometry(364, 56, 40);
    this.atmoHaloMat = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: this.sunDir.clone() },
        uAtmoColor: { value: new THREE.Color(0x38bdf8) },
        uSunsetColor: { value: new THREE.Color(0xf97316) },
      },
      vertexShader: ATMOSPHERE_VERT,
      fragmentShader: ATMOSPHERE_FRAG,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    this.atmoHaloMesh = new THREE.Mesh(atmoGeo, this.atmoHaloMat);
    this.atmoHaloMesh.position.copy(planetPos);
    this.rootGroup.add(this.atmoHaloMesh);

    // 4. Radial Cassini-Divided Planetary Rings (Remap planar UVs -> polar radial UVs)
    const innerR = 405;
    const outerR = 735;
    const ringGeo = new THREE.RingGeometry(innerR, outerR, 128, 4);
    const posAttr = ringGeo.attributes.position;
    const uvAttr = ringGeo.attributes.uv;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      const rad = Math.hypot(vx, vy);
      const u = Math.max(0, Math.min(1, (rad - innerR) / (outerR - innerR)));
      const v = (Math.atan2(vy, vx) + Math.PI) / (Math.PI * 2);
      uvAttr.setXY(i, u, v);
    }
    uvAttr.needsUpdate = true;

    const ringMat = new THREE.MeshStandardMaterial({
      map: ringMap,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      roughness: 0.45,
      metalness: 0.15,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.28,
    });
    this.planetRingsMesh = new THREE.Mesh(ringGeo, ringMat);
    this.planetRingsMesh.position.copy(planetPos);
    this.planetRingsMesh.rotation.x = Math.PI / 2 + 0.36;
    this.planetRingsMesh.rotation.y = 0.22;
    this.rootGroup.add(this.planetRingsMesh);
  }

  private buildRelativisticWormhole(): void {
    this.wormholeAccretionGroup = new THREE.Group();
    const diskMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vLocalPos;
        void main() {
          vLocalPos = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vLocalPos;
        void main() {
          float r = length(vLocalPos);
          float angle = atan(vLocalPos.y, vLocalPos.x);
          float normR = clamp((r - 36.0) / 86.0, 0.0, 1.0);

          float spiral = sin(angle * 4.0 - r * 0.22 + uTime * 3.5) * 0.5 + 0.5;
          float band = sin(r * 0.45 - uTime * 5.0) * 0.5 + 0.5;
          float envelope = sin(normR * 3.14159);
          // Relativistic Doppler beaming (left side brighter cyan-white, right warm violet)
          float doppler = 0.72 + 0.48 * cos(angle + 0.4);

          vec3 innerCol = vec3(0.75, 0.96, 1.0);
          vec3 outerCol = vec3(0.78, 0.16, 1.0);
          vec3 col = mix(innerCol, outerCol, normR) * (0.65 + spiral * 0.45 + band * 0.25) * doppler;
          float alpha = envelope * (0.45 + spiral * 0.5);
          gl_FragColor = vec4(col * 1.6, clamp(alpha, 0.0, 0.95));
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const accretionDisk = new THREE.Mesh(new THREE.RingGeometry(36, 122, 96), diskMat);
    accretionDisk.name = 'accretion_disk';

    // Photon ring halo
    const photonRing = new THREE.Mesh(
      new THREE.TorusGeometry(40, 2.2, 16, 96),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.95 })
    );
    const outerCorona = new THREE.Mesh(
      new THREE.TorusGeometry(92, 1.6, 16, 96),
      new THREE.MeshBasicMaterial({ color: 0xc026d3, transparent: true, opacity: 0.55 })
    );
    const coreSphere = new THREE.Mesh(
      new THREE.SphereGeometry(37, 36, 36),
      new THREE.MeshBasicMaterial({ color: 0x000000 })
    );

    this.wormholeAccretionGroup.add(photonRing, outerCorona, accretionDisk, coreSphere);
    this.wormholeAccretionGroup.position.set(540, 320, -1250);
    this.rootGroup.add(this.wormholeAccretionGroup);
  }

  public setPixelRatio(ratio: number): void {
    if (this.starMat) {
      this.starMat.uniforms.uPixelRatio.value = Math.max(1, ratio);
    }
  }

  public setBiomeTint(accentHex: number, fogHex: number): void {
    this.targetAccentA.setHex(accentHex);
    this.targetAccentB.setHex(accentHex).offsetHSL(0.14, 0.05, -0.08);
    this.targetDeepVoid.setHex(fogHex).multiplyScalar(0.55);
  }

  public setBlackHoleFocus(isBlackHole: boolean): void {
    const showSecondaryBodies = !isBlackHole;
    if (this.giantPlanetMesh) this.giantPlanetMesh.visible = showSecondaryBodies;
    if (this.cloudShellMesh) this.cloudShellMesh.visible = showSecondaryBodies;
    if (this.atmoHaloMesh) this.atmoHaloMesh.visible = showSecondaryBodies;
    if (this.planetRingsMesh) this.planetRingsMesh.visible = showSecondaryBodies;
    if (this.wormholeAccretionGroup) this.wormholeAccretionGroup.visible = showSecondaryBodies;
  }

  public update(dt: number, elapsedSec: number, cameraPos: THREE.Vector3, farDist = 4000): void {
    // Keep sky dome & starfield centered around camera so player never approaches sky edge
    if (this.skyDomeMesh) {
      this.skyDomeMesh.position.copy(cameraPos);
      const targetScale = Math.max(1.0, (farDist * 0.8) / 3200);
      this.skyDomeMesh.scale.setScalar(targetScale);
    }
    if (this.starPoints) {
      this.starPoints.position.copy(cameraPos);
      this.starPoints.rotation.y += dt * 0.0025;
      const starScale = Math.max(1.0, (farDist * 0.72) / 3000);
      this.starPoints.scale.setScalar(starScale);
    }

    if (this.skyDomeMat) {
      this.skyDomeMat.uniforms.uTime.value = elapsedSec;
      const lerpAlpha = Math.min(1, dt * 1.8);
      this.skyDomeMat.uniforms.uAccentA.value.lerp(this.targetAccentA, lerpAlpha);
      this.skyDomeMat.uniforms.uAccentB.value.lerp(this.targetAccentB, lerpAlpha);
      this.skyDomeMat.uniforms.uDeepVoid.value.lerp(this.targetDeepVoid, lerpAlpha);
    }
    if (this.starMat) {
      this.starMat.uniforms.uTime.value = elapsedSec;
    }

    if (this.giantPlanetMesh) {
      this.giantPlanetMesh.rotation.y += dt * 0.018;
    }
    if (this.cloudShellMesh) {
      this.cloudShellMesh.rotation.y += dt * 0.028;
    }
    if (this.planetRingsMesh) {
      this.planetRingsMesh.rotation.z += dt * 0.022;
    }

    if (this.wormholeAccretionGroup) {
      const disk = this.wormholeAccretionGroup.getObjectByName('accretion_disk');
      if (disk instanceof THREE.Mesh && disk.material instanceof THREE.ShaderMaterial) {
        disk.material.uniforms.uTime.value = elapsedSec;
      }
      this.wormholeAccretionGroup.children[0].rotation.z += dt * 0.55;
      this.wormholeAccretionGroup.children[1].rotation.z -= dt * 0.35;
      const pulse = 1.0 + Math.sin(elapsedSec * 2.2) * 0.035;
      this.wormholeAccretionGroup.children[3]?.scale.setScalar(pulse);
    }
  }

  public dispose(): void {
    this.rootGroup.traverse((obj: THREE.Object3D) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach(m => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });
    this.rootGroup.clear();
  }
}
