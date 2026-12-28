import { useCallback, useEffect, useState } from "react";
import {
  mediaItemToLibraryInput,
  useAuthStore,
  type CreatePlaylistInput,
  type MediaItem,
  type PlaylistDetail,
  type PlaylistSummary,
} from "@sagopy/shared";
import { apiRequest } from "@/lib/api-client";

export function usePlaylist(onAuthRequired?: () => void) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [activePlaylist, setActivePlaylist] = useState<PlaylistDetail | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!useAuthStore.getState().isAuthenticated) {
      setPlaylists([]);
      setActivePlaylist(null);
      return;
    }
    setIsLoading(true);
    try {
      const data = await apiRequest<PlaylistSummary[]>("/api/playlists");
      setPlaylists(data);
    } catch {
      // Keep existing playlists on transient API/network errors.
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [isAuthenticated, refresh]);

  const fetchPlaylistDetail = useCallback(
    async (id: string): Promise<PlaylistDetail | null> => {
      if (!useAuthStore.getState().isAuthenticated) {
        onAuthRequired?.();
        return null;
      }
      setIsLoading(true);
      try {
        const detail = await apiRequest<PlaylistDetail>(`/api/playlists/${id}`);
        setActivePlaylist(detail);
        return detail;
      } catch {
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [onAuthRequired],
  );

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
        if (!res.added) void refresh();
        return res.added;
      } catch {
        void refresh();
        return false;
      }
    },
    [onAuthRequired, refresh],
  );

  const removeTrackFromPlaylist = useCallback(
    async (playlistId: string, trackId: string) => {
      if (!useAuthStore.getState().isAuthenticated) {
        onAuthRequired?.();
        return;
      }
      if (activePlaylist?.id === playlistId) {
        setActivePlaylist({
          ...activePlaylist,
          tracks: activePlaylist.tracks.filter(
            (entry) => entry.track.id !== trackId,
          ),
          trackCount: Math.max(0, activePlaylist.trackCount - 1),
        });
      }
      await apiRequest(`/api/playlists/${playlistId}/tracks/${trackId}`, {
        method: "DELETE",
      });
      void refresh();
    },
    [activePlaylist, onAuthRequired, refresh],
  );

  const deletePlaylist = useCallback(
    async (playlistId: string) => {
      if (!useAuthStore.getState().isAuthenticated) {
        onAuthRequired?.();
        return;
      }
      const prev = playlists;
      setPlaylists((list) => list.filter((item) => item.id !== playlistId));
      if (activePlaylist?.id === playlistId) setActivePlaylist(null);
      try {
        await apiRequest(`/api/playlists/${playlistId}`, { method: "DELETE" });
      } catch {
        setPlaylists(prev);
      }
    },
    [activePlaylist?.id, onAuthRequired, playlists],
  );

  return {
    playlists,
    activePlaylist,
    setActivePlaylist,
    isLoading,
    refresh,
    fetchPlaylistDetail,
    createPlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    deletePlaylist,
  };
}
