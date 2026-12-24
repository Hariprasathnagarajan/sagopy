import TrackPlayer, {
  Capability,
  Event,
  State,
  type Subscription,
} from "react-native-track-player";
import type {
  MediaItem,
  PlaybackRate,
  PlayerEngineAdapter,
  PlayerEngineCallbacks,
} from "@sagopy/shared";

let isSetupDone = false;

async function ensureTrackPlayerSetup(): Promise<void> {
  if (isSetupDone) return;
  try {
    await TrackPlayer.setupPlayer({
      autoHandleInterruptions: true,
    });
  } catch (err) {
    // Ignore "already initialized" error during Fast Refresh.
    const msg = err instanceof Error ? err.message : String(err);
    if (!msg.toLowerCase().includes("already been initialized")) {
      throw err;
    }
  }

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

  isSetupDone = true;
}

/**
 * react-native-track-player adapter implementing @sagopy/shared `PlayerEngineAdapter`.
 * Handles both HTTPS JioSaavn streams and local device MP3/M4A/FLAC file URIs.
 */
export function createTrackPlayerAdapter(): PlayerEngineAdapter {
  let callbacks: PlayerEngineCallbacks = {};
  let subscriptions: Subscription[] = [];
  let volumeBeforeMute = 0.85;

  const clearSubscriptions = () => {
    for (const sub of subscriptions) {
      sub.remove();
    }
    subscriptions = [];
  };

  return {
    async init(nextCallbacks) {
      callbacks = nextCallbacks;
      await ensureTrackPlayerSetup();
      clearSubscriptions();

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
    },

    async load(item: MediaItem, resolvedUri: string, autoplay: boolean) {
      await ensureTrackPlayerSetup();
      await TrackPlayer.reset();
      await TrackPlayer.add({
        id: item.id,
        url: resolvedUri,
        title: item.title,
        artist: item.artist,
        album: item.albumName,
        artwork: item.coverUrl ?? undefined,
        duration: item.duration || undefined,
      });
      if (autoplay) {
        await TrackPlayer.play();
      }
    },

    async play() {
      await ensureTrackPlayerSetup();
      await TrackPlayer.play();
    },

    async pause() {
      await ensureTrackPlayerSetup();
      await TrackPlayer.pause();
    },

    async seek(positionSec: number) {
      await ensureTrackPlayerSetup();
      await TrackPlayer.seekTo(Math.max(0, positionSec));
    },

    async setVolume(volume: number) {
      await ensureTrackPlayerSetup();
      const clamped = Math.min(1, Math.max(0, volume));
      volumeBeforeMute = clamped > 0 ? clamped : volumeBeforeMute;
      await TrackPlayer.setVolume(clamped);
    },

    async setMuted(muted: boolean) {
      await ensureTrackPlayerSetup();
      await TrackPlayer.setVolume(muted ? 0 : volumeBeforeMute);
    },

    async setPlaybackRate(rate: PlaybackRate) {
      await ensureTrackPlayerSetup();
      await TrackPlayer.setRate(rate);
    },

    destroy() {
      clearSubscriptions();
    },
  };
}
