import type { BgmPreset } from '../types';

export interface BgmTrackMeta {
  id: BgmPreset;
  title: string;
  subtitle: string;
}

export const BGM_TRACKS: BgmTrackMeta[] = [
  {
    id: 'seraphic-chime',
    title: 'Thánh Ca Hoàng Hôn',
    subtitle: 'Chuông Gió Chí Thiên · 16:44',
  },
  {
    id: 'dusk-organ',
    title: 'Phong Cầm Trạm Không',
    subtitle: 'Hòa Âm Hư Giới · Bậc Thang Mây',
  },
  {
    id: 'rain-wire',
    title: 'Mưa Tĩnh Điện',
    subtitle: 'Tiếng Mưa Rơi Trên Dây Cao Thế',
  },
];

// Melodic sequences in Hz
const SERAPHIC_NOTES = [
  587.33, 698.46, 880.0, 1046.5, 880.0, 698.46, 659.25, 587.33,
  523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 440.0,
];

const SERAPHIC_CHORDS = [
  [146.83, 220.0, 293.66, 349.23], // Dm
  [116.54, 174.61, 220.0, 293.66], // Bbmaj7
  [196.0, 293.66, 349.23, 440.0],  // Gm9
  [110.0, 220.0, 277.18, 329.63],  // A
];

const ORGAN_CHORDS = [
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [164.81, 246.94, 293.66, 392.0], // Em7
  [146.83, 220.0, 261.63, 329.63], // Dm9
  [130.81, 196.0, 246.94, 329.63], // Cmaj7
];

const RAIN_MELODY = [
  440.0, 523.25, 659.25, 783.99, 659.25, 493.88, 587.33, 523.25,
];

