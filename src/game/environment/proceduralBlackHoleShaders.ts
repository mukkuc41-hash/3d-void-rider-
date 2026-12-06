import * as THREE from 'three';

/**
 * Procedural Black Hole Shader Quality Tier
 */
export type BlackHoleShaderQuality = 'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA';

/**
 * Event Horizon Instability State
 */
export type EventHorizonState = 'NORMAL' | 'ACTIVE' | 'UNSTABLE' | 'CRITICAL' | 'COLLAPSING';

/**
 * Centralized Uniform Interface for all Black Hole Shaders
 */
export interface CentralizedBlackHoleUniforms {
  [key: string]: THREE.IUniform<any>;
  uTime: { value: number };
  uBlackHolePosition: { value: THREE.Vector3 };
  uBlackHoleRadius: { value: number };
  uGravityStrength: { value: number };
  uLensingStrength: { value: number };
  uAccretionSpeed: { value: number };
  uAccretionIntensity: { value: number };
  uPlasmaIntensity: { value: number };
  uTidalStrength: { value: number };
  uSpaghettification: { value: number };
  uEventProgress: { value: number };
  uCollapseProgress: { value: number };
  uDetonationProgress: { value: number };
  uCameraDistance: { value: number };
  uQualityLevel: { value: number }; // 0: LOW, 1: MEDIUM, 2: HIGH, 3: ULTRA
  uHorizonState: { value: number }; // 0: NORMAL, 1: ACTIVE, 2: UNSTABLE, 3: CRITICAL, 4: COLLAPSING
}

/**
 * Common GLSL Fast Noise & Relativistic Math functions
 */
const GLSL_COMMON_NOISE = /* glsl */ `
  // Fast 2D pseudo-hash
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  // Fast 2D Value Noise
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  // 3-Octave Fractional Brownian Motion (Lightweight & high-speed)
  float fbm3(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
    for (int i = 0; i < 3; i++) {
      v += a * vnoise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  // 4-Octave Domain-Warped FBM (High/Ultra Astrophysical MHD detail)
  float fbm4(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p = rot * p * 2.04;
      a *= 0.5;
    }
    return v;
  }
`;

/**
 * Creates the Centralized Uniforms object shared across all procedural shaders
 */
export function createCentralizedBlackHoleUniforms(
  initialPosition = new THREE.Vector3(0, 180, -3500),
  radius = 310
): CentralizedBlackHoleUniforms {
  return {
    uTime: { value: 0.0 },
    uBlackHolePosition: { value: initialPosition.clone() },
    uBlackHoleRadius: { value: radius },
    uGravityStrength: { value: 0.05 },
    uLensingStrength: { value: 0.1 },
    uAccretionSpeed: { value: 1.0 },
    uAccretionIntensity: { value: 1.0 },
    uPlasmaIntensity: { value: 0.0 },
    uTidalStrength: { value: 0.0 },
    uSpaghettification: { value: 0.0 },
    uEventProgress: { value: 0.0 },
    uCollapseProgress: { value: 0.0 },
    uDetonationProgress: { value: 0.0 },
    uCameraDistance: { value: 3500.0 },
    uQualityLevel: { value: 2 }, // HIGH default
    uHorizonState: { value: 0 },
  };
}

/**
 * LAYER 1: DARK SINGULARITY SHADER
 * Absolute photon-trapping pitch-black event horizon core with subtle Kerr frame-dragging
 * ergosphere sheen at extreme grazing angles (NdotV -> 0).
 */
