import {
  trackToMediaItem,
  type AudioQuality,
  type LibraryTrack,
  type MediaItem,
  type Track,
} from "@sagopy/shared";
import { apiRequest } from "./api-client";

interface CachedTrackEntry {
  track: Track;
  expiresAt: number;
}

const resolvedTrackCache = new Map<string, CachedTrackEntry>();
const YTMUSIC_CACHE_TTL_MS = 150_000; // 2.5 minutes (signed URLs expire)
const JIOSAAVN_CACHE_TTL_MS = 15 * 60_000; // 15 minutes

/**
 * Fetches fresh canonical + decrypted stream metadata for a JioSaavn or
 * YouTube Music track ID with provider-aware TTL caching.
 */
export async function resolveLibraryTrack(
  libraryTrack: LibraryTrack,
  quality: AudioQuality,
): Promise<MediaItem> {
  const cached = resolvedTrackCache.get(libraryTrack.jiosaavnId);
  if (cached && Date.now() < cached.expiresAt) {
    return trackToMediaItem(cached.track, quality);
  }
  const track = await apiRequest<Track>(
    `/api/song/${encodeURIComponent(libraryTrack.jiosaavnId)}`,
  );
  const ttlMs =
    libraryTrack.jiosaavnId.startsWith("ytmusic:") || track.provider === "ytmusic"
      ? YTMUSIC_CACHE_TTL_MS
      : JIOSAAVN_CACHE_TTL_MS;
  resolvedTrackCache.set(libraryTrack.jiosaavnId, {
    track,
    expiresAt: Date.now() + ttlMs,
  });
  return trackToMediaItem(track, quality);
}

/**
 * Resolves a batch of library tracks (capped for instant playback responsiveness).
 */
export async function resolveLibraryBatch(
  tracks: LibraryTrack[],
  quality: AudioQuality,
  maxCount = 12,
): Promise<MediaItem[]> {
  const slice = tracks.slice(0, maxCount);
  const settled = await Promise.allSettled(
    slice.map((track) => resolveLibraryTrack(track, quality)),
  );
  return settled
    .filter(
      (res): res is PromiseFulfilledResult<MediaItem> =>
        res.status === "fulfilled",
    )
    .map((res) => res.value);
}