class ProceduralBgmController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private stepTimer: number | null = null;
  private activePreset: BgmPreset = 'seraphic-chime';
  private volumePercent = 45;
  private playing = false;
  private listeners = new Set<() => void>();

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  isPlaying(): boolean {
    return this.playing;
  }

  getPreset(): BgmPreset {
    return this.activePreset;
  }

  getVolume(): number {
    return this.volumePercent;
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  setVolume(vol: number) {
    this.volumePercent = Math.max(0, Math.min(100, Math.round(vol)));
    if (this.masterGain && this.ctx) {
      const targetGain = (this.volumePercent / 100) * 0.26;
      this.masterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.08);
    }
    this.emit();
  }

  async setPreset(preset: BgmPreset) {
    this.activePreset = preset;
    if (this.playing) {
      await this.start(preset, this.volumePercent);
    } else {
      this.emit();
    }
  }

  stop() {
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.analyser = null;
    }
    this.playing = false;
    this.emit();
  }

  async start(preset?: BgmPreset, volume?: number) {
    if (preset) this.activePreset = preset;
    if (typeof volume === 'number') {
      this.volumePercent = Math.max(0, Math.min(100, Math.round(volume)));
    }

    // Clean previous context if restarting
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.ctx) {
      await this.ctx.close().catch(() => {});
    }

    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtor();
      await ctx.resume();

      const masterGain = ctx.createGain();
      const targetVol = Math.max(0.002, (this.volumePercent / 100) * 0.26);
      masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
      masterGain.gain.exponentialRampToValueAtTime(targetVol, ctx.currentTime + 0.9);

      // Stereo Delay Echo Bus for Ethereal Space
      const delay = ctx.createDelay(1.2);
      delay.delayTime.value = 0.38;
      const delayFeedback = ctx.createGain();
      delayFeedback.gain.value = 0.34;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1800;

      delay.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delay);
      delay.connect(masterGain);

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;

      masterGain.connect(analyser);
      analyser.connect(ctx.destination);

      // Subtle 60Hz Distant Powerline Undertone
      const hum60 = ctx.createOscillator();
      hum60.type = 'sine';
      hum60.frequency.value = 60;
      const humGain = ctx.createGain();
      humGain.gain.value = 0.055;
      hum60.connect(humGain);
      humGain.connect(masterGain);
      hum60.start();

      // Optional Rain Texture for 'rain-wire'
      if (this.activePreset === 'rain-wire') {
        const bufferSize = ctx.sampleRate * 2;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99765 * b0 + white * 0.099046;
          b1 = 0.963 * b1 + white * 0.2965164;
          b2 = 0.57 * b2 + white * 1.0526913;
          output[i] = (b0 + b1 + b2 + white * 0.1848) * 0.05;
        }
        const rainSource = ctx.createBufferSource();
        rainSource.buffer = noiseBuffer;
        rainSource.loop = true;
        const rainFilter = ctx.createBiquadFilter();
        rainFilter.type = 'bandpass';
        rainFilter.frequency.value = 950;
        rainFilter.Q.value = 0.65;
        const rainGain = ctx.createGain();
        rainGain.gain.value = 0.24;
        rainSource.connect(rainFilter);
        rainFilter.connect(rainGain);
        rainGain.connect(masterGain);
        rainSource.start();
      }

      const playChimeNote = (freq: number, durationSec: number, gainPeak: number, wave: OscillatorType) => {
        if (!this.ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, now);
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(freq * 2, now);

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0005, now);
        env.gain.linearRampToValueAtTime(gainPeak, now + 0.03);
        env.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

        const overGain = ctx.createGain();
        overGain.gain.value = 0.18;

        osc.connect(env);
        overtone.connect(overGain);
        overGain.connect(env);

        env.connect(masterGain);
        env.connect(delay);

        osc.start(now);
        overtone.start(now);
        osc.stop(now + durationSec + 0.05);
        overtone.stop(now + durationSec + 0.05);
      };

      const playWarmPadChord = (freqs: number[], durationSec: number, peak: number) => {
        if (!this.ctx) return;
        const now = ctx.currentTime;
        const padFilter = ctx.createBiquadFilter();
        padFilter.type = 'lowpass';
        padFilter.frequency.value = 920;

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0008, now);
        env.gain.linearRampToValueAtTime(peak, now + 0.9);
        env.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

        padFilter.connect(env);
        env.connect(masterGain);
        env.connect(delay);

        freqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(f, now);
          osc.detune.value = (idx - 1.5) * 5;
          osc.connect(padFilter);
          osc.start(now);
          osc.stop(now + durationSec + 0.1);
        });
      };

      let step = 0;
      const tickStep = () => {
        if (this.activePreset === 'seraphic-chime') {
          const note = SERAPHIC_NOTES[step % SERAPHIC_NOTES.length];
          playChimeNote(note, 1.35, 0.16, 'triangle');
          if (step % 8 === 0) {
            const chord = SERAPHIC_CHORDS[Math.floor(step / 8) % SERAPHIC_CHORDS.length];
            playWarmPadChord(chord, 4.4, 0.11);
          }
        } else if (this.activePreset === 'dusk-organ') {
          if (step % 4 === 0) {
            const chord = ORGAN_CHORDS[Math.floor(step / 4) % ORGAN_CHORDS.length];
            playWarmPadChord(chord, 3.6, 0.16);
            playChimeNote(chord[3] * 2, 2.2, 0.08, 'sine');
          }
        } else {
          if (step % 2 === 0) {
            const note = RAIN_MELODY[Math.floor(step / 2) % RAIN_MELODY.length];
            playChimeNote(note, 1.6, 0.13, 'sine');
          }
          if (step % 8 === 0) {
            playWarmPadChord([110.0, 164.81, 220.0, 261.63], 4.2, 0.1);
          }
        }
        step++;
      };

      tickStep();
      this.stepTimer = window.setInterval(tickStep, 560);

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.analyser = analyser;
      this.playing = true;
      this.emit();
    } catch (err) {
      console.error('Không thể khởi tạo bộ phát nhạc nền:', err);
    }
  }
}

export const bgmController = new ProceduralBgmController();
