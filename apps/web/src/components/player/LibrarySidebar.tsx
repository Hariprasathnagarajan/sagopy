"use client";

import { useState, type FormEvent } from "react";
import { Clock, Heart, Library, ListMusic, Music2, Plus } from "lucide-react";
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
  onOpenLibrary: (section: "likes" | "playlists" | "history") => void;
  onOpenAuth: () => void;
  onSelectTab: (tab: "stream" | "music" | "profile") => void;
}

/**
 * Minimal sticky liquid glass sidebar rendered on desktop (`lg:`).
 */
export function LibrarySidebar({
  isAuthenticated,
  likes,
  playlists,
  history,
  localAudioCount,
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
      <div className="sticky top-24 flex max-h-[calc(100vh-11.5rem)] flex-col">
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
              <span>Library</span>
            </button>
            <GlassButton
              size="icon-sm"
              variant="subtle"
              aria-label="Create playlist"
              title="Create playlist"
              onClick={() => setCreating((prev) => !prev)}
            >
              <Plus className="h-3.5 w-3.5" />
            </GlassButton>
          </div>

          {creating && (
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

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => onSelectTab("music")}
              className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-white/10"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-accent">
                <Music2 className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-glass-primary">
                  Local Music
                </p>
                <p className="truncate text-[11px] tabular-nums text-glass-muted">
                  {localAudioCount} files
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenLibrary("likes")}
              className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-white/10"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400/75 via-teal-500/70 to-sky-500/70 text-white">
                <Heart className="h-4 w-4 fill-current" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-glass-primary">
                  Liked Songs
                </p>
                <p className="truncate text-[11px] text-glass-muted">
                  {isAuthenticated ? `${likes.likedSongs.length} saved` : "Sign in"}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenLibrary("history")}
              className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-white/10"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/8 text-glass-primary">
                <Clock className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-glass-primary">
                  Recent
                </p>
                <p className="truncate text-[11px] text-glass-muted">
                  {isAuthenticated ? `${history.history.length} plays` : "History"}
                </p>
              </div>
            </button>
          </div>

          <div className="my-3 h-px bg-white/10" />

          <div className="no-scrollbar min-h-0 flex-1 space-y-1 overflow-y-auto pr-0.5">
            {playlists.playlists.length === 0 ? (
              <p className="px-2 py-3 text-center text-xs text-glass-muted">
                No playlists yet. Click + above to create one.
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
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/5 text-glass-secondary">
                    {pl.coverUrl ? (
                      <img
                        src={pl.coverUrl}
                        alt={pl.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ListMusic className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-glass-primary">
                      {pl.name}
                    </p>
                    <p className="truncate text-[10px] text-glass-muted">
                      {pl.trackCount} tracks
                    </p>
                  </div>
                </button>
              ))
            )}
            {!isAuthenticated && (
              <div className="mt-2 space-y-2 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                <p className="text-[11px] leading-relaxed text-glass-muted">
                  Guest playlists stay on this device. Sign in to sync.
                </p>
                <GlassButton size="xs" variant="accent" onClick={onOpenAuth}>
                  Sign in
                </GlassButton>
              </div>
            )}
          </div>
        </GlassCard>
      </div>
    </aside>
  );
}
