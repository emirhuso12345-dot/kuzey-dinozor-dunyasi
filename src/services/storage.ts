import { AudioSettings, GameProgress } from '../types';

const STORAGE_KEY = 'kuzey_dinosaur_world_progress_v1';

export const DEFAULT_AUDIO: AudioSettings = {
  musicEnabled: true,
  musicVolume: 0.35,
  sfxEnabled: true,
  sfxVolume: 0.55,
  voiceEnabled: true,
};

export const DEFAULT_PROGRESS: GameProgress = {
  totalStars: 0,
  puzzlesCompleted: 0,
  completedPuzzleIds: [],
  highestBlockTower: 0,
  totalEggsCollected: 0,
  completedFossilIds: [],
  matchingWins: 0,
  discoveredDinoIds: [],
  watchedVideoIds: [],
  customYouTubeVideos: [],
  audio: DEFAULT_AUDIO,
};

export function loadProgress(): GameProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, audio: { ...DEFAULT_AUDIO } };
    const parsed = JSON.parse(raw) as Partial<GameProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      audio: {
        ...DEFAULT_AUDIO,
        ...(parsed.audio || {}),
      },
      completedPuzzleIds: Array.isArray(parsed.completedPuzzleIds)
        ? parsed.completedPuzzleIds
        : [],
      completedFossilIds: Array.isArray(parsed.completedFossilIds)
        ? parsed.completedFossilIds
        : [],
      discoveredDinoIds: Array.isArray(parsed.discoveredDinoIds)
        ? parsed.discoveredDinoIds
        : [],
      watchedVideoIds: Array.isArray(parsed.watchedVideoIds)
        ? parsed.watchedVideoIds
        : [],
      customYouTubeVideos: Array.isArray(parsed.customYouTubeVideos)
        ? parsed.customYouTubeVideos
        : [],
    };
  } catch {
    return { ...DEFAULT_PROGRESS, audio: { ...DEFAULT_AUDIO } };
  }
}

export function saveProgress(progress: GameProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetProgress(): GameProgress {
  const fresh: GameProgress = {
    ...DEFAULT_PROGRESS,
    audio: { ...DEFAULT_AUDIO },
  };
  saveProgress(fresh);
  return fresh;
}
