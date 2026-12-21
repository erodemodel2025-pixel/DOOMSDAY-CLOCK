import { loadRingtoneBlob } from '../storage/storageService';
import type { TickSoundStyle } from '../types/clock';

export interface TickSoundOption {
  id: TickSoundStyle;
  name: string;
  description: string;
}

export const TICK_SOUND_STYLES: TickSoundOption[] = [
  {
    id: 'classic-analog',
    name: 'Classic Analog Tick-Tock',
    description: 'Warm alternating wooden & brass pendulum escapement',
  },
  {
    id: 'deep-mechanical',
    name: 'Deep Mechanical',
    description: 'Heavy chronometer gear click with low housing resonance',
  },
  {
    id: 'digital-futuristic',
    name: 'Digital Futuristic',
    description: 'Crisp high-precision quartz telemetry pulse',
  },
  {
    id: 'dark-cinematic',
    name: 'Dark Cinematic Doomsday',
    description: 'Deep suspenseful metallic strike with subtle sub-thump',
  },
  {
    id: 'subtle-metallic',
    name: 'Subtle Metallic',
    description: 'Quiet precision watchmaker hairspring click',
  },
];

export interface BuiltInSound {
  id: string;
  name: string;
  category: 'Classic' | 'Gentle' | 'Digital' | 'Cinematic';
  bpmHint: string;
}

export const BUILT_IN_ALARM_SOUNDS: BuiltInSound[] = [
  { id: 'classic-bell', name: 'Classic Bell', category: 'Classic', bpmHint: 'Crisp twin-strike bell' },
  { id: 'vintage-clock', name: 'Vintage Clock', category: 'Classic', bpmHint: 'Warm antique chime' },
  { id: 'mechanical-alarm', name: 'Mechanical Alarm', category: 'Classic', bpmHint: 'Rapid brass hammer ring' },
  { id: 'digital-beep', name: 'Digital Beep', category: 'Digital', bpmHint: 'Quartz 4-pulse beep' },
  { id: 'double-bell', name: 'Double Bell', category: 'Classic', bpmHint: 'Dual harmonic strike' },
  { id: 'soft-morning', name: 'Soft Morning', category: 'Gentle', bpmHint: 'Warm rising major triad' },
  { id: 'gentle-chime', name: 'Gentle Chime', category: 'Gentle', bpmHint: 'Soft pentatonic wind chime' },
  { id: 'deep-resonance', name: 'Deep Resonance', category: 'Cinematic', bpmHint: 'Low cathedral gong swell' },
  { id: 'arcade-alert', name: 'Arcade Alert', category: 'Digital', bpmHint: '8-bit square wave arpeggio' },
  { id: 'retro-digital', name: 'Retro Digital', category: 'Digital', bpmHint: '1980s dual-tone wristwatch' },
  { id: 'futuristic-pulse', name: 'Futuristic Pulse', category: 'Cinematic', bpmHint: 'Synthesized telemetry sweep' },
  { id: 'mission-alert', name: 'Mission Alert', category: 'Cinematic', bpmHint: 'Command deck two-tone klaxon' },
  { id: 'cinematic-wake', name: 'Cinematic Wake', category: 'Cinematic', bpmHint: 'Orchestral fifth brass swell' },
  { id: 'industrial-alarm', name: 'Industrial Alarm', category: 'Cinematic', bpmHint: 'Sawtooth turbine siren' },
  { id: 'crystal-chime', name: 'Crystal Chime', category: 'Gentle', bpmHint: 'High glass bell harmonics' },
  { id: 'electronic-pulse', name: 'Electronic Pulse', category: 'Digital', bpmHint: 'Rhythmic synth pulse' },
  { id: 'space-signal', name: 'Space Signal', category: 'Cinematic', bpmHint: 'Deep orbital beacon ping' },
  { id: 'rising-tone', name: 'Rising Tone', category: 'Gentle', bpmHint: 'Gradual ascending harmonic' },
  { id: 'thunder-bell', name: 'Thunder Bell', category: 'Classic', bpmHint: 'Heavy iron bell resonance' },
  { id: 'premium-wake', name: 'Premium Wake', category: 'Gentle', bpmHint: 'Balanced marimba & sine chord' },
];

