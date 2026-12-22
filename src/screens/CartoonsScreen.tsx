import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Film,
  Tv,
  WifiOff,
} from 'lucide-react';
import { CARTOON_VIDEOS, YOUTUBE_CARTOONS } from '../data/assets';
import { CartoonVideo, YouTubeCartoon } from '../types';
import { TopBar } from '../components/TopBar';
import { audioManager } from '../services/audioManager';

interface CartoonsScreenProps {
  stars: number;
  watchedIds: string[];
  customYouTubeVideos?: YouTubeCartoon[];
  initialVideoId?: string | null;
  onHome: () => void;
  onVideoWatched: (videoId: string) => void;
}

export const CartoonsScreen: React.FC<CartoonsScreenProps> = ({
  stars,
  watchedIds,
  customYouTubeVideos = [],
  initialVideoId,
  onHome,
  onVideoWatched,
}) => {
  const [activeTab, setActiveTab] = useState<'local' | 'youtube'>('local');
  const [selectedVideo, setSelectedVideo] = useState<CartoonVideo | null>(() => {
    if (!initialVideoId) return null;
    return CARTOON_VIDEOS.find((v) => v.id === initialVideoId) || null;
  });
  const [selectedYouTube, setSelectedYouTube] = useState<YouTubeCartoon | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.75);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerBoxRef = useRef<HTMLDivElement | null>(null);
  const ytBoxRef = useRef<HTMLDivElement | null>(null);

  const allYouTube = [...customYouTubeVideos, ...YOUTUBE_CARTOONS];

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      audioManager.setVideoPlaying(false);
    };
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !selectedVideo) return;
    v.volume = muted ? 0 : volume;
    v.muted = muted;
  }, [volume, muted, selectedVideo]);

  const openLocalVideo = (video: CartoonVideo) => {
    audioManager.playSfx('pop');
    audioManager.setVideoPlaying(true);
    setSelectedYouTube(null);
    setSelectedVideo(video);
    setProgressPct(0);
    setIsPlaying(true);
    setTimeout(() => {
      const v = videoRef.current;
      if (v) {
        v.currentTime = 0;
        v.volume = muted ? 0 : volume;
        v.play().catch(() => setIsPlaying(false));
      }
    }, 60);
  };

  const openYouTubeVideo = (yt: YouTubeCartoon) => {
    audioManager.playSfx('pop');
    audioManager.setVideoPlaying(true);
    setSelectedVideo(null);
    setIsPlaying(false);
    setSelectedYouTube(yt);
    onVideoWatched(yt.id);
  };

  const closePlayers = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    audioManager.setVideoPlaying(false);
    setSelectedVideo(null);
    setSelectedYouTube(null);
    setIsPlaying(false);
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      audioManager.setVideoPlaying(true);
      v.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const handleReplay = () => {
    const v = videoRef.current;
    if (!v) return;
    audioManager.setVideoPlaying(true);
    v.currentTime = 0;
    v.play().then(() => setIsPlaying(true)).catch(() => {});
  };

  const toggleFullscreen = (targetEl: HTMLDivElement | null) => {
    const vid = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!document.fullscreenElement) {
      if (targetEl && targetEl.requestFullscreen) {
        targetEl.requestFullscreen().catch(() => {
          if (vid && vid.webkitEnterFullscreen) vid.webkitEnterFullscreen();
        });
      } else if (vid && vid.webkitEnterFullscreen) {
        vid.webkitEnterFullscreen();
      }
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const switchAdjacentLocal = (delta: number) => {
    if (!selectedVideo) return;
    const idx = CARTOON_VIDEOS.findIndex((v) => v.id === selectedVideo.id);
    const next = CARTOON_VIDEOS[(idx + delta + CARTOON_VIDEOS.length) % CARTOON_VIDEOS.length];
    openLocalVideo(next);
  };

  const switchAdjacentYouTube = (delta: number) => {
    if (!selectedYouTube) return;
    const idx = allYouTube.findIndex((v) => v.id === selectedYouTube.id);
    const next = allYouTube[(idx + delta + allYouTube.length) % allYouTube.length];
    openYouTubeVideo(next);
  };

  return (
    <div
      className="app-shell"
      style={{ background: 'linear-gradient(180deg, #ffe4e6 0%, #fff7ed 55%, #dcfce7 100%)' }}
    >
      <TopBar
        title="Dinozor Çizgi Filmleri"
        stars={stars}
        onHome={() => {
          audioManager.setVideoPlaying(false);
          onHome();
        }}
        voicePrompt={
          selectedVideo
            ? selectedVideo.titleTr
            : selectedYouTube
              ? selectedYouTube.titleTr
              : 'İzlemek istediğin dinozor çizgi filmine dokun Kuzey! İstersen YouTube uzun videolarını da seçebilirsin!'
        }
      />

      {/* Giant Tablet-Friendly Tab Bar: Offline Flow Cartoons vs Long YouTube Kids Cartoons */}
      <div
        style={{
          display: 'flex',
          gap: 10,
          justifyContent: 'center',
          padding: '0 14px 10px',
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          className={`pill-btn ${activeTab === 'local' ? 'active' : 'secondary'}`}
          style={{ flex: 1, maxWidth: 260, minHeight: 50, padding: '8px 14px', fontSize: '0.94rem' }}
          onClick={() => {
            audioManager.playSfx('tap');
            setSelectedYouTube(null);
            audioManager.setVideoPlaying(false);
            setActiveTab('local');
          }}
        >
          <Film size={20} />
          <span>Kısa Filmler ({CARTOON_VIDEOS.length})</span>
        </button>

        <button
          type="button"
          className={`pill-btn ${activeTab === 'youtube' ? 'active' : 'secondary'}`}
          style={{ flex: 1, maxWidth: 260, minHeight: 50, padding: '8px 14px', fontSize: '0.94rem' }}
          onClick={() => {
            audioManager.playSfx('tap');
            setSelectedVideo(null);
            setIsPlaying(false);
            audioManager.setVideoPlaying(false);
            setActiveTab('youtube');
          }}
        >
          <Tv size={20} />
          <span>YouTube Uzun ({allYouTube.length})</span>
        </button>
      </div>

      <div className="section-scroll">
        {/* LOCAL OFFLINE VIDEO PLAYER */}
        {activeTab === 'local' && selectedVideo && (
          <section
            ref={playerBoxRef}
            style={{
              background: '#16291e',
              borderRadius: isFullscreen ? 0 : 28,
              border: isFullscreen ? 'none' : '4px solid #ffffff',
              boxShadow: '0 16px 34px rgba(0,0,0,0.22)',
              padding: isFullscreen ? 14 : 12,
              marginBottom: 18,
              maxWidth: isFullscreen ? '100%' : 860,
              marginLeft: 'auto',
              marginRight: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div style={{ color: '#ffffff', fontWeight: 900, fontSize: '1.08rem' }}>
                {selectedVideo.titleTr}
              </div>
              <button
                type="button"
                className="pill-btn secondary"
                style={{ minHeight: 40, padding: '6px 14px', fontSize: '0.9rem' }}
                onClick={closePlayers}
              >
                Liste
              </button>
            </div>

            <div
              style={{
                position: 'relative',
                borderRadius: 20,
                overflow: 'hidden',
                background: '#000',
                flex: isFullscreen ? 1 : undefined,
                aspectRatio: isFullscreen ? undefined : '16 / 9',
              }}
              onClick={togglePlay}
            >
              <video
                ref={videoRef}
                key={selectedVideo.id}
                src={selectedVideo.src}
                poster={selectedVideo.thumbnail}
                playsInline
                preload="auto"
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                onPlay={() => {
                  setIsPlaying(true);
                  audioManager.setVideoPlaying(true);
                }}
                onPause={() => setIsPlaying(false)}
                onTimeUpdate={(e) => {
                  const v = e.currentTarget;
                  if (v.duration > 0) setProgressPct((v.currentTime / v.duration) * 100);
                }}
                onEnded={() => {
                  setIsPlaying(false);
                  onVideoWatched(selectedVideo.id);
                }}
              />

              {!isPlaying && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(0,0,0,0.28)',
                  }}
                >
                  <div
                    style={{
                      width: 80,
                      height: 80,
                      borderRadius: '50%',
                      background: 'rgba(255,212,73,0.95)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#4f2800',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
                    }}
                  >
                    <Play size={40} fill="#4f2800" style={{ marginLeft: 4 }} />
                  </div>
                </div>
              )}
            </div>

            <div style={{ width: '100%', height: 10, borderRadius: 999, background: 'rgba(255,255,255,0.2)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${progressPct}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #ffd449, #4ade80)',
                  transition: 'width 0.15s linear',
                }}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button type="button" className="round-icon-btn" aria-label="Önceki Video" onClick={() => switchAdjacentLocal(-1)}>
                  <ChevronLeft size={28} />
                </button>
                <button type="button" className="round-icon-btn home-btn" aria-label={isPlaying ? 'Duraklat' : 'Oynat'} onClick={togglePlay}>
                  {isPlaying ? <Pause size={28} /> : <Play size={28} style={{ marginLeft: 3 }} />}
                </button>
                <button type="button" className="round-icon-btn voice-btn" aria-label="Tekrar Oynat" onClick={handleReplay}>
                  <RotateCcw size={24} />
                </button>
                <button type="button" className="round-icon-btn" aria-label="Sonraki Video" onClick={() => switchAdjacentLocal(1)}>
                  <ChevronRight size={28} />
                </button>
              </div>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button
                  type="button"
                  className="round-icon-btn"
                  style={{ width: 46, height: 46 }}
                  aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
                  onClick={() => setMuted((m) => !m)}
                >
                  {muted ? <VolumeX size={22} /> : <Volume2 size={22} />}
                </button>

                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setVolume(val);
                    if (val > 0 && muted) setMuted(false);
                  }}
                  style={{ width: 84, accentColor: '#ffd449' }}
                  aria-label="Video Ses Seviyesi"
                />

                <button
                  type="button"
                  className="round-icon-btn"
                  style={{ width: 46, height: 46 }}
                  aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
                  onClick={() => toggleFullscreen(playerBoxRef.current)}
                >
                  {isFullscreen ? <Minimize size={22} /> : <Maximize size={22} />}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* YOUTUBE LONG KIDS CARTOONS EMBED PLAYER */}
        {activeTab === 'youtube' && selectedYouTube && (
          <section
            ref={ytBoxRef}
            style={{
              background: '#16291e',
              borderRadius: isFullscreen ? 0 : 28,
              border: isFullscreen ? 'none' : '4px solid #ffffff',
              boxShadow: '0 16px 34px rgba(0,0,0,0.22)',
              padding: isFullscreen ? 14 : 12,
              marginBottom: 18,
              maxWidth: isFullscreen ? '100%' : 900,
              marginLeft: 'auto',
              marginRight: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div style={{ color: '#ffffff', fontWeight: 900, fontSize: '1.04rem' }}>
                {selectedYouTube.titleTr}{' '}
                <span style={{ color: '#ffd449', fontSize: '0.88rem' }}>
                  ({selectedYouTube.durationLabel})
                </span>
              </div>
              <button
                type="button"
                className="pill-btn secondary"
                style={{ minHeight: 40, padding: '6px 14px', fontSize: '0.9rem' }}
                onClick={closePlayers}
              >
                Liste
              </button>
            </div>

            <div
              style={{
                position: 'relative',
                borderRadius: 20,
                overflow: 'hidden',
                background: '#000',
                flex: isFullscreen ? 1 : undefined,
                aspectRatio: isFullscreen ? undefined : '16 / 9',
              }}
            >
              <iframe
                key={selectedYouTube.videoId}
                src={`https://www.youtube-nocookie.com/embed/${selectedYouTube.videoId}?rel=0&modestbranding=1&playsinline=1&autoplay=1`}
                title={selectedYouTube.titleTr}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="round-icon-btn"
                  aria-label="Önceki YouTube Videosu"
                  onClick={() => switchAdjacentYouTube(-1)}
                >
                  <ChevronLeft size={28} />
                </button>
                <button
                  type="button"
                  className="round-icon-btn"
                  aria-label="Sonraki YouTube Videosu"
                  onClick={() => switchAdjacentYouTube(1)}
                >
                  <ChevronRight size={28} />
                </button>
              </div>

              <div style={{ color: '#d1fae5', fontWeight: 800, fontSize: '0.88rem' }}>
                {selectedYouTube.channelTr}
              </div>

              <button
                type="button"
                className="round-icon-btn"
                style={{ width: 46, height: 46 }}
                aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
                onClick={() => toggleFullscreen(ytBoxRef.current)}
              >
                {isFullscreen ? <Minimize size={22} /> : <Maximize size={22} />}
              </button>
            </div>
          </section>
        )}

        {/* GALLERY GRID: TAB 1 = LOCAL OFFLINE FLOW CARTOONS */}
        {activeTab === 'local' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
              gap: 16,
              maxWidth: 980,
              margin: '0 auto',
            }}
          >
            {CARTOON_VIDEOS.map((video) => {
              const active = selectedVideo?.id === video.id;
              const watched = watchedIds.includes(video.id);
              return (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => openLocalVideo(video)}
                  style={{
                    background: '#ffffff',
                    borderRadius: 24,
                    padding: 10,
                    border: active ? `4px solid ${video.accentColor}` : '4px solid #ffffff',
                    boxShadow: '0 10px 24px rgba(36,59,44,0.14)',
                    textAlign: 'left',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      aspectRatio: '16 / 9',
                      borderRadius: 16,
                      overflow: 'hidden',
                    }}
                  >
                    <img
                      src={video.thumbnail}
                      alt={video.titleTr}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'rgba(0,0,0,0.14)',
                      }}
                    >
                      <div
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: '50%',
                          background: 'rgba(255,255,255,0.92)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: video.accentColor,
                          boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                        }}
                      >
                        <Play size={28} fill={video.accentColor} style={{ marginLeft: 3 }} />
                      </div>
                    </div>
                    {watched && (
                      <div
                        style={{
                          position: 'absolute',
                          top: 8,
                          right: 8,
                          background: '#22c55e',
                          color: '#fff',
                          borderRadius: 999,
                          padding: '4px 8px',
                          fontSize: '0.75rem',
                          fontWeight: 900,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <CheckCircle2 size={14} /> İzlendi
                      </div>
                    )}
                  </div>

                  <div style={{ padding: '0 4px 4px' }}>
                    <div style={{ fontWeight: 900, fontSize: '1.02rem', color: '#1f452b' }}>
                      {video.titleTr}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#5c7563', marginTop: 2 }}>
                      {video.subtitleTr}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* GALLERY GRID: TAB 2 = CURATED TURKISH LONG YOUTUBE CARTOONS */}
        {activeTab === 'youtube' && (
          <div style={{ maxWidth: 980, margin: '0 auto' }}>
            {!isOnline && (
              <div
                style={{
                  background: '#fef3c7',
                  border: '3px solid #f59e0b',
                  borderRadius: 20,
                  padding: '12px 16px',
                  marginBottom: 14,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  fontWeight: 800,
                  color: '#78350f',
                }}
              >
                <WifiOff size={22} />
                <span>YouTube videoları için internet bağlantısı gerekir. Çevrimdışıyken Kısa Filmler sekmesini izleyebilirsiniz!</span>
              </div>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                gap: 16,
              }}
            >
              {allYouTube.map((yt) => {
                const active = selectedYouTube?.id === yt.id;
                const watched = watchedIds.includes(yt.id);
                return (
                  <button
                    key={yt.id}
                    type="button"
                    onClick={() => openYouTubeVideo(yt)}
                    style={{
                      background: '#ffffff',
                      borderRadius: 24,
                      padding: 10,
                      border: active ? `4px solid ${yt.accentColor}` : '4px solid #ffffff',
                      boxShadow: '0 10px 24px rgba(36,59,44,0.14)',
                      textAlign: 'left',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        width: '100%',
                        aspectRatio: '16 / 9',
                        borderRadius: 16,
                        overflow: 'hidden',
                        background: '#16291e',
                      }}
                    >
                      <img
                        src={`https://i.ytimg.com/vi/${yt.videoId}/hqdefault.jpg`}
                        alt={yt.titleTr}
                        onError={(e) => {
                          e.currentTarget.src = yt.fallbackThumb;
                        }}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: 'rgba(0,0,0,0.16)',
                        }}
                      >
                        <div
                          style={{
                            width: 58,
                            height: 58,
                            borderRadius: '50%',
                            background: 'rgba(239,68,68,0.92)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#ffffff',
                            boxShadow: '0 4px 14px rgba(0,0,0,0.28)',
                          }}
                        >
                          <Play size={28} fill="#ffffff" style={{ marginLeft: 3 }} />
                        </div>
                      </div>
                      <div
                        style={{
                          position: 'absolute',
                          bottom: 8,
                          right: 8,
                          background: 'rgba(0,0,0,0.78)',
                          color: '#ffffff',
                          borderRadius: 10,
                          padding: '3px 8px',
                          fontSize: '0.8rem',
                          fontWeight: 900,
                        }}
                      >
                        {yt.durationLabel}
                      </div>
                      {watched && (
                        <div
                          style={{
                            position: 'absolute',
                            top: 8,
                            right: 8,
                            background: '#22c55e',
                            color: '#fff',
                            borderRadius: 999,
                            padding: '4px 8px',
                            fontSize: '0.75rem',
                            fontWeight: 900,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <CheckCircle2 size={14} /> İzlendi
                        </div>
                      )}
                    </div>

                    <div style={{ padding: '0 4px 4px' }}>
                      <div style={{ fontWeight: 900, fontSize: '1rem', color: '#1f452b' }}>
                        {yt.titleTr}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#5c7563', marginTop: 2 }}>
                        📺 {yt.channelTr} • Uzun Bölüm
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
