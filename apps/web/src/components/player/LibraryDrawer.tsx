"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  Clock,
  Heart,
  ListMusic,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { cn, formatDuration, type LibraryTrack } from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import type { useLikes } from "@/hooks/useLikes";
import type { useHistory } from "@/hooks/useHistory";
import type { usePlaylist } from "@/hooks/usePlaylist";

export interface LibraryDrawerProps {
  open: boolean;
  onClose: () => void;
  isAuthenticated: boolean;
  onOpenAuth: () => void;
  likes: ReturnType<typeof useLikes>;
  playlists: ReturnType<typeof usePlaylist>;
  history: ReturnType<typeof useHistory>;
}

type Section = "likes" | "playlists" | "history";

function LibraryTrackRow({
  track,
  trailing,
}: {
  track: LibraryTrack;
  trailing?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/5 px-3 py-2">
      {track.imageUrl ? (
        <img
          src={track.imageUrl}
          alt={track.title}
          className="h-10 w-10 rounded-lg object-cover"
        />
      ) : (
        <div className="h-10 w-10 rounded-lg bg-white/10" />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-glass-primary">
          {track.title}
        </p>
        <p className="truncate text-xs text-glass-secondary">
          {track.artistName}
        </p>
      </div>
      <span className="text-[11px] tabular-nums text-glass-muted">
        {formatDuration(track.durationSec)}
      </span>
      {trailing}
    </div>
  );
}

export function LibraryDrawer({
  open,
  onClose,
  isAuthenticated,
  onOpenAuth,
  likes,
  playlists,
  history,
}: LibraryDrawerProps) {
  const [section, setSection] = useState<Section>("likes");
  const [newPlaylistName, setNewPlaylistName] = useState("");

  if (!open) return null;

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!newPlaylistName.trim()) return;
    await playlists.createPlaylist({ name: newPlaylistName.trim(), isPublic: false });
    setNewPlaylistName("");
  };

  const moveTrack = (index: number, delta: -1 | 1) => {
    const active = playlists.activePlaylist;
    if (!active) return;
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= active.tracks.length) return;
    const ids = active.tracks.map((entry) => entry.track.id);
    const [moved] = ids.splice(index, 1);
    if (!moved) return;
    ids.splice(nextIdx, 0, moved);
    void playlists.reorderTracks(active.id, ids);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
      <div className="h-full w-full max-w-md p-3 sm:p-4">
        <GlassCard variant="elevated" className="flex h-full flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-glass-primary">
              Your Library
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close library"
              className="rounded-full p-1.5 text-glass-muted transition hover:bg-white/10 hover:text-glass-primary"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {!isAuthenticated ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm text-glass-secondary">
                Sign in to access your Liked Songs, Playlists, and Listening History.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="rounded-full bg-white px-5 py-2 text-xs font-semibold text-canvas"
              >
                Sign in
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-1 rounded-full border border-white/10 bg-white/5 p-1">
                {([
                  { key: "likes", label: "Liked", icon: Heart },
                  { key: "playlists", label: "Playlists", icon: ListMusic },
                  { key: "history", label: "History", icon: Clock },
                ] as const).map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setSection(key);
                      if (key !== "playlists") playlists.setActivePlaylist(null);
                    }}
                    className={cn(
                      "inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium transition",
                      section === key
                        ? "bg-white/15 text-glass-primary"
                        : "text-glass-secondary hover:text-glass-primary",
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
                {section === "likes" && (
                  <>
                    {likes.likedSongs.length === 0 ? (
                      <p className="py-12 text-center text-xs text-glass-muted">
                        Tap the heart on any stream track to save it here.
                      </p>
                    ) : (
                      likes.likedSongs.map((entry) => (
                        <LibraryTrackRow
                          key={entry.track.id}
                          track={entry.track}
                        />
                      ))
                    )}
                  </>
                )}

                {section === "playlists" && !playlists.activePlaylist && (
                  <div className="space-y-3">
                    <form
                      onSubmit={(e) => void handleCreate(e)}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={newPlaylistName}
                        onChange={(e) => setNewPlaylistName(e.target.value)}
                        placeholder="New playlist name..."
                        className="flex-1 rounded-full border border-white/12 bg-white/5 px-3.5 py-2 text-xs text-glass-primary placeholder:text-glass-muted focus:border-white/25 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-canvas"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </form>

                    {playlists.playlists.length === 0 ? (
                      <p className="py-8 text-center text-xs text-glass-muted">
                        No playlists yet. Create your first one above.
                      </p>
                    ) : (
                      playlists.playlists.map((pl) => (
                        <div
                          key={pl.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-3"
                        >
                          <button
                            type="button"
                            onClick={() => void playlists.fetchPlaylistDetail(pl.id)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <p className="truncate text-sm font-medium text-glass-primary">
                              {pl.name}
                            </p>
                            <p className="text-xs text-glass-muted">
                              {pl.trackCount} tracks
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => void playlists.deletePlaylist(pl.id)}
                            aria-label={`Delete ${pl.name}`}
                            className="rounded-full p-1.5 text-glass-muted hover:bg-red-500/15 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {section === "playlists" && playlists.activePlaylist && (
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => playlists.setActivePlaylist(null)}
                      className="inline-flex items-center gap-1 text-xs text-glass-secondary hover:text-glass-primary"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      All playlists
                    </button>
                    <h3 className="text-sm font-semibold text-glass-primary">
                      {playlists.activePlaylist.name}
                    </h3>
                    {playlists.activePlaylist.tracks.length === 0 ? (
                      <p className="py-8 text-center text-xs text-glass-muted">
                        Add tracks from Stream using the + button.
                      </p>
                    ) : (
                      playlists.activePlaylist.tracks.map((entry, idx) => (
                        <LibraryTrackRow
                          key={entry.track.id}
                          track={entry.track}
                          trailing={
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => moveTrack(idx, -1)}
                                disabled={idx === 0}
                                aria-label="Move up"
                                className="rounded p-1 text-glass-muted hover:text-glass-primary disabled:opacity-30"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveTrack(idx, 1)}
                                disabled={idx === playlists.activePlaylist!.tracks.length - 1}
                                aria-label="Move down"
                                className="rounded p-1 text-glass-muted hover:text-glass-primary disabled:opacity-30"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void playlists.removeTrackFromPlaylist(
                                    playlists.activePlaylist!.id,
                                    entry.track.id,
                                  )
                                }
                                aria-label={`Remove ${entry.track.title}`}
                                className="rounded p-1 text-glass-muted hover:text-red-300"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          }
                        />
                      ))
                    )}
                  </div>
                )}

                {section === "history" && (
                  <>
                    {history.history.length === 0 ? (
                      <p className="py-12 text-center text-xs text-glass-muted">
                        Stream any song for 10+ seconds to record listening history.
                      </p>
                    ) : (
                      history.history.map((entry) => (
                        <LibraryTrackRow
                          key={entry.id}
                          track={entry.track}
                        />
                      ))
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
