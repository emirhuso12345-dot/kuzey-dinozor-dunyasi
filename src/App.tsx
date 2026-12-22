import React, { useCallback, useEffect, useState } from 'react';
import { AudioSettings, GameProgress, ScreenId, YouTubeCartoon } from './types';
import { FLOW_AUDIO } from './data/assets';
import { loadProgress, resetProgress, saveProgress } from './services/storage';
import { audioManager } from './services/audioManager';
import { HomeIslandScreen } from './screens/HomeIslandScreen';
import { CartoonsScreen } from './screens/CartoonsScreen';
import { DiscoveryScreen } from './screens/DiscoveryScreen';
import { DinosaurPuzzleGame } from './games/puzzle/DinosaurPuzzleGame';
import { BlockStackGame } from './games/blocks/BlockStackGame';
import { JumpAdventureGame } from './games/jump/JumpAdventureGame';
import { FossilAdventureGame } from './games/fossil/FossilAdventureGame';
import { MatchingGame } from './games/matching/MatchingGame';
import { ParentGateModal } from './components/ParentGateModal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const App: React.FC = () => {
  const [screen, setScreen] = useState<ScreenId>('home');
  const [progress, setProgress] = useState<GameProgress>(() => loadProgress());
  const [parentOpen, setParentOpen] = useState(false);
  const [initialVideoId, setInitialVideoId] = useState<string | null>(null);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  // Initialize original Google Flow audio music loop & settings
  useEffect(() => {
    audioManager.setMusicSource(FLOW_AUDIO.islandMusic);
    audioManager.applySettings(progress.audio);

    const onFirstTouch = () => {
      audioManager.unlockAndStartMusic();
      window.removeEventListener('pointerdown', onFirstTouch);
    };
    window.addEventListener('pointerdown', onFirstTouch, { passive: true });
    return () => window.removeEventListener('pointerdown', onFirstTouch);
  }, []);

  // Capture PWA beforeinstallprompt for Android/Desktop installation
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const updateProgress = useCallback((updater: (prev: GameProgress) => GameProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const handleUpdateAudio = useCallback(
    (nextAudio: AudioSettings) => {
      audioManager.applySettings(nextAudio);
      updateProgress((p) => ({ ...p, audio: nextAudio }));
    },
    [updateProgress]
  );

  const handlePuzzleComplete = useCallback(
    (puzzleId: string) => {
      updateProgress((p) => ({
        ...p,
        totalStars: p.totalStars + 2,
        puzzlesCompleted: p.puzzlesCompleted + 1,
        completedPuzzleIds: p.completedPuzzleIds.includes(puzzleId)
          ? p.completedPuzzleIds
          : [...p.completedPuzzleIds, puzzleId],
      }));
    },
    [updateProgress]
  );

  const handleTowerMilestone = useCallback(
    (height: number) => {
      updateProgress((p) => ({
        ...p,
        totalStars: p.totalStars + 2,
        highestBlockTower: Math.max(p.highestBlockTower, height),
      }));
    },
    [updateProgress]
  );

  const handleJumpCollect = useCallback(
    (eggs: number) => {
      updateProgress((p) => ({
        ...p,
        totalStars: p.totalStars + 1,
        totalEggsCollected: p.totalEggsCollected + eggs,
      }));
    },
    [updateProgress]
  );

  const handleFossilComplete = useCallback(
    (fossilId: string) => {
      updateProgress((p) => ({
        ...p,
        totalStars: p.totalStars + 3,
        completedFossilIds: p.completedFossilIds.includes(fossilId)
          ? p.completedFossilIds
          : [...p.completedFossilIds, fossilId],
      }));
    },
    [updateProgress]
  );

  const handleMatchingWin = useCallback(() => {
    updateProgress((p) => ({
      ...p,
      totalStars: p.totalStars + 2,
      matchingWins: p.matchingWins + 1,
    }));
  }, [updateProgress]);

  const handleDiscoverDino = useCallback(
    (dinoId: string) => {
      updateProgress((p) => {
        if (p.discoveredDinoIds.includes(dinoId)) return p;
        return {
          ...p,
          totalStars: p.totalStars + 1,
          discoveredDinoIds: [...p.discoveredDinoIds, dinoId],
        };
      });
    },
    [updateProgress]
  );

  const handleVideoWatched = useCallback(
    (videoId: string) => {
      updateProgress((p) => {
        if (p.watchedVideoIds.includes(videoId)) return p;
        return {
          ...p,
          totalStars: p.totalStars + 1,
          watchedVideoIds: [...p.watchedVideoIds, videoId],
        };
      });
    },
    [updateProgress]
  );

  const handleAddYouTubeVideo = useCallback(
    (yt: YouTubeCartoon) => {
      updateProgress((p) => ({
        ...p,
        customYouTubeVideos: [yt, ...(p.customYouTubeVideos || [])],
      }));
    },
    [updateProgress]
  );

  const handleInstallPwa = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  };

  const goHome = useCallback(() => {
    audioManager.setVideoPlaying(false);
    setInitialVideoId(null);
    setScreen('home');
  }, []);

  return (
    <div className="app-shell">
      {screen === 'home' && (
        <HomeIslandScreen
          stars={progress.totalStars}
          onNavigate={(next) => {
            setInitialVideoId(null);
            setScreen(next);
          }}
          onOpenParentSettings={() => setParentOpen(true)}
        />
      )}

      {screen === 'cartoons' && (
        <CartoonsScreen
          stars={progress.totalStars}
          watchedIds={progress.watchedVideoIds}
          customYouTubeVideos={progress.customYouTubeVideos}
          initialVideoId={initialVideoId}
          onHome={goHome}
          onVideoWatched={handleVideoWatched}
        />
      )}

      {screen === 'puzzle' && (
        <DinosaurPuzzleGame
          stars={progress.totalStars}
          onHome={goHome}
          onComplete={handlePuzzleComplete}
        />
      )}

      {screen === 'blocks' && (
        <BlockStackGame
          stars={progress.totalStars}
          highestTower={progress.highestBlockTower}
          onHome={goHome}
          onTowerMilestone={handleTowerMilestone}
        />
      )}

      {screen === 'jump' && (
        <JumpAdventureGame
          stars={progress.totalStars}
          onHome={goHome}
          onCollectReward={handleJumpCollect}
        />
      )}

      {screen === 'fossil' && (
        <FossilAdventureGame
          stars={progress.totalStars}
          completedFossilIds={progress.completedFossilIds}
          onHome={goHome}
          onFossilComplete={handleFossilComplete}
        />
      )}

      {screen === 'matching' && (
        <MatchingGame
          stars={progress.totalStars}
          onHome={goHome}
          onWinRound={handleMatchingWin}
        />
      )}

      {screen === 'discovery' && (
        <DiscoveryScreen
          stars={progress.totalStars}
          discoveredIds={progress.discoveredDinoIds}
          onHome={goHome}
          onDiscoverDino={handleDiscoverDino}
          onOpenCartoon={(vidId) => {
            setInitialVideoId(vidId);
            setScreen('cartoons');
          }}
        />
      )}

      <ParentGateModal
        open={parentOpen}
        progress={progress}
        canInstallPwa={Boolean(installEvent)}
        onInstallPwa={handleInstallPwa}
        onClose={() => setParentOpen(false)}
        onUpdateAudio={handleUpdateAudio}
        onAddYouTubeVideo={handleAddYouTubeVideo}
        onResetProgress={() => {
          const fresh = resetProgress();
          audioManager.applySettings(fresh.audio);
          setProgress(fresh);
        }}
      />
    </div>
  );
};

export default App;
