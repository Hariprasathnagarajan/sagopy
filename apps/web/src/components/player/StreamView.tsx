"use client";

import { useMemo } from "react";
import { Loader2, RefreshCw, Search, X } from "lucide-react";
import {
  cn,
  trackToMediaItem,
  type MediaItem,
  type PlaylistSummary,
  type TrendingQuery,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { customSlots } from "@/components/custom";
import { usePlayer } from "@/hooks/usePlayer";
import { useSearch } from "@/hooks/useSearch";
import { useTrending } from "@/hooks/useTrending";
import { MediaRow } from "./MediaRow";

const LANGUAGES: Array<{ value: TrendingQuery["language"]; label: string }> = [
  { value: "hindi", label: "Hindi" },
  { value: "english", label: "English" },
  { value: "punjabi", label: "Punjabi" },
  { value: "tamil", label: "Tamil" },
  { value: "telugu", label: "Telugu" },
  { value: "malayalam", label: "Malayalam" },
];

export interface StreamViewProps {
  isLiked: (item: MediaItem) => boolean;
  onToggleLike: (item: MediaItem) => void;
  playlists: PlaylistSummary[];
  onAddToPlaylist: (playlistId: string, item: MediaItem) => void;
  onRequireAuth: () => void;
}

export function StreamView({
  isLiked,
  onToggleLike,
  playlists,
  onAddToPlaylist,
  onRequireAuth,
}: StreamViewProps) {
  const player = usePlayer();
  const search = useSearch({ debounceMs: 320, limit: 24, type: "songs" });
  const trending = useTrending("hindi", 20);

  const isSearching = search.query.trim().length > 0;

  const activeItems = useMemo<MediaItem[]>(() => {
    const tracks = isSearching ? search.tracks : trending.tracks;
    return tracks.map((track) => trackToMediaItem(track, player.audioQuality));
  }, [isSearching, player.audioQuality, search.tracks, trending.tracks]);

  const handlePlay = (item: MediaItem) => {
    if (player.currentItem?.id === item.id) {
      void player.togglePlayPause();
      return;
    }
    void player.playMedia(item, activeItems);
  };

  const activeLoading = isSearching ? search.isLoading : trending.isLoading;
  const activeError = isSearching ? search.error : trending.error;

  return (
    <div className="space-y-6">
      <GlassCard variant="subtle" padded={false} className="p-2">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-4 h-4 w-4 text-glass-muted" />
          <input
            id="sagopy-stream-search"
            type="text"
            value={search.query}
            onChange={(e) => search.setQuery(e.target.value)}
            placeholder="Search songs, artists, or albums on JioSaavn..."
            className="w-full rounded-full bg-transparent py-2.5 pl-11 pr-10 text-sm text-glass-primary placeholder:text-glass-muted focus:outline-none"
          />
          {search.query && (
            <button
              type="button"
              onClick={search.clear}
              aria-label="Clear search"
              className="absolute right-3 rounded-full p-1 text-glass-muted transition hover:bg-white/10 hover:text-glass-primary"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </GlassCard>

      {!isSearching && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {LANGUAGES.map((lang) => {
              const selected = trending.language === lang.value;
              return (
                <button
                  key={lang.value}
                  type="button"
                  onClick={() => trending.setLanguage(lang.value)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-medium backdrop-blur-md transition",
                    selected
                      ? "border-white/25 bg-white/15 text-glass-primary"
                      : "border-white/10 bg-white/5 text-glass-secondary hover:bg-white/10 hover:text-glass-primary",
                  )}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => void trending.refresh()}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-glass-secondary transition hover:bg-white/10 hover:text-glass-primary"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", trending.isLoading && "animate-spin")} />
            Refresh
          </button>
        </div>
      )}

      {isSearching && customSlots.SearchResults ? (
        (() => {
          const CustomResults = customSlots.SearchResults;
          return (
            <CustomResults
              result={search.result}
              isLoading={search.isLoading}
              error={search.error}
              onSelectMedia={handlePlay}
            />
          );
        })()
      ) : (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-semibold tracking-wide text-glass-primary">
              {isSearching
                ? `Search results for "${search.query.trim()}"`
                : `Trending in ${trending.language.charAt(0).toUpperCase() + trending.language.slice(1)}`}
            </h2>
            {!activeLoading && (
              <span className="text-xs text-glass-muted">
                {activeItems.length} tracks
              </span>
            )}
          </div>

          {activeLoading && (
            <GlassCard variant="subtle" className="flex items-center justify-center gap-2 py-12 text-sm text-glass-secondary">
              <Loader2 className="h-4 w-4 animate-spin" />
              Fetching streams from Sagopy proxy...
            </GlassCard>
          )}

          {!activeLoading && activeError && (
            <GlassCard variant="subtle" className="space-y-1.5 border-red-400/20 py-8 text-center">
              <p className="text-sm font-medium text-red-200">
                Could not reach Sagopy API proxy
              </p>
              <p className="text-xs text-glass-muted">{activeError}</p>
            </GlassCard>
          )}

          {!activeLoading && !activeError && activeItems.length === 0 && (
            <GlassCard variant="subtle" className="py-12 text-center text-sm text-glass-muted">
              No tracks matched your query.
            </GlassCard>
          )}

          {!activeLoading && !activeError && activeItems.length > 0 && (
            <div className="space-y-2">
              {activeItems.map((item) => (
                <MediaRow
                  key={item.id}
                  item={item}
                  isActive={player.currentItem?.id === item.id}
                  isPlaying={player.isPlaying}
                  isLiked={isLiked(item)}
                  playlists={playlists}
                  onPlay={handlePlay}
                  onAddToQueue={player.addToQueue}
                  onToggleLike={onToggleLike}
                  onAddToPlaylist={onAddToPlaylist}
                  onRequireAuth={onRequireAuth}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
