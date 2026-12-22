export type ScreenId =
  | 'home'
  | 'cartoons'
  | 'puzzle'
  | 'blocks'
  | 'jump'
  | 'fossil'
  | 'matching'
  | 'discovery';

export interface DinosaurAsset {
  id: string;
  nameTr: string;
  species: string;
  nicknameTr: string;
  color: string;
  accentColor: string;
  image: string;
  extraImages?: string[];
  voiceIntroTr: string;
  funFactTr: string;
  soundLabelTr: string;
  animationStyle: 'bounce' | 'wiggle' | 'fly' | 'stomp' | 'nod';
  relatedVideoId?: string;
}

export interface CartoonVideo {
  id: string;
  titleTr: string;
  subtitleTr: string;
  src: string;
  thumbnail: string;
  durationSec?: number;
  accentColor: string;
  voiceIntroTr: string;
}

export interface YouTubeCartoon {
  id: string;
  videoId: string;
  titleTr: string;
  channelTr: string;
  durationLabel: string;
  accentColor: string;
  fallbackThumb: string;
}

export interface SceneAsset {
  id: string;
  labelTr: string;
  src: string;
  category: 'island' | 'meadow' | 'puzzle' | 'fossil' | 'matching' | 'blocks';
}

export interface AudioSettings {
  musicEnabled: boolean;
  musicVolume: number; // 0..1 (capped gently)
  sfxEnabled: boolean;
  sfxVolume: number; // 0..1
  voiceEnabled: boolean;
}

export interface GameProgress {
  totalStars: number;
  puzzlesCompleted: number;
  completedPuzzleIds: string[];
  highestBlockTower: number;
  totalEggsCollected: number;
  completedFossilIds: string[];
  matchingWins: number;
  discoveredDinoIds: string[];
  watchedVideoIds: string[];
  customYouTubeVideos: YouTubeCartoon[];
  audio: AudioSettings;
}
