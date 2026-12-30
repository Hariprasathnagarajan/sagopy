import type {
  AudioQuality,
  MediaItem,
  MusicProvider,
  PlaybackRate,
  StreamUrl,
  Track,
} from "../schemas/music.schema.js";

export type RepeatMode = "off" | "all" | "one";

export interface PlayerProgress {
  positionSec: number;
  bufferedSec: number;
  durationSec: number;
}

export interface PlayerEngineCallbacks {
  onProgress?: (progress: PlayerProgress) => void;
  onStateChange?: (state: {
    isPlaying: boolean;
    isBuffering: boolean;
  }) => void;
  onTrackEnded?: () => void;
  onError?: (error: Error) => void;
}

/**
 * Platform audio adapter implemented by HTML5 Audio on Web and
 * react-native-track-player on Mobile.
 */
export interface PlayerEngineAdapter {
  init(callbacks: PlayerEngineCallbacks): Promise<void> | void;
  load(
    item: MediaItem,
    resolvedUri: string,
    autoplay: boolean,
    initialPositionSec?: number,
  ): Promise<void>;
  play(): Promise<void> | void;
  pause(): Promise<void> | void;
  seek(positionSec: number): Promise<void> | void;
  setVolume(volume: number): Promise<void> | void;
  setMuted(muted: boolean): Promise<void> | void;
  setPlaybackRate?(rate: PlaybackRate): Promise<void> | void;
  destroy(): Promise<void> | void;
}

export function resolveStreamUrlFromList(
  streamUrls: StreamUrl[] | undefined,
  preferred: AudioQuality,
): string | null {
  if (!streamUrls || streamUrls.length === 0) return null;
  const order: AudioQuality[] =
    preferred === "320kbps"
      ? ["320kbps", "160kbps", "96kbps"]
      : preferred === "160kbps"
        ? ["160kbps", "320kbps", "96kbps"]
        : ["96kbps", "160kbps", "320kbps"];

  for (const quality of order) {
    const match = streamUrls.find((item) => item.quality === quality);
    if (match) return match.url;
  }
  return streamUrls[0]?.url ?? null;
}

export function resolveStreamUrl(
  track: Track,
  preferred: AudioQuality,
): string | null {
  return resolveStreamUrlFromList(track.streamUrls, preferred);
}

export function resolveMediaUri(
  item: MediaItem,
  preferred: AudioQuality,
): string | null {
  if (item.source === "online" && item.streamUrls && item.streamUrls.length > 0) {
    return resolveStreamUrlFromList(item.streamUrls, preferred) ?? (item.uri || null);
  }
  return item.uri || null;
}

/**
 * Extracts `{ provider, rawId }` from an online `MediaItem` or its ID string.
 * Keeps bare `online:<id>` mapped to `jiosaavn` for full backward compatibility.
 */
export function parseOnlineMediaId(
  input: MediaItem | string,
): { provider: MusicProvider; rawId: string } | null {
  if (typeof input !== "string") {
    if (input.source !== "online") return null;
    const provider: MusicProvider =
      input.provider ?? input.trackMeta?.provider ?? (input.id.startsWith("online:ytmusic:") ? "ytmusic" : "jiosaavn");
    const rawId =
      input.trackMeta?.id ??
      input.id.replace(/^online:(ytmusic:|jiosaavn:)?/, "");
    return rawId ? { provider, rawId } : null;
  }

  if (input.startsWith("ytmusic:")) {
    const rawId = input.slice("ytmusic:".length);
    return rawId ? { provider: "ytmusic", rawId } : null;
  }
  if (input.startsWith("online:ytmusic:")) {
    const rawId = input.slice("online:ytmusic:".length);
    return rawId ? { provider: "ytmusic", rawId } : null;
  }
  if (input.startsWith("online:jiosaavn:")) {
    const rawId = input.slice("online:jiosaavn:".length);
    return rawId ? { provider: "jiosaavn", rawId } : null;
  }
  if (input.startsWith("online:")) {
    const rawId = input.slice("online:".length);
    return rawId ? { provider: "jiosaavn", rawId } : null;
  }
  return input ? { provider: "jiosaavn", rawId: input } : null;
}

/**
 * Backward-compatible mapper converting normalized JioSaavn or YouTube Music
 * `Track` payloads into unified Sagopy `MediaItem` entries (`source: "online", type: "audio"`).
 */
export function trackToMediaItem(
  track: Track,
  preferredQuality: AudioQuality = "320kbps",
): MediaItem {
  const provider: MusicProvider = track.provider ?? "jiosaavn";
  return {
    id: provider === "ytmusic" ? `online:ytmusic:${track.id}` : `online:${track.id}`,
    title: track.title,
    artist: track.artistName,
    source: "online",
    type: "audio",
    provider,
    uri: resolveStreamUrl(track, preferredQuality) ?? "",
    coverUrl: track.imageUrl ?? track.imageThumbUrl ?? null,
    duration: track.durationSec,
    albumName: track.album.name,
    accentColor: track.accentColor,
    streamUrls: track.streamUrls,
    trackMeta: { ...track, provider },
  };
}

export * from "../schemas/music.schema.js";
export * from "../schemas/api.schema.js";
