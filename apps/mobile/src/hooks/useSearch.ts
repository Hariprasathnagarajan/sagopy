import { useCallback, useEffect, useRef, useState } from "react";
import type { ApiResponse, SearchResult } from "@sagopy/shared";

const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:4000"
).replace(/\/+$/, "");

export function useSearch(
  debounceMs = 300,
  limit = 20,
  lang?: string | null,
) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const searchNow = useCallback(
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
        const langParam = lang?.trim()
          ? `&lang=${encodeURIComponent(lang.trim())}`
          : "";
        const url = `${API_BASE_URL}/api/search?q=${encodeURIComponent(trimmed)}&page=${encodeURIComponent(String(page))}&limit=${encodeURIComponent(String(limit))}${langParam}`;

        const response = await fetch(url, {
          signal: controller.signal,
        });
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
    [lang, limit],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void searchNow(query, 1);
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [debounceMs, query, searchNow]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  return {
    query,
    setQuery,
    result,
    tracks: result?.tracks ?? [],
    isLoading,
    error,
    searchNow,
  };
}
