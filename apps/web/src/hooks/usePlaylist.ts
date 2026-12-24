"use client";

import { useCallback, useEffect, useState } from "react";
import {
  mediaItemToLibraryInput,
  useAuthStore,
  type CreatePlaylistInput,
  type MediaItem,
  type PlaylistDetail,
  type PlaylistSummary,
  type UpdatePlaylistInput,
} from "@sagopy/shared";
import { apiRequest } from "@/lib/api-client";

/**
 * PostgreSQL-backed playlist CRUD hook with optimistic UI updates.
 */
export function usePlaylist(onAuthRequired?: () => void) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [activePlaylist, setActivePlaylist] = useState<PlaylistDetail | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!useAuthStore.getState().isAuthenticated) {
      setPlaylists([]);
      setActivePlaylist(null);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiRequest<PlaylistSummary[]>("/api/playlists");
      setPlaylists(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load playlists");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [isAuthenticated, refresh]);

  const fetchPlaylistDetail = useCallback(async (id: string) => {
    if (!useAuthStore.getState().isAuthenticated) {
      onAuthRequired?.();
      return null;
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
  }, [onAuthRequired]);

  const createPlaylist = useCallback(
    async (input: CreatePlaylistInput): Promise<PlaylistSummary | null> => {
      if (!useAuthStore.getState().isAuthenticated) {
        onAuthRequired?.();
        return null;
      }
      const created = await apiRequest<PlaylistSummary>("/api/playlists", {
        method: "POST",
        body: JSON.stringify(input),
      });
      setPlaylists((prev) => [created, ...prev]);
      return created;
    },
    [onAuthRequired],
  );

  const updatePlaylist = useCallback(
    async (id: string, input: UpdatePlaylistInput): Promise<PlaylistSummary | null> => {
      if (!useAuthStore.getState().isAuthenticated) {
        onAuthRequired?.();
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
    [onAuthRequired],
  );

  const deletePlaylist = useCallback(
    async (id: string) => {
      if (!useAuthStore.getState().isAuthenticated) {
        onAuthRequired?.();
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
    [activePlaylist?.id, onAuthRequired, playlists],
  );

  const addTrackToPlaylist = useCallback(
    async (playlistId: string, item: MediaItem): Promise<boolean> => {
      if (!useAuthStore.getState().isAuthenticated) {
        onAuthRequired?.();
        return false;
      }
      const trackInput = mediaItemToLibraryInput(item);
      if (!trackInput) return false;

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
    [activePlaylist?.id, fetchPlaylistDetail, onAuthRequired, refresh],
  );

  const removeTrackFromPlaylist = useCallback(
    async (playlistId: string, trackId: string) => {
      if (!useAuthStore.getState().isAuthenticated) {
        onAuthRequired?.();
        return;
      }
      const previous = activePlaylist;
      if (activePlaylist?.id === playlistId) {
        setActivePlaylist({
          ...activePlaylist,
          tracks: activePlaylist.tracks.filter((entry) => entry.track.id !== trackId),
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
    [activePlaylist, onAuthRequired, refresh],
  );

  const reorderTracks = useCallback(
    async (playlistId: string, orderedTrackIds: string[]) => {
      if (!useAuthStore.getState().isAuthenticated) {
        onAuthRequired?.();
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
    [activePlaylist, onAuthRequired],
  );

  return {
    playlists,
    activePlaylist,
    setActivePlaylist,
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
