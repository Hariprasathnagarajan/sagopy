import type { ComponentType } from "react";
import type { MediaItem, SearchResult } from "@sagopy/shared";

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

export interface CustomMobileSearchResultsProps {
  result: SearchResult | null;
  isLoading: boolean;
  error: string | null;
  onSelectMedia: (item: MediaItem) => void;
}

export interface MobileCustomSlotRegistry {
  MediaRow?: ComponentType<CustomMobileMediaRowProps>;
  MiniPlayer?: ComponentType<CustomMobileMiniPlayerProps>;
  SearchResults?: ComponentType<CustomMobileSearchResultsProps>;
}

export const mobileCustomSlots: MobileCustomSlotRegistry = {};
