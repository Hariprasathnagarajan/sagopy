"use client";

import { useCallback, useEffect, useState } from "react";
import type { ApiResponse, TrendingFeed, TrendingQuery } from "@sagopy/shared";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000"
).replace(/\/+$/, "");

export function useTrending(
  initialLanguage: TrendingQuery["language"] = "hindi",
  limit = 20,
) {
  const [language, setLanguage] =
    useState<TrendingQuery["language"]>(initialLanguage);
  const [feed, setFeed] = useState<TrendingFeed | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(
    async (lang: TrendingQuery["language"] = language) => {
      setIsLoading(true);
      setError(null);
      try {
        const url = new URL(`${API_BASE_URL}/api/trending`);
        url.searchParams.set("language", lang);
        url.searchParams.set("limit", String(limit));

        const response = await fetch(url);
        const payload = (await response.json()) as ApiResponse<TrendingFeed>;
        if (!response.ok || !payload.success) {
          throw new Error(
            payload.success ? `HTTP ${response.status}` : payload.error.message,
          );
        }
        setFeed(payload.data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not load trending tracks from Sagopy API.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [language, limit],
  );

  useEffect(() => {
    void refresh(language);
  }, [language, refresh]);

  return {
    language,
    setLanguage,
    feed,
    tracks: feed?.tracks ?? [],
    featuredPlaylists: feed?.featuredPlaylists ?? [],
    isLoading,
    error,
    refresh,
  };
}
