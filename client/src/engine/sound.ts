import { loadAppSettings, loadArenaSettings } from '../utils/storage';

export type WeaponProfile = 'silenced' | 'rifle' | 'heavy';
export type HitSoundProfile = 'light' | 'normal' | 'heavy';

const TACTICAL_DRONES: number[][] = [
  [110.0, 164.81, 220.0, 261.63],
  [98.0, 146.83, 196.0, 246.94],
  [103.83, 155.56, 207.65, 261.63]
];

class TacticalSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambientNoiseBuffer: AudioBuffer | null = null;
  private saturatorCurve: Float32Array<ArrayBuffer> | null = null;

  public sfxEnabled = true;
  public sfxVolume = 0.4;
  public ambientEnabled = true;
  public ambientVolume = 0.2;
  public weaponProfile: WeaponProfile = 'silenced';
  public hitProfile: HitSoundProfile = 'normal';

  private ambientGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientLfo: OscillatorNode | null = null;
  private ambientRoomSource: AudioBufferSourceNode | null = null;
  private ambientTimer: number | null = null;
  private chordIndex = 0;
  private ambientRunning = false;
  private gestureBound = false;

  constructor() {
    const appPrefs = loadAppSettings();
    const arenaPrefs = loadArenaSettings();
    this.ambientEnabled = appPrefs.ambientOn;
    this.ambientVolume = appPrefs.ambientVolume;
    this.sfxEnabled = arenaPrefs.sfxOn;
    this.sfxVolume = arenaPrefs.sfxVolume;
    this.weaponProfile = arenaPrefs.weapon;
    this.hitProfile = arenaPrefs.hitSound;
    this.bindFirstGestureUnlock();
  }

  get enabled(): boolean {
    return this.sfxEnabled;
  }

  set enabled(val: boolean) {
    this.sfxEnabled = val;
  }

  public setSfxVolume(volume: number): void {
    this.sfxVolume = Math.min(1, Math.max(0, volume));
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

  /** Pre-build 3-second smooth brown/pink tactical range room-tone buffer */
  private getAmbientNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.ambientNoiseBuffer && this.ambientNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this.ambientNoiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 3.0);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.025 * white) / 1.025;
      data[i] = lastOut * 2.2;
    }
    this.ambientNoiseBuffer = buffer;
    return buffer;
  }

  private getTargetAmbientGain(): number {
    if (!this.ambientEnabled || this.ambientVolume <= 0) return 0.0001;
    return Math.max(0.0001, this.ambientVolume * 0.4);
  }

  public setAmbientVolume(volume: number): void {
    const clamped = Math.min(1, Math.max(0, volume));
    this.ambientVolume = clamped;
    const ctx = this.getOrCreateContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    if (this.ambientEnabled && clamped > 0) {
      if (!this.ambientRunning) {
        this.startAmbientLoop();
      } else if (this.ambientGain) {
        const now = ctx.currentTime;
        this.ambientGain.gain.cancelScheduledValues(now);
        this.ambientGain.gain.setTargetAtTime(this.getTargetAmbientGain(), now, 0.08);
      }
    } else if (this.ambientGain) {
      const now = ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setTargetAtTime(0.0001, now, 0.08);
    }
  }

  public setAmbientEnabled(next: boolean): void {
    this.ambientEnabled = next;
    const ctx = this.getOrCreateContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    if (next && this.ambientVolume > 0) {
      if (!this.ambientRunning) {
        this.startAmbientLoop();
      } else if (this.ambientGain) {
        const now = ctx.currentTime;
        this.ambientGain.gain.cancelScheduledValues(now);
        this.ambientGain.gain.setTargetAtTime(this.getTargetAmbientGain(), now, 0.3);
        this.scheduleNextTacticalPulse();
      }
    } else if (this.ambientGain) {
      const now = ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setTargetAtTime(0.0001, now, 0.2);
    }
  }

  private startAmbientLoop(): void {
    const ctx = this.getOrCreateContext();
    if (!ctx || this.ambientRunning) return;
    this.ambientRunning = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(650, ctx.currentTime);
    filter.Q.setValueAtTime(0.65, ctx.currentTime);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.setTargetAtTime(this.getTargetAmbientGain(), ctx.currentTime, 0.45);

    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.08, ctx.currentTime);
    lfoDepth.gain.setValueAtTime(140, ctx.currentTime);

    lfo.connect(lfoDepth);
    lfoDepth.connect(filter.frequency);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);
    lfo.start();

    // Layer 1: Subtle tactical range room-tone loop
    const roomSource = ctx.createBufferSource();
    roomSource.buffer = this.getAmbientNoiseBuffer(ctx);
    roomSource.loop = true;
    const roomGain = ctx.createGain();
    roomGain.gain.setValueAtTime(0.26, ctx.currentTime);
    roomSource.connect(roomGain);
    roomGain.connect(filter);
    roomSource.start();

    this.ambientFilter = filter;
    this.ambientGain = masterGain;
    this.ambientLfo = lfo;
    this.ambientRoomSource = roomSource;

    this.scheduleNextTacticalPulse();
    this.ambientTimer = window.setInterval(() => {
      if (this.ambientEnabled) {
        this.scheduleNextTacticalPulse();
      }
    }, 6000);
  }

  private scheduleNextTacticalPulse(): void {
    const ctx = this.ctx;
    const filter = this.ambientFilter;
    const masterGain = this.ambientGain;
    if (!ctx || !filter || !masterGain) return;

    const cycle = this.chordIndex;
    const notes = TACTICAL_DRONES[cycle % TACTICAL_DRONES.length];
    this.chordIndex += 1;

    const now = ctx.currentTime;
    const perVoicePeak = 0.42 / notes.length;

    // Layer 2: Audible competitive focus drone
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const voiceEnv = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      if (idx === 2) osc.detune.setValueAtTime(5, now);

      voiceEnv.gain.setValueAtTime(0.0001, now);
      voiceEnv.gain.linearRampToValueAtTime(perVoicePeak, now + 1.4);
      voiceEnv.gain.setValueAtTime(perVoicePeak, now + 4.4);
      voiceEnv.gain.linearRampToValueAtTime(0.0001, now + 6.6);

      osc.connect(voiceEnv);
      voiceEnv.connect(filter);
      osc.start(now);
      osc.stop(now + 6.8);
    });

    // Layer 3: Subtle rhythmic tactical pulse every 1.5s
    for (let step = 0; step < 4; step++) {
      const t = now + step * 1.5;
      const pulseOsc = ctx.createOscillator();
      const pulseGain = ctx.createGain();
      pulseOsc.type = 'sine';
      pulseOsc.frequency.setValueAtTime(step === 0 ? 110 : 82.41, t);
      pulseGain.gain.setValueAtTime(0.0001, t);
      pulseGain.gain.linearRampToValueAtTime(0.11, t + 0.04);
      pulseGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      pulseOsc.connect(pulseGain);
      pulseGain.connect(filter);
      pulseOsc.start(t);
      pulseOsc.stop(t + 0.6);
    }

    // Layer 4: Subtle tactical HUD/sonar ping every ~12s
    if (cycle % 2 === 1) {
      const ping1 = ctx.createOscillator();
      const pingGain = ctx.createGain();
      ping1.type = 'sine';
      ping1.frequency.setValueAtTime(1320, now + 1.2);
      ping1.frequency.setValueAtTime(990, now + 1.32);

      pingGain.gain.setValueAtTime(0.0001, now + 1.18);
      pingGain.gain.linearRampToValueAtTime(0.08, now + 1.21);
      pingGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);

      ping1.connect(pingGain);
      pingGain.connect(masterGain);
      ping1.start(now + 1.18);
      ping1.stop(now + 1.7);
    }
  }

  /**
   * Synthesize realistic tactical gunshot based on selected weapon profile
   */
  private fireWeapon(ctx: AudioContext, profile: WeaponProfile, gainScale = 1): void {
    const vol = gainScale * this.sfxVolume;
    if (vol <= 0.001) return;
    const now = ctx.currentTime;
    const jitter = 0.97 + Math.random() * 0.06;
    const noiseBuf = this.getNoiseBuffer(ctx);

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.getSaturatorCurve();
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.32 * vol, now);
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

      this.playBoltSnap(ctx, now + 0.009, 3600, 0.2 * vol);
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

      this.playBoltSnap(ctx, now + 0.014, 2900, 0.24 * vol);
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

    this.playBoltSnap(ctx, now + 0.018, 4600, 0.26 * vol);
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
    if (this.sfxVolume <= 0.001) return;
    const start = ctx.currentTime + 0.008;
    const jitter = 0.98 + Math.random() * 0.04;
    const impactGain = ctx.createGain();
    impactGain.gain.setValueAtTime(this.sfxVolume, start);
    impactGain.connect(ctx.destination);

    if (this.hitProfile === 'light') {
      // Light: crisp, delicate glassy pop/tick
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1650 * jitter, start);
      osc.frequency.exponentialRampToValueAtTime(2250 * jitter, start + 0.036);

      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.18, start + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0008, start + 0.042);

      osc.connect(g);
      g.connect(impactGain);
      osc.start(start);
      osc.stop(start + 0.046);
      return;
    }

    if (this.hitProfile === 'heavy') {
      // Heavy: deep sub-punch + heavy steel crunch
      const sub = ctx.createOscillator();
      const subG = ctx.createGain();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(185 * jitter, start);
      sub.frequency.exponentialRampToValueAtTime(64, start + 0.095);

      subG.gain.setValueAtTime(0.001, start);
      subG.gain.linearRampToValueAtTime(0.34, start + 0.003);
      subG.gain.exponentialRampToValueAtTime(0.001, start + 0.105);
      sub.connect(subG);
      subG.connect(impactGain);
      sub.start(start);
      sub.stop(start + 0.11);

      const ring = ctx.createOscillator();
      const ringG = ctx.createGain();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(680 * jitter, start);
      ring.frequency.exponentialRampToValueAtTime(420, start + 0.08);
      ringG.gain.setValueAtTime(0.001, start);
      ringG.gain.linearRampToValueAtTime(0.14, start + 0.002);
      ringG.gain.exponentialRampToValueAtTime(0.001, start + 0.09);
      ring.connect(ringG);
      ringG.connect(impactGain);
      ring.start(start);
      ring.stop(start + 0.095);

      const crunch = ctx.createBufferSource();
      crunch.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1350 * jitter, start);
      bp.Q.setValueAtTime(1.4, start);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.001, start);
      cg.gain.linearRampToValueAtTime(0.2, start + 0.002);
      cg.gain.exponentialRampToValueAtTime(0.001, start + 0.065);
      crunch.connect(bp);
      bp.connect(cg);
      cg.connect(impactGain);
      crunch.start(start);
      crunch.stop(start + 0.07);
      return;
    }

    // Normal: tactical metallic "chk-dink"
    const crunch = ctx.createBufferSource();
    crunch.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200 * jitter, start);
    bp.Q.setValueAtTime(1.8, start);

    const crunchGain = ctx.createGain();
    crunchGain.gain.setValueAtTime(0.001, start);
    crunchGain.gain.linearRampToValueAtTime(0.16, start + 0.002);
    crunchGain.gain.exponentialRampToValueAtTime(0.001, start + 0.042);

    crunch.connect(bp);
    bp.connect(crunchGain);
    crunchGain.connect(impactGain);
    crunch.start(start);
    crunch.stop(start + 0.046);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2700, start);
    lp.connect(impactGain);

    [1180 * jitter, 1920 * jitter].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, start + 0.058);

      const peak = i === 0 ? 0.12 : 0.075;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak, start + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0008, start + 0.064);

      osc.connect(g);
      g.connect(lp);
      osc.start(start);
      osc.stop(start + 0.068);
    });
  }

  public setHitProfile(profile: HitSoundProfile, preview = false): void {
    this.hitProfile = profile;
    if (preview) {
      const ctx = this.ensureSfxContext();
      if (ctx) {
        this.playTargetImpact(ctx);
      }
    }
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
    if (this.sfxVolume <= 0.001) return;
    const ctx = this.ensureSfxContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const finishGain = ctx.createGain();
    finishGain.gain.setValueAtTime(this.sfxVolume, now);
    finishGain.connect(ctx.destination);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);
    filter.connect(finishGain);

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