export interface AmbientSoundscape {
  id: string;
  name: string;
  description: string;
}

export const AMBIENT_SOUNDSCAPES: AmbientSoundscape[] = [
  { id: 'none', name: 'Off', description: 'Silence' },
  { id: 'crimson-sub', name: 'Crimson Horizon', description: 'Low documentary tension drone' },
  { id: 'emerald-drone', name: 'Emerald Sanctum', description: 'Low gothic harmonic drone' },
  { id: 'observatory-hum', name: 'Observatory Hum', description: 'Deep warm chronometer resonance' },
  { id: 'rain-static', name: 'Soft Night Rain', description: 'Filtered gentle white-noise rain' },
  { id: 'cosmic-pad', name: 'Cosmic Horizon', description: 'Slow evolving fifth-interval pad' },
];

class AudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private activeLoopTimer: number | null = null;
  private activeCustomAudio: HTMLAudioElement | null = null;
  private activeCustomUrl: string | null = null;
  private activeMasterGain: GainNode | null = null;
  private activeSoundId: string | null = null;
  private activeVolume = 0.75;

  private ambientGain: GainNode | null = null;
  private ambientNodes: AudioNode[] = [];
  private activeAmbientId = 'none';

  private tickGain: GainNode | null = null;
  private tickVolume = 0.65;
  private tickStyle: TickSoundStyle = 'dark-cinematic';
  private masterMuted = false;

  // Persistent continuous clock ticker state (independent of countdown or routes)
  private continuousTickEnabled = false;
  private tickPausedForAlarm = false;
  private tickSchedulerTimer: number | null = null;
  private lastTickEpochSec: number | null = null;
  private lastMainTickEpochSec: number | null = null;
  private tickListeners = new Set<(epochSec: number) => void>();

  // Superhero orchestral time-up fanfare state
  private fanfareMasterGain: GainNode | null = null;
  private fanfareTimer: number | null = null;
  private fanfarePlaying = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const cleanup = () => this.dispose();
      window.addEventListener('beforeunload', cleanup);
      window.addEventListener('pagehide', cleanup);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          // Resync boundary without bursting missed ticks while tab was hidden
          this.lastTickEpochSec = Math.floor(Date.now() / 1000);
          if (this.continuousTickEnabled && !this.tickPausedForAlarm) {
            this.stopContinuousTickTimer();
            this.scheduleNextBoundaryTick(false);
          }
        }
      });
    }
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public dispose(): void {
    this.stopContinuousTickTimer();
    this.stopTimeUpAlarm();
    this.stopAlarm();
    this.stopAmbient();
    if (this.ctx) {
      try {
        void this.ctx.close();
      } catch {
        // Ignore close errors during page teardown
      }
      this.ctx = null;
    }
  }

  public unlockAudio(): boolean {
    try {
      const ctx = this.ensureContext();
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      return true;
    } catch {
      return false;
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.12);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.012));
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public setMasterMuted(muted: boolean): void {
    this.masterMuted = muted;
    if (this.tickGain && this.ctx) {
      this.tickGain.gain.setTargetAtTime(
        muted ? 0 : 1,
        this.ctx.currentTime,
        0.02
      );
    }
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(
        muted ? 0 : this.lastAmbientVolume * 0.35,
        this.ctx.currentTime,
        0.04
      );
    }
    if (this.fanfareMasterGain && this.ctx) {
      this.fanfareMasterGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.02);
    }
  }

  public isMasterMuted(): boolean {
    return this.masterMuted;
  }

  public setTickVolume(volume: number): void {
    this.tickVolume = Math.max(0, Math.min(1, volume));
    if (this.tickGain && this.ctx) {
      this.tickGain.gain.setTargetAtTime(
        this.masterMuted ? 0 : 1,
        this.ctx.currentTime,
        0.02
      );
    }
  }

  public setTickStyle(style: TickSoundStyle): void {
    this.tickStyle = style;
  }

  public getTickStyle(): TickSoundStyle {
    return this.tickStyle;
  }

  public getTickVolume(): number {
    return this.tickVolume;
  }

  public isContinuousTickEnabled(): boolean {
    return this.continuousTickEnabled;
  }

  /**
   * Starts or stops the persistent wall-clock-synchronized 1Hz tick engine.
   * Safe to call repeatedly across rerenders/theme switches — will never create duplicate timers.
   */
  public setContinuousTickEnabled(enabled: boolean): void {
    this.continuousTickEnabled = enabled;
    if (enabled) {
      this.unlockAudio();
      if (!this.tickPausedForAlarm && this.tickSchedulerTimer === null) {
        this.scheduleNextBoundaryTick(true);
      }
    } else {
      this.stopContinuousTickTimer();
    }
  }

  public pauseTickingForAlarm(): void {
    this.tickPausedForAlarm = true;
    this.stopContinuousTickTimer();
  }

  public resumeTickingAfterAlarm(): void {
    this.tickPausedForAlarm = false;
    if (this.continuousTickEnabled && this.tickSchedulerTimer === null) {
      this.scheduleNextBoundaryTick(false);
    }
  }

  public subscribeTick(listener: (epochSec: number) => void): () => void {
    this.tickListeners.add(listener);
    return () => {
      this.tickListeners.delete(listener);
    };
  }

  private stopContinuousTickTimer(): void {
    if (this.tickSchedulerTimer !== null) {
      window.clearTimeout(this.tickSchedulerTimer);
      this.tickSchedulerTimer = null;
    }
  }

  private scheduleNextBoundaryTick(immediateCurrentSecond: boolean): void {
    if (!this.continuousTickEnabled || this.tickPausedForAlarm) return;

    const nowMs = Date.now();
    const currentSec = Math.floor(nowMs / 1000);

    if (immediateCurrentSecond && this.lastTickEpochSec !== currentSec) {
      this.lastTickEpochSec = currentSec;
      this.playTickWithStyle(this.tickStyle, currentSec % 2 === 1, this.tickVolume);
      this.tickListeners.forEach((cb) => cb(currentSec));
    }

    const delayMs = Math.max(15, 1000 - (nowMs % 1000) + 4);
    this.tickSchedulerTimer = window.setTimeout(() => {
      this.tickSchedulerTimer = null;
      if (!this.continuousTickEnabled || this.tickPausedForAlarm) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        this.scheduleNextBoundaryTick(false);
        return;
      }

      const sec = Math.floor(Date.now() / 1000);
      if (this.lastTickEpochSec !== sec) {
        this.lastTickEpochSec = sec;
        this.playTickWithStyle(this.tickStyle, sec % 2 === 1, this.tickVolume);
        this.tickListeners.forEach((cb) => cb(sec));
      }
      this.scheduleNextBoundaryTick(false);
    }, delayMs);
  }

  /**
   * Fires a single deduplicated tick for the Main Precision Clock (independent from Doomsday Clock).
   */
  public triggerMainClockTick(epochSec: number, style: TickSoundStyle, volume: number): void {
    if (this.masterMuted || volume <= 0.005) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    if (this.lastMainTickEpochSec === epochSec) return;
    this.lastMainTickEpochSec = epochSec;
    this.playTickWithStyle(style, epochSec % 2 === 1, volume);
  }

  /**
   * Plays a mechanical tick in the currently selected Doomsday style.
   */
  public playMechanicalTick(isTock = false, volumeOverride?: number): void {
    this.playTickWithStyle(this.tickStyle, isTock, volumeOverride ?? this.tickVolume);
  }

  /**
   * Synthesizes one crisp tick in any of the 5 authentic clock sound styles,
   * reusing the single shared AudioContext instance to avoid overhead or overlapping contexts.
   */
  public playTickWithStyle(
    style: TickSoundStyle,
    isTock = false,
    volumeOverride?: number
  ): void {
    if (this.masterMuted) return;
    try {
      const ctx = this.ensureContext();
      if (ctx.state === 'suspended') {
        return;
      }
      if (!this.tickGain) {
        this.tickGain = ctx.createGain();
        this.tickGain.gain.value = this.masterMuted ? 0 : 1;
        this.tickGain.connect(ctx.destination);
      }

      const vol =
        volumeOverride !== undefined
          ? Math.max(0, Math.min(1, volumeOverride))
          : this.tickVolume;
      if (vol <= 0.005) return;

      const now = ctx.currentTime;

      if (style === 'digital-futuristic') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(isTock ? 1480 : 1760, now);
        osc.frequency.exponentialRampToValueAtTime(isTock ? 920 : 1120, now + 0.028);
        g.gain.setValueAtTime(vol * 0.28, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
        osc.connect(g);
        g.connect(this.tickGain);
        osc.start(now);
        osc.stop(now + 0.042);
        return;
      }

      if (style === 'subtle-metallic') {
        const noiseSrc = ctx.createBufferSource();
        noiseSrc.buffer = this.getNoiseBuffer(ctx);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(isTock ? 3800 : 4400, now);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(vol * 0.26, now);
        nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
        noiseSrc.connect(hp);
        hp.connect(nGain);
        nGain.connect(this.tickGain);
        noiseSrc.start(now);
        noiseSrc.stop(now + 0.022);

        const osc = ctx.createOscillator();
        const oGain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isTock ? 2200 : 2650, now);
        oGain.gain.setValueAtTime(vol * 0.14, now);
        oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
        osc.connect(oGain);
        oGain.connect(this.tickGain);
        osc.start(now);
        osc.stop(now + 0.02);
        return;
      }

      if (style === 'classic-analog') {
        const noiseSrc = ctx.createBufferSource();
        noiseSrc.buffer = this.getNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(isTock ? 1650 : 2150, now);
        bp.Q.setValueAtTime(3.6, now);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(vol * 0.42, now);
        nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
        noiseSrc.connect(bp);
        bp.connect(nGain);
        nGain.connect(this.tickGain);
        noiseSrc.start(now);
        noiseSrc.stop(now + 0.032);

        const osc = ctx.createOscillator();
        const oGain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isTock ? 690 : 860, now);
        osc.frequency.exponentialRampToValueAtTime(isTock ? 220 : 280, now + 0.022);
        oGain.gain.setValueAtTime(vol * 0.28, now);
        oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
        osc.connect(oGain);
        oGain.connect(this.tickGain);
        osc.start(now);
        osc.stop(now + 0.032);
        return;
      }

      if (style === 'deep-mechanical') {
        const noiseSrc = ctx.createBufferSource();
        noiseSrc.buffer = this.getNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(isTock ? 1280 : 1580, now);
        bp.Q.setValueAtTime(2.8, now);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(vol * 0.55, now);
        nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
        noiseSrc.connect(bp);
        bp.connect(nGain);
        nGain.connect(this.tickGain);
        noiseSrc.start(now);
        noiseSrc.stop(now + 0.05);

        const sub = ctx.createOscillator();
        const sGain = ctx.createGain();
        sub.type = 'triangle';
        sub.frequency.setValueAtTime(isTock ? 210 : 250, now);
        sub.frequency.exponentialRampToValueAtTime(52, now + 0.052);
        sGain.gain.setValueAtTime(vol * 0.34, now);
        sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
        sub.connect(sGain);
        sGain.connect(this.tickGain);
        sub.start(now);
        sub.stop(now + 0.068);
        return;
      }

      // Default: 'dark-cinematic' Doomsday ticking
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isTock ? 2350 : 3200, now);
      bp.Q.setValueAtTime(4.8, now);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(vol * 0.48, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

      noiseSrc.connect(bp);
      bp.connect(nGain);
      nGain.connect(this.tickGain);
      noiseSrc.start(now);
      noiseSrc.stop(now + 0.045);

      const osc = ctx.createOscillator();
      const oGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isTock ? 940 : 1260, now);
      osc.frequency.exponentialRampToValueAtTime(isTock ? 280 : 360, now + 0.024);

      oGain.gain.setValueAtTime(vol * 0.24, now);
      oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

      osc.connect(oGain);
      oGain.connect(this.tickGain);
      osc.start(now);
      osc.stop(now + 0.032);

      const sub = ctx.createOscillator();
      const sGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(isTock ? 145 : 175, now);
      sub.frequency.exponentialRampToValueAtTime(52, now + 0.046);

      sGain.gain.setValueAtTime(vol * 0.26, now);
      sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.056);

      sub.connect(sGain);
      sGain.connect(this.tickGain);
      sub.start(now);
      sub.stop(now + 0.064);
    } catch {
      // Ignore if AudioContext cannot start prior to user gesture
    }
  }

  /**
   * Original Marvel-inspired orchestral superhero cinematic time-up fanfare:
   * Combines sub-bass impact drop, taiko percussion, sweeping synthesized brass ensemble chords,
   * heroic fifth horn fanfare motif, and golden harmonic shimmer — zero copyrighted samples.
   */
  public playSuperheroTimeUpFanfare(): { ok: boolean; error?: string } {
    this.stopTimeUpAlarm();
    try {
      const ctx = this.ensureContext();
      const master = ctx.createGain();
      master.gain.setValueAtTime(this.masterMuted ? 0 : 0.85, ctx.currentTime);
      master.connect(ctx.destination);
      this.fanfareMasterGain = master;
      this.fanfarePlaying = true;

      const now = ctx.currentTime;

      // Helper for cinematic filtered brass note
      const brass = (freq: number, startSec: number, durSec: number, amp = 0.22) => {
        const s = now + startSec;
        const e = s + durSec;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(420, s);
        filter.frequency.exponentialRampToValueAtTime(2400, s + Math.min(0.45, durSec * 0.35));
        filter.frequency.exponentialRampToValueAtTime(900, e);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, s);
        g.gain.linearRampToValueAtTime(amp, s + Math.min(0.18, durSec * 0.25));
        g.gain.setValueAtTime(amp * 0.82, Math.max(s + 0.2, e - 0.25));
        g.gain.exponentialRampToValueAtTime(0.0001, e);

        [-6, 0, 6].forEach((detuneCents) => {
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, s);
          osc.detune.setValueAtTime(detuneCents, s);
          osc.connect(filter);
          osc.start(s);
          osc.stop(e + 0.05);
        });

        filter.connect(g);
        g.connect(master);
      };

      // Helper for taiko / cinematic orchestral impact drum
      const impact = (startSec: number, pitchHz = 115, amp = 0.6) => {
        const s = now + startSec;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(pitchHz, s);
        osc.frequency.exponentialRampToValueAtTime(30, s + 0.55);
        g.gain.setValueAtTime(amp, s);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.72);
        osc.connect(g);
        g.connect(master);
        osc.start(s);
        osc.stop(s + 0.76);
      };

      // 1. Opening impact & electronic riser sting (t = 0)
      impact(0, 125, 0.75);
      brass(73.42, 0.04, 2.1, 0.24); // D2 sub brass
      brass(146.83, 0.08, 2.0, 0.18); // D3
      brass(220.0, 0.14, 1.9, 0.15); // A3 fifth

      // 2. Rhythmic orchestral taiko hits
      [0.9, 1.5, 2.1, 2.7, 3.0, 3.3, 3.85].forEach((t, idx) => {
        impact(t, idx % 2 === 0 ? 110 : 88, 0.52);
      });

      // 3. Harmonic progression: D minor -> Bb major -> C major -> Triumphant D5 power resolve
      // Chord 2: Bb (1.8s)
      brass(116.54, 1.8, 1.25, 0.22); // Bb2
      brass(233.08, 1.82, 1.2, 0.16); // Bb3
      // Chord 3: C (3.0s)
      brass(130.81, 3.0, 0.95, 0.24); // C3
      brass(261.63, 3.02, 0.9, 0.17); // C4
      // Final heroic climax D power chord (3.95s - 6.8s)
      brass(73.42, 3.95, 2.8, 0.28); // D2
      brass(146.83, 3.95, 2.7, 0.22); // D3
      brass(220.0, 3.98, 2.6, 0.2); // A3
      brass(293.66, 4.0, 2.6, 0.18); // D4

      // 4. Heroic rising French horn melody motif
      brass(293.66, 0.55, 0.55, 0.18); // D4
      brass(349.23, 1.15, 0.65, 0.18); // F4
      brass(392.0, 1.85, 0.6, 0.2); // G4
      brass(440.0, 2.45, 0.55, 0.22); // A4
      brass(523.25, 3.05, 0.8, 0.22); // C5
      brass(587.33, 3.95, 2.5, 0.24); // D5 triumph hold

      // 5. Shimmering upper golden harmonic chime
      [587.33, 880.0, 1174.66].forEach((f, idx) => {
        this.tone(ctx, master, f, 3.95 + idx * 0.08, 2.4, 'sine', 0.14);
      });

      this.fanfareTimer = window.setTimeout(() => {
        this.stopTimeUpAlarm();
      }, 7200);

      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to start alarm fanfare',
      };
    }
  }

  public isTimeUpAlarmPlaying(): boolean {
    return this.fanfarePlaying;
  }

  public stopTimeUpAlarm(): void {
    this.fanfarePlaying = false;
    if (this.fanfareTimer !== null) {
      window.clearTimeout(this.fanfareTimer);
      this.fanfareTimer = null;
    }
    if (this.fanfareMasterGain) {
      try {
        this.fanfareMasterGain.disconnect();
      } catch {
        // Ignore
      }
      this.fanfareMasterGain = null;
    }
  }

  public getCurrentPlayingId(): string | null {
    return this.activeSoundId;
  }

  public setAlarmVolume(volume: number): void {
    this.activeVolume = Math.max(0, Math.min(1, volume));
    if (this.activeMasterGain && this.ctx) {
      this.activeMasterGain.gain.setTargetAtTime(this.activeVolume, this.ctx.currentTime, 0.03);
    }
    if (this.activeCustomAudio) {
      this.activeCustomAudio.volume = this.activeVolume;
    }
  }

  public stopAlarm(): void {
    if (this.activeLoopTimer !== null) {
      window.clearInterval(this.activeLoopTimer);
      this.activeLoopTimer = null;
    }
    if (this.activeMasterGain) {
      try {
        this.activeMasterGain.disconnect();
      } catch {
        // Ignore
      }
      this.activeMasterGain = null;
    }
    if (this.activeCustomAudio) {
      try {
        this.activeCustomAudio.pause();
        this.activeCustomAudio.currentTime = 0;
      } catch {
        // Ignore
      }
      this.activeCustomAudio = null;
    }
    if (this.activeCustomUrl) {
      URL.revokeObjectURL(this.activeCustomUrl);
      this.activeCustomUrl = null;
    }
    this.activeSoundId = null;
  }

  public async playAlarm(
    soundId: string,
    volume: number,
    options: { loop: boolean } = { loop: true }
  ): Promise<{ ok: boolean; error?: string }> {
    this.stopAlarm();
    this.activeVolume = Math.max(0, Math.min(1, volume));
    this.activeSoundId = soundId;

    if (soundId.startsWith('custom:')) {
      try {
        const blob = await loadRingtoneBlob(soundId);
        if (!blob) {
          return this.playBuiltIn('classic-bell', this.activeVolume, options.loop);
        }
        const url = URL.createObjectURL(blob);
        this.activeCustomUrl = url;
        const audio = new Audio(url);
        audio.loop = options.loop;
        audio.volume = this.activeVolume;
        this.activeCustomAudio = audio;
        await audio.play();
        if (!options.loop) {
          audio.onended = () => {
            if (this.activeSoundId === soundId) {
              this.stopAlarm();
            }
          };
        }
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Browser blocked audio autoplay until interaction.',
        };
      }
    }

    return this.playBuiltIn(soundId, this.activeVolume, options.loop);
  }

  private playBuiltIn(
    soundId: string,
    volume: number,
    loop: boolean
  ): { ok: boolean; error?: string } {
    try {
      const ctx = this.ensureContext();
      const master = ctx.createGain();
      master.gain.setValueAtTime(volume, ctx.currentTime);
      master.connect(ctx.destination);
      this.activeMasterGain = master;

      const triggerOnce = () => {
        if (!this.activeMasterGain || this.activeSoundId !== soundId) return;
        this.renderSynthPattern(ctx, master, soundId);
      };

      triggerOnce();

      if (loop) {
        const intervalMs = this.getPatternDurationMs(soundId);
        this.activeLoopTimer = window.setInterval(triggerOnce, intervalMs);
      } else {
        const duration = this.getPatternDurationMs(soundId);
        this.activeLoopTimer = window.setTimeout(() => {
          if (this.activeSoundId === soundId) {
            this.stopAlarm();
          }
        }, duration);
      }

      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Audio playback failed.',
      };
    }
  }

  private getPatternDurationMs(soundId: string): number {
    switch (soundId) {
      case 'digital-beep':
      case 'mechanical-alarm':
      case 'industrial-alarm':
        return 1200;
      case 'deep-resonance':
      case 'cinematic-wake':
      case 'space-signal':
      case 'thunder-bell':
        return 2600;
      default:
        return 1800;
    }
  }

  private tone(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType = 'sine',
    peakGain = 0.45,
    endFreq?: number
  ): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const start = ctx.currentTime + startOffset;
    const end = start + duration;

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), end);
    }

    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peakGain, start + Math.min(0.03, duration * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(end + 0.02);
  }

  private renderSynthPattern(ctx: AudioContext, dest: AudioNode, id: string): void {
    switch (id) {
      case 'classic-bell':
        this.tone(ctx, dest, 1046.5, 0, 0.55, 'triangle', 0.5);
        this.tone(ctx, dest, 2093, 0, 0.35, 'sine', 0.2);
        this.tone(ctx, dest, 1046.5, 0.32, 0.65, 'triangle', 0.5);
        break;
      case 'vintage-clock':
        this.tone(ctx, dest, 659.25, 0, 0.45, 'sine', 0.45);
        this.tone(ctx, dest, 523.25, 0.35, 0.6, 'sine', 0.45);
        this.tone(ctx, dest, 587.33, 0.72, 0.45, 'sine', 0.4);
        break;
      case 'mechanical-alarm':
        for (let i = 0; i < 8; i++) {
          this.tone(ctx, dest, 1320 + (i % 2) * 180, i * 0.08, 0.07, 'square', 0.24);
        }
        break;
      case 'digital-beep':
        for (let i = 0; i < 4; i++) {
          this.tone(ctx, dest, 2000, i * 0.18, 0.09, 'square', 0.28);
        }
        break;
      case 'double-bell':
        this.tone(ctx, dest, 880, 0, 0.45, 'triangle', 0.45);
        this.tone(ctx, dest, 1318.5, 0, 0.4, 'sine', 0.25);
        this.tone(ctx, dest, 880, 0.26, 0.5, 'triangle', 0.45);
        this.tone(ctx, dest, 1318.5, 0.26, 0.45, 'sine', 0.25);
        break;
      case 'soft-morning':
        this.tone(ctx, dest, 392, 0, 0.65, 'sine', 0.3);
        this.tone(ctx, dest, 493.88, 0.28, 0.65, 'sine', 0.32);
        this.tone(ctx, dest, 587.33, 0.56, 0.85, 'sine', 0.35);
        break;
      case 'gentle-chime':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this.tone(ctx, dest, f, idx * 0.22, 0.65, 'sine', 0.28);
        });
        break;
      case 'deep-resonance':
        this.tone(ctx, dest, 130.81, 0, 2.2, 'triangle', 0.55);
        this.tone(ctx, dest, 196.0, 0.05, 1.8, 'sine', 0.35);
        this.tone(ctx, dest, 261.63, 0.12, 1.4, 'sine', 0.2);
        break;
      case 'arcade-alert':
        [440, 554.37, 659.25, 880, 659.25, 880].forEach((f, idx) => {
          this.tone(ctx, dest, f, idx * 0.1, 0.09, 'square', 0.22);
        });
        break;
      case 'retro-digital':
        this.tone(ctx, dest, 2400, 0, 0.08, 'square', 0.25);
        this.tone(ctx, dest, 2400, 0.14, 0.08, 'square', 0.25);
        this.tone(ctx, dest, 1800, 0.35, 0.12, 'square', 0.22);
        break;
      case 'futuristic-pulse':
        this.tone(ctx, dest, 340, 0, 0.45, 'sawtooth', 0.18, 920);
        this.tone(ctx, dest, 440, 0.5, 0.45, 'sawtooth', 0.18, 1180);
        break;
      case 'mission-alert':
        this.tone(ctx, dest, 740, 0, 0.25, 'sawtooth', 0.24);
        this.tone(ctx, dest, 520, 0.3, 0.35, 'sawtooth', 0.24);
        this.tone(ctx, dest, 740, 0.72, 0.25, 'sawtooth', 0.24);
        break;
      case 'cinematic-wake':
        this.tone(ctx, dest, 220, 0, 1.8, 'sawtooth', 0.16);
        this.tone(ctx, dest, 329.63, 0.2, 1.6, 'triangle', 0.3);
        this.tone(ctx, dest, 440, 0.45, 1.4, 'sine', 0.35);
        break;
      case 'industrial-alarm':
        this.tone(ctx, dest, 480, 0, 0.45, 'sawtooth', 0.24, 780);
        this.tone(ctx, dest, 780, 0.5, 0.45, 'sawtooth', 0.24, 480);
        break;
      case 'crystal-chime':
        [1567.98, 2093, 2637.02].forEach((f, idx) => {
          this.tone(ctx, dest, f, idx * 0.2, 0.7, 'sine', 0.25);
        });
        break;
      case 'electronic-pulse':
        [0, 0.25, 0.5, 0.75].forEach((t, idx) => {
          this.tone(ctx, dest, idx === 3 ? 880 : 660, t, 0.14, 'triangle', 0.35);
        });
        break;
      case 'space-signal':
        this.tone(ctx, dest, 587.33, 0, 0.9, 'sine', 0.35);
        this.tone(ctx, dest, 1174.66, 0.45, 1.1, 'sine', 0.22);
        break;
      case 'rising-tone':
        this.tone(ctx, dest, 280, 0, 1.2, 'triangle', 0.38, 840);
        break;
      case 'thunder-bell':
        this.tone(ctx, dest, 110, 0, 2.0, 'sawtooth', 0.22);
        this.tone(ctx, dest, 330, 0.02, 1.7, 'triangle', 0.42);
        this.tone(ctx, dest, 660, 0.04, 1.2, 'sine', 0.25);
        break;
      case 'premium-wake':
      default:
        this.tone(ctx, dest, 440, 0, 0.5, 'sine', 0.32);
        this.tone(ctx, dest, 554.37, 0.22, 0.55, 'sine', 0.32);
        this.tone(ctx, dest, 659.25, 0.44, 0.75, 'triangle', 0.34);
        break;
    }
  }

  private lastAmbientVolume = 0.4;

  public startAmbient(ambientId: string, volume: number): void {
    this.lastAmbientVolume = Math.max(0, Math.min(1, volume));
    if (ambientId === 'none') {
      this.stopAmbient();
      return;
    }
    if (this.activeAmbientId === ambientId && this.ambientGain) {
      this.setAmbientVolume(volume);
      return;
    }

    this.stopAmbient();
    try {
      const ctx = this.ensureContext();
      const master = ctx.createGain();
      master.gain.setValueAtTime(
        this.masterMuted ? 0 : this.lastAmbientVolume * 0.35,
        ctx.currentTime
      );
      master.connect(ctx.destination);
      this.ambientGain = master;
      this.activeAmbientId = ambientId;

      if (ambientId === 'rain-static') {
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 650;

        src.connect(filter);
        filter.connect(master);
        src.start();
        this.ambientNodes.push(src, filter);
        return;
      }

      const freqs =
        ambientId === 'crimson-sub'
          ? [55.0, 82.41, 110.0]
          : ambientId === 'emerald-drone'
            ? [65.41, 98.0, 130.81]
            : ambientId === 'cosmic-pad'
              ? [110, 164.81, 220]
              : [73.42, 110.0];

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.value = f;
        filter.type = 'lowpass';
        filter.frequency.value = ambientId === 'crimson-sub' ? 240 : 340;
        g.gain.value = idx === 0 ? 0.38 : 0.18;
        osc.connect(filter);
        filter.connect(g);
        g.connect(master);
        osc.start();
        this.ambientNodes.push(osc, filter, g);
      });
    } catch {
      // Ignore audio errors if blocked before user gesture
    }
  }

  public setAmbientVolume(volume: number): void {
    this.lastAmbientVolume = Math.max(0, Math.min(1, volume));
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(
        this.masterMuted ? 0 : this.lastAmbientVolume * 0.35,
        this.ctx.currentTime,
        0.05
      );
    }
  }

  public stopAmbient(): void {
    for (const node of this.ambientNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore
      }
    }
    this.ambientNodes = [];
    if (this.ambientGain) {
      try {
        this.ambientGain.disconnect();
      } catch {
        // Ignore
      }
      this.ambientGain = null;
    }
    this.activeAmbientId = 'none';
  }
}

export const audioEngine = new AudioEngine();
