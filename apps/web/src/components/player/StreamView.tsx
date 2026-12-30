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
  computeLivePositionMs,
  formatDuration,
  trackToMediaItem,
  translate,
  type MediaItem,
  type PlaybackStateDTO,
  type PlaylistSummary,
  type SearchProviderFilter,
  type TrendingPlaylist,
  type UserDeviceDTO,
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
  { value: "all", label: "All" },
  { value: "jiosaavn", label: "Catalog A" },
  { value: "ytmusic", label: "Catalog B" },
];

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return "Good morning";
  if (hr < 17) return "Good afternoon";
  return "Good evening";
}

export interface StreamViewProps {
  mode?: "home" | "search";
  uiLanguage?: string;
  greetingName?: string;
  isLiked: (item: MediaItem) => boolean;
  onToggleLike: (item: MediaItem) => void;
  playlists: PlaylistSummary[];
  isGuestMode?: boolean;
  preferredAudioLangs?: string[];
  playbackState?: PlaybackStateDTO | null;
  devices?: UserDeviceDTO[];
  myDeviceId?: string | null;
  clockOffsetMs?: number;
  onOpenDevices?: () => void;
  onSyncAudioLanguages?: (langs: string[]) => void;
  onAddToPlaylist: (playlistId: string, item: MediaItem) => void;
  onCreatePlaylist: () => void;
  onOpenUserPlaylist: (playlistId: string) => void;
  onOpenFeaturedPlaylist: (playlist: TrendingPlaylist) => void;
  onRequireAuth: () => void;
}

