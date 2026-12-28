"use client";

import { useState, type FormEvent } from "react";
import {
  Clock,
  Disc3,
  Film,
  Heart,
  Library,
  ListMusic,
  Loader2,
  LogOut,
  Music2,
  Play,
  Plus,
  Radio,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import {
  formatDuration,
  type AudioQuality,
  type LibraryTrack,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";
import { usePlayer } from "@/hooks/usePlayer";
import type { useAuth } from "@/hooks/useAuth";
import type { useLikes } from "@/hooks/useLikes";
import type { usePlaylist } from "@/hooks/usePlaylist";
import type { useHistory } from "@/hooks/useHistory";

const QUALITY_OPTIONS: Array<{ value: AudioQuality; label: string; note: string }> = [
  { value: "96kbps", label: "96 kbps", note: "Data saver" },
  { value: "160kbps", label: "160 kbps", note: "Balanced" },
  { value: "320kbps", label: "320 kbps", note: "High fidelity" },
];

export interface ProfileViewProps {
  auth: ReturnType<typeof useAuth>;
  likes: ReturnType<typeof useLikes>;
  playlists: ReturnType<typeof usePlaylist>;
  history: ReturnType<typeof useHistory>;
  localAudioCount: number;
  localVideoCount: number;
  loadingTrackId?: string | null;
  onPlayTrack?: (track: LibraryTrack, siblings?: LibraryTrack[]) => void;
  onOpenAuth: () => void;
  onOpenLibrary: (section: "likes" | "playlists" | "history") => void;
  onNavigateTab: (tab: "stream" | "music" | "videos" | "profile") => void;
}

function getInitials(displayName?: string | null, email?: string | null): string {
  const source = displayName?.trim() || email?.split("@")[0] || "SG";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function ProfileView({
  auth,
  likes,
  playlists,
  history,
  localAudioCount,
  localVideoCount,
  loadingTrackId,
  onPlayTrack,
  onOpenAuth,
  onOpenLibrary,
  onNavigateTab,
}: ProfileViewProps) {
  const player = usePlayer();
  const [playlistName, setPlaylistName] = useState("");

  const handleCreatePlaylist = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = playlistName.trim();
    if (!trimmed) return;
    await playlists.createPlaylist({ name: trimmed, isPublic: false });
    setPlaylistName("");
  };

  const totalLocal = localAudioCount + localVideoCount;

  return (
    <div className="space-y-6">
      {/* Spotify-inspired Liquid Glass Profile Hero */}
      <GlassCard
        variant="elevated"
        glow
        padded={false}
        className="relative overflow-hidden rounded-3xl p-6 sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-24 h-64 w-64 rounded-full blur-3xl"
          style={{
            background:
              "color-mix(in srgb, var(--ambient-color) 32%, transparent)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-12 h-60 w-60 rounded-full bg-sky-500/20 blur-3xl"
        />

        <div className="relative flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full border border-white/25 bg-gradient-to-br from-white/20 via-white/8 to-transparent text-2xl font-semibold tracking-tight text-white shadow-glass-lg backdrop-blur-xl sm:h-28 sm:w-28 sm:text-3xl">
            {auth.isAuthenticated && auth.user ? (
              <span>{getInitials(auth.user.displayName, auth.user.email)}</span>
            ) : (
              <User className="h-10 w-10 text-glass-primary" strokeWidth={1.6} />
            )}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/20"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-glass-secondary backdrop-blur-md">
              {auth.isAuthenticated ? (
                <>
                  <ShieldCheck className="h-3 w-3 text-accent" />
                  Synced Listener Profile
                </>
              ) : (
                <>
                  <Sparkles className="h-3 w-3 text-accent" />
                  Guest Mode
                </>
              )}
            </div>

            <h2 className="truncate text-2xl font-bold tracking-tight text-white sm:text-4xl">
              {auth.isAuthenticated && auth.user
                ? auth.user.displayName
                : "Your Sagopy Profile"}
            </h2>
            <p className="max-w-xl text-sm text-glass-secondary">
              {auth.isAuthenticated && auth.user
                ? `${auth.user.email} · ${likes.likedSongs.length} liked songs · ${playlists.playlists.length} playlists`
                : "Sign in to sync your Liked Songs, Playlists, and Listening History across Web & Mobile via PostgreSQL."}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {auth.isAuthenticated ? (
                <>
                  <GlassButton
                    size="sm"
                    variant="accent"
                    onClick={() => onOpenLibrary("playlists")}
                  >
                    <Library className="h-3.5 w-3.5" />
                    <span>Open Library</span>
                  </GlassButton>
                  <GlassButton
                    size="sm"
                    variant="danger"
                    onClick={() => void auth.logout()}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </GlassButton>
                </>
              ) : (
                <>
                  <GlassButton
                    size="default"
                    variant="accent"
                    onClick={onOpenAuth}
                  >
                    <User className="h-4 w-4" />
                    <span>Sign in / Create Account</span>
                  </GlassButton>
                  <GlassButton
                    size="default"
                    variant="subtle"
                    onClick={() => onNavigateTab("stream")}
                  >
                    <Radio className="h-4 w-4" />
                    <span>Explore Stream</span>
                  </GlassButton>
                </>
              )}
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <button
          type="button"
          onClick={() => onOpenLibrary("likes")}
          className="text-left"
        >
          <GlassCard variant="interactive" className="h-full space-y-2 rounded-3xl p-4 sm:p-5">
            <Heart className="h-4 w-4 text-accent" />
            <p className="text-2xl font-bold tabular-nums text-white">
              {auth.isAuthenticated ? likes.likedSongs.length : "—"}
            </p>
            <p className="text-xs text-glass-muted">Liked Songs</p>
          </GlassCard>
        </button>

        <button
          type="button"
          onClick={() => onOpenLibrary("playlists")}
          className="text-left"
        >
          <GlassCard variant="interactive" className="h-full space-y-2 rounded-3xl p-4 sm:p-5">
            <ListMusic className="h-4 w-4 text-sky-300" />
            <p className="text-2xl font-bold tabular-nums text-white">
              {auth.isAuthenticated ? playlists.playlists.length : "—"}
            </p>
            <p className="text-xs text-glass-muted">Playlists</p>
          </GlassCard>
        </button>

        <button
          type="button"
          onClick={() => onOpenLibrary("history")}
          className="text-left"
        >
          <GlassCard variant="interactive" className="h-full space-y-2 rounded-3xl p-4 sm:p-5">
            <Clock className="h-4 w-4 text-amber-300" />
            <p className="text-2xl font-bold tabular-nums text-white">
              {auth.isAuthenticated ? history.history.length : "—"}
            </p>
            <p className="text-xs text-glass-muted">Recent Plays</p>
          </GlassCard>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("music")}
          className="text-left"
        >
          <GlassCard variant="interactive" className="h-full space-y-2 rounded-3xl p-4 sm:p-5">
            <Disc3 className="h-4 w-4 text-purple-300" />
            <p className="text-2xl font-bold tabular-nums text-white">
              {totalLocal}
            </p>
            <p className="text-xs text-glass-muted">Local Files</p>
          </GlassCard>
        </button>
      </div>

      {/* Streaming Quality & Local Media Shortcuts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <GlassCard variant="subtle" className="space-y-4 rounded-3xl p-5">
          <div>
            <h3 className="text-sm font-semibold text-glass-primary">
              Streaming Audio Quality
            </h3>
            <p className="mt-0.5 text-xs text-glass-muted">
              Select preferred JioSaavn bitrate for new streams.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {QUALITY_OPTIONS.map((opt) => {
              const selected = player.audioQuality === opt.value;
              return (
                <GlassButton
                  key={opt.value}
                  size="sm"
                  variant={selected ? "accent" : "subtle"}
                  active={selected}
                  onClick={() => player.setAudioQuality(opt.value)}
                >
                  <span>{opt.label}</span>
                  <span className="text-[10px] opacity-75">· {opt.note}</span>
                </GlassButton>
              );
            })}
          </div>
        </GlassCard>

        <GlassCard variant="subtle" className="space-y-4 rounded-3xl p-5">
          <div>
            <h3 className="text-sm font-semibold text-glass-primary">
              Local Media on This Device
            </h3>
            <p className="mt-0.5 text-xs text-glass-muted">
              Files stay strictly inside your browser session with zero uploads.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <GlassButton
              size="sm"
              variant="default"
              onClick={() => onNavigateTab("music")}
            >
              <Music2 className="h-3.5 w-3.5" />
              <span>Music ({localAudioCount})</span>
            </GlassButton>
            <GlassButton
              size="sm"
              variant="default"
              onClick={() => onNavigateTab("videos")}
            >
              <Film className="h-3.5 w-3.5" />
              <span>Videos ({localVideoCount})</span>
            </GlassButton>
          </div>
        </GlassCard>
      </div>

      {/* Playlists & Recent History */}
      {auth.isAuthenticated && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <GlassCard variant="subtle" className="space-y-4 rounded-3xl p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-glass-primary">
                Your Playlists
              </h3>
              <span className="text-xs tabular-nums text-glass-muted">
                {playlists.playlists.length} total
              </span>
            </div>

            <form
              onSubmit={(e) => void handleCreatePlaylist(e)}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={playlistName}
                onChange={(e) => setPlaylistName(e.target.value)}
                placeholder="New playlist name..."
                className="min-w-0 flex-1 rounded-full border border-white/12 bg-white/6 px-4 py-2 text-xs text-glass-primary placeholder:text-glass-muted focus:border-white/30 focus:outline-none"
              />
              <GlassButton type="submit" size="sm" variant="accent">
                <Plus className="h-3.5 w-3.5" />
                <span>Create</span>
              </GlassButton>
            </form>

            {playlists.playlists.length === 0 ? (
              <p className="py-6 text-center text-xs text-glass-muted">
                No playlists yet. Create one above to organize your streams.
              </p>
            ) : (
              <div className="space-y-2">
                {playlists.playlists.map((pl) => (
                  <div
                    key={pl.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 transition hover:bg-white/8"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        void playlists.fetchPlaylistDetail(pl.id);
                        onOpenLibrary("playlists");
                      }}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/8 text-glass-secondary">
                        <ListMusic className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-glass-primary">
                          {pl.name}
                        </p>
                        <p className="text-xs text-glass-muted">
                          {pl.trackCount} tracks
                        </p>
                      </div>
                    </button>
                    <GlassButton
                      size="icon-sm"
                      variant="danger"
                      aria-label={`Delete ${pl.name}`}
                      onClick={() => void playlists.deletePlaylist(pl.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </GlassButton>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

          <GlassCard variant="subtle" className="space-y-4 rounded-3xl p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-glass-primary">
                Recently Played
              </h3>
              <GlassButton
                size="xs"
                variant="subtle"
                onClick={() => onOpenLibrary("history")}
              >
                View all
              </GlassButton>
            </div>

            {history.history.length === 0 ? (
              <p className="py-10 text-center text-xs text-glass-muted">
                Stream any song for 10+ seconds to see it appear here.
              </p>
            ) : (
              <div className="space-y-2">
                {history.history.slice(0, 6).map((entry) => {
                  const historyTracks = history.history.map((h) => h.track);
                  const isLoadingTrack = loadingTrackId === entry.track.jiosaavnId;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      disabled={!onPlayTrack || isLoadingTrack}
                      onClick={() => onPlayTrack?.(entry.track, historyTracks)}
                      className="group flex w-full items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.04] px-3 py-2 text-left transition hover:border-white/15 hover:bg-white/10 disabled:opacity-80"
                    >
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-white/10">
                        {entry.track.imageUrl ? (
                          <img
                            src={entry.track.imageUrl}
                            alt={entry.track.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Disc3 className="h-4 w-4 text-glass-muted" />
                          </div>
                        )}
                        {onPlayTrack && (
                          <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                            {isLoadingTrack ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
                            ) : (
                              <Play className="h-3.5 w-3.5 translate-x-[1px] fill-white text-white" />
                            )}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-glass-primary">
                          {entry.track.title}
                        </p>
                        <p className="truncate text-xs text-glass-secondary">
                          {entry.track.artistName}
                        </p>
                      </div>
                      <span className="text-[11px] tabular-nums text-glass-muted">
                        {formatDuration(entry.track.durationSec)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </GlassCard>
        </div>
      )}
    </div>
  );
}
