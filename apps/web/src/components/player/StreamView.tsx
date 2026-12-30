"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Clock,
  Disc3,
  Globe,
  Heart,
  ListMusic,
  Loader2,
  Pause,
  Play,
  Plus,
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
  type SearchProviderFilter,
  type TrendingPlaylist,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";
import { customSlots } from "@/components/custom";
import { usePlayer } from "@/hooks/usePlayer";
import { useSearch } from "@/hooks/useSearch";
import { useTrending } from "@/hooks/useTrending";
import {
  LANGUAGE_OPTIONS,
  useLanguagePreference,
  type MusicLanguage,
} from "@/hooks/useLanguagePreference";
import { LanguagePickerModal } from "./LanguagePickerModal";
import { MediaRow } from "./MediaRow";

const LANGUAGE_LABEL_MAP = new Map(
  LANGUAGE_OPTIONS.map((opt) => [opt.value, opt.label]),
);
const VALID_MUSIC_LANGS = new Set<string>(LANGUAGE_OPTIONS.map((opt) => opt.value));

const PROVIDERS: Array<{ value: SearchProviderFilter; label: string }> = [
  { value: "all", label: "All Sources" },
  { value: "jiosaavn", label: "JioSaavn" },
  { value: "ytmusic", label: "YT Music" },
];

export interface StreamViewProps {
  isLiked: (item: MediaItem) => boolean;
  onToggleLike: (item: MediaItem) => void;
  playlists: PlaylistSummary[];
  isGuestMode?: boolean;
  preferredAudioLangs?: string[];
  onSyncAudioLanguages?: (langs: string[]) => void;
  onAddToPlaylist: (playlistId: string, item: MediaItem) => void;
  onCreatePlaylist: () => void;
  onOpenUserPlaylist: (playlistId: string) => void;
  onOpenFeaturedPlaylist: (playlist: TrendingPlaylist) => void;
  onRequireAuth: () => void;
}

