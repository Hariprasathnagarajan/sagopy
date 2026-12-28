"use client";

import { useMemo, useState } from "react";
import {
  Clock,
  Disc3,
  Heart,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  User,
  X,
} from "lucide-react";
import {
  cn,
  formatDuration,
  trackToMediaItem,
  type MediaItem,
  type PlaylistSummary,
  type TrendingQuery,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";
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
  const [searchTab, setSearchTab] = useState<"songs" | "albums" | "artists">("songs");
  const search = useSearch({ debounceMs: 320, limit: 24, type: "all" });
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
  const heroItem = !isSearching && activeItems.length > 0 ? activeItems[0] : null;
  const quickPicks = !isSearching ? activeItems.slice(0, 6) : [];
  const heroActive = Boolean(heroItem && player.currentItem?.id === heroItem.id);
  const heroLiked = heroItem ? isLiked(heroItem) : false;

  return (
    <div className="space-y-6">
      {/* Sleek Floating Glass Search Bar */}
      <GlassCard
        variant="subtle"
        padded={false}
        className="rounded-full border-white/15 bg-white/[0.06] px-2 py-1"
      >
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-glass-muted" />
          <input
            id="sagopy-stream-search"
            type="text"
            value={search.query}
            onChange={(e) => search.setQuery(e.target.value)}
            placeholder="What do you want to play?"
            className="w-full rounded-full bg-transparent py-2.5 pl-11 pr-10 text-sm text-glass-primary placeholder:text-glass-muted focus:outline-none"
          />
          {search.query && (
            <button
              type="button"
              onClick={search.clear}
              aria-label="Clear search"
              className="absolute right-2 rounded-full p-1.5 text-glass-muted transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </GlassCard>

      {/* Language Filter Chips */}
      {!isSearching && (
        <div className="flex items-center justify-between gap-3">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-1 pr-2">
            {LANGUAGES.map((lang) => {
              const selected = trending.language === lang.value;
              return (
                <GlassButton
                  key={lang.value}
                  size="xs"
                  variant={selected ? "accent" : "subtle"}
                  active={selected}
                  onClick={() => trending.setLanguage(lang.value)}
                >
                  {lang.label}
                </GlassButton>
              );
            })}
          </div>
          <GlassButton
            size="xs"
            variant="subtle"
            className="shrink-0"
            onClick={() => void trending.refresh()}
            aria-label="Refresh trending tracks"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", trending.isLoading && "animate-spin")}
            />
            <span className="hidden sm:inline">Refresh</span>
          </GlassButton>
        </div>
      )}

      {/* Spotify-inspired Liquid Glass Featured Hero Banner */}
      {heroItem && !activeLoading && !activeError && (
        <GlassCard
          variant="elevated"
          glow
          padded={false}
          className="relative overflow-hidden rounded-3xl border-white/18 p-5 sm:p-7"
        >
          {heroItem.coverUrl && (
            <img
              src={heroItem.coverUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-3xl saturate-150"
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090b0f]/82 via-[#090b0f]/58 to-transparent"
          />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end">
            <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-2xl border border-white/25 bg-white/8 shadow-[0_18px_42px_rgba(0,0,0,0.55)] sm:h-40 sm:w-40">
              {heroItem.coverUrl ? (
                <img
                  src={heroItem.coverUrl}
                  alt={heroItem.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Disc3 className="h-12 w-12 text-glass-secondary" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-white/12 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/90 backdrop-blur-md">
                <Sparkles className="h-3 w-3 text-accent" />
                Trending in{" "}
                {trending.language.charAt(0).toUpperCase() +
                  trending.language.slice(1)}
              </div>

              <h2 className="line-clamp-2 text-2xl font-bold tracking-tight text-white sm:text-4xl">
                {heroItem.title}
              </h2>

              <p className="truncate text-sm text-glass-secondary">
                {heroItem.artist}
                {heroItem.albumName ? ` · ${heroItem.albumName}` : ""} ·{" "}
                {formatDuration(heroItem.duration)}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <GlassButton
                  size="default"
                  variant="accent"
                  onClick={() => handlePlay(heroItem)}
                >
                  {heroActive && player.isPlaying ? (
                    <>
                      <Pause className="h-4 w-4 fill-current" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                      <span>Play Now</span>
                    </>
                  )}
                </GlassButton>

                <GlassButton
                  size="icon"
                  variant={heroLiked ? "default" : "subtle"}
                  active={heroLiked}
                  aria-label={heroLiked ? "Unlike featured track" : "Like featured track"}
                  onClick={() => onToggleLike(heroItem)}
                >
                  <Heart
                    className={cn(
                      "h-4 w-4",
                      heroLiked && "fill-current text-accent",
                    )}
                  />
                </GlassButton>
              </div>
            </div>
          </div>
        </GlassCard>
      )}

      {/* Spotify Quick-Pick Cards (2x3 Grid) */}
      {!isSearching && !activeLoading && !activeError && quickPicks.length > 1 && (
        <section className="space-y-3">
          <h3 className="px-1 text-base font-semibold tracking-tight text-glass-primary">
            Top Picks For You
          </h3>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {quickPicks.map((item) => {
              const isActive = player.currentItem?.id === item.id;
              return (
                <div
                  key={`pick-${item.id}`}
                  onClick={() => handlePlay(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handlePlay(item);
                    }
                  }}
                  className={cn(
                    "group flex h-16 cursor-pointer items-center gap-3 overflow-hidden rounded-2xl border pr-3 backdrop-blur-xl transition",
                    isActive
                      ? "border-white/25 bg-white/14 shadow-glass"
                      : "border-white/10 bg-white/[0.06] hover:border-white/20 hover:bg-white/[0.11]",
                  )}
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden bg-white/8">
                    {item.coverUrl ? (
                      <img
                        src={item.coverUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Disc3 className="h-5 w-5 text-glass-muted" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "truncate text-sm font-semibold",
                        isActive ? "text-accent" : "text-glass-primary",
                      )}
                    >
                      {item.title}
                    </p>
                    <p className="truncate text-xs text-glass-muted">
                      {item.artist}
                    </p>
                  </div>
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={cn(
                      "transition duration-200",
                      isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100",
                    )}
                  >
                    <GlassButton
                      size="icon-sm"
                      variant="accent"
                      aria-label={isActive && player.isPlaying ? `Pause ${item.title}` : `Play ${item.title}`}
                      onClick={() => handlePlay(item)}
                    >
                      {isActive && player.isPlaying ? (
                        <Pause className="h-3.5 w-3.5 fill-current" />
                      ) : (
                        <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />
                      )}
                    </GlassButton>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search Results Custom Slot or Spotify Tracklist / Album / Artist Views */}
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
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <h3 className="text-base font-semibold tracking-tight text-glass-primary">
              {isSearching
                ? `Results for "${search.query.trim()}"`
                : `Trending Tracks`}
            </h3>
            {isSearching ? (
              <div className="flex items-center gap-1.5">
                {([
                  { key: "songs", label: "Songs", count: activeItems.length },
                  { key: "albums", label: "Albums", count: search.result?.albums.length ?? 0 },
                  { key: "artists", label: "Artists", count: search.result?.artists.length ?? 0 },
                ] as const).map((tab) => (
                  <GlassButton
                    key={tab.key}
                    size="xs"
                    variant={searchTab === tab.key ? "accent" : "subtle"}
                    active={searchTab === tab.key}
                    onClick={() => setSearchTab(tab.key)}
                  >
                    <span>{tab.label}</span>
                    <span className="text-[10px] opacity-70">{tab.count}</span>
                  </GlassButton>
                ))}
              </div>
            ) : (
              !activeLoading && (
                <span className="text-xs tabular-nums text-glass-muted">
                  {activeItems.length} tracks
                </span>
              )
            )}
          </div>

          {activeLoading && (
            <GlassCard
              variant="subtle"
              className="flex items-center justify-center gap-2 rounded-3xl py-12 text-sm text-glass-secondary"
            >
              <Loader2 className="h-4 w-4 animate-spin text-accent" />
              Fetching streams from Sagopy proxy...
            </GlassCard>
          )}

          {!activeLoading && activeError && (
            <GlassCard
              variant="subtle"
              className="space-y-2 rounded-3xl border-red-400/20 py-8 text-center"
            >
              <p className="text-sm font-medium text-red-200">
                Could not reach Sagopy API proxy
              </p>
              <p className="text-xs text-glass-muted">{activeError}</p>
            </GlassCard>
          )}

          {!activeLoading && !activeError && isSearching && searchTab === "albums" && (
            (search.result?.albums.length ?? 0) === 0 ? (
              <GlassCard variant="subtle" className="rounded-3xl py-12 text-center text-sm text-glass-muted">
                No albums matched your query.
              </GlassCard>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {search.result?.albums.map((album) => (
                  <button
                    key={album.id}
                    type="button"
                    onClick={() => {
                      search.setQuery(album.title);
                      setSearchTab("songs");
                    }}
                    className="group text-left"
                  >
                    <GlassCard variant="interactive" padded={false} className="overflow-hidden rounded-2xl p-3">
                      <div className="mb-2.5 aspect-square w-full overflow-hidden rounded-xl bg-white/8">
                        {album.imageUrl ? (
                          <img
                            src={album.imageUrl}
                            alt={album.title}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Disc3 className="h-8 w-8 text-glass-muted" />
                          </div>
                        )}
                      </div>
                      <p className="truncate text-sm font-semibold text-glass-primary">
                        {album.title}
                      </p>
                      <p className="truncate text-xs text-glass-muted">
                        {album.artistName}
                        {album.year ? ` · ${album.year}` : ""}
                      </p>
                    </GlassCard>
                  </button>
                ))}
              </div>
            )
          )}

          {!activeLoading && !activeError && isSearching && searchTab === "artists" && (
            (search.result?.artists.length ?? 0) === 0 ? (
              <GlassCard variant="subtle" className="rounded-3xl py-12 text-center text-sm text-glass-muted">
                No artists matched your query.
              </GlassCard>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {search.result?.artists.map((artist) => (
                  <button
                    key={artist.id}
                    type="button"
                    onClick={() => {
                      search.setQuery(artist.name);
                      setSearchTab("songs");
                    }}
                    className="group text-left"
                  >
                    <GlassCard variant="interactive" padded={false} className="flex flex-col items-center rounded-2xl p-4 text-center">
                      <div className="mb-3 h-24 w-24 overflow-hidden rounded-full border border-white/15 bg-white/8">
                        {artist.imageUrl ? (
                          <img
                            src={artist.imageUrl}
                            alt={artist.name}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <User className="h-8 w-8 text-glass-muted" />
                          </div>
                        )}
                      </div>
                      <p className="w-full truncate text-sm font-semibold text-glass-primary">
                        {artist.name}
                      </p>
                      <p className="text-xs text-glass-muted">
                        {artist.role || "Artist"}
                      </p>
                    </GlassCard>
                  </button>
                ))}
              </div>
            )
          )}

          {!activeLoading && !activeError && (!isSearching || searchTab === "songs") && activeItems.length === 0 && (
            <GlassCard
              variant="subtle"
              className="rounded-3xl py-12 text-center text-sm text-glass-muted"
            >
              No tracks matched your query.
            </GlassCard>
          )}

          {!activeLoading && !activeError && (!isSearching || searchTab === "songs") && activeItems.length > 0 && (
            <GlassCard variant="subtle" padded={false} className="rounded-3xl p-2 sm:p-3">
              {/* Spotify Table Column Header */}
              <div className="mb-1 hidden items-center gap-3 border-b border-white/10 px-3 pb-2 text-[11px] font-medium uppercase tracking-[0.12em] text-glass-muted sm:flex">
                <span className="w-7 text-center">#</span>
                <span className="flex-1">Title</span>
                <span className="hidden w-40 md:block lg:w-48">Album</span>
                <span className="w-16" />
                <span className="flex w-10 justify-end">
                  <Clock className="h-3.5 w-3.5" />
                </span>
              </div>

              <div className="space-y-0.5">
                {activeItems.map((item, idx) => (
                  <MediaRow
                    key={item.id}
                    index={idx}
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
            </GlassCard>
          )}
        </section>
      )}
    </div>
  );
}
