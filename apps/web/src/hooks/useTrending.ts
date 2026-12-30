"use client";

import { useCallback, useEffect, useState } from "react";
import type { ApiResponse, TrendingFeed, TrendingQuery } from "@sagopy/shared";
import { API_BASE_URL } from "@/lib/api-config";

/**
 * Fetches trending tracks and featured playlists for the user's chosen language.
 * When `language` is `null` (before the user picks a language in the onboarding
 * popup), no hardcoded default request is fired.
 */
export function useTrending(
  language: TrendingQuery["language"] | null,
  limit = 20,
) {
  const [feed, setFeed] = useState<TrendingFeed | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(
    async (lang: TrendingQuery["language"] | null = language) => {
      if (!lang) {
        setFeed(null);
        setError(null);
        setIsLoading(false);
        return;
      }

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

  const featuredPlaylists = feed?.featuredPlaylists?.length
    ? feed.featuredPlaylists
    : (feed?.playlists ?? []);

  return {
    language,
    feed,
    tracks: feed?.tracks ?? [],
    featuredPlaylists,
    playlists: featuredPlaylists,
    isLoading,
    error,
    refresh,
  };
}
