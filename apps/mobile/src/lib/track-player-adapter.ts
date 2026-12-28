import TrackPlayer, {
  Capability,
  Event,
  State,
} from "react-native-track-player";
import type {
  MediaItem,
  PlaybackRate,
  PlayerEngineAdapter,
  PlayerEngineCallbacks,
} from "@sagopy/shared";

let isSetupDone = false;
let setupPromise: Promise<boolean> | null = null;

async function ensureTrackPlayerSetup(): Promise<boolean> {
  if (isSetupDone) return true;
  if (setupPromise) return setupPromise;

  setupPromise = (async () => {
    try {
      await TrackPlayer.setupPlayer({
        autoHandleInterruptions: true,
      });
    } catch (err) {
      // Ignore "already initialized" error during Fast Refresh.
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.toLowerCase().includes("already been initialized")) {
        return false;
      }
    }

    try {
      await TrackPlayer.updateOptions({
        progressUpdateEventInterval: 0.5,
        capabilities: [
          Capability.Play,
          Capability.Pause,
          Capability.SkipToNext,
          Capability.SkipToPrevious,
          Capability.SeekTo,
          Capability.Stop,
        ],
        compactCapabilities: [
          Capability.Play,
          Capability.Pause,
          Capability.SkipToNext,
        ],
      });
    } catch {
      // Continue even if notification options fail on restricted Android builds.
    }

    isSetupDone = true;
    return true;
  })().finally(() => {
    setupPromise = null;
  });

  return setupPromise;
}

/**
 * react-native-track-player adapter implementing @sagopy/shared `PlayerEngineAdapter`.
 * Lazily initializes native MusicService on first playback to prevent Android 14+
 * background/startup foreground-service crashes.
 */
export function createTrackPlayerAdapter(): PlayerEngineAdapter {
  let callbacks: PlayerEngineCallbacks = {};
  let subscriptions: Array<{ remove: () => void }> = [];
  let volumeBeforeMute = 0.85;
  let desiredVolume = 0.85;
  let desiredMuted = false;

  const clearSubscriptions = () => {
    for (const sub of subscriptions) {
      try {
        sub.remove();
      } catch {
        // Ignore teardown errors.
      }
    }
    subscriptions = [];
  };

  const attachListeners = () => {
    if (subscriptions.length > 0) return;
    try {
      subscriptions.push(
        TrackPlayer.addEventListener(Event.PlaybackProgressUpdated, (event) => {
          callbacks.onProgress?.({
            positionSec: event.position,
            bufferedSec: event.buffered,
            durationSec: event.duration,
          });
        }),
        TrackPlayer.addEventListener(Event.PlaybackState, (event) => {
          const isPlaying = event.state === State.Playing;
          const isBuffering =
            event.state === State.Buffering || event.state === State.Loading;
          callbacks.onStateChange?.({ isPlaying, isBuffering });
        }),
        TrackPlayer.addEventListener(Event.PlaybackQueueEnded, (event) => {
          if (event.position > 0) {
            callbacks.onTrackEnded?.();
          }
        }),
        TrackPlayer.addEventListener(Event.PlaybackError, (event) => {
          callbacks.onError?.(
            new Error(event.message || "TrackPlayer playback error"),
          );
        }),
      );
    } catch {
      // Keep UI alive if native event emitter is not ready yet.
    }
  };

  return {
    init(nextCallbacks) {
      callbacks = nextCallbacks;
      // Do NOT call setupPlayer() on app boot — lazy setup avoids Android 14+ launch crashes.
    },

    async load(item: MediaItem, resolvedUri: string, autoplay: boolean) {
      const ready = await ensureTrackPlayerSetup();
      if (!ready) {
        throw new Error("Audio engine is unavailable on this device right now.");
      }
      attachListeners();
      await TrackPlayer.reset();
      await TrackPlayer.add({
        id: item.id,
        url: resolvedUri,
        title: item.title,
        artist: item.artist,
        artwork: item.coverUrl ?? undefined,
        duration: item.duration || undefined,
      });
      try {
        await TrackPlayer.setVolume(desiredMuted ? 0 : desiredVolume);
      } catch {
        // Non-fatal volume sync error.
      }
      if (autoplay) {
        await TrackPlayer.play();
      }
    },

    async play() {
      if (!isSetupDone) return;
      try {
        await TrackPlayer.play();
      } catch {
        // Non-fatal.
      }
    },

    async pause() {
      if (!isSetupDone) return;
      try {
        await TrackPlayer.pause();
      } catch {
        // Non-fatal.
      }
    },

    async seek(positionSec: number) {
      if (!isSetupDone) return;
      try {
        await TrackPlayer.seekTo(Math.max(0, positionSec));
      } catch {
        // Non-fatal.
      }
    },

    async setVolume(volume: number) {
      desiredVolume = volume;
      if (volume > 0) volumeBeforeMute = volume;
      if (!isSetupDone) return;
      try {
        await TrackPlayer.setVolume(volume);
      } catch {
        // Non-fatal.
      }
    },

    async setMuted(muted: boolean) {
      desiredMuted = muted;
      if (!isSetupDone) return;
      try {
        await TrackPlayer.setVolume(muted ? 0 : volumeBeforeMute);
      } catch {
        // Non-fatal.
      }
    },

    async setPlaybackRate(rate: PlaybackRate) {
      if (!isSetupDone) return;
      try {
        await TrackPlayer.setRate(rate);
      } catch {
        // Non-fatal.
      }
    },

    async destroy() {
      clearSubscriptions();
      if (!isSetupDone) return;
      try {
        await TrackPlayer.reset();
      } catch {
        // Ignore teardown errors when service is already stopped.
      }
    },
  };
}
