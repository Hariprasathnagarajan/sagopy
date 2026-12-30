import type { MediaItem } from "../schemas/music.schema.js";
import type { LibraryTrackInput } from "../schemas/library.schema.js";

/**
 * Converts a normalized online `MediaItem` into canonical persistence metadata
 * (stripping ephemeral CDN stream URLs before writing to PostgreSQL).
 */
export function mediaItemToLibraryInput(item: MediaItem): LibraryTrackInput | null {
  if (item.source !== "online") return null;
  const track = item.trackMeta;
  const provider =
    item.provider ??
    track?.provider ??
    (item.id.startsWith("online:ytmusic:") ? "ytmusic" : "jiosaavn");
  const rawId =
    track?.id ?? item.id.replace(/^online:(ytmusic:|jiosaavn:)?/, "");
  if (!rawId) return null;
  const jiosaavnId =
    provider === "ytmusic" && !rawId.startsWith("ytmusic:")
      ? `ytmusic:${rawId}`
      : rawId;

  return {
    jiosaavnId,
    title: track?.title ?? item.title,
    artistName: track?.artistName ?? item.artist,
    albumId: track?.album.id ?? null,
    albumName: track?.album.name ?? item.albumName ?? null,
    language: track?.language ?? "hindi",
    durationSec: Math.round(track?.durationSec ?? item.duration ?? 0),
    releaseYear: track?.releaseYear ?? null,
    explicit: track?.explicit ?? false,
    hasLyrics: track?.hasLyrics ?? false,
    imageUrl: track?.imageUrl ?? item.coverUrl ?? null,
    imageThumbUrl: track?.imageThumbUrl ?? item.coverUrl ?? null,
    accentColor: track?.accentColor ?? item.accentColor ?? "#14b8a6",
    permalinkUrl: track?.permalinkUrl ?? null,
  };
}