export function createDarkSingularityMaterial(
  uniforms: CentralizedBlackHoleUniforms
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      varying vec3 vWorldPosition;

      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uGravityStrength;
      uniform float uCollapseProgress;
      uniform int uHorizonState;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      varying vec3 vWorldPosition;

      ${GLSL_COMMON_NOISE}

      void main() {
        vec3 normal = normalize(vNormal);
        vec3 viewDir = normalize(vViewPosition);

        // Absolute light trap in center; photon sphere rim shimmer only on extreme edge
        float NdotV = max(0.0, dot(normal, viewDir));
        float fresnel = pow(1.0 - NdotV, 5.2);

        float angle = atan(normal.y, normal.x);
        float shear = vnoise(vec2(angle * 6.0 - uTime * 2.4, fresnel * 8.0));
        float stateAmp = 0.14 + 0.36 * (float(uHorizonState) / 4.0);
        float edgeGlow = smoothstep(0.68, 0.995, fresnel) * stateAmp;

        vec3 rimLow = vec3(0.08, 0.015, 0.002);
        vec3 rimHigh = vec3(0.85, 0.34, 0.04);
        vec3 edgeCol = mix(rimLow, rimHigh, shear * fresnel);
        vec3 col = edgeCol * edgeGlow * (1.0 - smoothstep(0.0, 0.85, uCollapseProgress));

        gl_FragColor = vec4(clamp(col, 0.0, 2.5), 1.0);
      }
    `,
    side: THREE.FrontSide,
    depthWrite: true,
    depthTest: true,
  });
}

/**
 * LAYER 2: EVENT HORIZON MAGNETOHYDRODYNAMIC BOUNDARY SHADER
 * High-energy relativistic ergosphere ring with multi-scale plasma turbulence & frame dragging.
 */
export function createEventHorizonMaterial(
  uniforms: CentralizedBlackHoleUniforms
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPosition;

      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uGravityStrength;
      uniform float uCollapseProgress;
      uniform int uHorizonState;
      uniform int uQualityLevel;
      varying vec2 vUv;
      varying vec3 vWorldPosition;

      ${GLSL_COMMON_NOISE}

      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        float angle = atan(p.y, p.x);

        float speed = 2.0 + float(uHorizonState) * 1.4;
        float rippleFreq = 6.0 + float(uHorizonState) * 3.5;
        float ripple = sin(angle * rippleFreq - uTime * speed + r * 14.0) * 0.5 + 0.5;

        float turb = uQualityLevel >= 2
          ? fbm3(vec2(angle * 4.0 + uTime * 0.65, r * 10.0 - uTime * 2.2))
          : vnoise(vec2(angle * 5.0 + uTime, r * 10.0 - uTime * 2.0));

        // Feathered boundary profile (never hard polygon seams)
        float ring = smoothstep(0.06, 0.48, r) * smoothstep(1.0, 0.58, r);
        ring = pow(ring, 1.35);

        vec3 colCinnabar = vec3(0.92, 0.12, 0.01);
        vec3 colGold = vec3(1.0, 0.82, 0.24);
        vec3 colHotWhite = vec3(1.0, 0.97, 0.90);

        float stateFactor = clamp(float(uHorizonState) / 4.0, 0.0, 1.0);
        vec3 col = mix(colCinnabar, colGold, ripple * 0.55 + turb * 0.45);
        col = mix(col, colHotWhite, pow(ripple * turb, 2.2) * (0.45 + stateFactor * 0.65));

        float alpha = ring * (0.55 + 0.45 * turb) * (0.72 + stateFactor * 0.35);
        gl_FragColor = vec4(clamp(col, 0.0, 3.2), clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}

/**
 * LAYER 3: GRAVITATIONAL LENSING & EINSTEIN HALO SHADER
 * Simulates spacetime curvature, double-caustic Einstein glow, and gravitational redshift dispersion.
 */
export function createGravitationalLensingMaterial(
  uniforms: CentralizedBlackHoleUniforms
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewPosition;

      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uLensingStrength;
      uniform float uGravityStrength;
      uniform int uQualityLevel;
      varying vec3 vNormal;
      varying vec3 vViewPosition;

      ${GLSL_COMMON_NOISE}

      void main() {
        vec3 normal = normalize(vNormal);
        vec3 viewDir = normalize(vViewPosition);

        float NdotV = abs(dot(normal, viewDir));
        float limb = clamp(1.0 - NdotV, 0.0, 1.0);

        // Dual Einstein caustic ring + broad atmospheric spacetime warp glow
        float broadFresnel = pow(limb, 2.8);
        float einsteinCaustic = exp(-pow((limb - 0.84) * 9.5, 2.0));

        float angle = atan(normal.y, normal.x);
        float warpWave = uQualityLevel >= 2
          ? fbm3(vec2(angle * 3.0 - uTime * 0.4, limb * 6.0))
          : 0.5 + 0.5 * sin(angle * 8.0 - uTime * 1.8);

        // Relativistic chromatic dispersion: golden-white caustic, amber-crimson outer redshift
        vec3 colInnerCaustic = vec3(1.0, 0.92, 0.65);
        vec3 colOuterShift = vec3(0.95, 0.28, 0.04);
        vec3 lensColor = mix(colOuterShift, colInnerCaustic, clamp(einsteinCaustic * 0.85 + warpWave * 0.25, 0.0, 1.0));

        // Left-right Doppler asymmetry across the Einstein halo
        float dopplerBias = 1.0 + 0.35 * (-normal.x);
        lensColor *= dopplerBias;

        float intensity = (0.28 + uLensingStrength * 0.85) * (0.85 + uGravityStrength * 0.65);
        float alpha = (broadFresnel * 0.45 + einsteinCaustic * 0.68) * (0.75 + 0.25 * warpWave) * clamp(intensity, 0.0, 0.95);

        gl_FragColor = vec4(clamp(lensColor, 0.0, 3.5), clamp(alpha, 0.0, 0.88));
      }
    `,
    transparent: true,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}

