import React, { useMemo, useState } from 'react';
import { Lock, Music, Volume2, Mic, X, RotateCcw, Download, ShieldCheck, Plus } from 'lucide-react';
import { AudioSettings, GameProgress, YouTubeCartoon } from '../types';
import { audioManager } from '../services/audioManager';

interface ParentGateModalProps {
  open: boolean;
  progress: GameProgress;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onClose: () => void;
  onUpdateAudio: (next: AudioSettings) => void;
  onAddYouTubeVideo: (yt: YouTubeCartoon) => void;
  onResetProgress: () => void;
}

function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

export const ParentGateModal: React.FC<ParentGateModalProps> = ({
  open,
  progress,
  canInstallPwa,
  onInstallPwa,
  onClose,
  onUpdateAudio,
  onAddYouTubeVideo,
  onResetProgress,
}) => {
  const [unlocked, setUnlocked] = useState(false);
  const [wrongAttempt, setWrongAttempt] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [ytInput, setYtInput] = useState('');
  const [ytTitle, setYtTitle] = useState('');
  const [ytMsg, setYtMsg] = useState('');

  const challenge = useMemo(() => {
    const a = 4 + Math.floor(Math.random() * 5);
    const b = 3 + Math.floor(Math.random() * 5);
    const answer = a + b;
    const distractors = new Set<number>([answer]);
    while (distractors.size < 4) {
      const candidate = answer + Math.floor(Math.random() * 7) - 3;
      if (candidate > 0) distractors.add(candidate);
    }
    return {
      question: `${a} + ${b} = ?`,
      answer,
      options: Array.from(distractors).sort((x, y) => x - y),
    };
  }, [open]);

  if (!open) return null;

  const handleClose = () => {
    setUnlocked(false);
    setWrongAttempt(false);
    setConfirmReset(false);
    onClose();
  };

  const audio = progress.audio;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Ebeveyn Ayarları">
      <div className="modal-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={28} color="#22873e" />
            <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#1f5c31' }}>
              {unlocked ? 'Ebeveyn Ayarları' : 'Ebeveyn Kilidi'}
            </h2>
          </div>
          <button
            type="button"
            className="round-icon-btn"
            style={{ width: 44, height: 44 }}
            onClick={handleClose}
            aria-label="Kapat"
          >
            <X size={22} />
          </button>
        </div>

        {!unlocked ? (
          <div style={{ textAlign: 'center', padding: '10px 4px' }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                background: '#eef9ed',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px',
              }}
            >
              <Lock size={30} color="#22873e" />
            </div>
            <p style={{ margin: '0 0 12px', fontWeight: 700, color: '#4c6855' }}>
              Ayarlara girmek için soruyu yanıtlayın:
            </p>
            <div
              style={{
                fontSize: '2rem',
                fontWeight: 900,
                color: '#1f5c31',
                marginBottom: 16,
              }}
            >
              {challenge.question}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              {challenge.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className="pill-btn secondary"
                  style={{ fontSize: '1.3rem' }}
                  onClick={() => {
                    if (opt === challenge.answer) {
                      audioManager.playSfx('snap');
                      setUnlocked(true);
                      setWrongAttempt(false);
                    } else {
                      setWrongAttempt(true);
                    }
                  }}
                >
                  {opt}
                </button>
              ))}
            </div>
            {wrongAttempt && (
              <p style={{ color: '#d97706', fontWeight: 800, marginTop: 12 }}>
                Tekrar deneyin.
              </p>
            )}
          </div>
        ) : (
          <div>
            {/* Music Settings */}
            <div className="setting-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800 }}>
                  <Music size={22} color="#22873e" />
                  <span>Arka Plan Müziği</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={audio.musicEnabled}
                  className={`pill-btn ${audio.musicEnabled ? '' : 'secondary'}`}
                  style={{ minHeight: 40, padding: '6px 14px', fontSize: '0.9rem' }}
                  onClick={() =>
                    onUpdateAudio({ ...audio, musicEnabled: !audio.musicEnabled })
                  }
                >
                  {audio.musicEnabled ? 'Açık' : 'Kapalı'}
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={audio.musicVolume}
                disabled={!audio.musicEnabled}
                onChange={(e) =>
                  onUpdateAudio({ ...audio, musicVolume: parseFloat(e.target.value) })
                }
                className="volume-slider"
                aria-label="Müzik Ses Seviyesi"
              />
            </div>

            {/* SFX Settings */}
            <div className="setting-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800 }}>
                  <Volume2 size={22} color="#22873e" />
                  <span>Oyun Ses Efektleri</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={audio.sfxEnabled}
                  className={`pill-btn ${audio.sfxEnabled ? '' : 'secondary'}`}
                  style={{ minHeight: 40, padding: '6px 14px', fontSize: '0.9rem' }}
                  onClick={() =>
                    onUpdateAudio({ ...audio, sfxEnabled: !audio.sfxEnabled })
                  }
                >
                  {audio.sfxEnabled ? 'Açık' : 'Kapalı'}
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={audio.sfxVolume}
                disabled={!audio.sfxEnabled}
                onChange={(e) => {
                  onUpdateAudio({ ...audio, sfxVolume: parseFloat(e.target.value) });
                }}
                onMouseUp={() => audioManager.playSfx('pop')}
                onTouchEnd={() => audioManager.playSfx('pop')}
                className="volume-slider"
                aria-label="Ses Efekt Seviyesi"
              />
            </div>

            {/* Turkish Voice Guidance */}
            <div className="setting-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800 }}>
                <Mic size={22} color="#22873e" />
                <span>Türkçe Sesli Rehber</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={audio.voiceEnabled}
                className={`pill-btn ${audio.voiceEnabled ? '' : 'secondary'}`}
                style={{ minHeight: 40, padding: '6px 14px', fontSize: '0.9rem' }}
                onClick={() => {
                  const nextVal = !audio.voiceEnabled;
                  onUpdateAudio({ ...audio, voiceEnabled: nextVal });
                  if (nextVal) {
                    setTimeout(() => audioManager.speakTr('Türkçe sesli rehber açık!'), 120);
                  }
                }}
              >
                {audio.voiceEnabled ? 'Açık' : 'Kapalı'}
              </button>
            </div>

            {/* Progress Summary */}
            <div
              style={{
                background: '#f2faef',
                borderRadius: 18,
                padding: 14,
                marginTop: 12,
                fontSize: '0.86rem',
                fontWeight: 700,
                color: '#2f523a',
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 8,
              }}
            >
              <div>⭐ Yıldız: {progress.totalStars}</div>
              <div>🧩 Yapboz: {progress.puzzlesCompleted}</div>
              <div>🧱 Kule Rekor: {progress.highestBlockTower}</div>
              <div>🥚 Yumurtalar: {progress.totalEggsCollected}</div>
              <div>🦴 Fosiller: {progress.completedFossilIds.length}</div>
              <div>🦕 Keşfedilen: {progress.discoveredDinoIds.length}</div>
            </div>

            {/* Parent YouTube Video Adder */}
            <div
              style={{
                background: '#fff7ed',
                borderRadius: 18,
                padding: 12,
                marginTop: 12,
                border: '2px solid #fed7aa',
              }}
            >
              <div style={{ fontWeight: 900, fontSize: '0.92rem', color: '#9a3412', marginBottom: 8 }}>
                📺 Kuzey&apos;in Listesine YouTube Videosu Ekle
              </div>
              <input
                type="text"
                value={ytTitle}
                onChange={(e) => setYtTitle(e.target.value)}
                placeholder="Video adı (örn: Dinozor Şarkısı)"
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 12,
                  border: '2px solid #fdba74',
                  marginBottom: 6,
                  fontFamily: 'inherit',
                  fontWeight: 700,
                }}
              />
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  value={ytInput}
                  onChange={(e) => setYtInput(e.target.value)}
                  placeholder="YouTube linki veya video ID"
                  style={{
                    flex: 1,
                    padding: '8px 10px',
                    borderRadius: 12,
                    border: '2px solid #fdba74',
                    fontFamily: 'inherit',
                    fontWeight: 700,
                  }}
                />
                <button
                  type="button"
                  className="pill-btn"
                  style={{ minHeight: 40, padding: '6px 12px', fontSize: '0.86rem' }}
                  onClick={() => {
                    const vid = extractYouTubeId(ytInput);
                    if (!vid) {
                      setYtMsg('Geçerli bir YouTube bağlantısı girin.');
                      return;
                    }
                    onAddYouTubeVideo({
                      id: `custom-${vid}-${Date.now()}`,
                      videoId: vid,
                      titleTr: ytTitle.trim() || 'Özel Dinozor Videosu',
                      channelTr: 'Ebeveyn Seçimi',
                      durationLabel: 'YouTube',
                      accentColor: '#f59e0b',
                      fallbackThumb: '/assets/thumbnails/meadow-dance.jpg',
                    });
                    setYtInput('');
                    setYtTitle('');
                    setYtMsg('Video Kuzey\'in YouTube listesine eklendi!');
                  }}
                >
                  <Plus size={16} />
                  Ekle
                </button>
              </div>
              {ytMsg && (
                <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#15803d', marginTop: 6 }}>
                  {ytMsg}
                </div>
              )}
            </div>

            {/* Child Safety Badge */}
            <p
              style={{
                fontSize: '0.82rem',
                color: '#53735d',
                marginTop: 12,
                marginBottom: 12,
                fontWeight: 700,
              }}
            >
              Çocuk Güvenliği: Reklamsız, dış bağlantısız, hesap gerektirmez, yumuşak ses sınırlı ve çevrimdışı çalışır.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {canInstallPwa && (
                <button type="button" className="pill-btn" onClick={onInstallPwa}>
                  <Download size={18} />
                  Uygulamayı Cihaza Kur
                </button>
              )}

              {!confirmReset ? (
                <button
                  type="button"
                  className="pill-btn secondary"
                  onClick={() => setConfirmReset(true)}
                >
                  <RotateCcw size={18} />
                  İlerlemeyi Sıfırla
                </button>
              ) : (
                <button
                  type="button"
                  className="pill-btn"
                  style={{ background: 'linear-gradient(180deg, #fb7185 0%, #e11d48 100%)' }}
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                >
                  Emin misiniz? Sıfırla
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
