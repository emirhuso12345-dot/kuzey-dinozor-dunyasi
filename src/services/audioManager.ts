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

const SAFETY_GAIN_CAP = 0.68;

class AudioManager {
  private ctx: AudioContext | null = null;
  private settings: AudioSettings = { ...DEFAULT_AUDIO };
  private bgmAudio: HTMLAudioElement | null = null;
  private bgmSrc: string | null = null;
  private voiceAudio: HTMLAudioElement | null = null;
  private voiceCache = new Map<string, HTMLAudioElement>();
  private synthMusicTimer: number | null = null;
  private synthStep = 0;
  private videoPlaying = false;
  private musicStarted = false;
  private voiceDucking = false;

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
    if (this.voiceAudio) {
      this.voiceAudio.volume = this.effectiveVoiceVolume();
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
    const base = Math.max(0, Math.min(1, this.settings.musicVolume)) * SAFETY_GAIN_CAP * 0.52;
    return this.voiceDucking ? base * 0.35 : base;
  }

  private effectiveSfxVolume(): number {
    return Math.max(0, Math.min(1, this.settings.sfxVolume)) * SAFETY_GAIN_CAP;
  }

  private effectiveVoiceVolume(): number {
    return Math.min(0.92, Math.max(0.35, this.settings.sfxVolume + 0.32));
  }

  private setDucking(duck: boolean): void {
    this.voiceDucking = duck;
    if (this.bgmAudio) {
      this.bgmAudio.volume = this.effectiveMusicVolume();
    }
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

      const vol = this.effectiveMusicVolume() * 0.25;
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
        this.tone(ctx, 520, 660, 0.09, 'sine', vol * 0.32, now);
        break;
      case 'pop':
        this.tone(ctx, 360, 740, 0.12, 'sine', vol * 0.36, now);
        break;
      case 'snap':
        this.tone(ctx, 523.25, 659.25, 0.14, 'triangle', vol * 0.42, now);
        this.tone(ctx, 783.99, 1046.5, 0.18, 'sine', vol * 0.38, now + 0.08);
        break;
      case 'jump':
        this.tone(ctx, 260, 580, 0.2, 'sine', vol * 0.38, now);
        break;
      case 'egg':
        this.tone(ctx, 659.25, 880, 0.12, 'sine', vol * 0.4, now);
        this.tone(ctx, 987.77, 1318.5, 0.18, 'sine', vol * 0.35, now + 0.07);
        break;
      case 'star':
        this.tone(ctx, 783.99, 1046.5, 0.14, 'triangle', vol * 0.4, now);
        this.tone(ctx, 1046.5, 1567.98, 0.22, 'sine', vol * 0.35, now + 0.09);
        break;
      case 'match':
        this.tone(ctx, 523.25, 523.25, 0.12, 'sine', vol * 0.38, now);
        this.tone(ctx, 659.25, 659.25, 0.12, 'sine', vol * 0.38, now + 0.1);
        this.tone(ctx, 783.99, 1046.5, 0.24, 'sine', vol * 0.42, now + 0.2);
        break;
      case 'bounce':
        this.tone(ctx, 220, 340, 0.18, 'triangle', vol * 0.36, now);
        break;
      case 'block':
        this.tone(ctx, 330, 440, 0.13, 'triangle', vol * 0.4, now);
        break;
      case 'roar':
        this.tone(ctx, 240, 175, 0.28, 'triangle', vol * 0.38, now);
        this.tone(ctx, 190, 260, 0.22, 'sine', vol * 0.3, now + 0.12);
        break;
      case 'celebrate': {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        notes.forEach((n, idx) => {
          this.tone(ctx, n, n * 1.02, 0.22, 'sine', vol * 0.4, now + idx * 0.09);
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

  /**
   * Play studio-quality pre-generated ElevenLabs Turkish voiceover MP3.
   * Never overlaps previous voiceovers and softly ducks background music while speaking.
   */
  public playVoice(clipId: string): void {
    if (!this.settings.voiceEnabled || this.videoPlaying) return;
    if (typeof Audio === 'undefined') return;

    this.stopSpeech();

    const src = `/assets/voice/${clipId}.mp3`;
    let audio = this.voiceCache.get(clipId);
    if (!audio) {
      audio = new Audio(src);
      audio.preload = 'auto';
      this.voiceCache.set(clipId, audio);
    }

    this.voiceAudio = audio;
    audio.currentTime = 0;
    audio.volume = this.effectiveVoiceVolume();
    this.setDucking(true);

    const onFinish = () => {
      if (this.voiceAudio === audio) {
        this.voiceAudio = null;
        this.setDucking(false);
      }
    };
    audio.onended = onFinish;
    audio.onerror = onFinish;

    audio.play().catch(onFinish);
  }

  public playRandomPraise(): void {
    const ids = ['praise-1', 'praise-2', 'praise-3'];
    this.playVoice(ids[Math.floor(Math.random() * ids.length)]);
  }

  /** Backwards-compatible wrapper that routes directly to ElevenLabs clip if provided */
  public speakTr(clipOrText: string): void {
    // If caller passed a known ElevenLabs clip ID, play the studio MP3 directly!
    if (/^[a-z0-9-]+$/.test(clipOrText)) {
      this.playVoice(clipOrText);
      return;
    }
    // Otherwise play warm generic welcome/praise clip (never robotic browser TTS!)
    this.playVoice('hero-play');
  }

  public stopSpeech(): void {
    if (this.voiceAudio) {
      try {
        this.voiceAudio.pause();
        this.voiceAudio.currentTime = 0;
      } catch {
        // Ignore
      }
      this.voiceAudio = null;
    }
    this.setDucking(false);
  }
}

export const audioManager = new AudioManager();
