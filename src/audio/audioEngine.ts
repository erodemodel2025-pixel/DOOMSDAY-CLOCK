import { loadRingtoneBlob } from '../storage/storageService';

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
  { id: 'emerald-drone', name: 'Emerald Sanctum', description: 'Low gothic harmonic drone' },
  { id: 'observatory-hum', name: 'Observatory Hum', description: 'Deep warm chronometer resonance' },
  { id: 'rain-static', name: 'Soft Night Rain', description: 'Filtered gentle white-noise rain' },
  { id: 'cosmic-pad', name: 'Cosmic Horizon', description: 'Slow evolving fifth-interval pad' },
];

class AudioEngine {
  private ctx: AudioContext | null = null;
  private activeLoopTimer: number | null = null;
  private activeCustomAudio: HTMLAudioElement | null = null;
  private activeCustomUrl: string | null = null;
  private activeMasterGain: GainNode | null = null;
  private activeSoundId: string | null = null;
  private activeVolume = 0.75;

  private ambientGain: GainNode | null = null;
  private ambientNodes: AudioNode[] = [];
  private activeAmbientId = 'none';

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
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

    // Handle custom uploaded ringtone stored in IndexedDB
    if (soundId.startsWith('custom:')) {
      try {
        const blob = await loadRingtoneBlob(soundId);
        if (!blob) {
          // Fallback to built-in chime if custom file missing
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

  public startAmbient(ambientId: string, volume: number): void {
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
      master.gain.setValueAtTime(Math.max(0, Math.min(1, volume)) * 0.35, ctx.currentTime);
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
        ambientId === 'emerald-drone'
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
        filter.frequency.value = 340;
        g.gain.value = idx === 0 ? 0.35 : 0.2;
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
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(
        Math.max(0, Math.min(1, volume)) * 0.35,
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
