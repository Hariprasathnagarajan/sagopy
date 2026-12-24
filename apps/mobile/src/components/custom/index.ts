import type { ComponentType } from "react";
import type {
  MediaItem,
  PlaybackRate,
  SearchResult,
  VideoAspectRatio,
} from "@sagopy/shared";

export interface CustomMobileMediaRowProps {
  item: MediaItem;
  isActive: boolean;
  isPlaying: boolean;
  onPress: (item: MediaItem) => void;
}

export interface CustomMobileMiniPlayerProps {
  item: MediaItem | null;
  isPlaying: boolean;
  positionSec: number;
  durationSec: number;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrevious: () => void;
}

export interface CustomMobileVideoPlayerProps {
  item: MediaItem;
  playbackRate: PlaybackRate;
  aspectRatio: VideoAspectRatio;
  onClose: () => void;
  onSetPlaybackRate: (rate: PlaybackRate) => void;
  onSetAspectRatio: (ratio: VideoAspectRatio) => void;
}

export interface CustomMobileSearchResultsProps {
  result: SearchResult | null;
  isLoading: boolean;
  error: string | null;
  onSelectMedia: (item: MediaItem) => void;
}

export interface MobileCustomSlotRegistry {
  MediaRow?: ComponentType<CustomMobileMediaRowProps>;
  VideoCard?: ComponentType<CustomMobileMediaRowProps>;
  MiniPlayer?: ComponentType<CustomMobileMiniPlayerProps>;
  VideoPlayer?: ComponentType<CustomMobileVideoPlayerProps>;
  SearchResults?: ComponentType<CustomMobileSearchResultsProps>;
}

export const mobileCustomSlots: MobileCustomSlotRegistry = {};
