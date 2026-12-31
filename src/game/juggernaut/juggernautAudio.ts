/**
 * VOID-RIDER 3D — JUGGERNAUT PROCEDURAL WEB AUDIO ENGINE (PHASE 21)
 * Zero external audio files required — synthesizes crisp sci-fi weapon, engine,
 * transformation, shield, overheat, component alert, and victory/defeat cues.
 */

class JuggernautAudioEngine {
  private ctx: AudioContext | null = null;
  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;
  public sfxVolume = 0.75;
  public engineVolume = 0.45;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public setPreferences(sfxVolume: number, engineVolume: number, muted: boolean) {
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    this.engineVolume = Math.max(0, Math.min(1, engineVolume));
    this.muted = muted;
    if (this.humGain && this.ctx) {
      this.humGain.gain.setTargetAtTime(muted ? 0 : 0.04 * this.engineVolume, this.ctx.currentTime, 0.05);
    }
  }

  public startEngineHum(baseFreq = 58) {
    const ctx = this.ensureContext();
    if (!ctx || this.humOsc) return;
    try {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = baseFreq;
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      gain.gain.value = 0.04 * this.engineVolume;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      this.humOsc = osc;
      this.humGain = gain;
    } catch {
      // ignore audio init error
    }
  }

  public updateEngineHum(speedRatio: number, isBoosting: boolean, stage: number) {
    if (!this.ctx || !this.humOsc || !this.humGain) return;
    if (this.muted) {
      this.humGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      return;
    }
    const clamped = Math.max(0, Math.min(2, speedRatio));
    const freq = 52 + clamped * 68 + (isBoosting ? 42 : 0) + stage * 18;
    const targetGain = (0.025 + clamped * 0.045 + (isBoosting ? 0.03 : 0)) * this.engineVolume;
    this.humOsc.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.06);
    this.humGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.06);
  }

  public stopEngineHum() {
    if (this.humOsc) {
      try {
        this.humOsc.stop();
        this.humOsc.disconnect();
      } catch {
        // ignore
      }
      this.humOsc = null;
      this.humGain = null;
    }
  }

  private playTone(
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    gainPeak: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(gainPeak * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playWeapon(delivery: 'PROJECTILE' | 'BEAM' | 'MISSILE' | 'RAIL' | 'PULSE' | 'SIEGE') {
    switch (delivery) {
      case 'RAIL':
        this.playTone('sawtooth', 980, 140, 0.16, 0.12);
        break;
      case 'BEAM':
        this.playTone('triangle', 640, 420, 0.24, 0.11);
        break;
      case 'MISSILE':
        this.playTone('square', 220, 520, 0.22, 0.07);
        break;
      case 'SIEGE':
        this.playTone('sawtooth', 180, 55, 0.28, 0.15);
        break;
      case 'PULSE':
        this.playTone('sine', 420, 95, 0.28, 0.12);
        break;
      default:
        this.playTone('triangle', 540, 180, 0.08, 0.08);
        break;
    }
  }

  public playTransform(cue: 'SHIFT_UP' | 'SHIFT_APEX' | 'SHIFT_DOWN') {
    if (cue === 'SHIFT_APEX') {
      this.playTone('sawtooth', 180, 880, 0.42, 0.14);
      setTimeout(() => this.playTone('triangle', 440, 1120, 0.35, 0.1), 110);
    } else if (cue === 'SHIFT_UP') {
      this.playTone('triangle', 220, 620, 0.28, 0.11);
    } else {
      this.playTone('sine', 460, 180, 0.22, 0.08);
    }
  }

  public playShieldHit() {
    this.playTone('sine', 780, 260, 0.1, 0.08);
  }

  public playOverheatWarning() {
    this.playTone('square', 360, 220, 0.18, 0.09);
  }

  public playRepairPulse() {
    this.playTone('sine', 420, 760, 0.22, 0.07);
  }

  public playVictory() {
    this.playTone('triangle', 440, 660, 0.24, 0.12);
    setTimeout(() => this.playTone('triangle', 660, 880, 0.38, 0.14), 160);
  }

  public playDefeat() {
    this.playTone('sawtooth', 260, 95, 0.45, 0.12);
  }

  public playManoeuvre(cue: 'WHOOSH' | 'DASH' | 'ROLL' | 'EMERGENCY' | 'FLIP') {
    switch (cue) {
      case 'DASH':
        this.playTone('sawtooth', 210, 560, 0.18, 0.09);
        break;
      case 'ROLL':
        this.playTone('triangle', 320, 620, 0.22, 0.08);
        break;
      case 'FLIP':
        this.playTone('sawtooth', 520, 180, 0.26, 0.1);
        break;
      case 'EMERGENCY':
        this.playTone('square', 680, 160, 0.25, 0.1);
        break;
      default:
        this.playTone('sine', 280, 520, 0.16, 0.07);
        break;
    }
  }

  public playBoostOverdrive() {
    this.playTone('sawtooth', 160, 720, 0.34, 0.12);
    setTimeout(() => this.playTone('triangle', 360, 940, 0.28, 0.09), 90);
  }
}

export const juggernautAudio = new JuggernautAudioEngine();
