import { create } from "zustand";
import {
  resolveMediaUri,
  trackToMediaItem,
  type AudioQuality,
  type MediaItem,
  type PlaybackRate,
  type PlayerEngineAdapter,
  type RepeatMode,
  type Track,
} from "../types/index.js";

export interface PlayerState {
  currentItem: MediaItem | null;
  /** Convenience mirror populated when `currentItem` originates from an online JioSaavn Track. */
  currentTrack: Track | null;
  queue: MediaItem[];
  currentIndex: number;
  isPlaying: boolean;
  isBuffering: boolean;
  positionSec: number;
  bufferedSec: number;
  durationSec: number;
  volume: number;
  isMuted: boolean;
  isShuffled: boolean;
  repeatMode: RepeatMode;
  audioQuality: AudioQuality;
  playbackRate: PlaybackRate;
  ambientColor: string;
  error: string | null;
  adapter: PlayerEngineAdapter | null;

  registerAdapter: (adapter: PlayerEngineAdapter) => void;
  unregisterAdapter: () => void;
  playMedia: (item: MediaItem, queue?: MediaItem[]) => Promise<void>;
  playTrack: (track: Track, queue?: Track[]) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  playNext: (fromAutoEnd?: boolean) => Promise<void>;
  playPrevious: () => Promise<void>;
  seek: (positionSec: number) => Promise<void>;
  setVolume: (volume: number) => Promise<void>;
  toggleMute: () => Promise<void>;
  setPlaybackRate: (rate: PlaybackRate) => Promise<void>;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  setAudioQuality: (quality: AudioQuality) => void;
  addToQueue: (item: MediaItem | Track) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  setPlaybackState: (state: {
    isPlaying?: boolean;
    isBuffering?: boolean;
    positionSec?: number;
    bufferedSec?: number;
    durationSec?: number;
    error?: string | null;
  }) => void;
  clearError: () => void;
}

