import { useCallback, useEffect, useState } from "react";
import {
  mediaItemToLibraryInput,
  useAuthStore,
  type LikedSongEntry,
  type MediaItem,
  type PaginatedLikes,
  type ToggleLikeResponse,
} from "@sagopy/shared";
import { apiRequest } from "@/lib/api-client";

export function useLikes(onAuthRequired?: () => void) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [likedSongs, setLikedSongs] = useState<LikedSongEntry[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set());
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!useAuthStore.getState().isAuthenticated) {
      setLikedSongs([]);
      setLikedIds(new Set());
      return;
    }
    setIsLoading(true);
    try {
      const data = await apiRequest<PaginatedLikes>("/api/likes?page=1&limit=100");
      setLikedSongs(data.items);
      setLikedIds(new Set(data.items.map((entry) => entry.track.jiosaavnId)));
    } catch {
      // Keep existing state on transient API/network errors.
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [isAuthenticated, refresh]);

  const isLiked = useCallback(
    (itemOrId: MediaItem | string): boolean => {
      const raw = typeof itemOrId === "string" ? itemOrId : itemOrId.id;
      return likedIds.has(raw.replace(/^online:/, ""));
    },
    [likedIds],
  );

  const toggleLike = useCallback(
    async (item: MediaItem): Promise<boolean> => {
      if (!useAuthStore.getState().isAuthenticated) {
        onAuthRequired?.();
        return false;
      }
      const trackInput = mediaItemToLibraryInput(item);
      if (!trackInput) return false;

      const wasLiked = likedIds.has(trackInput.jiosaavnId);
      setLikedIds((prev) => {
        const next = new Set(prev);
        if (wasLiked) next.delete(trackInput.jiosaavnId);
        else next.add(trackInput.jiosaavnId);
        return next;
      });

      try {
        const res = await apiRequest<ToggleLikeResponse>("/api/likes/toggle", {
          method: "POST",
          body: JSON.stringify({ track: trackInput }),
        });
        setLikedIds((prev) => {
          const next = new Set(prev);
          if (res.liked) next.add(res.jiosaavnId);
          else next.delete(res.jiosaavnId);
          return next;
        });
        void refresh();
        return res.liked;
      } catch {
        setLikedIds((prev) => {
          const next = new Set(prev);
          if (wasLiked) next.add(trackInput.jiosaavnId);
          else next.delete(trackInput.jiosaavnId);
          return next;
        });
        return wasLiked;
      }
    },
    [likedIds, onAuthRequired, refresh],
  );

  return { likedSongs, likedIds, isLiked, isLoading, refresh, toggleLike };
}
