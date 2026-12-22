import React from 'react';
import { Sparkles, ArrowRight } from 'lucide-react';
import { audioManager } from '../services/audioManager';

interface CelebrationModalProps {
  open: boolean;
  title: string;
  subtitle: string;
  imageSrc: string;
  buttonLabel?: string;
  onContinue: () => void;
}

export const CelebrationModal: React.FC<CelebrationModalProps> = ({
  open,
  title,
  subtitle,
  imageSrc,
  buttonLabel = 'Devam Et!',
  onContinue,
}) => {
  if (!open) return null;

  return (
    <div className="celebration-banner" role="dialog" aria-modal="true">
      <div className="celebration-card">
        <img src={imageSrc} alt={title} />
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 6,
            marginBottom: 8,
            color: '#f59e0b',
          }}
        >
          <Sparkles size={28} />
          <Sparkles size={32} />
          <Sparkles size={28} />
        </div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
        <button
          type="button"
          className="pill-btn"
          style={{ width: '100%', fontSize: '1.2rem' }}
          onClick={() => {
            audioManager.playSfx('pop');
            onContinue();
          }}
        >
          <span>{buttonLabel}</span>
          <ArrowRight size={22} />
        </button>
      </div>
    </div>
  );
};
