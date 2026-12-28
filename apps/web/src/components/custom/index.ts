import type { FC } from "react";
import type { MediaItem, SearchResult } from "@sagopy/shared";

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

export interface CustomSearchResultsProps {
  result: SearchResult | null;
  isLoading: boolean;
  error: string | null;
  onSelectMedia: (item: MediaItem) => void;
}

/**
 * Sagopy Plug-and-Play UI Slot Registry (Web).
 * Drop custom components into `src/components/custom/` and assign them here
 * to swap visuals while keeping hooks, Zustand store, and audio playback untouched.
 */
export interface CustomSlotRegistry {
  MediaCard?: FC<CustomMediaCardProps>;
  MiniPlayer?: FC<CustomMiniPlayerProps>;
  SearchResults?: FC<CustomSearchResultsProps>;
}

export const customSlots: CustomSlotRegistry = {};
