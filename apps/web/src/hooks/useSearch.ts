"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ApiResponse,
  SearchProviderFilter,
  SearchResult,
} from "@sagopy/shared";
import { API_BASE_URL } from "@/lib/api-config";

export interface UseSearchOptions {
  debounceMs?: number;
  limit?: number;
  type?: "songs" | "all";
  initialProvider?: SearchProviderFilter;
  lang?: string | null;
}

export function useSearch(options: UseSearchOptions = {}) {
  const {
    debounceMs = 300,
    limit = 20,
    type = "songs",
    initialProvider = "all",
    lang,
  } = options;

  const [query, setQuery] = useState("");
  const [provider, setProvider] =
    useState<SearchProviderFilter>(initialProvider);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const executeSearch = useCallback(
    async (
      term: string,
      page = 1,
      activeProvider: SearchProviderFilter = provider,
    ) => {
      const trimmed = term.trim();
      if (!trimmed) {
        abortRef.current?.abort();
        setResult(null);
        setError(null);
        setIsLoading(false);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoading(true);
      setError(null);

      try {
        const url = new URL(`${API_BASE_URL}/api/search`);
        url.searchParams.set("q", trimmed);
        url.searchParams.set("page", String(page));
        url.searchParams.set("limit", String(limit));
        url.searchParams.set("type", type);
        url.searchParams.set("provider", activeProvider);
        if (lang) {
          url.searchParams.set("lang", lang);
        }

        const response = await fetch(url, { signal: controller.signal });
        const payload = (await response.json()) as ApiResponse<SearchResult>;

        if (!response.ok || !payload.success) {
          throw new Error(
            payload.success ? `HTTP ${response.status}` : payload.error.message,
          );
        }

        setResult(payload.data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Search failed");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [lang, limit, provider, type],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void executeSearch(query, 1, provider);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [debounceMs, executeSearch, provider, query]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const clear = useCallback(() => {
    abortRef.current?.abort();
    setQuery("");
    setResult(null);
    setError(null);
    setIsLoading(false);
  }, []);

  return {
    query,
    setQuery,
    provider,
    setProvider,
    result,
    tracks: result?.tracks ?? [],
    providersQueried: result?.providersQueried ?? [],
    providerErrors: result?.providerErrors,
    isLoading,
    error,
    searchNow: (
      term: string,
      page = 1,
      activeProvider: SearchProviderFilter = provider,
    ) => executeSearch(term, page, activeProvider),
    clear,
  };
}
