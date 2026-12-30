import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import {
  parseOnlineMediaId,
  resolveMediaUri,
  trackToMediaItem,
  type AudioQuality,
  type MediaItem,
  type MusicProvider,
  type PlaybackRate,
  type PlayerEngineAdapter,
  type RepeatMode,
  type Track,
} from "../types/index.js";

export const PLAYER_STORAGE_KEY = "sagopy_player_v1";

export type StreamResolverFn = (params: {
  provider: MusicProvider;
  id: string;
  quality: AudioQuality;
}) => Promise<{ uri: string; streamUrls?: MediaItem["streamUrls"] } | null>;

interface PersistedPlayerSlice {
  currentItem: MediaItem | null;
  currentTrack: Track | null;
  queue: MediaItem[];
  currentIndex: number;
  positionSec: number;
  /** Back-compat alias accepted during rehydration if present in storage. */
  position?: number;
  volume: number;
  isMuted: boolean;
  repeatMode: RepeatMode;
  isShuffled: boolean;
  shuffle?: boolean;
  audioQuality: AudioQuality;
  ambientColor: string;
}

export interface PlayerState {
  currentItem: MediaItem | null;
  /** Convenience mirror populated when `currentItem` originates from an online Track. */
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
  streamResolver: StreamResolverFn | null;
  isHydrated: boolean;
  /** Tracks whether the current item has been loaded into the active adapter. */
  loadedItemId: string | null;

