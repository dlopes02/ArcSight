import { loadAppSettings, loadArenaSettings } from '../utils/storage';

export type WeaponProfile = 'silenced' | 'rifle' | 'heavy';

const AMBIENT_CHORDS: number[][] = [
  // Dm9 (D3, F3, A3, C4, E4)
  [146.83, 174.61, 220.0, 261.63, 329.63],
  // Bbmaj7 (Bb2, F3, A3, D4)
  [116.54, 174.61, 220.0, 293.66],
  // Fmaj9 (C3, F3, A3, G3, C4)
  [130.81, 174.61, 196.0, 220.0, 261.63],
  // Am7 (A2, E3, G3, C4)
  [110.0, 164.81, 196.0, 261.63]
];

class TacticalSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private saturatorCurve: Float32Array<ArrayBuffer> | null = null;

  public sfxEnabled = true;
  public ambientEnabled = true;
  public weaponProfile: WeaponProfile = 'silenced';

  private ambientGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientLfo: OscillatorNode | null = null;
  private ambientTimer: number | null = null;
  private chordIndex = 0;
  private ambientRunning = false;
  private gestureBound = false;

  constructor() {
    const appPrefs = loadAppSettings();
    const arenaPrefs = loadArenaSettings();
    this.ambientEnabled = appPrefs.ambientOn;
    this.sfxEnabled = arenaPrefs.sfxOn;
    this.weaponProfile = arenaPrefs.weapon;
    this.bindFirstGestureUnlock();
  }

  get enabled(): boolean {
    return this.sfxEnabled;
  }

  set enabled(val: boolean) {
    this.sfxEnabled = val;
  }

  private bindFirstGestureUnlock(): void {
    if (this.gestureBound || typeof window === 'undefined') return;
    this.gestureBound = true;

    const unlock = () => {
      const ctx = this.getOrCreateContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      if (this.ambientEnabled && !this.ambientRunning) {
        this.startAmbientLoop();
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private ensureSfxContext(): AudioContext | null {
    if (!this.sfxEnabled) return null;
    const ctx = this.getOrCreateContext();
    if (ctx && this.ambientEnabled && !this.ambientRunning) {
      this.startAmbientLoop();
    }
    return ctx;
  }

  /** Pre-build reusable white/pink-blended noise buffer for realistic gunshots */
  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.45);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Blend crisp white transient with warm pink body
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      const pink = (b0 + b1 + b2 + white * 0.1848) * 0.16;
      data[i] = white * 0.55 + pink * 0.45;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /** Soft tanh waveshaper curve for punchy gunfire transients */
  private getSaturatorCurve(): Float32Array<ArrayBuffer> {
    if (this.saturatorCurve) return this.saturatorCurve;
    const samples = 256;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * 2.4);
    }
    this.saturatorCurve = curve;
    return curve;
  }

  public setAmbientEnabled(next: boolean): void {
    this.ambientEnabled = next;
    const ctx = this.getOrCreateContext();
    if (!ctx) return;

    if (next) {
      if (!this.ambientRunning) {
        this.startAmbientLoop();
      } else if (this.ambientGain) {
        const now = ctx.currentTime;
        this.ambientGain.gain.cancelScheduledValues(now);
        this.ambientGain.gain.setTargetAtTime(0.055, now, 0.4);
      }
    } else if (this.ambientGain) {
      const now = ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setTargetAtTime(0.0001, now, 0.25);
    }
  }

  private startAmbientLoop(): void {
    const ctx = this.getOrCreateContext();
    if (!ctx || this.ambientRunning) return;
    this.ambientRunning = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380, ctx.currentTime);
    filter.Q.setValueAtTime(0.55, ctx.currentTime);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.setTargetAtTime(this.ambientEnabled ? 0.055 : 0.0001, ctx.currentTime, 0.8);

    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.07, ctx.currentTime);
    lfoDepth.gain.setValueAtTime(95, ctx.currentTime);

    lfo.connect(lfoDepth);
    lfoDepth.connect(filter.frequency);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);
    lfo.start();

    this.ambientFilter = filter;
    this.ambientGain = masterGain;
    this.ambientLfo = lfo;

    this.scheduleNextPadChord();
    this.ambientTimer = window.setInterval(() => {
      if (this.ambientEnabled) {
        this.scheduleNextPadChord();
      }
    }, 6800);
  }

  private scheduleNextPadChord(): void {
    const ctx = this.ctx;
    const filter = this.ambientFilter;
    if (!ctx || !filter) return;

    const notes = AMBIENT_CHORDS[this.chordIndex % AMBIENT_CHORDS.length];
    this.chordIndex += 1;

    const now = ctx.currentTime;
    const perNotePeak = 0.22 / notes.length;

    for (const freq of notes) {
      const oscMain = ctx.createOscillator();
      const oscWarm = ctx.createOscillator();
      const warmMix = ctx.createGain();
      const voiceEnv = ctx.createGain();

      oscMain.type = 'sine';
      oscMain.frequency.setValueAtTime(freq, now);

      oscWarm.type = 'triangle';
      oscWarm.frequency.setValueAtTime(freq, now);
      oscWarm.detune.setValueAtTime(5, now);
      warmMix.gain.setValueAtTime(0.28, now);

      voiceEnv.gain.setValueAtTime(0.0001, now);
      voiceEnv.gain.linearRampToValueAtTime(perNotePeak, now + 2.8);
      voiceEnv.gain.setValueAtTime(perNotePeak, now + 6.2);
      voiceEnv.gain.linearRampToValueAtTime(0.0001, now + 9.8);

      oscMain.connect(voiceEnv);
      oscWarm.connect(warmMix);
      warmMix.connect(voiceEnv);
      voiceEnv.connect(filter);

      oscMain.start(now);
      oscWarm.start(now);
      oscMain.stop(now + 10.0);
      oscWarm.stop(now + 10.0);
    }
  }

  /**
   * Synthesize realistic tactical gunshot based on selected weapon profile
   */
  private fireWeapon(ctx: AudioContext, profile: WeaponProfile, gainScale = 1): void {
    const now = ctx.currentTime;
    const jitter = 0.97 + Math.random() * 0.06;
    const noiseBuf = this.getNoiseBuffer(ctx);

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.getSaturatorCurve();
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.32 * gainScale, now);
    shaper.connect(outGain);
    outGain.connect(ctx.destination);

    if (profile === 'silenced') {
      // M4A1-S / Phantom: tight muted chamber punch + crisp suppressed air "chuff" + fast bolt tick
      const punch = ctx.createOscillator();
      const punchGain = ctx.createGain();
      punch.type = 'triangle';
      punch.frequency.setValueAtTime(240 * jitter, now);
      punch.frequency.exponentialRampToValueAtTime(75, now + 0.042);

      punchGain.gain.setValueAtTime(0.001, now);
      punchGain.gain.linearRampToValueAtTime(0.45, now + 0.002);
      punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
      punch.connect(punchGain);
      punchGain.connect(shaper);
      punch.start(now);
      punch.stop(now + 0.052);

      const gas = ctx.createBufferSource();
      gas.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3600 * jitter, now);
      bp.frequency.exponentialRampToValueAtTime(1250, now + 0.045);
      bp.Q.setValueAtTime(1.6, now);

      const gasGain = ctx.createGain();
      gasGain.gain.setValueAtTime(0.001, now);
      gasGain.gain.linearRampToValueAtTime(0.72, now + 0.0015);
      gasGain.gain.exponentialRampToValueAtTime(0.001, now + 0.052);

      gas.connect(bp);
      bp.connect(gasGain);
      gasGain.connect(shaper);
      gas.start(now);
      gas.stop(now + 0.06);

      this.playBoltSnap(ctx, now + 0.009, 3600, 0.2 * gainScale);
      return;
    }

    if (profile === 'rifle') {
      // CS AK-47 / Vandal: heavy chest thump + aggressive saturated mid "BARK" + sharp crack + bolt clack
      const kick = ctx.createOscillator();
      const kickGain = ctx.createGain();
      kick.type = 'sawtooth';
      kick.frequency.setValueAtTime(175 * jitter, now);
      kick.frequency.exponentialRampToValueAtTime(46, now + 0.082);

      const kickLp = ctx.createBiquadFilter();
      kickLp.type = 'lowpass';
      kickLp.frequency.setValueAtTime(520, now);

      kickGain.gain.setValueAtTime(0.001, now);
      kickGain.gain.linearRampToValueAtTime(0.78, now + 0.002);
      kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      kick.connect(kickLp);
      kickLp.connect(kickGain);
      kickGain.connect(shaper);
      kick.start(now);
      kick.stop(now + 0.095);

      // Iconic AK mid-bark
      const bark = ctx.createBufferSource();
      bark.buffer = noiseBuf;
      const barkBp = ctx.createBiquadFilter();
      barkBp.type = 'bandpass';
      barkBp.frequency.setValueAtTime(1450 * jitter, now);
      barkBp.frequency.exponentialRampToValueAtTime(680, now + 0.11);
      barkBp.Q.setValueAtTime(0.95, now);

      const barkGain = ctx.createGain();
      barkGain.gain.setValueAtTime(0.001, now);
      barkGain.gain.linearRampToValueAtTime(0.95, now + 0.002);
      barkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.125);
      bark.connect(barkBp);
      barkBp.connect(barkGain);
      barkGain.connect(shaper);
      bark.start(now);
      bark.stop(now + 0.13);

      // High-freq muzzle crack
      const crack = ctx.createBufferSource();
      crack.buffer = noiseBuf;
      const crackHp = ctx.createBiquadFilter();
      crackHp.type = 'highpass';
      crackHp.frequency.setValueAtTime(2800, now);
      const crackGain = ctx.createGain();
      crackGain.gain.setValueAtTime(0.001, now);
      crackGain.gain.linearRampToValueAtTime(0.55, now + 0.001);
      crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      crack.connect(crackHp);
      crackHp.connect(crackGain);
      crackGain.connect(shaper);
      crack.start(now);
      crack.stop(now + 0.038);

      this.playBoltSnap(ctx, now + 0.014, 2900, 0.24 * gainScale);
      return;
    }

    // Heavy: CS Desert Eagle / Sheriff hand-cannon boom + metallic slide snap + range tail
    const cannon = ctx.createOscillator();
    const cannonGain = ctx.createGain();
    cannon.type = 'sine';
    cannon.frequency.setValueAtTime(145 * jitter, now);
    cannon.frequency.exponentialRampToValueAtTime(32, now + 0.14);

    cannonGain.gain.setValueAtTime(0.001, now);
    cannonGain.gain.linearRampToValueAtTime(0.95, now + 0.002);
    cannonGain.gain.exponentialRampToValueAtTime(0.001, now + 0.155);
    cannon.connect(cannonGain);
    cannonGain.connect(shaper);
    cannon.start(now);
    cannon.stop(now + 0.16);

    const crack = ctx.createBufferSource();
    crack.buffer = noiseBuf;
    const crackBp = ctx.createBiquadFilter();
    crackBp.type = 'bandpass';
    crackBp.frequency.setValueAtTime(2150 * jitter, now);
    crackBp.frequency.exponentialRampToValueAtTime(750, now + 0.13);
    crackBp.Q.setValueAtTime(0.85, now);

    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime(0.001, now);
    crackGain.gain.linearRampToValueAtTime(1.0, now + 0.002);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.145);
    crack.connect(crackBp);
    crackBp.connect(crackGain);
    crackGain.connect(shaper);
    crack.start(now);
    crack.stop(now + 0.155);

    const tail = ctx.createBufferSource();
    tail.buffer = noiseBuf;
    const tailLp = ctx.createBiquadFilter();
    tailLp.type = 'lowpass';
    tailLp.frequency.setValueAtTime(3400 * jitter, now);
    tailLp.frequency.exponentialRampToValueAtTime(260, now + 0.22);

    const tailGain = ctx.createGain();
    tailGain.gain.setValueAtTime(0.001, now);
    tailGain.gain.linearRampToValueAtTime(0.6, now + 0.005);
    tailGain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    tail.connect(tailLp);
    tailLp.connect(tailGain);
    tailGain.connect(shaper);
    tail.start(now);
    tail.stop(now + 0.24);

    this.playBoltSnap(ctx, now + 0.018, 4600, 0.26 * gainScale);
  }

  private playBoltSnap(ctx: AudioContext, startTime: number, freq: number, peakGain: number): void {
    const snap = ctx.createBufferSource();
    snap.buffer = this.getNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freq, startTime);
    bp.Q.setValueAtTime(3.4, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.018);

    snap.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    snap.start(startTime);
    snap.stop(startTime + 0.022);
  }

  /**
   * Crisp tactical armor / steel target impact ("chk-dink") layered right after the gunshot on hit
   */
  private playTargetImpact(ctx: AudioContext): void {
    const start = ctx.currentTime + 0.008;
    const jitter = 0.98 + Math.random() * 0.04;

    // Armor crunch transient
    const crunch = ctx.createBufferSource();
    crunch.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2350 * jitter, start);
    bp.Q.setValueAtTime(1.8, start);

    const crunchGain = ctx.createGain();
    crunchGain.gain.setValueAtTime(0.001, start);
    crunchGain.gain.linearRampToValueAtTime(0.14, start + 0.002);
    crunchGain.gain.exponentialRampToValueAtTime(0.001, start + 0.038);

    crunch.connect(bp);
    bp.connect(crunchGain);
    crunchGain.connect(ctx.destination);
    crunch.start(start);
    crunch.stop(start + 0.042);

    // Subtle damped metallic headshot "dink" (low-passed so it's tactile, never shrill)
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2600, start);
    lp.connect(ctx.destination);

    [1380 * jitter, 2090 * jitter].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, start + 0.048);

      const peak = i === 0 ? 0.065 : 0.04;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak, start + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0008, start + 0.052);

      osc.connect(g);
      g.connect(lp);
      osc.start(start);
      osc.stop(start + 0.056);
    });
  }

  public setWeaponProfile(profile: WeaponProfile, preview = false): void {
    this.weaponProfile = profile;
    if (preview) {
      const ctx = this.ensureSfxContext();
      if (ctx) {
        this.fireWeapon(ctx, profile, 0.95);
        this.playTargetImpact(ctx);
      }
    }
  }

  /** Shot fired + target armor impact */
  playHit(): void {
    const ctx = this.ensureSfxContext();
    if (!ctx) return;
    this.fireWeapon(ctx, this.weaponProfile, 1.0);
    this.playTargetImpact(ctx);
  }

  /** Shot fired without target impact (missed target) */
  playMiss(): void {
    const ctx = this.ensureSfxContext();
    if (!ctx) return;
    this.fireWeapon(ctx, this.weaponProfile, 0.85);
  }

  /** Light suppressed SMG auto-fire pulse while tracking target */
  playTrackTick(): void {
    const ctx = this.ensureSfxContext();
    if (!ctx) return;
    this.fireWeapon(ctx, 'silenced', 0.45);
  }

  /** Smooth mellow Cmaj7 chime on session completion */
  playFinish(): void {
    const ctx = this.ensureSfxContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);
    filter.connect(ctx.destination);

    [261.63, 329.63, 392.0, 493.88].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.085;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.055, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.42);

      osc.connect(gain);
      gain.connect(filter);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }
}

export const soundEngine = new TacticalSoundEngine();
