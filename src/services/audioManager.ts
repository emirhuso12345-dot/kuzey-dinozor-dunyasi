import { AudioSettings } from '../types';
import { DEFAULT_AUDIO } from './storage';

type SfxType =
  | 'tap'
  | 'pop'
  | 'snap'
  | 'jump'
  | 'egg'
  | 'star'
  | 'match'
  | 'bounce'
  | 'celebrate'
  | 'roar'
  | 'block';

const SAFETY_GAIN_CAP = 0.65;

class AudioManager {
  private ctx: AudioContext | null = null;
  private settings: AudioSettings = { ...DEFAULT_AUDIO };
  private bgmAudio: HTMLAudioElement | null = null;
  private bgmSrc: string | null = null;
  private synthMusicTimer: number | null = null;
  private synthStep = 0;
  private videoPlaying = false;
  private musicStarted = false;
  private trVoice: SpeechSynthesisVoice | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        this.trVoice =
          voices.find((v) => v.lang.toLowerCase().startsWith('tr')) ||
          voices.find((v) => v.name.toLowerCase().includes('turk')) ||
          null;
      };
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }

  public setMusicSource(src: string | null): void {
    this.bgmSrc = src;
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio = null;
    }
    if (src && typeof Audio !== 'undefined') {
      const audio = new Audio(src);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = this.effectiveMusicVolume();
      this.bgmAudio = audio;
    }
  }

  public applySettings(next: AudioSettings): void {
    this.settings = { ...next };
    if (this.bgmAudio) {
      this.bgmAudio.volume = this.effectiveMusicVolume();
      if (!this.settings.musicEnabled || this.videoPlaying) {
        this.bgmAudio.pause();
      } else if (this.musicStarted) {
        this.bgmAudio.play().catch(() => {
          this.startGentleSynthLoop();
        });
      }
    }
    if (!this.settings.musicEnabled || this.videoPlaying) {
      this.stopGentleSynthLoop();
    } else if (this.musicStarted && !this.bgmAudio) {
      this.startGentleSynthLoop();
    }
    if (!this.settings.voiceEnabled) {
      this.stopSpeech();
    }
  }

  public unlockAndStartMusic(): void {
    this.ensureContext();
    this.musicStarted = true;
    if (this.videoPlaying || !this.settings.musicEnabled) return;

    if (this.bgmAudio && this.bgmSrc) {
      this.bgmAudio.volume = this.effectiveMusicVolume();
      this.bgmAudio.play().catch(() => {
        this.startGentleSynthLoop();
      });
    } else {
      this.startGentleSynthLoop();
    }
  }

  public setVideoPlaying(playing: boolean): void {
    this.videoPlaying = playing;
    if (playing) {
      this.stopSpeech();
      if (this.bgmAudio) this.bgmAudio.pause();
      this.stopGentleSynthLoop();
    } else if (this.musicStarted && this.settings.musicEnabled) {
      if (this.bgmAudio && this.bgmSrc) {
        this.bgmAudio.volume = this.effectiveMusicVolume();
        this.bgmAudio.play().catch(() => this.startGentleSynthLoop());
      } else {
        this.startGentleSynthLoop();
      }
    }
  }

  private effectiveMusicVolume(): number {
    return Math.max(0, Math.min(1, this.settings.musicVolume)) * SAFETY_GAIN_CAP * 0.55;
  }

  private effectiveSfxVolume(): number {
    return Math.max(0, Math.min(1, this.settings.sfxVolume)) * SAFETY_GAIN_CAP;
  }

  private ensureContext(): AudioContext | null {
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
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private startGentleSynthLoop(): void {
    if (this.synthMusicTimer !== null || this.videoPlaying || !this.settings.musicEnabled) return;
    // Gentle C-major pentatonic marimba lullaby (non-intrusive for toddlers)
    const melody = [
      261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0,
      329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 261.63,
    ];
    const playStep = () => {
      if (this.videoPlaying || !this.settings.musicEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const freq = melody[this.synthStep % melody.length];
      this.synthStep++;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const vol = this.effectiveMusicVolume() * 0.28;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.001, vol), now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.68);
    };

    this.synthMusicTimer = window.setInterval(playStep, 720);
  }

  private stopGentleSynthLoop(): void {
    if (this.synthMusicTimer !== null) {
      window.clearInterval(this.synthMusicTimer);
      this.synthMusicTimer = null;
    }
  }

  public playSfx(type: SfxType): void {
    if (!this.settings.sfxEnabled || this.videoPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const vol = this.effectiveSfxVolume();
    if (vol <= 0.001) return;

    switch (type) {
      case 'tap':
        this.tone(ctx, 520, 660, 0.09, 'sine', vol * 0.35, now);
        break;
      case 'pop':
        this.tone(ctx, 360, 740, 0.12, 'sine', vol * 0.4, now);
        break;
      case 'snap':
        this.tone(ctx, 523.25, 659.25, 0.14, 'triangle', vol * 0.45, now);
        this.tone(ctx, 783.99, 1046.5, 0.18, 'sine', vol * 0.4, now + 0.08);
        break;
      case 'jump':
        this.tone(ctx, 260, 580, 0.2, 'sine', vol * 0.4, now);
        break;
      case 'egg':
        this.tone(ctx, 659.25, 880, 0.12, 'sine', vol * 0.42, now);
        this.tone(ctx, 987.77, 1318.5, 0.18, 'sine', vol * 0.36, now + 0.07);
        break;
      case 'star':
        this.tone(ctx, 783.99, 1046.5, 0.14, 'triangle', vol * 0.42, now);
        this.tone(ctx, 1046.5, 1567.98, 0.22, 'sine', vol * 0.36, now + 0.09);
        break;
      case 'match':
        this.tone(ctx, 523.25, 523.25, 0.12, 'sine', vol * 0.4, now);
        this.tone(ctx, 659.25, 659.25, 0.12, 'sine', vol * 0.4, now + 0.1);
        this.tone(ctx, 783.99, 1046.5, 0.24, 'sine', vol * 0.45, now + 0.2);
        break;
      case 'bounce':
        this.tone(ctx, 220, 340, 0.18, 'triangle', vol * 0.38, now);
        break;
      case 'block':
        this.tone(ctx, 330, 440, 0.13, 'triangle', vol * 0.42, now);
        break;
      case 'roar':
        this.tone(ctx, 240, 175, 0.28, 'triangle', vol * 0.42, now);
        this.tone(ctx, 190, 260, 0.22, 'sine', vol * 0.32, now + 0.12);
        break;
      case 'celebrate': {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        notes.forEach((n, idx) => {
          this.tone(ctx, n, n * 1.02, 0.22, 'sine', vol * 0.42, now + idx * 0.09);
        });
        break;
      }
    }
  }

  private tone(
    ctx: AudioContext,
    startFreq: number,
    endFreq: number,
    duration: number,
    wave: OscillatorType,
    volume: number,
    startTime: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, volume), startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  public speakTr(text: string): void {
    if (!this.settings.voiceEnabled || this.videoPlaying) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'tr-TR';
      if (this.trVoice) utter.voice = this.trVoice;
      utter.rate = 0.92;
      utter.pitch = 1.12;
      utter.volume = Math.min(0.85, Math.max(0.3, this.settings.sfxVolume + 0.25));
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore if speech synthesis unavailable
    }
  }

  public stopSpeech(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }
}

export const audioManager = new AudioManager();
