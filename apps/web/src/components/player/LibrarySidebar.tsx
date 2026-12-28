"use client";

import { useState, type FormEvent } from "react";
import {
  Clock,
  Film,
  Heart,
  Library,
  ListMusic,
  Music2,
  Plus,
} from "lucide-react";
import { cn } from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";
import type { useLikes } from "@/hooks/useLikes";
import type { useHistory } from "@/hooks/useHistory";
import type { usePlaylist } from "@/hooks/usePlaylist";

export interface LibrarySidebarProps {
  isAuthenticated: boolean;
  likes: ReturnType<typeof useLikes>;
  playlists: ReturnType<typeof usePlaylist>;
  history: ReturnType<typeof useHistory>;
  localAudioCount: number;
  localVideoCount: number;
  onOpenLibrary: (section: "likes" | "playlists" | "history") => void;
  onOpenAuth: () => void;
  onSelectTab: (tab: "stream" | "music" | "videos" | "profile") => void;
}

/**
 * Spotify-inspired sticky liquid glass sidebar rendered on desktop (`lg:`).
 */
export function LibrarySidebar({
  isAuthenticated,
  likes,
  playlists,
  history,
  localAudioCount,
  localVideoCount,
  onOpenLibrary,
  onOpenAuth,
  onSelectTab,
}: LibrarySidebarProps) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    await playlists.createPlaylist({ name: trimmed, isPublic: false });
    setName("");
    setCreating(false);
  };

  return (
    <aside className="hidden lg:flex lg:flex-col">
      <div className="sticky top-24 flex max-h-[calc(100vh-11.5rem)] flex-col gap-3">
        <GlassCard
          variant="subtle"
          padded={false}
          className="flex min-h-0 flex-1 flex-col rounded-3xl p-4"
        >
          <div className="mb-3 flex items-center justify-between gap-2 px-1">
            <button
              type="button"
              onClick={() => onOpenLibrary("playlists")}
              className="inline-flex items-center gap-2 text-sm font-semibold text-glass-primary transition hover:text-white"
            >
              <Library className="h-4 w-4 text-accent" />
              <span>Your Library</span>
            </button>
            <GlassButton
              size="icon-sm"
              variant="subtle"
              aria-label="Create playlist"
              title="Create playlist"
              onClick={() => {
                if (!isAuthenticated) {
                  onOpenAuth();
                  return;
                }
                setCreating((prev) => !prev);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
            </GlassButton>
          </div>

          {creating && isAuthenticated && (
            <form
              onSubmit={(e) => void handleCreate(e)}
              className="mb-3 flex items-center gap-1.5"
            >
              <input
                type="text"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Playlist name..."
                className="min-w-0 flex-1 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-xs text-glass-primary placeholder:text-glass-muted focus:border-white/30 focus:outline-none"
              />
              <GlassButton type="submit" size="xs" variant="accent">
                Add
              </GlassButton>
            </form>
          )}

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => onOpenLibrary("likes")}
              className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-white/10"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400/80 via-teal-500/70 to-sky-500/70 text-white shadow-glass">
                <Heart className="h-5 w-5 fill-current" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-glass-primary">
                  Liked Songs
                </p>
                <p className="truncate text-xs text-glass-muted">
                  {isAuthenticated
                    ? `${likes.likedSongs.length} saved`
                    : "Sign in to sync"}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenLibrary("history")}
              className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-white/10"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-glass-primary">
                <Clock className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-glass-primary">
                  Recently Played
                </p>
                <p className="truncate text-xs text-glass-muted">
                  {isAuthenticated
                    ? `${history.history.length} plays`
                    : "History sync"}
                </p>
              </div>
            </button>
          </div>

          <div className="my-3 h-px bg-white/10" />

          <div className="no-scrollbar min-h-0 flex-1 space-y-1 overflow-y-auto pr-0.5">
            {!isAuthenticated ? (
              <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                <p className="text-xs font-medium text-glass-primary">
                  Build your first playlist
                </p>
                <p className="text-[11px] leading-relaxed text-glass-muted">
                  Save liked tracks, organize playlists, and keep history across Web & Mobile.
                </p>
                <GlassButton
                  size="xs"
                  variant="accent"
                  onClick={onOpenAuth}
                >
                  Sign in
                </GlassButton>
              </div>
            ) : playlists.playlists.length === 0 ? (
              <p className="px-2 py-4 text-center text-xs text-glass-muted">
                No playlists yet. Tap + to create one.
              </p>
            ) : (
              playlists.playlists.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => {
                    void playlists.fetchPlaylistDetail(pl.id);
                    onOpenLibrary("playlists");
                  }}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-white/10",
                    playlists.activePlaylist?.id === pl.id && "bg-white/10",
                  )}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-glass-secondary">
                    <ListMusic className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-glass-primary">
                      {pl.name}
                    </p>
                    <p className="truncate text-[11px] text-glass-muted">
                      Playlist · {pl.trackCount} tracks
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </GlassCard>

        <GlassCard variant="subtle" padded={false} className="rounded-3xl p-3">
          <p className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-glass-muted">
            On this device
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSelectTab("music")}
              className="flex items-center gap-2 rounded-2xl border border-white/8 bg-white/[0.04] px-3 py-2 text-left transition hover:bg-white/10"
            >
              <Music2 className="h-3.5 w-3.5 shrink-0 text-accent" />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-glass-primary">
                  Audio
                </p>
                <p className="text-[10px] tabular-nums text-glass-muted">
                  {localAudioCount} files
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onSelectTab("videos")}
              className="flex items-center gap-2 rounded-2xl border border-white/8 bg-white/[0.04] px-3 py-2 text-left transition hover:bg-white/10"
            >
              <Film className="h-3.5 w-3.5 shrink-0 text-sky-300" />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-glass-primary">
                  Videos
                </p>
                <p className="text-[10px] tabular-nums text-glass-muted">
                  {localVideoCount} files
                </p>
              </div>
            </button>
          </div>
        </GlassCard>
      </div>
    </aside>
  );
}
