"use client";

import { useCallback, useEffect, useState } from "react";
import {
  mediaItemToLibraryInput,
  useAuthStore,
  type CreatePlaylistInput,
  type LibraryTrack,
  type MediaItem,
  type PlaylistDetail,
  type PlaylistSummary,
  type UpdatePlaylistInput,
} from "@sagopy/shared";
import { apiRequest } from "@/lib/api-client";

const GUEST_PLAYLISTS_STORAGE_KEY = "sagopy_guest_playlists_v1";

function readGuestPlaylists(): PlaylistDetail[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(GUEST_PLAYLISTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as PlaylistDetail[]) : [];
  } catch {
    return [];
  }
}

function writeGuestPlaylists(list: PlaylistDetail[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      GUEST_PLAYLISTS_STORAGE_KEY,
      JSON.stringify(list),
    );
  } catch {
    // Ignore storage quota errors gracefully.
  }
}

function toSummary(detail: PlaylistDetail): PlaylistSummary {
  return {
    id: detail.id,
    name: detail.name,
    description: detail.description,
    coverUrl: detail.coverUrl,
    isPublic: detail.isPublic,
    trackCount: detail.tracks.length,
    updatedAt: detail.updatedAt,
  };
}

function makeGuestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `guest_${crypto.randomUUID()}`;
  }
  return `guest_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Hybrid playlist CRUD hook:
 * - Guests get instant, full-featured playlists persisted in `localStorage`.
 * - Authenticated users sync directly with PostgreSQL via `@sagopy/api`.
 */
export function usePlaylist(_onAuthRequired?: () => void) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [activePlaylist, setActivePlaylist] = useState<PlaylistDetail | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const migrateGuestPlaylistsIfNeeded = useCallback(async () => {
    const guestList = readGuestPlaylists();
    if (guestList.length === 0) return;

    try {
      for (const guest of guestList) {
        const created = await apiRequest<PlaylistSummary>("/api/playlists", {
          method: "POST",
          body: JSON.stringify({
            name: guest.name,
            description: guest.description ?? undefined,
            isPublic: false,
          }),
        });
        for (const entry of guest.tracks) {
          const t = entry.track;
          await apiRequest(`/api/playlists/${created.id}/tracks`, {
            method: "POST",
            body: JSON.stringify({
              track: {
                jiosaavnId: t.jiosaavnId,
                title: t.title,
                artistName: t.artistName,
                albumId: t.albumId ?? null,
                albumName: t.albumName ?? null,
                language: t.language,
                durationSec: t.durationSec,
                releaseYear: t.releaseYear ?? null,
                explicit: t.explicit,
                hasLyrics: t.hasLyrics,
                imageUrl: t.imageUrl ?? null,
                imageThumbUrl: t.imageThumbUrl ?? null,
                accentColor: t.accentColor ?? "#14b8a6",
                permalinkUrl: t.permalinkUrl ?? null,
              },
            }),
          }).catch(() => {});
        }
      }
      writeGuestPlaylists([]);
    } catch {
      // Preserve guest playlists locally if migration fails transiently.
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!useAuthStore.getState().isAuthenticated) {
      const guest = readGuestPlaylists();
      setPlaylists(guest.map(toSummary));
      setActivePlaylist((prev) =>
        prev ? (guest.find((pl) => pl.id === prev.id) ?? null) : null,
      );
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      await migrateGuestPlaylistsIfNeeded();
      const data = await apiRequest<PlaylistSummary[]>("/api/playlists");
      setPlaylists(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load playlists");
    } finally {
      setIsLoading(false);
    }
  }, [migrateGuestPlaylistsIfNeeded]);

  useEffect(() => {
    void refresh();
  }, [isAuthenticated, refresh]);

  const fetchPlaylistDetail = useCallback(async (id: string) => {
    if (!useAuthStore.getState().isAuthenticated) {
      const found = readGuestPlaylists().find((pl) => pl.id === id) ?? null;
      setActivePlaylist(found);
      return found;
    }

    setIsLoading(true);
    try {
      const detail = await apiRequest<PlaylistDetail>(`/api/playlists/${id}`);
      setActivePlaylist(detail);
      return detail;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load playlist");
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createPlaylist = useCallback(
    async (input: CreatePlaylistInput): Promise<PlaylistSummary | null> => {
      if (!useAuthStore.getState().isAuthenticated) {
        const now = new Date().toISOString();
        const created: PlaylistDetail = {
          id: makeGuestId(),
          name: input.name.trim(),
          description: input.description?.trim() || null,
          coverUrl: null,
          isPublic: false,
          trackCount: 0,
          updatedAt: now,
          tracks: [],
        };
        const next = [created, ...readGuestPlaylists()];
        writeGuestPlaylists(next);
        setPlaylists(next.map(toSummary));
        return toSummary(created);
      }

      const created = await apiRequest<PlaylistSummary>("/api/playlists", {
        method: "POST",
        body: JSON.stringify(input),
      });
      setPlaylists((prev) => [created, ...prev]);
      return created;
    },
    [],
  );

  const updatePlaylist = useCallback(
    async (
      id: string,
      input: UpdatePlaylistInput,
    ): Promise<PlaylistSummary | null> => {
      if (!useAuthStore.getState().isAuthenticated) {
        const current = readGuestPlaylists();
        let updatedDetail: PlaylistDetail | null = null;
        const next = current.map((pl) => {
          if (pl.id !== id) return pl;
          updatedDetail = {
            ...pl,
            ...(input.name !== undefined ? { name: input.name.trim() } : {}),
            ...(input.description !== undefined
              ? { description: input.description }
              : {}),
            ...(input.coverUrl !== undefined ? { coverUrl: input.coverUrl } : {}),
            updatedAt: new Date().toISOString(),
          };
          return updatedDetail;
        });
        writeGuestPlaylists(next);
        setPlaylists(next.map(toSummary));
        if (updatedDetail) {
          setActivePlaylist((prev) =>
            prev && prev.id === id ? updatedDetail : prev,
          );
          return toSummary(updatedDetail);
        }
        return null;
      }

      const updated = await apiRequest<PlaylistSummary>(`/api/playlists/${id}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      });
      setPlaylists((prev) => prev.map((pl) => (pl.id === id ? updated : pl)));
      setActivePlaylist((prev) =>
        prev && prev.id === id ? { ...prev, ...updated } : prev,
      );
      return updated;
    },
    [],
  );

  const deletePlaylist = useCallback(
    async (id: string) => {
      if (!useAuthStore.getState().isAuthenticated) {
        const next = readGuestPlaylists().filter((pl) => pl.id !== id);
        writeGuestPlaylists(next);
        setPlaylists(next.map(toSummary));
        if (activePlaylist?.id === id) setActivePlaylist(null);
        return;
      }

      const prevList = playlists;
      setPlaylists((list) => list.filter((pl) => pl.id !== id));
      if (activePlaylist?.id === id) setActivePlaylist(null);

      try {
        await apiRequest(`/api/playlists/${id}`, { method: "DELETE" });
      } catch {
        setPlaylists(prevList);
      }
    },
    [activePlaylist?.id, playlists],
  );

  const addTrackToPlaylist = useCallback(
    async (playlistId: string, item: MediaItem): Promise<boolean> => {
      const trackInput = mediaItemToLibraryInput(item);
      if (!trackInput) return false;

      if (!useAuthStore.getState().isAuthenticated) {
        const now = new Date().toISOString();
        const libTrack: LibraryTrack = {
          id: `guest_tr_${trackInput.jiosaavnId}`,
          jiosaavnId: trackInput.jiosaavnId,
          title: trackInput.title,
          artistName: trackInput.artistName,
          albumId: trackInput.albumId ?? null,
          albumName: trackInput.albumName ?? null,
          language: trackInput.language,
          durationSec: trackInput.durationSec,
          releaseYear: trackInput.releaseYear ?? null,
          explicit: trackInput.explicit,
          hasLyrics: trackInput.hasLyrics,
          imageUrl: trackInput.imageUrl ?? null,
          imageThumbUrl: trackInput.imageThumbUrl ?? null,
          accentColor: trackInput.accentColor ?? "#14b8a6",
          permalinkUrl: trackInput.permalinkUrl ?? null,
          lastSyncedAt: now,
        };

        let added = false;
        const next = readGuestPlaylists().map((pl) => {
          if (pl.id !== playlistId) return pl;
          if (pl.tracks.some((entry) => entry.track.jiosaavnId === libTrack.jiosaavnId)) {
            return pl;
          }
          added = true;
          const nextTracks = [
            ...pl.tracks,
            { position: pl.tracks.length, addedAt: now, track: libTrack },
          ];
          return {
            ...pl,
            coverUrl: pl.coverUrl ?? libTrack.imageUrl ?? null,
            trackCount: nextTracks.length,
            updatedAt: now,
            tracks: nextTracks,
          };
        });

        writeGuestPlaylists(next);
        setPlaylists(next.map(toSummary));
        const updatedActive = next.find((pl) => pl.id === playlistId) ?? null;
        if (activePlaylist?.id === playlistId && updatedActive) {
          setActivePlaylist(updatedActive);
        }
        return added;
      }

      setPlaylists((prev) =>
        prev.map((pl) =>
          pl.id === playlistId ? { ...pl, trackCount: pl.trackCount + 1 } : pl,
        ),
      );
      try {
        const res = await apiRequest<{ added: boolean }>(
          `/api/playlists/${playlistId}/tracks`,
          {
            method: "POST",
            body: JSON.stringify({ track: trackInput }),
          },
        );
        if (!res.added) {
          void refresh();
        }
        if (activePlaylist?.id === playlistId) {
          void fetchPlaylistDetail(playlistId);
        }
        return res.added;
      } catch {
        void refresh();
        return false;
      }
    },
    [activePlaylist?.id, fetchPlaylistDetail, refresh],
  );

  const removeTrackFromPlaylist = useCallback(
    async (playlistId: string, trackId: string) => {
      if (!useAuthStore.getState().isAuthenticated) {
        const next = readGuestPlaylists().map((pl) => {
          if (pl.id !== playlistId) return pl;
          const nextTracks = pl.tracks
            .filter((entry) => entry.track.id !== trackId)
            .map((entry, idx) => ({ ...entry, position: idx }));
          return {
            ...pl,
            tracks: nextTracks,
            trackCount: nextTracks.length,
            updatedAt: new Date().toISOString(),
          };
        });
        writeGuestPlaylists(next);
        setPlaylists(next.map(toSummary));
        const updatedActive = next.find((pl) => pl.id === playlistId) ?? null;
        if (activePlaylist?.id === playlistId) {
          setActivePlaylist(updatedActive);
        }
        return;
      }

      const previous = activePlaylist;
      if (activePlaylist?.id === playlistId) {
        setActivePlaylist({
          ...activePlaylist,
          tracks: activePlaylist.tracks.filter(
            (entry) => entry.track.id !== trackId,
          ),
          trackCount: Math.max(0, activePlaylist.trackCount - 1),
        });
      }

      try {
        await apiRequest(`/api/playlists/${playlistId}/tracks/${trackId}`, {
          method: "DELETE",
        });
        void refresh();
      } catch {
        if (previous) setActivePlaylist(previous);
      }
    },
    [activePlaylist, refresh],
  );

  const reorderTracks = useCallback(
    async (playlistId: string, orderedTrackIds: string[]) => {
      if (!useAuthStore.getState().isAuthenticated) {
        const next = readGuestPlaylists().map((pl) => {
          if (pl.id !== playlistId) return pl;
          const map = new Map(pl.tracks.map((entry) => [entry.track.id, entry]));
          const reordered = orderedTrackIds
            .map((id, idx) => {
              const entry = map.get(id);
              return entry ? { ...entry, position: idx } : null;
            })
            .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
          return {
            ...pl,
            tracks: reordered,
            updatedAt: new Date().toISOString(),
          };
        });
        writeGuestPlaylists(next);
        setPlaylists(next.map(toSummary));
        const updatedActive = next.find((pl) => pl.id === playlistId) ?? null;
        if (activePlaylist?.id === playlistId) {
          setActivePlaylist(updatedActive);
        }
        return;
      }

      const previous = activePlaylist;
      if (activePlaylist?.id === playlistId) {
        const map = new Map(
          activePlaylist.tracks.map((entry) => [entry.track.id, entry]),
        );
        const reordered = orderedTrackIds
          .map((id, idx) => {
            const entry = map.get(id);
            return entry ? { ...entry, position: idx } : null;
          })
          .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
        setActivePlaylist({ ...activePlaylist, tracks: reordered });
      }

      try {
        await apiRequest(`/api/playlists/${playlistId}/reorder`, {
          method: "PATCH",
          body: JSON.stringify({ trackIds: orderedTrackIds }),
        });
      } catch {
        if (previous) setActivePlaylist(previous);
      }
    },
    [activePlaylist],
  );

  return {
    playlists,
    activePlaylist,
    setActivePlaylist,
    isGuestMode: !isAuthenticated,
    isLoading,
    error,
    refresh,
    fetchPlaylistDetail,
    createPlaylist,
    updatePlaylist,
    deletePlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    reorderTracks,
  };
}
