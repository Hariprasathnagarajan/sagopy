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
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const refresh = useCallback(async () => {
    if (!useAuthStore.getState().isAuthenticated) {
      setHistory([]);
      return;
    }
    try {
      const data = await apiRequest<HistoryEntry[]>("/api/history?page=1&limit=30");
      setHistory(data);
    } catch {
      // Keep UI calm on transient history read failures.
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [isAuthenticated, refresh]);

  const logPlay = useCallback(
    async (
      item: MediaItem,
      source: PlaySource = "TRENDING",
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
        setHistory((prev) => [entry, ...prev.slice(0, 29)]);
      } catch {
        // Non-blocking.
      }
    },
    [],
  );

  return { history, refresh, logPlay };
}
