import {
  trackToMediaItem,
  type AudioQuality,
  type LibraryTrack,
  type MediaItem,
  type Track,
} from "@sagopy/shared";
import { apiRequest } from "./api-client";

const resolvedTrackCache = new Map<string, Track>();

/**
 * Fetches fresh canonical + decrypted stream metadata for a JioSaavn track ID
 * (using an in-memory session cache so repeated clicks start instantaneously).
 */
export async function resolveLibraryTrack(
  libraryTrack: LibraryTrack,
  quality: AudioQuality,
): Promise<MediaItem> {
  const cached = resolvedTrackCache.get(libraryTrack.jiosaavnId);
  if (cached) {
    return trackToMediaItem(cached, quality);
  }
  const track = await apiRequest<Track>(
    `/api/song/${encodeURIComponent(libraryTrack.jiosaavnId)}`,
  );
  resolvedTrackCache.set(libraryTrack.jiosaavnId, track);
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
