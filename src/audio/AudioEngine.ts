import { EraId, SimulationSettings } from '../types/game';
import { SimSoundEvent } from '../engine/SimulationEngine';

// Era-evolving musical scales (in Hz)
const ERA_SCALES: Record<EraId, number[]> = {
  1: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33], // Serene C major pentatonic
  2: [293.66, 329.63, 369.99, 440.0, 493.88, 554.37, 659.25], // Playful D major quirky
  3: [246.94, 293.66, 329.63, 369.99, 415.3, 493.88, 554.37], // Corporate bossa lounge
  4: [146.83, 155.56, 185.0, 220.0, 233.08, 293.66, 311.13], // Dramatic kaiju/sci-fi Phrygian
  5: [130.81, 196.0, 246.94, 293.66, 392.0, 493.88, 587.33], // Expansive cosmic fifths
  6: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 622.25], // Surreal Era I reprise with glitch note
};

/**
 * Procedural Web Audio API sound engine with era-evolving music,
 * gentle aquarium water ambience, and responsive game SFX.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceStarted: boolean = false;
  private musicTimer: number | null = null;
  private stepIndex: number = 0;
  private currentEra: EraId = 1;
  private settings: SimulationSettings = {
    musicVolume: 0.45,
    ambienceVolume: 0.5,
    sfxVolume: 0.65,
    muted: false,
    graphicsQuality: 'high',
    particleLimit: 260,
    sandboxImmortal: false,
    showDebugPanel: false,
  };

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.ambienceGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applyVolumes();
      this.startAmbience();
      this.startMusicLoop();
    } else if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public updateSettings(next: SimulationSettings): void {
    this.settings = { ...next };
    this.applyVolumes();
  }

  public setEra(era: EraId): void {
    this.currentEra = era;
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.ambienceGain || !this.sfxGain) {
      return;
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.settings.muted ? 0 : 1, now, 0.05);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.22, now, 0.08);
    this.ambienceGain.gain.setTargetAtTime(this.settings.ambienceVolume * 0.14, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.3, now, 0.05);
  }

  private startAmbience(): void {
    if (!this.ctx || !this.ambienceGain || this.ambienceStarted) return;
    this.ambienceStarted = true;

    // Soft filtered pink-ish water movement loop
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.45;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    noise.connect(filter);
    filter.connect(this.ambienceGain);
    noise.start();
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null) return;
    this.musicTimer = window.setInterval(() => {
      this.playMusicBeat();
    }, 680);
  }

  private playMusicBeat(): void {
    if (!this.ctx || !this.musicGain || this.ctx.state !== 'running' || this.settings.muted) {
      return;
    }
    if (this.settings.musicVolume <= 0.01) return;

    const scale = ERA_SCALES[this.currentEra] ?? ERA_SCALES[1];
    const now = this.ctx.currentTime;
    const step = this.stepIndex++;

    // Gentle bubble plop occasionally in ambience
    if (Math.random() < 0.25 && this.ambienceGain && this.settings.ambienceVolume > 0.02) {
      this.playBubblePlop(now);
    }

    // Play era-tailored note pattern
    const pattern =
      this.currentEra === 1
        ? [0, -1, 2, 4, -1, 5, 3, -1]
        : this.currentEra === 2
        ? [0, 2, 4, 3, 5, 4, 2, 1]
        : this.currentEra === 3
        ? [0, 3, 2, 5, 1, 4, 2, -1]
        : this.currentEra === 4
        ? [0, 0, 1, -1, 3, 4, 1, -1]
        : this.currentEra === 5
        ? [0, -1, 4, -1, 5, -1, 2, -1]
        : [0, 2, 6, 4, -1, 5, 1, 6];

    const idx = pattern[step % pattern.length];
    if (idx < 0) return;

    let freq = scale[idx % scale.length];
    if (this.currentEra === 6 && step % 5 === 0) {
      freq *= Math.random() > 0.5 ? 1.03 : 0.97; // Subtle surreal detune
    }

    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type =
      this.currentEra === 1
        ? 'sine'
        : this.currentEra === 2
        ? 'triangle'
        : this.currentEra === 3
        ? 'sine'
        : this.currentEra === 4
        ? 'sawtooth'
        : this.currentEra === 5
        ? 'sine'
        : 'triangle';

    osc.frequency.setValueAtTime(freq, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = this.currentEra === 4 ? 720 : this.currentEra === 5 ? 900 : 1400;

    const dur = this.currentEra === 5 ? 1.8 : this.currentEra === 1 ? 1.2 : 0.52;
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.28, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);

    osc.start(now);
    osc.stop(now + dur + 0.04);
  }

  private playBubblePlop(now: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    const base = 360 + Math.random() * 280;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.9, now + 0.08);
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.14, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(env);
    env.connect(this.ambienceGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playSound(event: SimSoundEvent): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running' || this.settings.muted) {
      return;
    }
    if (this.settings.sfxVolume <= 0.01) return;

    const now = this.ctx.currentTime;

    switch (event.type) {
      case 'splash': {
        this.tone(now, 240, 520, 0.14, 'sine', 0.25);
        this.tone(now + 0.05, 380, 680, 0.12, 'triangle', 0.16);
        break;
      }
      case 'bite': {
        this.tone(now, 420 + Math.random() * 140, 260, 0.06, 'triangle', 0.1);
        break;
      }
      case 'discover': {
        this.tone(now, 523.25, 523.25, 0.14, 'triangle', 0.22);
        this.tone(now + 0.1, 659.25, 659.25, 0.18, 'triangle', 0.22);
        break;
      }
      case 'research_done':
      case 'achievement': {
        this.tone(now, 523.25, 523.25, 0.16, 'triangle', 0.24);
        this.tone(now + 0.09, 659.25, 659.25, 0.16, 'triangle', 0.24);
        this.tone(now + 0.18, 783.99, 783.99, 0.28, 'sine', 0.28);
        break;
      }
      case 'era_up': {
        [261.63, 329.63, 392.0, 523.25].forEach((f, idx) => {
          this.tone(now + idx * 0.11, f, f, 0.4, 'triangle', 0.24);
        });
        break;
      }
      case 'event_alert': {
        this.tone(now, 330, 290, 0.22, 'sawtooth', 0.14);
        this.tone(now + 0.18, 290, 246, 0.26, 'sawtooth', 0.14);
        break;
      }
      case 'burp': {
        this.tone(now, 140, 82, 0.28, 'sawtooth', 0.2);
        this.tone(now + 0.1, 620, 880, 0.15, 'sine', 0.14);
        break;
      }
      case 'glitch': {
        this.tone(now, 880, 140, 0.05, 'square', 0.12);
        this.tone(now + 0.05, 220, 960, 0.05, 'square', 0.1);
        break;
      }
      case 'reset': {
        this.tone(now, 196, 523.25, 0.9, 'sine', 0.28);
        break;
      }
    }
  }

  private tone(
    start: number,
    fStart: number,
    fEnd: number,
    dur: number,
    type: OscillatorType,
    peak: number
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fStart, start);
    if (fStart !== fEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), start + dur);
    }
    env.gain.setValueAtTime(0.001, start);
    env.gain.linearRampToValueAtTime(peak, start + 0.015);
    env.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  public dispose(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