const DEFAULT_AMBIENT_COLOR = "#14b8a6";

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function isMediaItem(input: MediaItem | Track): input is MediaItem {
  return "source" in input && "type" in input && "uri" in input;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentItem: null,
  currentTrack: null,
  queue: [],
  currentIndex: -1,
  isPlaying: false,
  isBuffering: false,
  positionSec: 0,
  bufferedSec: 0,
  durationSec: 0,
  volume: 0.85,
  isMuted: false,
  isShuffled: false,
  repeatMode: "off",
  audioQuality: "320kbps",
  playbackRate: 1,
  ambientColor: DEFAULT_AMBIENT_COLOR,
  error: null,
  adapter: null,

  registerAdapter: (adapter) => {
    const existing = get().adapter;
    if (existing && existing !== adapter) {
      void existing.destroy();
    }

    void Promise.resolve(
      adapter.init({
        onProgress: ({ positionSec, bufferedSec, durationSec }) => {
          set({
            positionSec: Math.max(0, positionSec),
            bufferedSec: Math.max(0, bufferedSec),
            durationSec: Math.max(0, durationSec),
          });
        },
        onStateChange: ({ isPlaying, isBuffering }) => {
          set({ isPlaying, isBuffering });
        },
        onTrackEnded: () => {
          void get().playNext(true);
        },
        onError: (err) => {
          set({
            error: err.message || "Audio playback failed",
            isPlaying: false,
            isBuffering: false,
          });
        },
      }),
    ).catch((err) => {
      set({
        error: err instanceof Error ? err.message : "Audio engine init failed",
      });
    });

    const { volume, isMuted, playbackRate } = get();
    void Promise.resolve(adapter.setVolume(volume)).catch(() => {});
    void Promise.resolve(adapter.setMuted(isMuted)).catch(() => {});
    if (adapter.setPlaybackRate) {
      void Promise.resolve(adapter.setPlaybackRate(playbackRate)).catch(() => {});
    }
    set({ adapter });
  },

  unregisterAdapter: () => {
    const existing = get().adapter;
    if (existing) {
      void existing.destroy();
    }
    set({ adapter: null });
  },

  playMedia: async (item, nextQueue) => {
    const { audioQuality, adapter, queue, playbackRate } = get();
    const resolvedQueue =
      nextQueue && nextQueue.length > 0 ? nextQueue : queue;
    let index = resolvedQueue.findIndex((entry) => entry.id === item.id);
    const updatedQueue =
      index === -1 ? [...resolvedQueue, item] : resolvedQueue;
    if (index === -1) {
      index = updatedQueue.length - 1;
    }

    const resolvedUri = resolveMediaUri(item, audioQuality);

    set({
      currentItem: item,
      currentTrack: item.trackMeta ?? null,
      queue: updatedQueue,
      currentIndex: index,
      positionSec: 0,
      bufferedSec: 0,
      durationSec: item.duration,
      ambientColor: item.accentColor || DEFAULT_AMBIENT_COLOR,
      error: resolvedUri ? null : "No playable audio URI available",
      isBuffering: Boolean(resolvedUri && adapter),
    });

    if (!resolvedUri || !adapter) {
      set({ isPlaying: false, isBuffering: false });
      return;
    }

    try {
      await adapter.load(item, resolvedUri, true);
      await adapter.setPlaybackRate?.(playbackRate);
      set({ isPlaying: true, isBuffering: false, error: null });
    } catch (err) {
      set({
        isPlaying: false,
        isBuffering: false,
        error: err instanceof Error ? err.message : "Failed to load audio",
      });
    }
  },

  playTrack: async (track, nextQueue) => {
    const quality = get().audioQuality;
    const item = trackToMediaItem(track, quality);
    const mappedQueue = nextQueue
      ? nextQueue.map((entry) => trackToMediaItem(entry, quality))
      : undefined;
    await get().playMedia(item, mappedQueue);
  },

  togglePlayPause: async () => {
    const { isPlaying } = get();
    if (isPlaying) {
      await get().pause();
    } else {
      await get().resume();
    }
  },

  pause: async () => {
    const { adapter } = get();
    if (adapter) {
      await adapter.pause();
    }
    set({ isPlaying: false });
  },

  resume: async () => {
    const { adapter, currentItem } = get();
    if (!currentItem) return;
    if (adapter) {
      await adapter.play();
    }
    set({ isPlaying: true, error: null });
  },

  playNext: async (fromAutoEnd = false) => {
    const {
      queue,
      currentIndex,
      isShuffled,
      repeatMode,
      seek,
      playMedia,
      currentItem,
    } = get();
    if (queue.length === 0) return;

    if (fromAutoEnd && repeatMode === "one" && currentItem) {
      await seek(0);
      await get().resume();
      return;
    }

    let nextIndex = currentIndex + 1;

    if (isShuffled && queue.length > 1) {
      let candidate = currentIndex;
      while (candidate === currentIndex) {
        candidate = Math.floor(Math.random() * queue.length);
      }
      nextIndex = candidate;
    } else if (nextIndex >= queue.length) {
      if (repeatMode === "all" || !fromAutoEnd) {
        nextIndex = 0;
      } else {
        set({ isPlaying: false, positionSec: 0 });
        return;
      }
    }

    const nextItem = queue[nextIndex];
    if (nextItem) {
      await playMedia(nextItem, queue);
    }
  },

  playPrevious: async () => {
    const { positionSec, queue, currentIndex, seek, playMedia } = get();
    if (positionSec > 3) {
      await seek(0);
      return;
    }
    if (queue.length === 0) return;
    const prevIndex = currentIndex <= 0 ? queue.length - 1 : currentIndex - 1;
    const prevItem = queue[prevIndex];
    if (prevItem) {
      await playMedia(prevItem, queue);
    }
  },

  seek: async (positionSec) => {
    const { adapter, durationSec } = get();
    const clamped = clamp(positionSec, 0, Math.max(durationSec, positionSec));
    if (adapter) {
      await adapter.seek(clamped);
    }
    set({ positionSec: clamped });
  },

  setVolume: async (volume) => {
    const next = clamp(volume, 0, 1);
    const { adapter } = get();
    if (adapter) {
      await adapter.setVolume(next);
      if (next > 0) await adapter.setMuted(false);
    }
    set({ volume: next, isMuted: next === 0 });
  },

  toggleMute: async () => {
    const { isMuted, adapter } = get();
    const next = !isMuted;
    if (adapter) {
      await adapter.setMuted(next);
    }
    set({ isMuted: next });
  },

  setPlaybackRate: async (playbackRate) => {
    const { adapter } = get();
    if (adapter?.setPlaybackRate) {
      await adapter.setPlaybackRate(playbackRate);
    }
    set({ playbackRate });
  },

  toggleShuffle: () => set((state) => ({ isShuffled: !state.isShuffled })),

  cycleRepeatMode: () =>
    set((state) => ({
      repeatMode:
        state.repeatMode === "off"
          ? "all"
          : state.repeatMode === "all"
            ? "one"
            : "off",
    })),

  setAudioQuality: (audioQuality) => set({ audioQuality }),

  addToQueue: (input) =>
    set((state) => {
      const item = isMediaItem(input)
        ? input
        : trackToMediaItem(input, state.audioQuality);
      if (state.queue.some((entry) => entry.id === item.id)) {
        return state;
      }
      return { queue: [...state.queue, item] };
    }),

  removeFromQueue: (index) =>
    set((state) => {
      if (index < 0 || index >= state.queue.length) return state;
      const nextQueue = state.queue.filter((_, idx) => idx !== index);
      let nextIndex = state.currentIndex;
      if (index < state.currentIndex) {
        nextIndex -= 1;
      } else if (index === state.currentIndex) {
        nextIndex = Math.min(state.currentIndex, nextQueue.length - 1);
      }
      return { queue: nextQueue, currentIndex: nextIndex };
    }),

  clearQueue: () =>
    set({
      queue: [],
      currentIndex: -1,
    }),

  setPlaybackState: (partial) => set(partial),

  clearError: () => set({ error: null }),
}));
