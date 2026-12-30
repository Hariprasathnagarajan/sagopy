"use client";

import { useState, type FormEvent } from "react";
import { Clock, Heart, Library, ListMusic, Music2, Plus } from "lucide-react";
import { cn, translate } from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";
import type { useLikes } from "@/hooks/useLikes";
import type { useHistory } from "@/hooks/useHistory";
import type { usePlaylist } from "@/hooks/usePlaylist";

export interface LibrarySidebarProps {
  uiLanguage?: string;
  isAuthenticated: boolean;
  likes: ReturnType<typeof useLikes>;
  playlists: ReturnType<typeof usePlaylist>;
  history: ReturnType<typeof useHistory>;
  localAudioCount: number;
  onOpenLibrary: (section: "likes" | "playlists" | "history" | "local") => void;
  onOpenAuth: () => void;
}

/**
 * Compact sticky Liquid Glass sidebar rendered on desktop (`lg:`).
 */
export function LibrarySidebar({
  uiLanguage = "en",
  isAuthenticated,
  likes,
  playlists,
  history,
  localAudioCount,
  onOpenLibrary,
  onOpenAuth,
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
      <div className="sticky top-20 flex max-h-[calc(100vh-10.5rem)] flex-col">
        <GlassCard
          variant="subtle"
          padded={false}
          className="flex min-h-0 flex-1 flex-col rounded-2xl p-3"
        >
          <div className="mb-2.5 flex items-center justify-between gap-2 px-1.5">
            <button
              type="button"
              onClick={() => onOpenLibrary("playlists")}
              className="inline-flex items-center gap-2 text-[13px] font-semibold text-glass-primary transition hover:text-white"
            >
              <Library className="h-4 w-4 text-accent" />
              <span>{translate(uiLanguage, "nav_library")}</span>
            </button>
            <GlassButton
              size="icon-sm"
              variant="subtle"
              aria-label={translate(uiLanguage, "library_new_playlist")}
              title={translate(uiLanguage, "library_new_playlist")}
              onClick={() => setCreating((prev) => !prev)}
            >
              <Plus className="h-3.5 w-3.5" />
            </GlassButton>
          </div>

          {creating && (
            <form
              onSubmit={(e) => void handleCreate(e)}
              className="mb-2.5 flex items-center gap-1.5 px-1"
            >
              <input
                type="text"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={`${translate(uiLanguage, "library_new_playlist")}...`}
                className="h-8 min-w-0 flex-1 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 text-xs text-glass-primary placeholder:text-glass-muted focus:border-white/30 focus:outline-none"
              />
              <GlassButton type="submit" size="xs" variant="accent">
                {translate(uiLanguage, "library_save")}
              </GlassButton>
            </form>
          )}

          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => onOpenLibrary("local")}
              className="flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left transition hover:bg-white/10"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/8 text-accent">
                <Music2 className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-glass-primary">
                  {translate(uiLanguage, "nav_music")}
                </p>
                <p className="truncate text-[11px] tabular-nums text-glass-muted">
                  {localAudioCount} {localAudioCount === 1 ? "song" : "songs"}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenLibrary("likes")}
              className="flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left transition hover:bg-white/10"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400/75 via-teal-500/70 to-sky-500/70 text-white">
                <Heart className="h-4 w-4 fill-current" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-glass-primary">
                  {translate(uiLanguage, "library_liked_songs")}
                </p>
                <p className="truncate text-[11px] tabular-nums text-glass-muted">
                  {isAuthenticated
                    ? `${likes.likedSongs.length} saved`
                    : translate(uiLanguage, "profile_sign_in")}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenLibrary("history")}
              className="flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left transition hover:bg-white/10"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/8 text-glass-primary">
                <Clock className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-glass-primary">
                  {translate(uiLanguage, "library_history")}
                </p>
                <p className="truncate text-[11px] tabular-nums text-glass-muted">
                  {isAuthenticated
                    ? `${history.history.length} plays`
                    : translate(uiLanguage, "library_recently_played")}
                </p>
              </div>
            </button>
          </div>

          <div className="my-2.5 h-px bg-white/10" />

          <div className="no-scrollbar min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-0.5">
            {playlists.playlists.length === 0 ? (
              <p className="px-2 py-3 text-center text-[11px] text-glass-muted">
                {translate(uiLanguage, "empty_no_playlists")}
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
                    "flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left transition hover:bg-white/10",
                    playlists.activePlaylist?.id === pl.id && "bg-white/10",
                  )}
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-white/5 text-glass-secondary">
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
                    <p className="truncate text-[12px] font-medium text-glass-primary">
                      {pl.name}
                    </p>
                    <p className="truncate text-[11px] tabular-nums text-glass-muted">
                      {pl.trackCount} {pl.trackCount === 1 ? "song" : "songs"}
                    </p>
                  </div>
                </button>
              ))
            )}
            {!isAuthenticated && (
              <div className="mt-2 space-y-2 rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                <p className="text-[11px] leading-relaxed text-glass-muted">
                  Sign in to keep your playlists with you everywhere.
                </p>
                <GlassButton size="xs" variant="accent" onClick={onOpenAuth}>
                  {translate(uiLanguage, "profile_sign_in")}
                </GlassButton>
              </div>
            )}
          </div>
        </GlassCard>
      </div>
    </aside>
  );
}
