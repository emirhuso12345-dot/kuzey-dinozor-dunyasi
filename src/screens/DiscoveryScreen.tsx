import React, { useState } from 'react';
import { Volume2, Sparkles, Film, Images, CheckCircle2 } from 'lucide-react';
import { DINOSAURS } from '../data/assets';
import { DinosaurAsset } from '../types';
import { TopBar } from '../components/TopBar';
import { DinoMiniSimulation } from '../components/DinoMiniSimulation';
import { audioManager } from '../services/audioManager';

interface DiscoveryScreenProps {
  stars: number;
  discoveredIds: string[];
  onHome: () => void;
  onDiscoverDino: (dinoId: string) => void;
  onOpenCartoon: (videoId: string) => void;
}

export const DiscoveryScreen: React.FC<DiscoveryScreenProps> = ({
  stars,
  discoveredIds,
  onHome,
  onDiscoverDino,
  onOpenCartoon,
}) => {
  const [selected, setSelected] = useState<DinosaurAsset>(DINOSAURS[0]);
  const [viewMode, setViewMode] = useState<'sim' | 'poses'>('sim');
  const [autoPlaySim, setAutoPlaySim] = useState(true);
  const [imageIdx, setImageIdx] = useState(0);

  const gallery = [selected.image, ...(selected.extraImages || [])];
  const currentImg = gallery[imageIdx % gallery.length];

  const handleSelectDino = (dino: DinosaurAsset) => {
    setSelected(dino);
    setViewMode('sim');
    setAutoPlaySim(true);
    setImageIdx(0);
    onDiscoverDino(dino.id);
  };

  return (
    <div
      className="app-shell"
      style={{ background: 'linear-gradient(180deg, #d8f8f3 0%, #ecfdf5 55%, #fef9c3 100%)' }}
    >
      <TopBar
        title="Dinozorları Tanıyalım"
        stars={stars}
        onHome={onHome}
        voicePrompt={`Bu ${selected.nameTr}! Tanımak istediğin dinozora dokun ve 10 saniyelik canlı tanıtımını izle!`}
      />

      <div className="section-scroll">
        {/* Selected Dinosaur 10-Second Interactive Simulation Showcase */}
        <section
          style={{
            maxWidth: 860,
            margin: '0 auto 18px',
            background: '#ffffff',
            borderRadius: 30,
            border: `5px solid ${selected.color}`,
            boxShadow: '0 14px 32px rgba(34, 96, 54, 0.16)',
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {viewMode === 'sim' ? (
            <DinoMiniSimulation
              dino={selected}
              autoPlay={autoPlaySim}
              onFinished={() => onDiscoverDino(selected.id)}
            />
          ) : (
            <div
              onClick={() => setImageIdx((i) => (i + 1) % gallery.length)}
              style={{
                position: 'relative',
                width: '100%',
                aspectRatio: '16 / 9',
                maxHeight: 340,
                borderRadius: 22,
                overflow: 'hidden',
                background: selected.accentColor,
                cursor: 'pointer',
              }}
            >
              <img
                src={currentImg}
                alt={selected.nameTr}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: 10,
                  left: 10,
                  background: 'rgba(255,255,255,0.92)',
                  borderRadius: 999,
                  padding: '6px 14px',
                  fontWeight: 900,
                  color: selected.color,
                  fontSize: '0.9rem',
                }}
              >
                Poz {(imageIdx % gallery.length) + 1} / {gallery.length}
              </div>
            </div>
          )}

          <div style={{ textAlign: 'center' }}>
            <h2 style={{ margin: '0 0 4px', fontSize: '1.55rem', color: selected.color }}>
              {selected.nameTr}{' '}
              <span style={{ fontSize: '0.95rem', color: '#6b7280', fontWeight: 700 }}>
                ({selected.species})
              </span>
            </h2>
            <p style={{ margin: 0, fontWeight: 800, color: '#46664f', fontSize: '0.96rem' }}>
              {selected.nicknameTr} • {selected.funFactTr}
            </p>
          </div>

          {/* Interactive Action Buttons */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            <button
              type="button"
              className="pill-btn"
              style={{ background: selected.color, minHeight: 48, padding: '8px 16px', fontSize: '0.95rem' }}
              onClick={() => {
                setViewMode('sim');
                setAutoPlaySim(true);
                audioManager.playSfx('pop');
                audioManager.speakTr(selected.voiceIntroTr);
              }}
            >
              <Sparkles size={19} />
              <span>10 sn Canlı Tanıtım</span>
            </button>

            <button
              type="button"
              className="pill-btn active"
              style={{ minHeight: 48, padding: '8px 16px', fontSize: '0.95rem' }}
              onClick={() => {
                audioManager.playSfx('roar');
                audioManager.speakTr(`${selected.nameTr}! ${selected.soundLabelTr}`);
                onDiscoverDino(selected.id);
              }}
            >
              <Volume2 size={19} />
              <span>Kükre!</span>
            </button>

            {gallery.length > 1 && (
              <button
                type="button"
                className="pill-btn secondary"
                style={{ minHeight: 48, padding: '8px 14px', fontSize: '0.95rem' }}
                onClick={() => {
                  audioManager.playSfx('tap');
                  if (viewMode === 'sim') {
                    setViewMode('poses');
                    setImageIdx(1);
                  } else {
                    setImageIdx((i) => (i + 1) % gallery.length);
                  }
                }}
              >
                <Images size={19} />
                <span>Pozları Gör ({gallery.length})</span>
              </button>
            )}

            {selected.relatedVideoId && (
              <button
                type="button"
                className="pill-btn"
                style={{
                  background: 'linear-gradient(135deg, #fb7185 0%, #f43f5e 100%)',
                  minHeight: 48,
                  padding: '8px 14px',
                  fontSize: '0.95rem',
                }}
                onClick={() => {
                  audioManager.playSfx('tap');
                  onOpenCartoon(selected.relatedVideoId!);
                }}
              >
                <Film size={19} />
                <span>Çizgi Filmini İzle</span>
              </button>
            )}
          </div>
        </section>

        {/* All 15 Google Flow Dinosaurs Grid */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(108px, 1fr))',
            gap: 12,
            maxWidth: 920,
            margin: '0 auto',
          }}
          aria-label="Tüm Dinozorları Tanıyalım"
        >
          {DINOSAURS.map((dino) => {
            const isSelected = dino.id === selected.id;
            const isDiscovered = discoveredIds.includes(dino.id);
            return (
              <button
                key={dino.id}
                type="button"
                onClick={() => handleSelectDino(dino)}
                style={{
                  position: 'relative',
                  background: isSelected ? dino.accentColor : '#ffffff',
                  borderRadius: 22,
                  padding: 8,
                  border: isSelected ? `4px solid ${dino.color}` : '3px solid #ffffff',
                  boxShadow: isSelected
                    ? `0 8px 20px ${dino.color}44`
                    : '0 6px 14px rgba(0,0,0,0.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <img
                  src={dino.image}
                  alt={dino.nameTr}
                  style={{
                    width: '100%',
                    aspectRatio: '1 / 1',
                    objectFit: 'cover',
                    borderRadius: 16,
                  }}
                />
                <span
                  style={{
                    fontWeight: 900,
                    fontSize: '0.86rem',
                    color: '#1f452b',
                    textAlign: 'center',
                  }}
                >
                  {dino.nameTr}
                </span>
                {isDiscovered && (
                  <CheckCircle2
                    size={18}
                    color="#ffffff"
                    fill="#22c55e"
                    style={{ position: 'absolute', top: 10, right: 10 }}
                  />
                )}
              </button>
            );
          })}
        </section>
      </div>
    </div>
  );
};