export function StreamView({
  isLiked,
  onToggleLike,
  playlists,
  isGuestMode = false,
  preferredAudioLangs,
  onSyncAudioLanguages,
  onAddToPlaylist,
  onCreatePlaylist,
  onOpenUserPlaylist,
  onOpenFeaturedPlaylist,
  onRequireAuth,
}: StreamViewProps) {
  const player = usePlayer();
  const [searchTab, setSearchTab] = useState<"songs" | "albums" | "artists" | "playlists">("songs");
  const [languageModalOpen, setLanguageModalOpen] = useState(false);
  const langPref = useLanguagePreference();
  const lastProfileLangSigRef = useRef("");

  // Sync profile preferredAudioLangs into local language state whenever Profile updates.
  useEffect(() => {
    if (!preferredAudioLangs || preferredAudioLangs.length === 0) return;
    const valid = preferredAudioLangs.filter((l): l is MusicLanguage =>
      VALID_MUSIC_LANGS.has(l),
    );
    if (valid.length === 0) return;
    const sig = valid.join(",");
    if (sig === lastProfileLangSigRef.current) return;
    lastProfileLangSigRef.current = sig;
    langPref.saveLanguages(valid);
  }, [langPref, preferredAudioLangs]);

  const handleSaveLanguages = (langs: MusicLanguage[]) => {
    lastProfileLangSigRef.current = langs.join(",");
    langPref.saveLanguages(langs);
    onSyncAudioLanguages?.(langs);
  };

  const search = useSearch({
    debounceMs: 320,
    limit: 24,
    type: "all",
    lang: langPref.activeLanguage,
  });
  const trending = useTrending(langPref.activeLanguage, 20);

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
  const featuredPlaylists = trending.featuredPlaylists;
  const activeLanguageLabel = langPref.activeLanguage
    ? (LANGUAGE_LABEL_MAP.get(langPref.activeLanguage) ?? langPref.activeLanguage)
    : null;

  return (
    <div className="space-y-6">
      {/* Sleek Floating Glass Search Bar */}
      <div className="space-y-2.5">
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
              placeholder="Search songs, remixes, artists across JioSaavn & YT Music..."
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

        {isSearching && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-1.5">
              {PROVIDERS.map((entry) => {
                const selected = search.provider === entry.value;
                return (
                  <GlassButton
                    key={entry.value}
                    size="xs"
                    variant={selected ? "accent" : "subtle"}
                    active={selected}
                    onClick={() => search.setProvider(entry.value)}
                  >
                    {entry.label}
                  </GlassButton>
                );
              })}
            </div>
            {search.providerErrors && Object.keys(search.providerErrors).length > 0 && (
              <span className="text-[11px] text-amber-200/80">
                Showing available sources (
                {Object.keys(search.providerErrors).join(", ")} busy)
              </span>
            )}
          </div>
        )}
      </div>

      {/* User-Selected Language Chips + Customize Button */}
      {!isSearching && (
        <div className="flex items-center justify-between gap-3">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-1 pr-2">
            {langPref.selectedLanguages.map((langValue) => {
              const selected = langPref.activeLanguage === langValue;
              const label = LANGUAGE_LABEL_MAP.get(langValue) ?? langValue;
              return (
                <GlassButton
                  key={langValue}
                  size="xs"
                  variant={selected ? "accent" : "subtle"}
                  active={selected}
                  onClick={() => langPref.setActiveLanguage(langValue)}
                >
                  {label}
                </GlassButton>
              );
            })}
            <GlassButton
              size="xs"
              variant="subtle"
              className="shrink-0"
              onClick={() => setLanguageModalOpen(true)}
              aria-label="Choose languages"
            >
              <Globe className="h-3.5 w-3.5 text-accent" />
              <span>
                {langPref.selectedLanguages.length === 0
                  ? "Choose Languages"
                  : "Languages"}
              </span>
            </GlassButton>
          </div>
          {langPref.activeLanguage && (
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
          )}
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
                {activeLanguageLabel ? `Trending in ${activeLanguageLabel}` : "Trending"}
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

      {/* Featured Playlists Carousel / Grid */}
      {!isSearching && !activeLoading && !activeError && featuredPlaylists.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-base font-semibold tracking-tight text-glass-primary">
              Featured Playlists
            </h3>
            <span className="text-xs text-glass-muted">
              {featuredPlaylists.length} curated
            </span>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:overflow-visible lg:grid-cols-4">
            {featuredPlaylists.slice(0, 8).map((pl) => (
              <button
                key={`${pl.provider}-${pl.id}`}
                type="button"
                onClick={() => onOpenFeaturedPlaylist(pl)}
                className="group w-40 shrink-0 text-left sm:w-auto"
              >
                <GlassCard
                  variant="interactive"
                  padded={false}
                  className="h-full overflow-hidden rounded-2xl p-3"
                >
                  <div className="relative mb-2.5 aspect-square w-full overflow-hidden rounded-xl bg-white/8">
                    {pl.imageUrl ? (
                      <img
                        src={pl.imageUrl}
                        alt={pl.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <ListMusic className="h-8 w-8 text-glass-muted" />
                      </div>
                    )}
                    <span className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white opacity-0 backdrop-blur-md transition group-hover:opacity-100">
                      <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />
                    </span>
                  </div>
                  <p className="truncate text-sm font-semibold text-glass-primary">
                    {pl.title}
                  </p>
                  <p className="truncate text-xs text-glass-muted">
                    {pl.subtitle || (pl.language ? pl.language.toUpperCase() : "Playlist")}
                  </p>
                </GlassCard>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Your Playlists Section (Guest localStorage + Cloud PostgreSQL) */}
      {!isSearching && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-glass-primary">
                Your Playlists
              </h3>
              <p className="text-[11px] text-glass-muted">
                {isGuestMode
                  ? "Stored locally in this browser — sign in anytime to sync"
                  : "Synced with your Sagopy library"}
              </p>
            </div>
            <GlassButton size="xs" variant="accent" onClick={onCreatePlaylist}>
              <Plus className="h-3.5 w-3.5" />
              <span>Create Playlist</span>
            </GlassButton>
          </div>

          {playlists.length === 0 ? (
            <GlassCard
              variant="subtle"
              className="flex flex-col items-center justify-between gap-3 rounded-2xl border-dashed border-white/15 px-5 py-6 text-center sm:flex-row sm:text-left"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/8 text-accent">
                  <ListMusic className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-glass-primary">
                    Build your first playlist
                  </p>
                  <p className="text-xs text-glass-muted">
                    Save favorite songs from JioSaavn and YT Music with the + button.
                  </p>
                </div>
              </div>
              <GlassButton size="sm" variant="subtle" onClick={onCreatePlaylist}>
                <Plus className="h-3.5 w-3.5" />
                <span>New Playlist</span>
              </GlassButton>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {playlists.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onOpenUserPlaylist(pl.id)}
                  className="group text-left"
                >
                  <GlassCard
                    variant="interactive"
                    padded={false}
                    className="flex items-center gap-3 rounded-2xl p-2.5"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/12 bg-white/8 text-glass-secondary">
                      {pl.coverUrl ? (
                        <img
                          src={pl.coverUrl}
                          alt={pl.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ListMusic className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-glass-primary">
                        {pl.name}
                      </p>
                      <p className="text-[11px] tabular-nums text-glass-muted">
                        {pl.trackCount} {pl.trackCount === 1 ? "track" : "tracks"}
                      </p>
                    </div>
                  </GlassCard>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Search Results Custom Slot or Spotify Tracklist / Album / Artist / Playlist Views */}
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
              <div className="flex flex-wrap items-center gap-1.5">
                {([
                  { key: "songs", label: "Songs", count: activeItems.length },
                  { key: "playlists", label: "Playlists", count: search.result?.playlists.length ?? 0 },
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
              Searching Sagopy dual music engine...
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

          {!activeLoading && !activeError && isSearching && searchTab === "playlists" && (
            (search.result?.playlists.length ?? 0) === 0 ? (
              <GlassCard variant="subtle" className="rounded-3xl py-12 text-center text-sm text-glass-muted">
                No playlists matched your query.
              </GlassCard>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {search.result?.playlists.map((pl) => (
                  <button
                    key={`${pl.provider}-${pl.id}`}
                    type="button"
                    onClick={() =>
                      onOpenFeaturedPlaylist({
                        id: pl.id,
                        provider: pl.provider,
                        title: pl.title,
                        subtitle: pl.description ?? "",
                        imageUrl: pl.imageUrl,
                        url: pl.url,
                        language: pl.language,
                      })
                    }
                    className="group text-left"
                  >
                    <GlassCard variant="interactive" padded={false} className="overflow-hidden rounded-2xl p-3">
                      <div className="mb-2.5 aspect-square w-full overflow-hidden rounded-xl bg-white/8">
                        {pl.imageUrl ? (
                          <img
                            src={pl.imageUrl}
                            alt={pl.title}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <ListMusic className="h-8 w-8 text-glass-muted" />
                          </div>
                        )}
                      </div>
                      <p className="truncate text-sm font-semibold text-glass-primary">
                        {pl.title}
                      </p>
                      <p className="truncate text-xs text-glass-muted">
                        {pl.provider === "ytmusic" ? "YT Music" : "JioSaavn"}
                      </p>
                    </GlassCard>
                  </button>
                ))}
              </div>
            )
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
                    onCreatePlaylist={onCreatePlaylist}
                    onRequireAuth={onRequireAuth}
                  />
                ))}
              </div>
            </GlassCard>
          )}
        </section>
      )}

      <LanguagePickerModal
        open={langPref.needsSelection || languageModalOpen}
        required={langPref.needsSelection}
        initialSelected={langPref.selectedLanguages}
        onSave={handleSaveLanguages}
        onClose={() => setLanguageModalOpen(false)}
      />
    </div>
  );
}
