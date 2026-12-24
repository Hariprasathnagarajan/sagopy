"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ApiResponse, SearchResult } from "@sagopy/shared";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000"
).replace(/\/+$/, "");

export interface UseSearchOptions {
  debounceMs?: number;
  limit?: number;
  type?: "songs" | "all";
}

export function useSearch(options: UseSearchOptions = {}) {
  const { debounceMs = 300, limit = 20, type = "songs" } = options;

  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const executeSearch = useCallback(
    async (term: string, page = 1) => {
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
    [limit, type],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void executeSearch(query, 1);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [debounceMs, executeSearch, query]);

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
    result,
    tracks: result?.tracks ?? [],
    isLoading,
    error,
    searchNow: (term: string, page = 1) => executeSearch(term, page),
    clear,
  };
}
