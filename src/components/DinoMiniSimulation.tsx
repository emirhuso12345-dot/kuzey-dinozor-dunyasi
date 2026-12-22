import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Sparkles } from 'lucide-react';
import { DinosaurAsset } from '../types';
import { audioManager } from '../services/audioManager';

interface DinoMiniSimulationProps {
  dino: DinosaurAsset;
  autoPlay?: boolean;
  onFinished?: () => void;
}

const DURATION_MS = 10000;

function getHabitatEmojis(dino: DinosaurAsset): string[] {
  if (dino.id === 'pteranodon') return ['☁️', '🌤️', '🌈', '✨', '🦋'];
  if (dino.id === 'brachiosaurus' || dino.id === 'diplodocus' || dino.id === 'iguanodon') {
    return ['🌿', '🍃', '🌴', '🌸', '✨'];
  }
  if (dino.id === 'stegosaurus' || dino.id === 'ankylosaurus' || dino.id === 'triceratops' || dino.id === 'styracosaurus') {
    return ['🌸', '🌼', '⭐', '🌈', '✨'];
  }
  return ['⭐', '🦋', '🥚', '🌿', '✨'];
}

export const DinoMiniSimulation: React.FC<DinoMiniSimulationProps> = ({
  dino,
  autoPlay = false,
  onFinished,
}) => {
  const [playing, setPlaying] = useState(autoPlay);
  const [elapsedMs, setElapsedMs] = useState(0);
  const stageAnnouncedRef = useRef<number>(-1);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  const gallery = [dino.image, ...(dino.extraImages || [])];
  const emojis = getHabitatEmojis(dino);

  // Reset cleanly whenever dinosaur changes
  useEffect(() => {
    setElapsedMs(0);
    stageAnnouncedRef.current = -1;
    lastTsRef.current = null;
    setPlaying(autoPlay);
  }, [dino.id, autoPlay]);

  useEffect(() => {
    if (!playing) {
      lastTsRef.current = null;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    const tick = (ts: number) => {
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = Math.min(100, ts - lastTsRef.current);
      lastTsRef.current = ts;

      setElapsedMs((prev) => {
        const next = prev + dt;
        if (next >= DURATION_MS) {
          setPlaying(false);
          audioManager.playSfx('celebrate');
          if (onFinished) onFinished();
          return DURATION_MS;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, onFinished]);

  // Synced 3-act Turkish voice narration & playful SFX across the 10-second mini-show!
  useEffect(() => {
    if (!playing) return;
    const sec = elapsedMs / 1000;
    if (sec >= 0.1 && stageAnnouncedRef.current < 0) {
      stageAnnouncedRef.current = 0;
      audioManager.playSfx('pop');
      audioManager.speakTr(dino.voiceIntroTr);
    } else if (sec >= 4.2 && stageAnnouncedRef.current < 1) {
      stageAnnouncedRef.current = 1;
      audioManager.playSfx('roar');
      audioManager.speakTr(dino.funFactTr);
    } else if (sec >= 7.8 && stageAnnouncedRef.current < 2) {
      stageAnnouncedRef.current = 2;
      audioManager.playSfx('star');
    }
  }, [elapsedMs, playing, dino]);

  const progress = Math.min(1, elapsedMs / DURATION_MS);
  const sec = elapsedMs / 1000;
  const act = sec < 3.6 ? 0 : sec < 7.4 ? 1 : 2;

  // Cycle image gently during Act 1 to show alternate poses too!
  const imgIndex =
    gallery.length > 1 && act === 1 && sec > 5.0
      ? 1
      : 0;
  const activeImg = gallery[imgIndex];

  // Dynamic smooth motion transform based on dinosaur species & simulation time
  const wave = Math.sin(sec * 5.2);
  const slowWave = Math.sin(sec * 2.4);
  let transformStyle = 'scale(1.03)';
  if (playing) {
    if (dino.animationStyle === 'fly') {
      transformStyle = `translateY(${slowWave * -10}px) translateX(${Math.cos(sec * 2.1) * 10}px) scale(${1.05 + wave * 0.025}) rotate(${wave * 3}deg)`;
    } else if (dino.animationStyle === 'bounce') {
      transformStyle = `translateY(${-Math.abs(wave) * 12}px) scale(${1.05 + Math.abs(wave) * 0.03}) rotate(${slowWave * 2.5}deg)`;
    } else if (dino.animationStyle === 'wiggle') {
      transformStyle = `scale(${1.06 + Math.abs(wave) * 0.02}) rotate(${wave * 4}deg)`;
    } else {
      transformStyle = `translateY(${slowWave * -6}px) scale(${1.04 + Math.abs(slowWave) * 0.04})`;
    }
  }

  const captionText =
    act === 0
      ? `Merhaba Kuzey! Ben ${dino.nameTr}!`
      : act === 1
        ? dino.funFactTr
        : `${dino.soundLabelTr} ⭐`;

  const startOrRestart = () => {
    setElapsedMs(0);
    stageAnnouncedRef.current = -1;
    setPlaying(true);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Animated 10-second Stage */}
      <div
        onClick={() => (playing ? setPlaying(false) : elapsedMs >= DURATION_MS ? startOrRestart() : setPlaying(true))}
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16 / 9',
          maxHeight: 340,
          borderRadius: 22,
          overflow: 'hidden',
          background: dino.accentColor,
          cursor: 'pointer',
          boxShadow: 'inset 0 0 24px rgba(0,0,0,0.08)',
        }}
      >
        <img
          src={activeImg}
          alt={dino.nameTr}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            transform: transformStyle,
            transition: playing ? 'transform 0.08s linear' : 'transform 0.3s ease',
          }}
        />

        {/* Floating Animated Habitat Particles (Leaves, Clouds, Butterflies, Stars) */}
        {playing &&
          emojis.map((em, i) => {
            const px = ((i * 22 + sec * (10 + i * 3)) % 92) + 4;
            const py = 12 + Math.sin(sec * 2.2 + i * 1.3) * 14 + (i % 2) * 16;
            return (
              <span
                key={i}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: `${px}%`,
                  top: `${py}%`,
                  fontSize: act === 2 ? '1.8rem' : '1.45rem',
                  pointerEvents: 'none',
                  filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.22))',
                }}
              >
                {act === 2 && i % 2 === 0 ? '⭐' : em}
              </span>
            );
          })}

        {/* Top-left Live Badge */}
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            background: playing ? dino.color : 'rgba(255,255,255,0.92)',
            color: playing ? '#ffffff' : dino.color,
            borderRadius: 999,
            padding: '5px 12px',
            fontWeight: 900,
            fontSize: '0.82rem',
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            boxShadow: '0 4px 10px rgba(0,0,0,0.16)',
          }}
        >
          <Sparkles size={15} />
          <span>{playing ? `Canlı Tanıtım • ${Math.ceil(10 - sec)} sn` : '10 sn Mini Tanıtım'}</span>
        </div>

        {/* Play overlay when idle */}
        {!playing && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(0,0,0,0.18)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                background: 'rgba(255,212,73,0.96)',
                color: '#4f2800',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 8px 22px rgba(0,0,0,0.28)',
              }}
            >
              <Play size={36} fill="#4f2800" style={{ marginLeft: 4 }} />
            </div>
          </div>
        )}

        {/* Animated Caption Strip */}
        <div
          style={{
            position: 'absolute',
            bottom: 10,
            left: 10,
            right: 10,
            background: 'rgba(255,253,245,0.92)',
            borderRadius: 16,
            padding: '8px 14px',
            fontWeight: 900,
            color: '#1f452b',
            fontSize: '0.94rem',
            textAlign: 'center',
            boxShadow: '0 4px 12px rgba(0,0,0,0.16)',
          }}
        >
          {captionText}
        </div>
      </div>

      {/* 10-Second Timeline Progress Bar + Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button
          type="button"
          className="round-icon-btn home-btn"
          style={{ width: 46, height: 46 }}
          aria-label={playing ? 'Simülasyonu Duraklat' : '10 Saniyelik Tanıtımı Başlat'}
          onClick={() => {
            if (playing) setPlaying(false);
            else if (elapsedMs >= DURATION_MS) startOrRestart();
            else setPlaying(true);
          }}
        >
          {playing ? <Pause size={22} /> : <Play size={22} style={{ marginLeft: 2 }} />}
        </button>

        <div
          style={{
            flex: 1,
            height: 12,
            borderRadius: 999,
            background: '#e5f3e4',
            overflow: 'hidden',
            border: '2px solid #ffffff',
            boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.08)',
          }}
        >
          <div
            style={{
              width: `${progress * 100}%`,
              height: '100%',
              background: `linear-gradient(90deg, ${dino.color}, #ffd449)`,
              transition: 'width 0.08s linear',
            }}
          />
        </div>

        <button
          type="button"
          className="round-icon-btn voice-btn"
          style={{ width: 46, height: 46 }}
          aria-label="10 Saniyelik Tanıtımı Tekrar İzle"
          onClick={startOrRestart}
        >
          <RotateCcw size={20} />
        </button>
      </div>
    </div>
  );
};
