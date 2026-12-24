import { prisma, type Track } from "@sagopy/db";
import type { LibraryTrack, LibraryTrackInput } from "@sagopy/shared";

/**
 * Upserts canonical catalog metadata into PostgreSQL `tracks`.
 * Ephemeral JioSaavn CDN stream URLs are never accepted or persisted.
 */
export async function upsertCanonicalTrack(
  input: LibraryTrackInput,
): Promise<Track> {
  return prisma.track.upsert({
    where: { jiosaavnId: input.jiosaavnId },
    create: {
      jiosaavnId: input.jiosaavnId,
      title: input.title,
      artistName: input.artistName,
      albumId: input.albumId ?? null,
      albumName: input.albumName ?? null,
      language: input.language,
      durationSec: input.durationSec,
      releaseYear: input.releaseYear ?? null,
      explicit: input.explicit,
      hasLyrics: input.hasLyrics,
      imageUrl: input.imageUrl ?? null,
      imageThumbUrl: input.imageThumbUrl ?? null,
      accentColor: input.accentColor ?? "#14b8a6",
      permalinkUrl: input.permalinkUrl ?? null,
      lastSyncedAt: new Date(),
    },
    update: {
      title: input.title,
      artistName: input.artistName,
      albumId: input.albumId ?? undefined,
      albumName: input.albumName ?? undefined,
      language: input.language,
      durationSec: input.durationSec,
      releaseYear: input.releaseYear ?? undefined,
      explicit: input.explicit,
      hasLyrics: input.hasLyrics,
      imageUrl: input.imageUrl ?? undefined,
      imageThumbUrl: input.imageThumbUrl ?? undefined,
      accentColor: input.accentColor ?? undefined,
      permalinkUrl: input.permalinkUrl ?? undefined,
      lastSyncedAt: new Date(),
    },
  });
}

export function toLibraryTrack(row: Track): LibraryTrack {
  return {
    id: row.id,
    jiosaavnId: row.jiosaavnId,
    title: row.title,
    artistName: row.artistName,
    albumId: row.albumId,
    albumName: row.albumName,
    language: row.language,
    durationSec: row.durationSec,
    releaseYear: row.releaseYear,
    explicit: row.explicit,
    hasLyrics: row.hasLyrics,
    imageUrl: row.imageUrl,
    imageThumbUrl: row.imageThumbUrl,
    accentColor: row.accentColor,
    permalinkUrl: row.permalinkUrl,
    lastSyncedAt: row.lastSyncedAt.toISOString(),
  };
}