  registerAdapter: (adapter: PlayerEngineAdapter) => void;
  unregisterAdapter: () => void;
  setStreamResolver: (resolver: StreamResolverFn | null) => void;
  setHydrated: (hydrated: boolean) => void;
  preloadCurrentItem: () => Promise<void>;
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

/**
 * Only online tracks without ephemeral `blob:` URLs can survive a page refresh
 * or app restart. Local browser object URLs are strictly excluded.
 */
export function isPersistableMediaItem(
  item: MediaItem | null | undefined,
): item is MediaItem {
  if (!item) return false;
  if (item.source === "local") return false;
  if (typeof item.uri === "string" && item.uri.startsWith("blob:")) return false;
  return true;
}

function sanitizePersistedItem(item: MediaItem): MediaItem {
  const coverUrl =
    typeof item.coverUrl === "string" && item.coverUrl.startsWith("blob:")
      ? null
      : item.coverUrl;
  return {
    ...item,
    coverUrl,
  };
}

export function sanitizePersistedPlayerState(
  raw: Partial<PersistedPlayerSlice> | null | undefined,
): Partial<PlayerState> {
  if (!raw || typeof raw !== "object") {
    return {
      isPlaying: false,
      isBuffering: false,
      error: null,
      loadedItemId: null,
    };
  }

  const cleanQueue = Array.isArray(raw.queue)
    ? raw.queue.filter(isPersistableMediaItem).map(sanitizePersistedItem)
    : [];

  const candidateItem = isPersistableMediaItem(raw.currentItem)
    ? sanitizePersistedItem(raw.currentItem)
    : null;

  let nextQueue = cleanQueue;
  let nextIndex = -1;

  if (candidateItem) {
    nextIndex = nextQueue.findIndex((entry) => entry.id === candidateItem.id);
    if (nextIndex === -1) {
      nextQueue = [candidateItem, ...nextQueue];
      nextIndex = 0;
    }
  }

  const savedPosition =
    typeof raw.positionSec === "number" && Number.isFinite(raw.positionSec)
      ? Math.max(0, raw.positionSec)
      : typeof raw.position === "number" && Number.isFinite(raw.position)
        ? Math.max(0, raw.position)
        : 0;

  const repeatMode: RepeatMode =
    raw.repeatMode === "all" || raw.repeatMode === "one" ? raw.repeatMode : "off";
  const audioQuality: AudioQuality =
    raw.audioQuality === "96kbps" ||
    raw.audioQuality === "160kbps" ||
    raw.audioQuality === "320kbps"
      ? raw.audioQuality
      : "320kbps";

  return {
    currentItem: candidateItem,
    currentTrack: candidateItem ? (raw.currentTrack ?? candidateItem.trackMeta ?? null) : null,
    queue: nextQueue,
    currentIndex: nextIndex,
    positionSec: candidateItem ? savedPosition : 0,
    durationSec: candidateItem ? Math.max(0, candidateItem.duration || 0) : 0,
    volume:
      typeof raw.volume === "number" && Number.isFinite(raw.volume)
        ? clamp(raw.volume, 0, 1)
        : 0.85,
    isMuted: Boolean(raw.isMuted),
    repeatMode,
    isShuffled: Boolean(raw.isShuffled ?? raw.shuffle),
    audioQuality,
    ambientColor:
      typeof raw.ambientColor === "string" && /^#[0-9a-fA-F]{6}$/.test(raw.ambientColor)
        ? raw.ambientColor
        : (candidateItem?.accentColor ?? DEFAULT_AMBIENT_COLOR),
    isPlaying: false,
    isBuffering: false,
    error: null,
    loadedItemId: null,
  };
}

function createNoopStorage(): StateStorage {
  return {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  };
}

let customStorage: StateStorage | null = null;

function getDefaultStorage(): StateStorage {
  if (customStorage) return customStorage;
  const g = globalThis as unknown as {
    localStorage?: StateStorage;
  };
  if (g.localStorage && typeof g.localStorage.getItem === "function") {
    return g.localStorage;
  }
  return createNoopStorage();
}

const delegatingStorage: StateStorage = {
  getItem: (name) => getDefaultStorage().getItem(name),
  setItem: (name, value) => getDefaultStorage().setItem(name, value),
  removeItem: (name) => getDefaultStorage().removeItem(name),
};

/**
 * Allows Mobile (e.g. AsyncStorage) or test suites to inject a custom storage
 * backend for `usePlayerStore` persistence.
 */
export function configurePlayerStorage(storage: StateStorage): void {
  customStorage = storage;
  usePlayerStore.persist.setOptions({
    storage: createJSONStorage(() => delegatingStorage),
  });
}

async function resolveFreshOnlineUri(
  item: MediaItem,
  quality: AudioQuality,
  resolver: StreamResolverFn | null,
  forceRefresh = false,
): Promise<{ uri: string | null; item: MediaItem }> {
  const existingUri = resolveMediaUri(item, quality);
  const parsed = parseOnlineMediaId(item);

  const shouldResolve =
    item.source === "online" &&
    resolver !== null &&
    parsed !== null &&
    (forceRefresh || !existingUri || parsed.provider === "ytmusic");

  if (!shouldResolve) {
    return { uri: existingUri, item };
  }

  try {
    const resolved = await resolver({
      provider: parsed.provider,
      id: parsed.rawId,
      quality,
    });
    if (resolved?.uri) {
      const updatedItem: MediaItem = {
        ...item,
        uri: resolved.uri,
        streamUrls: resolved.streamUrls?.length ? resolved.streamUrls : item.streamUrls,
      };
      return { uri: resolved.uri, item: updatedItem };
    }
  } catch {
    // Fall back to existing URI if dynamic stream resolution fails transiently.
  }

  return { uri: existingUri, item };
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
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
      streamResolver: null,
      isHydrated: false,
      loadedItemId: null,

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
            error:
              err instanceof Error ? err.message : "Audio engine init failed",
          });
        });

        const { volume, isMuted, playbackRate } = get();
        void Promise.resolve(adapter.setVolume(volume)).catch(() => {});
        void Promise.resolve(adapter.setMuted(isMuted)).catch(() => {});
        if (adapter.setPlaybackRate) {
          void Promise.resolve(adapter.setPlaybackRate(playbackRate)).catch(() => {});
        }
        set({ adapter, loadedItemId: null });
      },

      unregisterAdapter: () => {
        const existing = get().adapter;
        if (existing) {
          void existing.destroy();
        }
        set({ adapter: null, loadedItemId: null });
      },

      setStreamResolver: (streamResolver) => set({ streamResolver }),

      setHydrated: (isHydrated) => set({ isHydrated }),

      preloadCurrentItem: async () => {
        const {
          adapter,
          currentItem,
          positionSec,
          audioQuality,
          playbackRate,
          loadedItemId,
        } = get();
        if (!adapter || !currentItem || loadedItemId === currentItem.id) return;

        // Do not pre-fetch expiring ytmusic URLs on refresh — wait until user clicks Play.
        const resolvedUri = resolveMediaUri(currentItem, audioQuality);
        if (!resolvedUri) return;

        try {
          await adapter.load(currentItem, resolvedUri, false, positionSec);
          await adapter.setPlaybackRate?.(playbackRate);
          set({
            loadedItemId: currentItem.id,
            isPlaying: false,
            isBuffering: false,
          });
        } catch {
          // Keep persisted mini-player visible; stream resolver will retry on Play click.
          set({ isPlaying: false, isBuffering: false });
        }
      },

      playMedia: async (item, nextQueue) => {
        const { audioQuality, adapter, queue, playbackRate, streamResolver } =
          get();
        const resolvedQueue =
          nextQueue && nextQueue.length > 0 ? nextQueue : queue;
        let index = resolvedQueue.findIndex((entry) => entry.id === item.id);
        const updatedQueue =
          index === -1 ? [...resolvedQueue, item] : resolvedQueue;
        if (index === -1) {
          index = updatedQueue.length - 1;
        }

        const preliminaryUri = resolveMediaUri(item, audioQuality);

        set({
          currentItem: item,
          currentTrack: item.trackMeta ?? null,
          queue: updatedQueue,
          currentIndex: index,
          positionSec: 0,
          bufferedSec: 0,
          durationSec: item.duration,
          ambientColor: item.accentColor || DEFAULT_AMBIENT_COLOR,
          error: null,
          isBuffering: Boolean(adapter),
          loadedItemId: null,
        });

        if (!adapter) {
          set({ isPlaying: false, isBuffering: false });
          return;
        }

        const resolved = await resolveFreshOnlineUri(
          item,
          audioQuality,
          streamResolver,
          !preliminaryUri,
        );

        // Guard against race if user picked a different track while resolving.
        if (get().currentItem?.id !== item.id) return;

        const targetUri = resolved.uri;
        const finalItem = resolved.item;

        if (!targetUri) {
          set({
            isPlaying: false,
            isBuffering: false,
            error: "No playable audio stream available for this track.",
          });
          return;
        }

        if (finalItem.uri !== item.uri) {
          set((state) => ({
            currentItem: finalItem,
            queue: state.queue.map((entry) =>
              entry.id === finalItem.id ? finalItem : entry,
            ),
          }));
        }

        try {
          await adapter.load(finalItem, targetUri, true, 0);
          await adapter.setPlaybackRate?.(playbackRate);
          set({
            isPlaying: true,
            isBuffering: false,
            error: null,
            loadedItemId: finalItem.id,
          });
        } catch (err) {
          // One automatic fresh-stream retry if an online CDN link expired.
          if (finalItem.source === "online" && streamResolver) {
            const retried = await resolveFreshOnlineUri(
              finalItem,
              audioQuality,
              streamResolver,
              true,
            );
            if (get().currentItem?.id !== finalItem.id) return;
            if (retried.uri && retried.uri !== targetUri) {
              try {
                await adapter.load(retried.item, retried.uri, true, 0);
                await adapter.setPlaybackRate?.(playbackRate);
                set((state) => ({
                  currentItem: retried.item,
                  queue: state.queue.map((entry) =>
                    entry.id === retried.item.id ? retried.item : entry,
                  ),
                  isPlaying: true,
                  isBuffering: false,
                  error: null,
                  loadedItemId: retried.item.id,
                }));
                return;
              } catch (retryErr) {
                err = retryErr;
              }
            }
          }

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
        const {
          adapter,
          currentItem,
          loadedItemId,
          positionSec,
          audioQuality,
          playbackRate,
          streamResolver,
        } = get();
        if (!currentItem) return;
        if (!adapter) {
          set({ isPlaying: true, error: null });
          return;
        }

        // If restored from persistence without loading yet (e.g. ytmusic or fresh session), load at saved position.
        if (loadedItemId !== currentItem.id) {
          set({ isBuffering: true, error: null });
          const resolved = await resolveFreshOnlineUri(
            currentItem,
            audioQuality,
            streamResolver,
            currentItem.provider === "ytmusic",
          );
          if (get().currentItem?.id !== currentItem.id) return;
          if (!resolved.uri) {
            set({
              isPlaying: false,
              isBuffering: false,
              error: "No playable audio stream available.",
            });
            return;
          }
          try {
            await adapter.load(resolved.item, resolved.uri, true, positionSec);
            await adapter.setPlaybackRate?.(playbackRate);
            set((state) => ({
              currentItem: resolved.item,
              queue: state.queue.map((entry) =>
                entry.id === resolved.item.id ? resolved.item : entry,
              ),
              loadedItemId: resolved.item.id,
              isPlaying: true,
              isBuffering: false,
              error: null,
            }));
            return;
          } catch (err) {
            set({
              isPlaying: false,
              isBuffering: false,
              error: err instanceof Error ? err.message : "Failed to resume audio",
            });
            return;
          }
        }

        try {
          await adapter.play();
          set({ isPlaying: true, error: null });
        } catch (err) {
          // Retry once with a fresh stream URL on resume failure (expired signed URL).
          if (currentItem.source === "online" && streamResolver) {
            const retried = await resolveFreshOnlineUri(
              currentItem,
              audioQuality,
              streamResolver,
              true,
            );
            if (get().currentItem?.id !== currentItem.id) return;
            if (retried.uri) {
              try {
                await adapter.load(retried.item, retried.uri, true, positionSec);
                await adapter.setPlaybackRate?.(playbackRate);
                set((state) => ({
                  currentItem: retried.item,
                  queue: state.queue.map((entry) =>
                    entry.id === retried.item.id ? retried.item : entry,
                  ),
                  loadedItemId: retried.item.id,
                  isPlaying: true,
                  isBuffering: false,
                  error: null,
                }));
                return;
              } catch (retryErr) {
                err = retryErr;
              }
            }
          }
          set({
            isPlaying: false,
            isBuffering: false,
            error: err instanceof Error ? err.message : "Failed to resume audio",
          });
        }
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
    }),
    {
      name: PLAYER_STORAGE_KEY,
      storage: createJSONStorage(() => delegatingStorage),
      partialize: (state): PersistedPlayerSlice => {
        const persistedQueue = state.queue
          .filter(isPersistableMediaItem)
          .map(sanitizePersistedItem);
        const persistedItem = isPersistableMediaItem(state.currentItem)
          ? sanitizePersistedItem(state.currentItem)
          : null;
        const persistedIndex = persistedItem
          ? persistedQueue.findIndex((entry) => entry.id === persistedItem.id)
          : -1;

        return {
          currentItem: persistedItem,
          currentTrack: persistedItem ? state.currentTrack : null,
          queue: persistedQueue,
          currentIndex: persistedIndex,
          positionSec: persistedItem ? Math.max(0, state.positionSec) : 0,
          volume: state.volume,
          isMuted: state.isMuted,
          repeatMode: state.repeatMode,
          isShuffled: state.isShuffled,
          audioQuality: state.audioQuality,
          ambientColor: state.ambientColor,
        };
      },
      merge: (persistedState, currentState) => {
        const sanitized = sanitizePersistedPlayerState(
          persistedState as Partial<PersistedPlayerSlice> | undefined,
        );
        return {
          ...currentState,
          ...sanitized,
          isPlaying: false,
          isBuffering: false,
          error: null,
          loadedItemId: null,
        };
      },
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
