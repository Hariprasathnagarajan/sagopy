import type { ComponentType } from "react";
import type {
  MediaItem,
  PlaybackRate,
  SearchResult,
  VideoAspectRatio,
} from "@sagopy/shared";

export interface CustomMediaCardProps {
  item: MediaItem;
  isActive: boolean;
  isPlaying: boolean;
  onPlay: (item: MediaItem) => void;
  onAddToQueue?: (item: MediaItem) => void;
  onRemove?: (id: string) => void;
}

export interface CustomMiniPlayerProps {
  item: MediaItem | null;
  isPlaying: boolean;
  isBuffering: boolean;
  positionSec: number;
  durationSec: number;
  volume: number;
  isMuted: boolean;
  isShuffled: boolean;
  repeatMode: "off" | "all" | "one";
  onTogglePlay: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSeek: (positionSec: number) => void;
  onSetVolume: (volume: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
}

export interface CustomVideoPlayerProps {
  item: MediaItem;
  playbackRate: PlaybackRate;
  aspectRatio: VideoAspectRatio;
  isFullscreen: boolean;
  isPip: boolean;
  onClose: () => void;
  onSetPlaybackRate: (rate: PlaybackRate) => void;
  onSetAspectRatio: (ratio: VideoAspectRatio) => void;
  onToggleFullscreen: () => void;
  onTogglePip: () => void;
}

export interface CustomSearchResultsProps {
  result: SearchResult | null;
  isLoading: boolean;
  error: string | null;
  onSelectMedia: (item: MediaItem) => void;
}

/**
 * Sagopy Plug-and-Play UI Slot Registry (Web).
 * Drop custom components into `src/components/custom/` and assign them here
 * to swap visuals while keeping hooks, Zustand store, and playback engines untouched.
 */
export interface CustomSlotRegistry {
  MediaCard?: ComponentType<CustomMediaCardProps>;
  VideoCard?: ComponentType<CustomMediaCardProps>;
  MiniPlayer?: ComponentType<CustomMiniPlayerProps>;
  VideoPlayer?: ComponentType<CustomVideoPlayerProps>;
  SearchResults?: ComponentType<CustomSearchResultsProps>;
}

export const customSlots: CustomSlotRegistry = {};
