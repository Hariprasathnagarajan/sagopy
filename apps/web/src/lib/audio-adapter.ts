import type {
  MediaItem,
  PlaybackRate,
  PlayerEngineAdapter,
  PlayerEngineCallbacks,
} from "@sagopy/shared";

/**
 * HTML5 <audio> adapter supporting both HTTPS JioSaavn streams and
 * local browser `blob:` object URLs with zero XHR/CORS issues.
 */
export function createWebAudioAdapter(): PlayerEngineAdapter {
  let audio: HTMLAudioElement | null = null;
  let callbacks: PlayerEngineCallbacks = {};
  let listeners: Array<[string, EventListener]> = [];

  const bind = (event: string, handler: EventListener) => {
    if (!audio) return;
    audio.addEventListener(event, handler);
    listeners.push([event, handler]);
  };

  const cleanupListeners = () => {
    if (!audio) return;
    for (const [event, handler] of listeners) {
      audio.removeEventListener(event, handler);
    }
    listeners = [];
  };

  const getBufferedSec = (el: HTMLAudioElement): number => {
    if (el.buffered.length === 0) return 0;
    try {
      return el.buffered.end(el.buffered.length - 1);
    } catch {
      return 0;
    }
  };

  return {
    init(nextCallbacks) {
      callbacks = nextCallbacks;
      if (typeof window === "undefined") return;
      if (!audio) {
        audio = new Audio();
        audio.preload = "metadata";
      } else {
        cleanupListeners();
      }

      const el = audio;

      bind("timeupdate", () => {
        callbacks.onProgress?.({
          positionSec: el.currentTime || 0,
          bufferedSec: getBufferedSec(el),
          durationSec: Number.isFinite(el.duration) ? el.duration : 0,
        });
      });

      bind("loadedmetadata", () => {
        callbacks.onProgress?.({
          positionSec: el.currentTime || 0,
          bufferedSec: getBufferedSec(el),
          durationSec: Number.isFinite(el.duration) ? el.duration : 0,
        });
      });

      bind("playing", () => {
        callbacks.onStateChange?.({ isPlaying: true, isBuffering: false });
      });

      bind("waiting", () => {
        callbacks.onStateChange?.({ isPlaying: !el.paused, isBuffering: true });
      });

      bind("pause", () => {
        callbacks.onStateChange?.({ isPlaying: false, isBuffering: false });
      });

      bind("ended", () => {
        callbacks.onTrackEnded?.();
      });

      bind("error", () => {
        const code = el.error?.code;
        callbacks.onError?.(
          new Error(
            code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED
              ? "Audio format or stream source is not supported by this browser."
              : "Audio playback encountered an error.",
          ),
        );
      });
    },

    async load(
      _item: MediaItem,
      resolvedUri: string,
      autoplay: boolean,
      initialPositionSec?: number,
    ) {
      if (!audio) {
        throw new Error("Audio element is not initialized");
      }
      const el = audio;
      const seekTarget =
        typeof initialPositionSec === "number" &&
        Number.isFinite(initialPositionSec) &&
        initialPositionSec > 0
          ? initialPositionSec
          : 0;

      const applySeek = () => {
        if (seekTarget <= 0) return;
        const max = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : seekTarget;
        try {
          el.currentTime = Math.min(seekTarget, Math.max(0, max - 0.25));
        } catch {
          // Ignore seek errors before browser finishes buffering.
        }
      };

      if (el.src !== resolvedUri) {
        el.src = resolvedUri;
        if (seekTarget > 0) {
          const onMeta = () => {
            el.removeEventListener("loadedmetadata", onMeta);
            applySeek();
          };
          el.addEventListener("loadedmetadata", onMeta);
        }
        el.load();
      } else if (seekTarget > 0) {
        if (el.readyState >= 1) {
          applySeek();
        } else {
          const onMeta = () => {
            el.removeEventListener("loadedmetadata", onMeta);
            applySeek();
          };
          el.addEventListener("loadedmetadata", onMeta);
        }
      }

      if (autoplay) {
        await el.play();
      }
    },

    async play() {
      if (!audio) return;
      await audio.play();
    },

    pause() {
      audio?.pause();
    },

    seek(positionSec: number) {
      if (!audio) return;
      if (Number.isFinite(positionSec)) {
        audio.currentTime = Math.max(0, positionSec);
      }
    },

    setVolume(volume: number) {
      if (!audio) return;
      audio.volume = Math.min(1, Math.max(0, volume));
    },

    setMuted(muted: boolean) {
      if (!audio) return;
      audio.muted = muted;
    },

    setPlaybackRate(rate: PlaybackRate) {
      if (!audio) return;
      audio.playbackRate = rate;
    },

    destroy() {
      if (!audio) return;
      cleanupListeners();
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audio = null;
    },
  };
}