/**
 * LAYER 4: PROCEDURAL RELATIVISTIC ACCRETION DISK & LENSED EINSTEIN ARC SHADER
 * Features:
 * - Differential Keplerian rotation v(r) ~ r^(-1.35)
 * - Magnetorotational Instability (MRI) sheared FBM spiral plasma filaments
 * - Physically fixed View-Space Relativistic Doppler Beaming (approaching limb incandescent golden-white, receding limb crimson-redshifted)
 * - Active uIsLensed Einstein halo shaping so upper & lower bent arcs wrap around the black hole shadow without flat intersections
 */
export function createProceduralAccretionDiskMaterial(
  uniforms: CentralizedBlackHoleUniforms,
  isLensedArc = false
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...uniforms,
      uIsLensed: { value: isLensedArc ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPosition;

      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uAccretionSpeed;
      uniform float uAccretionIntensity;
      uniform float uTidalStrength;
      uniform float uCollapseProgress;
      uniform float uIsLensed;
      uniform int uQualityLevel;
      varying vec2 vUv;
      varying vec3 vWorldPosition;

      ${GLSL_COMMON_NOISE}

      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        float theta = atan(p.y, p.x);

        // 1. Differential Keplerian orbital shear
        float safeR = clamp(r, 0.14, 1.0);
        float kepler = pow(safeR, -1.35);
        float speed = uAccretionSpeed * (1.0 + uTidalStrength * 1.85);
        float flowTime = uTime * 0.72 * speed;
        float theta_rot = theta - flowTime * kepler;

        // 2. Magnetorotational Instability (MRI) spiral arms + domain-warped FBM turbulence
        float logR = log(r * 5.5 + 1.0);
        float spiral1 = sin(theta_rot * 10.0 - logR * 18.0 + vnoise(vec2(logR * 5.0, theta_rot * 2.2)) * 3.8);
        float spiral2 = sin(theta_rot * 22.0 - logR * 30.0 + vnoise(vec2(logR * 10.0, theta_rot * 4.5)) * 2.6);

        float filaments;
        if (uQualityLevel >= 3) {
          vec2 warpUv = vec2(logR * 4.2 - flowTime * 0.25, theta_rot * 2.6);
          float turbA = fbm4(warpUv);
          float turbB = fbm3(warpUv * 2.1 + vec2(turbA * 1.8, -turbA * 1.3));
          float bands = spiral1 * 0.45 + spiral2 * 0.35 + (turbB * 2.0 - 1.0) * 0.55;
          filaments = bands * 0.5 + 0.5;
        } else if (uQualityLevel >= 2) {
          float turb = fbm3(vec2(logR * 4.0, theta_rot * 2.8));
          filaments = mix(spiral1 * 0.55 + spiral2 * 0.45, turb * 2.0 - 1.0, 0.38) * 0.5 + 0.5;
        } else if (uQualityLevel == 1) {
          filaments = (spiral1 * 0.65 + spiral2 * 0.35) * 0.5 + 0.5;
        } else {
          filaments = spiral1 * 0.42 + 0.58;
        }

        // Sharp plasma lane carving for realistic dark dust lanes between incandescent gas rings
        float laneCarve = smoothstep(0.18, 0.88, filaments);
        float fineDustGap = 1.0 - 0.32 * exp(-pow((r - 0.54) * 14.0, 2.0));

        // 3. Relativistic Doppler Beaming (FIXED in view orientation so approaching left/right limb beams steadily)
        float approachingFactor = -cos(theta + 0.35);
        float dopplerBoost = clamp(1.0 + 0.85 * approachingFactor, 0.38, 2.15);

        // 4. Blackbody Thermal Spectrum (Outer Smoked Ruby -> Crimson -> Molten Orange -> Golden Amber -> White-Hot Inner ISCO)
        vec3 colDust = vec3(0.08, 0.01, 0.002);
        vec3 colRed = vec3(0.76, 0.06, 0.005);
        vec3 colOrange = vec3(1.0, 0.34, 0.02);
        vec3 colYellow = vec3(1.0, 0.84, 0.22);
        vec3 colWhiteHot = vec3(1.0, 0.98, 0.94);

        // Shift temperature slightly hotter on Doppler-approaching side
        float thermalShift = clamp((dopplerBoost - 1.0) * 0.14, -0.1, 0.16);
        float rTemp = clamp(r - thermalShift, 0.0, 1.0);

        vec3 col;
        if (rTemp < 0.22) {
          col = mix(colWhiteHot, colYellow, smoothstep(0.10, 0.22, rTemp));
        } else if (rTemp < 0.42) {
          col = mix(colYellow, colOrange, smoothstep(0.22, 0.42, rTemp));
        } else if (rTemp < 0.70) {
          col = mix(colOrange, colRed, smoothstep(0.42, 0.70, rTemp));
        } else {
          col = mix(colRed, colDust, smoothstep(0.70, 1.0, rTemp));
        }

        // 5. EHT Sgr A* Relativistic Emission Knots orbiting along ISCO
        float sgrAKnots = pow(0.5 + 0.5 * cos(3.0 * theta - uTime * 1.15 * speed), 3.0);
        float iscoBand = smoothstep(0.08, 0.22, r) * smoothstep(0.55, 0.25, r);
        col += mix(colOrange, colWhiteHot, 0.55) * sgrAKnots * iscoBand * (1.25 + uTidalStrength * 0.65);

        // Incandescent turbulent filament highlights
        col += mix(colOrange, colYellow, 0.7) * pow(laneCarve, 2.1) * (0.75 + uTidalStrength * 0.85);
        col *= dopplerBoost * uAccretionIntensity * fineDustGap;

        // 6. Radial & Einstein Lensed Arc Shaping
        float alphaInner = smoothstep(0.08, 0.20, r);
        float alphaOuter = smoothstep(1.0, 0.64, r);
        float lensedMask = 1.0;

        if (uIsLensed > 0.5) {
          // Bent far-side halo: fades smoothly near the equator where it merges into the main disk
          float archAngle = smoothstep(-0.15, 0.65, sin(theta));
          float causticPeak = exp(-pow((r - 0.30) * 5.2, 2.0));
          lensedMask = archAngle * (0.58 + 0.62 * causticPeak);
          col *= (0.85 + causticPeak * 0.55);
        }

        float alpha = alphaInner * alphaOuter * lensedMask * (0.45 + 0.55 * laneCarve);
        alpha = clamp(alpha * (0.72 + dopplerBoost * 0.24), 0.0, 0.96);

        gl_FragColor = vec4(clamp(col, 0.0, 5.2), alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}

/**
 * LAYER 5: INNER HOT RING / PHOTON SPHERE SHADER
 * Dual caustic photon sub-ring with EHT thermal emission lobes & view-space Doppler asymmetry.
 */
export function createInnerHotRingMaterial(
  uniforms: CentralizedBlackHoleUniforms
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uTidalStrength;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        float angle = atan(p.y, p.x);

        // Sub-ring n=1 (razor edge) + n=2 (soft outer photon scatter)
        float n1 = exp(-pow((r - 0.42) * 7.2, 2.0));
        float n2 = exp(-pow((r - 0.66) * 5.0, 2.0)) * 0.55;
        float ring = (n1 + n2) * smoothstep(0.08, 0.30, r) * smoothstep(1.0, 0.72, r);

        float doppler = clamp(1.0 + 0.45 * (-cos(angle + 0.35)), 0.6, 1.55);
        float shimmer = 0.82 + 0.18 * sin(angle * 10.0 - uTime * 3.8);
        float sgrAKnots = pow(0.5 + 0.5 * sin(angle * 3.0 - uTime * 2.4), 3.0);

        vec3 colCore = vec3(1.0, 0.98, 0.92);
        vec3 colGold = vec3(1.0, 0.82, 0.18);
        vec3 colAmber = vec3(1.0, 0.42, 0.05);

        vec3 col = mix(colCore, colGold, smoothstep(0.25, 0.65, r));
        col = mix(col, colAmber, smoothstep(0.65, 0.95, r));
        col += vec3(1.0, 0.90, 0.35) * sgrAKnots * 1.4;
        col += vec3(1.0, 0.95, 0.85) * pow(shimmer, 3.0) * (0.35 + uTidalStrength * 0.8);
        col *= doppler;

        gl_FragColor = vec4(clamp(col, 0.0, 4.8), clamp(ring * shimmer * 0.96, 0.0, 1.0));
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}

/**
 * LAYER 6: PROCEDURAL PLASMA STREAMS SHADER
 * Smooth alpha-carved spiral plasma streams (zero jagged discard edges) accelerating into the horizon.
 */
export function createPlasmaStreamsMaterial(
  uniforms: CentralizedBlackHoleUniforms
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute float aStreamOffset;
      attribute float aStreamSpeed;
      varying vec2 vUv;
      varying float vOffset;
      varying float vSpeed;

      void main() {
        vUv = uv;
        vOffset = aStreamOffset;
        vSpeed = aStreamSpeed;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPlasmaIntensity;
      uniform float uTidalStrength;
      uniform int uQualityLevel;
      varying vec2 vUv;
      varying float vOffset;
      varying float vSpeed;

      ${GLSL_COMMON_NOISE}

      void main() {
        float inward = vUv.x;
        float lateral = abs(vUv.y - 0.5) * 2.0;

        float flow = inward * 14.0 - uTime * (3.2 + vSpeed * 2.2);
        float noiseStream = uQualityLevel >= 2
          ? fbm3(vec2(flow, vOffset * 10.0 + lateral * 2.5))
          : vnoise(vec2(flow, vOffset * 10.0));

        float width = pow(smoothstep(1.0, 0.05, lateral), 1.4);

        // Smooth tidal fragmentation alpha near horizon (no hard discard aliasing)
        float tearFactor = smoothstep(0.60, 0.96, inward) * (0.35 + uTidalStrength * 0.65);
        float breakUp = vnoise(vec2(inward * 28.0 - uTime * 3.5, vOffset * 17.0));
        float tearMask = smoothstep(tearFactor * 0.55 - 0.12, tearFactor * 0.55 + 0.18, breakUp);

        vec3 colDarkRed = vec3(0.45, 0.03, 0.0);
        vec3 colRed = vec3(0.88, 0.10, 0.01);
        vec3 colOrange = vec3(1.0, 0.46, 0.03);
        vec3 colYellow = vec3(1.0, 0.88, 0.22);
        vec3 colWhite = vec3(1.0, 0.98, 0.94);

        vec3 col;
        if (inward < 0.25) {
          col = mix(colDarkRed, colRed, inward * 4.0);
        } else if (inward < 0.55) {
          col = mix(colRed, colOrange, (inward - 0.25) * 3.333);
        } else if (inward < 0.82) {
          col = mix(colOrange, colYellow, (inward - 0.55) * 3.704);
        } else {
          col = mix(colYellow, colWhite, (inward - 0.82) * 5.556);
        }

        col += vec3(0.85, 0.72, 0.32) * noiseStream * 0.45;
        float endFade = smoothstep(0.0, 0.1, inward) * smoothstep(1.0, 0.90, inward);
        float alpha = width * tearMask * endFade * (0.65 + 0.35 * noiseStream) * uPlasmaIntensity;

        gl_FragColor = vec4(clamp(col, 0.0, 3.8), clamp(alpha, 0.0, 0.95));
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}

/**
 * LAYER 7: PROCEDURAL GRAVITATIONAL RINGS SHADER
 * Concentric harmonic resonance waves around the Kerr ergosphere.
 */
export function createGravitationalRingsMaterial(
  uniforms: CentralizedBlackHoleUniforms,
  ringIndex = 0
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...uniforms,
      uRingIndex: { value: ringIndex },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uGravityStrength;
      uniform int uRingIndex;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        float angle = atan(p.y, p.x);

        float phase = float(uRingIndex) * 1.57;
        float pulse = 0.5 + 0.5 * sin(angle * (4.0 + float(uRingIndex)) - uTime * (1.5 + float(uRingIndex) * 0.45) + phase);
        float ring = smoothstep(0.10, 0.45, r) * smoothstep(1.0, 0.55, r);

        vec3 colGold = vec3(1.0, 0.82, 0.20);
        vec3 colAmber = vec3(1.0, 0.55, 0.05);
        vec3 colCrimson = vec3(0.92, 0.15, 0.02);
        vec3 colViolet = vec3(0.68, 0.25, 0.95);

        vec3 col = colGold;
        if (uRingIndex == 1) col = colAmber;
        else if (uRingIndex == 2) col = colCrimson;
        else if (uRingIndex == 3) col = colViolet;

        col += vec3(1.0, 0.9, 0.5) * pow(pulse, 3.0) * 0.65;
        float alpha = ring * (0.18 + 0.34 * pulse) * (0.55 + uGravityStrength * 0.5);

        gl_FragColor = vec4(clamp(col, 0.0, 3.2), clamp(alpha, 0.0, 0.9));
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}

/**
 * LAYER 8: REUSABLE PROCEDURAL SPAGHETTIFICATION FILAMENTS SHADER
 * Longitudinal tidal elongation pointing toward uBlackHolePosition with 4-band thermal plasma gradient.
 */
export function createSpaghettificationFilamentMaterial(
  uniforms: CentralizedBlackHoleUniforms
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      uniform vec3 uBlackHolePosition;
      uniform float uSpaghettification;
      uniform float uTidalStrength;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPosition;
      varying float vTidalDist;

      ${GLSL_COMMON_NOISE}

      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vec3 toSingularity = uBlackHolePosition - worldPos.xyz;
        float dist = max(length(toSingularity), 0.001);
        vec3 dir = toSingularity / dist;

        float tidalForce = uSpaghettification * (1.0 + uTidalStrength * 2.0);
        float stretchFactor = tidalForce * clamp(800.0 / max(dist, 100.0), 0.0, 15.0);

        vec3 displacedPos = position + dir * (uv.y * stretchFactor * 40.0);

        float wave = sin(uv.y * 32.0 - uTime * 8.0) * (2.0 * uSpaghettification);
        vec3 sideAxis = normalize(cross(dir, abs(dir.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
        displacedPos += sideAxis * wave;

        vWorldPosition = (modelMatrix * vec4(displacedPos, 1.0)).xyz;
        vTidalDist = dist;

        gl_Position = projectionMatrix * viewMatrix * vec4(vWorldPosition, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSpaghettification;
      varying vec2 vUv;
      varying vec3 vWorldPosition;
      varying float vTidalDist;

      ${GLSL_COMMON_NOISE}

      void main() {
        float along = vUv.y;
        float lateral = abs(vUv.x - 0.5) * 2.0;

        float ribbon = vnoise(vec2(along * 24.0 - uTime * 6.0, lateral * 8.0));
        float coreProfile = smoothstep(1.0, 0.12, lateral);
        float tipFade = smoothstep(0.0, 0.12, along) * smoothstep(1.0, 0.88, along);

        vec3 colOuter = vec3(0.20, 0.05, 0.65);
        vec3 colMiddle = vec3(0.35, 0.85, 1.0);
        vec3 colInner = vec3(1.0, 0.35, 0.02);
        vec3 colCore = vec3(1.0, 0.98, 0.95);

        vec3 col;
        if (lateral > 0.65) {
          col = mix(colOuter, colMiddle, (1.0 - lateral) / 0.35);
        } else if (lateral > 0.25) {
          col = mix(colMiddle, colInner, (0.65 - lateral) / 0.4);
        } else {
          col = mix(colInner, colCore, (0.25 - lateral) / 0.25);
        }

        col += vec3(0.8, 0.9, 1.0) * pow(ribbon, 2.5) * 0.7;
        float alpha = coreProfile * tipFade * (0.7 + 0.3 * ribbon) * uSpaghettification;

        gl_FragColor = vec4(clamp(col, 0.0, 4.0), clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}

/**
 * COSMIC DETONATION SHADER (EVENT 40)
 * Final shockwave expansion shader with zero-division NaN guard for HDR Bloom safety.
 */
export function createCosmicDetonationMaterial(
  uniforms: CentralizedBlackHoleUniforms
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPosition;

      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uDetonationProgress;
      varying vec2 vUv;
      varying vec3 vWorldPosition;

      ${GLSL_COMMON_NOISE}

      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;

        float blast = clamp(uDetonationProgress, 0.001, 1.0);
        float ringRadius = blast;
        float ringWidth = max(0.04, 0.28 * (1.0 - blast * 0.5));

        float distFromWave = abs(r - ringRadius);
        float wave = smoothstep(ringWidth, 0.0, distFromWave);

        float angle = atan(p.y, p.x);
        float shockTurb = fbm3(vec2(angle * 10.0 + uTime * 3.5, r * 14.0 - blast * 7.0));

        vec3 colWhite = vec3(1.0, 1.0, 1.0);
        vec3 colYellow = vec3(1.0, 0.88, 0.22);
        vec3 colOrange = vec3(1.0, 0.42, 0.02);
        vec3 colRed = vec3(0.92, 0.08, 0.01);

        float s1 = max(ringRadius * 0.30, 0.002);
        float s2 = max(ringRadius * 0.35, 0.002);
        vec3 col;
        if (r < ringRadius * 0.3) {
          col = mix(colWhite, colYellow, clamp(r / s1, 0.0, 1.0));
        } else if (r < ringRadius * 0.65) {
          col = mix(colYellow, colOrange, clamp((r - ringRadius * 0.3) / s2, 0.0, 1.0));
        } else {
          col = mix(colOrange, colRed, clamp((r - ringRadius * 0.65) / s2, 0.0, 1.0));
        }

        col += colWhite * pow(shockTurb, 2.8) * 0.85;
        float alpha = wave * (0.85 + 0.15 * shockTurb) * (1.0 - blast * blast);

        gl_FragColor = vec4(clamp(col, 0.0, 5.5), clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}