export function StreamView({
  mode = "home",
  uiLanguage = "en",
  greetingName,
  isLiked,
  onToggleLike,
  playlists,
  isGuestMode = false,
  preferredAudioLangs,
  playbackState,
  devices = [],
  myDeviceId,
  clockOffsetMs = 0,
  onOpenDevices,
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
  const quickPicks = !isSearching ? activeItems.slice(0, 6) : [];
  const featuredPlaylists = trending.featuredPlaylists;
  const activeLanguageLabel = langPref.activeLanguage
    ? (LANGUAGE_LABEL_MAP.get(langPref.activeLanguage) ?? langPref.activeLanguage)
    : null;

  const activeDevice =
    devices.find((d) => d.id === playbackState?.activeDeviceId || d.isActive) ??
    null;
  const activeOtherDevice =
    activeDevice && activeDevice.id !== myDeviceId ? activeDevice : null;

  const continueSnap = playbackState?.trackSnapshot ?? null;
  const continueItem =
    player.currentItem ??
    (continueSnap
      ? {
          id:
            continueSnap.provider === "ytmusic"
              ? `online:ytmusic:${continueSnap.id}`
              : `online:${continueSnap.id}`,
          title: continueSnap.title,
          artist: continueSnap.artist,
          coverUrl: continueSnap.coverUrl,
          duration: continueSnap.durationSec,
        }
      : null);
  const continueDuration = Math.max(
    1,
    player.currentItem ? player.durationSec : (continueSnap?.durationSec ?? 1),
  );
  const continuePosSec = player.currentItem
    ? player.positionSec
    : playbackState
      ? computeLivePositionMs(playbackState, clockOffsetMs) / 1000
      : 0;
  const continuePct = Math.min(100, Math.max(0, (continuePosSec / continueDuration) * 100));

  return (
    <div className="space-y-5">
      {/* Subtle Top Greeting + Quiet Device Chip (Home only) */}
      {mode === "home" && !isSearching && (
        <div className="flex items-center justify-between gap-3 px-0.5">
          <h1 className="text-[20px] font-semibold tracking-tight text-white sm:text-[22px]">
            {greetingName ? `${getGreeting()}, ${greetingName}` : getGreeting()}
          </h1>
          {activeOtherDevice && onOpenDevices && (
            <button
              type="button"
              onClick={onOpenDevices}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-glass-secondary backdrop-blur-md transition hover:border-white/25 hover:text-white"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#34d399]" />
              <span className="max-w-[120px] truncate">{activeOtherDevice.name}</span>
            </button>
          )}
        </div>
      )}

      {/* Sleek 42px Frosted Search Bar */}
      <div className="space-y-2">
        <GlassCard
          variant="subtle"
          padded={false}
          className="h-[42px] rounded-full border-white/15 bg-white/[0.06] px-1.5"
        >
          <div className="relative flex h-full items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-glass-muted" />
            <input
              id="sagopy-stream-search"
              type="text"
              value={search.query}
              onChange={(e) => search.setQuery(e.target.value)}
              placeholder="Search songs, artists, or albums"
              className="h-full w-full rounded-full bg-transparent pl-9 pr-9 text-[13px] text-glass-primary placeholder:text-glass-muted focus:outline-none"
            />
            {search.query && (
              <button
                type="button"
                onClick={search.clear}
                aria-label="Clear search"
                className="absolute right-1.5 rounded-full p-1.5 text-glass-muted transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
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
              <span className="text-[11px] text-glass-muted">
                Showing available songs
              </span>
            )}
          </div>
        )}
      </div>

      {/* User-Selected Language Chips + Customize Button */}
      {!isSearching && (
        <div className="flex items-center justify-between gap-2">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-0.5 pr-2">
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
              aria-label={translate(uiLanguage, "profile_audio_languages")}
            >
              <Globe className="h-3 w-3 text-accent" />
              <span>
                {langPref.selectedLanguages.length === 0
                  ? translate(uiLanguage, "profile_audio_languages")
                  : translate(uiLanguage, "profile_ui_language")}
              </span>
            </GlassButton>
          </div>
          {langPref.activeLanguage && (
            <GlassButton
              size="icon-sm"
              variant="subtle"
              className="shrink-0"
              onClick={() => void trending.refresh()}
              aria-label="Refresh songs"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", trending.isLoading && "animate-spin")}
              />
            </GlassButton>
          )}
        </div>
      )}

      {/* Compact Continue Listening Feature Strip (72-76px desktop, 68-72px mobile) */}
      {mode === "home" && !isSearching && continueItem && (
        <GlassCard
          variant="elevated"
          glow
          padded={false}
          className="relative overflow-hidden rounded-2xl border-white/15 px-3 py-2.5 sm:px-3.5"
        >
          <div className="flex h-[52px] items-center gap-3 sm:h-[56px]">
            <div className="h-[48px] w-[48px] shrink-0 overflow-hidden rounded-xl border border-white/15 bg-white/8 sm:h-[52px] sm:w-[52px]">
              {continueItem.coverUrl ? (
                <img
                  src={continueItem.coverUrl}
                  alt={continueItem.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Disc3 className="h-5 w-5 text-glass-secondary" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-[11px] font-medium text-accent">
                {translate(uiLanguage, "home_continue_listening")}
                {activeLanguageLabel ? ` · ${activeLanguageLabel}` : ""}
              </p>
              <div className="flex items-baseline gap-2 truncate">
                <p className="truncate text-[13px] font-semibold text-white sm:text-[14px]">
                  {continueItem.title}
                </p>
                <span className="hidden truncate text-[12px] text-glass-secondary sm:inline">
                  {continueItem.artist}
                </span>
              </div>
              <div className="h-[2.5px] w-full overflow-hidden rounded-full bg-white/12">
                <div
                  className="h-full rounded-full transition-[width] duration-300"
                  style={{
                    width: `${continuePct}%`,
                    background: "var(--ambient-color)",
                  }}
                />
              </div>
            </div>

            <GlassButton
              size="icon-sm"
              variant="accent"
              aria-label={
                player.isPlaying
                  ? translate(uiLanguage, "player_pause")
                  : translate(uiLanguage, "player_resume")
              }
              onClick={() => void player.togglePlayPause()}
            >
              {player.isPlaying ? (
                <Pause className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />
              )}
            </GlassButton>
          </div>
        </GlassCard>
      )}

      {/* Compact Quick-Pick Grid */}
      {!isSearching && mode === "home" && !activeLoading && !activeError && quickPicks.length > 1 && (
        <section className="space-y-2.5">
          <h2 className="px-0.5 text-[15px] font-semibold tracking-tight text-glass-primary">
            {activeLanguageLabel
              ? `Picked for ${activeLanguageLabel}`
              : "Quick picks"}
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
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
                    "group flex h-14 cursor-pointer items-center gap-2.5 overflow-hidden rounded-xl border pr-2.5 backdrop-blur-xl transition",
                    isActive
                      ? "border-white/25 bg-white/14 shadow-glass"
                      : "border-white/10 bg-white/[0.06] hover:border-white/20 hover:bg-white/[0.11]",
                  )}
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden bg-white/8">
                    {item.coverUrl ? (
                      <img
                        src={item.coverUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Disc3 className="h-4 w-4 text-glass-muted" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "truncate text-[13px] font-medium leading-tight",
                        isActive ? "text-accent" : "text-glass-primary",
                      )}
                    >
                      {item.title}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-glass-muted">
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
                        <Pause className="h-3 w-3 fill-current" />
                      ) : (
                        <Play className="h-3 w-3 translate-x-[1px] fill-current" />
                      )}
                    </GlassButton>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Compact Featured Playlists Shelf */}
      {!isSearching && mode === "home" && !activeLoading && !activeError && featuredPlaylists.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[15px] font-semibold tracking-tight text-glass-primary">
              Featured playlists
            </h2>
            <span className="text-[12px] tabular-nums text-glass-muted">
              {featuredPlaylists.length}
            </span>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:overflow-visible md:grid-cols-4 lg:grid-cols-5">
            {featuredPlaylists.slice(0, 10).map((pl) => (
              <button
                key={`${pl.provider}-${pl.id}`}
                type="button"
                onClick={() => onOpenFeaturedPlaylist(pl)}
                className="group w-[138px] shrink-0 text-left sm:w-auto"
              >
                <GlassCard
                  variant="interactive"
                  padded={false}
                  className="h-full overflow-hidden rounded-2xl p-2.5"
                >
                  <div className="relative mb-2 aspect-square w-full overflow-hidden rounded-xl bg-white/8">
                    {pl.imageUrl ? (
                      <img
                        src={pl.imageUrl}
                        alt={pl.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <ListMusic className="h-7 w-7 text-glass-muted" />
                      </div>
                    )}
                    <span className="absolute bottom-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white opacity-0 backdrop-blur-md transition group-hover:opacity-100">
                      <Play className="h-3 w-3 translate-x-[1px] fill-current" />
                    </span>
                  </div>
                  <p className="truncate text-[13px] font-medium text-glass-primary">
                    {pl.title}
                  </p>
                  <p className="truncate text-[12px] text-glass-muted">
                    {pl.subtitle || (pl.language ? pl.language.toUpperCase() : "Playlist")}
                  </p>
                </GlassCard>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Your Playlists Section */}
      {!isSearching && mode === "home" && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-glass-primary">
                {translate(uiLanguage, "library_playlists")}
              </h2>
              {isGuestMode && (
                <p className="text-[11px] text-glass-muted">
                  Saved on this device
                </p>
              )}
            </div>
            <GlassButton size="xs" variant="accent" onClick={onCreatePlaylist}>
              <Plus className="h-3 w-3" />
              <span>{translate(uiLanguage, "library_new_playlist")}</span>
            </GlassButton>
          </div>

          {playlists.length === 0 ? (
            <GlassCard
              variant="subtle"
              className="flex flex-col items-center justify-between gap-3 rounded-2xl border-dashed border-white/15 px-4 py-4 text-center sm:flex-row sm:text-left"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/8 text-accent">
                  <ListMusic className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[13px] font-medium text-glass-primary">
                    {translate(uiLanguage, "empty_no_playlists")}
                  </p>
                  <p className="text-[12px] text-glass-muted">
                    Tap + on any song to save it to a playlist.
                  </p>
                </div>
              </div>
              <GlassButton size="xs" variant="subtle" onClick={onCreatePlaylist}>
                <Plus className="h-3 w-3" />
                <span>{translate(uiLanguage, "library_new_playlist")}</span>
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
                    className="flex items-center gap-2.5 rounded-xl p-2"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/12 bg-white/8 text-glass-secondary">
                      {pl.coverUrl ? (
                        <img
                          src={pl.coverUrl}
                          alt={pl.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ListMusic className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-glass-primary">
                        {pl.name}
                      </p>
                      <p className="text-[11px] tabular-nums text-glass-muted">
                        {pl.trackCount} {pl.trackCount === 1 ? "song" : "songs"}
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
              padded={false}
              className="space-y-1.5 rounded-2xl p-2.5 sm:p-3"
            >
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex h-[50px] animate-pulse items-center gap-3 rounded-xl px-2.5"
                >
                  <div className="h-10 w-10 shrink-0 rounded-lg bg-white/[0.08]" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="h-3 w-2/5 rounded-full bg-white/[0.10]" />
                    <div className="h-2.5 w-1/4 rounded-full bg-white/[0.06]" />
                  </div>
                  <div className="h-2.5 w-8 rounded-full bg-white/[0.06]" />
                </div>
              ))}
            </GlassCard>
          )}

          {!activeLoading && activeError && (
            <GlassCard
              variant="subtle"
              className="space-y-2 rounded-2xl border-red-400/20 py-8 text-center"
            >
              <p className="text-[13px] font-medium text-red-200">
                {translate(uiLanguage, "empty_playback_error")}
              </p>
              <GlassButton
                size="xs"
                variant="subtle"
                onClick={() => void trending.refresh()}
              >
                Try again
              </GlassButton>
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
                        {pl.language ? pl.language.toUpperCase() : "Playlist"}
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
              className="rounded-2xl py-10 text-center text-[13px] text-glass-muted"
            >
              {translate(uiLanguage, "empty_no_search_results")}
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
