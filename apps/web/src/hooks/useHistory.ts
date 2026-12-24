"use client";

import { useCallback, useEffect, useState } from "react";
import {
  mediaItemToLibraryInput,
  useAuthStore,
  type HistoryEntry,
  type MediaItem,
  type PlaySource,
} from "@sagopy/shared";
import { apiRequest } from "@/lib/api-client";

export function useHistory() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!useAuthStore.getState().isAuthenticated) {
      setEntries([]);
      return;
    }
    setIsLoading(true);
    try {
      const data = await apiRequest<HistoryEntry[]>("/api/history?page=1&limit=30");
      setEntries(data);
    } catch {
      // Non-critical history read failure stays silent.
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [isAuthenticated, refresh]);

  const logPlay = useCallback(
    async (
      item: MediaItem,
      source: PlaySource = "SEARCH",
      durationPlayedSec = 10,
      completed = false,
    ) => {
      if (!useAuthStore.getState().isAuthenticated) return;
      const trackInput = mediaItemToLibraryInput(item);
      if (!trackInput) return;

      try {
        const entry = await apiRequest<HistoryEntry>("/api/history", {
          method: "POST",
          body: JSON.stringify({
            track: trackInput,
            source,
            durationPlayedSec: Math.max(0, Math.round(durationPlayedSec)),
            completed,
          }),
        });
        setEntries((prev) => [entry, ...prev.slice(0, 29)]);
      } catch {
        // Never interrupt playback if history logging fails.
      }
    },
    [],
  );

  return {
    history: entries,
    isLoading,
    refresh,
    logPlay,
  };
}
