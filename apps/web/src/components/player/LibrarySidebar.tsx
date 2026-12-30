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
      <div className="sticky top-[72px] flex max-h-[calc(100vh-10rem)] flex-col">
        <div className="flex min-h-0 flex-1 flex-col rounded-lg bg-[#121212] p-3">
          <div className="mb-3 flex items-center justify-between gap-2 px-1.5">
            <button
              type="button"
              onClick={() => onOpenLibrary("playlists")}
              className="inline-flex items-center gap-2.5 text-sm font-bold text-[#a7a7a7] transition hover:text-white"
            >
              <Library className="h-5 w-5" />
              <span>Your Library</span>
            </button>
            <button
              type="button"
              aria-label="Create playlist"
              title="Create playlist"
              onClick={() => setCreating((prev) => !prev)}
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#a7a7a7] transition hover:bg-[#1f1f1f] hover:text-white"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {creating && (
            <form
              onSubmit={(e) => void handleCreate(e)}
              className="mb-3 flex items-center gap-1.5 px-1"
            >
              <input
                type="text"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Playlist name..."
                className="min-w-0 flex-1 rounded-full bg-[#242424] px-3 py-1.5 text-xs text-white placeholder:text-[#a7a7a7] focus:outline-none focus:ring-1 focus:ring-white"
              />
              <button
                type="submit"
                className="rounded-full bg-[#1ed760] px-3 py-1.5 text-xs font-bold text-black transition hover:brightness-105"
              >
                Add
              </button>
            </form>
          )}

          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => onSelectTab("music")}
              className="flex w-full items-center gap-3 rounded-md p-2 text-left transition hover:bg-[#1f1f1f]"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-[#282828] text-[#1ed760]">
                <Music2 className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">
                  Local Music
                </p>
                <p className="truncate text-xs tabular-nums text-[#a7a7a7]">
                  {localAudioCount} files
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenLibrary("likes")}
              className="flex w-full items-center gap-3 rounded-md p-2 text-left transition hover:bg-[#1f1f1f]"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-gradient-to-br from-[#450af5] to-[#8e8ee5] text-white">
                <Heart className="h-5 w-5 fill-current" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">
                  Liked Songs
                </p>
                <p className="truncate text-xs text-[#a7a7a7]">
                  {isAuthenticated ? `${likes.likedSongs.length} songs` : "Sign in"}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenLibrary("history")}
              className="flex w-full items-center gap-3 rounded-md p-2 text-left transition hover:bg-[#1f1f1f]"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-[#282828] text-[#b3b3b3]">
                <Clock className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">
                  Recently Played
                </p>
                <p className="truncate text-xs text-[#a7a7a7]">
                  {isAuthenticated ? `${history.history.length} plays` : "History"}
                </p>
              </div>
            </button>
          </div>

          <div className="my-2.5 h-px bg-white/10" />

          <div className="no-scrollbar min-h-0 flex-1 space-y-0.5 overflow-y-auto">
            {playlists.playlists.length === 0 ? (
              <p className="px-2 py-3 text-center text-xs text-[#a7a7a7]">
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
                    "flex w-full items-center gap-3 rounded-md p-2 text-left transition hover:bg-[#1f1f1f]",
                    playlists.activePlaylist?.id === pl.id && "bg-[#232323]",
                  )}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded bg-[#282828] text-[#b3b3b3]">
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
                    <p className="truncate text-sm font-medium text-white">
                      {pl.name}
                    </p>
                    <p className="truncate text-xs text-[#a7a7a7]">
                      {pl.trackCount} songs
                    </p>
                  </div>
                </button>
              ))
            )}
            {!isAuthenticated && (
              <div className="mt-2 space-y-2 rounded-lg bg-[#242424] p-3">
                <p className="text-xs leading-relaxed text-[#b3b3b3]">
                  Guest playlists stay on this device. Sign in to sync.
                </p>
                <GlassButton size="xs" variant="accent" onClick={onOpenAuth}>
                  Sign in
                </GlassButton>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
