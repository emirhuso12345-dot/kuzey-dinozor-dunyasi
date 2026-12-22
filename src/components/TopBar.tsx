import React from 'react';
import { Home, Volume2, Star } from 'lucide-react';
import { audioManager } from '../services/audioManager';

interface TopBarProps {
  title: string;
  stars: number;
  onHome: () => void;
  voicePrompt?: string;
}

export const TopBar: React.FC<TopBarProps> = ({ title, stars, onHome, voicePrompt }) => {
  return (
    <header className="top-bar">
      <button
        type="button"
        className="round-icon-btn home-btn"
        aria-label="Ana Sayfa"
        onClick={() => {
          audioManager.playSfx('tap');
          audioManager.stopSpeech();
          onHome();
        }}
      >
        <Home size={30} strokeWidth={2.8} />
      </button>

      <div className="title-pill">{title}</div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {voicePrompt && (
          <button
            type="button"
            className="round-icon-btn voice-btn"
            aria-label="Sesli Dinle"
            onClick={() => {
              audioManager.playSfx('pop');
              audioManager.playVoice(voicePrompt);
            }}
          >
            <Volume2 size={28} strokeWidth={2.6} />
          </button>
        )}
        <div className="star-badge" aria-label={`Yıldız sayısı: ${stars}`}>
          <Star size={20} fill="#f59e0b" color="#b45309" />
          <span>{stars}</span>
        </div>
      </div>
    </header>
  );
};
