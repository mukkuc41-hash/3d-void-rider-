/**
 * VOID-RIDER 3D — HDR POST-PROCESSING, IBL & ADAPTIVE PERFORMANCE PIPELINE
 *
 * Implements:
 * - Hardware vs Software WebGL (SwiftShader/llvmpipe/WARP) guard
 * - Zero-dependency PMREM Image-Based Lighting (scene.environment) so metallic & glass materials gleam realistically
 * - HDR HalfFloat MSAA EffectComposer -> Selective-Threshold UnrealBloomPass -> Cinematic Optical Pass -> OutputPass
 * - Adaptive Frame-Time Governor: automatically steps resolution/bloom down smoothly if GPU struggles, zero crashes/hangs
 * - Fence-sync afterDraw pacing for software WebGL contexts
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GraphicsQuality } from '../../types';

const CinematicOpticsShader = {
  uniforms: {
    tDiffuse: { value: null },
    uChromatic: { value: 0.0012 },
    uVignette: { value: 0.24 },
    uTime: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uChromatic;
    uniform float uVignette;
    uniform float uTime;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 dir = vUv - 0.5;
      float dist2 = dot(dir, dir);

      vec4 col;
      if (uChromatic > 0.00015) {
        vec2 offset = dir * (uChromatic * dist2 * 2.5);
        float r = texture2D(tDiffuse, clamp(vUv - offset, 0.001, 0.999)).r;
        vec4 center = texture2D(tDiffuse, vUv);
        float b = texture2D(tDiffuse, clamp(vUv + offset, 0.001, 0.999)).b;
        col = vec4(r, center.g, b, center.a);
      } else {
        col = texture2D(tDiffuse, vUv);
      }

      // Subtle optical edge vignette preserving bright central combat frame
      float vig = 1.0 - dist2 * uVignette;
      col.rgb *= clamp(vig, 0.65, 1.0);

      // Subtle temporal film dither to eliminate 8-bit dark nebula banding
      float dither = (hash12(gl_FragCoord.xy + fract(uTime * 17.3)) - 0.5) * 0.0065;
      col.rgb = max(vec3(0.0), col.rgb + dither);

      gl_FragColor = col;
    }
  `,
};

export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class RenderPipelineManager {
  public readonly isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private composer: EffectComposer | null = null;
  private renderPass: RenderPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private opticsPass: ShaderPass | null = null;
  private outputPass: OutputPass | null = null;
  private renderTarget: THREE.WebGLRenderTarget | null = null;
  private envTarget: THREE.WebGLRenderTarget | null = null;

  private width = 1280;
  private height = 720;
  private quality: GraphicsQuality = 'HIGH';

  // Adaptive FPS Governor (never lets heavy frames lock up gameplay)
  private emaFrameMs = 16.6;
  private dynamicResScale = 1.0;
  private governorCooldown = 0;
  private badFrameStreak = 0;
  private goodFrameStreak = 0;
  private pendingTimerId: number | null = null;
  private disposed = false;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    initialWidth: number,
    initialHeight: number,
    isSoftwareGl: boolean
  ) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.width = Math.max(1, initialWidth);
    this.height = Math.max(1, initialHeight);
    this.isSoftwareGl = isSoftwareGl;

    this.initEnvironmentIBL();
    this.initPostProcessing();
  }

  /**
   * Builds mandatory zero-dependency PMREM Studio + Deep-Space IBL environment map
   * so metallic ship hulls, glass domes, and carbon tracks reflect real specular highlights.
   */
  public initEnvironmentIBL(): void {
    try {
      if (this.envTarget) {
        this.envTarget.dispose();
        this.envTarget = null;
      }
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      pmrem.compileEquirectangularShader();

      const envScene = new RoomEnvironment();
      // Tune studio reflections toward cool-cyan / warm-gold space hangar bounce
      envScene.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshBasicMaterial) {
          const lum = obj.material.color.r + obj.material.color.g + obj.material.color.b;
          if (lum > 2.2) {
            obj.material.color.multiplyScalar(1.35);
          } else {
            obj.material.color.lerp(new THREE.Color(0x0b1a36), 0.55);
          }
        }
      });

      this.envTarget = pmrem.fromScene(envScene, 0.04);
      this.scene.environment = this.envTarget.texture;
      if ('environmentIntensity' in this.scene) {
        (this.scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 1.15;
      }
      envScene.dispose();
      pmrem.dispose();
    } catch (err) {
      console.warn('[VOID-RIDER Pipeline] Environment IBL setup skipped cleanly:', err);
    }
  }

  private initPostProcessing(): void {
    if (this.isSoftwareGl) {
      // Software WebGL renders cleanly via direct renderer.render() without multi-pass bottlenecks
      return;
    }

    try {
      const targetSamples = this.quality === 'ULTRA' ? 4 : this.quality === 'HIGH' ? 2 : 0;
      this.renderTarget = new THREE.WebGLRenderTarget(this.width, this.height, {
        type: THREE.HalfFloatType,
        samples: targetSamples,
      });

      this.composer = new EffectComposer(this.renderer, this.renderTarget);
      this.renderPass = new RenderPass(this.scene, this.camera);
      this.composer.addPass(this.renderPass);

      // Selective luminance HDR bloom (half resolution for huge GPU savings)
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(this.width * 0.5)), Math.max(1, Math.floor(this.height * 0.5))),
        0.52,
        0.38,
        0.86
      );
      this.composer.addPass(this.bloomPass);

      this.opticsPass = new ShaderPass(CinematicOpticsShader);
      this.composer.addPass(this.opticsPass);

      this.outputPass = new OutputPass();
      this.composer.addPass(this.outputPass);

      this.applyQualitySettings(this.quality);
    } catch (err) {
      console.warn('[VOID-RIDER Pipeline] Falling back to direct WebGL rendering:', err);
      this.disposeComposer();
    }
  }

  public applyQualitySettings(quality: GraphicsQuality): void {
    this.quality = quality;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }

    const baseRatio =
      quality === 'LOW'
        ? 1.0
        : quality === 'MEDIUM'
        ? Math.min(dpr, 1.25)
        : quality === 'HIGH'
        ? Math.min(dpr, 1.75)
        : Math.min(dpr, 2.0);

    const effectiveRatio = Math.max(0.75, baseRatio * this.dynamicResScale);
    this.renderer.setPixelRatio(effectiveRatio);

    // Shadow maps enabled for HIGH and ULTRA on real GPUs
    const enableShadows = quality === 'HIGH' || quality === 'ULTRA';
    this.renderer.shadowMap.enabled = enableShadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = enableShadows;

    if (this.composer) {
      this.composer.setPixelRatio(effectiveRatio);
      this.composer.setSize(this.width, this.height);
    }

    if (this.bloomPass) {
      if (quality === 'LOW') {
        this.bloomPass.enabled = false;
      } else if (quality === 'MEDIUM') {
        this.bloomPass.enabled = true;
        this.bloomPass.strength = 0.36;
        this.bloomPass.radius = 0.28;
        this.bloomPass.threshold = 0.92;
      } else if (quality === 'HIGH') {
        this.bloomPass.enabled = true;
        this.bloomPass.strength = 0.52;
        this.bloomPass.radius = 0.38;
        this.bloomPass.threshold = 0.86;
      } else {
        // ULTRA
        this.bloomPass.enabled = true;
        this.bloomPass.strength = 0.62;
        this.bloomPass.radius = 0.44;
        this.bloomPass.threshold = 0.82;
      }
      this.bloomPass.resolution.set(
        Math.max(1, Math.floor(this.width * 0.5)),
        Math.max(1, Math.floor(this.height * 0.5))
      );
    }

    if (this.opticsPass) {
      this.opticsPass.enabled = quality !== 'LOW';
    }
  }

  public setSize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
    }
  }

  /**
   * Updates optical camera effects (speed chromatic pulse, subtle vignette) & adaptive performance scaler.
   */
  public updateFrameMetrics(
    dt: number,
    rawDeltaMs: number,
    speedNorm: number,
    isBoosting: boolean,
    elapsedSec: number
  ): void {
    if (this.opticsPass && this.opticsPass.enabled) {
      const baseChrom = this.quality === 'ULTRA' ? 0.0011 : 0.0007;
      const boostChrom = isBoosting ? 0.0022 : 0.0;
      const speedChrom = Math.min(1, Math.max(0, speedNorm)) * 0.0009;
      this.opticsPass.uniforms.uChromatic.value = baseChrom + boostChrom + speedChrom;
      this.opticsPass.uniforms.uVignette.value = isBoosting ? 0.32 : 0.22;
      this.opticsPass.uniforms.uTime.value = elapsedSec;
    }

    // Adaptive Resolution Governor (protects against frame drops without popping)
    if (!this.isSoftwareGl && rawDeltaMs > 0 && rawDeltaMs < 250) {
      this.emaFrameMs = this.emaFrameMs * 0.92 + rawDeltaMs * 0.08;
      this.governorCooldown = Math.max(0, this.governorCooldown - dt);

      if (this.governorCooldown <= 0) {
        if (this.emaFrameMs > 26 && this.dynamicResScale > 0.78) {
          this.badFrameStreak++;
          this.goodFrameStreak = 0;
          if (this.badFrameStreak >= 45) {
            this.dynamicResScale = Math.max(0.75, this.dynamicResScale - 0.12);
            this.applyQualitySettings(this.quality);
            this.badFrameStreak = 0;
            this.governorCooldown = 3.0;
          }
        } else if (this.emaFrameMs < 15.5 && this.dynamicResScale < 1.0) {
          this.goodFrameStreak++;
          this.badFrameStreak = 0;
          if (this.goodFrameStreak >= 120) {
            this.dynamicResScale = Math.min(1.0, this.dynamicResScale + 0.08);
            this.applyQualitySettings(this.quality);
            this.goodFrameStreak = 0;
            this.governorCooldown = 4.0;
          }
        } else {
          this.badFrameStreak = Math.max(0, this.badFrameStreak - 1);
        }
      }
    }
  }

  public render(): void {
    if (this.composer && !this.isSoftwareGl && this.quality !== 'LOW') {
      try {
        this.composer.render();
        return;
      } catch (err) {
        console.warn('[VOID-RIDER Pipeline] Composer fallback to direct render:', err);
        this.disposeComposer();
      }
    }
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Software-WebGL fence pacing to avoid starving the browser UI thread
   */
  public scheduleNextFrame(tick: () => void): number {
    if (this.disposed) return 0;
    if (!this.isSoftwareGl) {
      return requestAnimationFrame(tick);
    }
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (this.disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            this.pendingTimerId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            this.pendingTimerId = window.setTimeout(tick, 80);
          }
        };
        this.pendingTimerId = window.setTimeout(poll, 5);
        return this.pendingTimerId;
      }
    } catch {
      // Fallback
    }
    return requestAnimationFrame(tick);
  }

  public handleContextRestored(): void {
    this.initEnvironmentIBL();
    this.disposeComposer();
    this.initPostProcessing();
  }

  private disposeComposer(): void {
    if (this.bloomPass) {
      this.bloomPass.dispose();
      this.bloomPass = null;
    }
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
    if (this.renderTarget) {
      this.renderTarget.dispose();
      this.renderTarget = null;
    }
    this.renderPass = null;
    this.opticsPass = null;
    this.outputPass = null;
  }

  public dispose(): void {
    this.disposed = true;
    if (this.pendingTimerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.pendingTimerId);
      this.pendingTimerId = null;
    }
    this.disposeComposer();
    if (this.envTarget) {
      this.envTarget.dispose();
      this.envTarget = null;
    }
  }
}
