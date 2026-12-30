"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  Clock,
  Disc3,
  Heart,
  ListMusic,
  Loader2,
  Pencil,
  Play,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  cn,
  formatDuration,
  formatRelativeTime,
  type LibraryTrack,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";
import type { useLikes } from "@/hooks/useLikes";
import type { useHistory } from "@/hooks/useHistory";
import type { usePlaylist } from "@/hooks/usePlaylist";

export type LibrarySection = "likes" | "playlists" | "history" | "local";

export interface LibraryDrawerProps {
  open: boolean;
  initialSection?: LibrarySection;
  onClose: () => void;
  isAuthenticated: boolean;
  onOpenAuth: () => void;
  likes: ReturnType<typeof useLikes>;
  playlists: ReturnType<typeof usePlaylist>;
  history: ReturnType<typeof useHistory>;
  loadingTrackId?: string | null;
  onPlayTrack?: (track: LibraryTrack, siblings?: LibraryTrack[]) => void;
  onPlayAll?: (tracks: LibraryTrack[]) => void;
}

function LibraryTrackRow({
  track,
  loading = false,
  onPlay,
  trailing,
}: {
  track: LibraryTrack;
  loading?: boolean;
  onPlay?: () => void;
  trailing?: React.ReactNode;
}) {
  return (
    <div className="group flex items-center gap-3 rounded-2xl border border-white/8 bg-white/5 px-3 py-2 transition hover:border-white/15 hover:bg-white/10">
      <button
        type="button"
        onClick={onPlay}
        disabled={!onPlay || loading}
        className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:opacity-75"
      >
        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-white/10">
          {track.imageUrl ? (
            <img
              src={track.imageUrl}
              alt={track.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Disc3 className="h-4 w-4 text-glass-muted" />
            </div>
          )}
          {onPlay && (
            <span
              className={cn(
                "absolute inset-0 flex items-center justify-center bg-black/50 transition-opacity",
                loading ? "opacity-100" : "opacity-0 group-hover:opacity-100",
              )}
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
              ) : (
                <Play className="h-3.5 w-3.5 translate-x-[1px] fill-white text-white" />
              )}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-glass-primary">
            {track.title}
          </p>
          <p className="truncate text-xs text-glass-secondary">
            {track.artistName}
          </p>
        </div>
      </button>
      <span className="text-[11px] tabular-nums text-glass-muted">
        {formatDuration(track.durationSec)}
      </span>
      {trailing}
    </div>
  );
}

export function LibraryDrawer({
  open,
  initialSection = "likes",
  onClose,
  isAuthenticated,
  onOpenAuth,
  likes,
  playlists,
  history,
  loadingTrackId,
  onPlayTrack,
  onPlayAll,
}: LibraryDrawerProps) {
  const [section, setSection] = useState<LibrarySection>(initialSection);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [editingPlaylistId, setEditingPlaylistId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  useEffect(() => {
    if (open) {
      setSection(initialSection);
      setEditingPlaylistId(null);
    }
  }, [initialSection, open]);

  if (!open) return null;

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!newPlaylistName.trim()) return;
    await playlists.createPlaylist({ name: newPlaylistName.trim(), isPublic: false });
    setNewPlaylistName("");
  };

  const handleSaveRename = async (event: FormEvent, playlistId: string) => {
    event.preventDefault();
    const trimmed = editingName.trim();
    if (!trimmed) return;
    await playlists.updatePlaylist(playlistId, { name: trimmed });
    setEditingPlaylistId(null);
    setEditingName("");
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

  const likedTracks = likes.likedSongs.map((entry) => entry.track);
  const historyTracks = history.history.map((entry) => entry.track);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="h-full w-full max-w-md p-3 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <GlassCard variant="elevated" className="flex h-full flex-col gap-4 rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-glass-primary">
              Your Library
            </h2>
            <GlassButton
              size="icon-sm"
              variant="subtle"
              onClick={onClose}
              aria-label="Close library"
            >
              <X className="h-4 w-4" />
            </GlassButton>
          </div>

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
                  setEditingPlaylistId(null);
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

          <div className="no-scrollbar flex-1 space-y-2.5 overflow-y-auto pr-0.5">
            {section === "likes" &&
              (!isAuthenticated ? (
                <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
                  <p className="max-w-xs text-sm text-glass-secondary">
                    Sign in to sync your Liked Songs across devices.
                  </p>
                  <GlassButton
                    size="sm"
                    variant="accent"
                    onClick={() => {
                      onClose();
                      onOpenAuth();
                    }}
                  >
                    Sign in
                  </GlassButton>
                </div>
              ) : (
                <>
                  {likedTracks.length > 0 && onPlayAll && (
                    <div className="flex items-center justify-between px-1 pb-1">
                      <span className="text-xs text-glass-muted">
                        {likedTracks.length} saved tracks
                      </span>
                      <GlassButton
                        size="xs"
                        variant="accent"
                        onClick={() => onPlayAll(likedTracks)}
                      >
                        <Play className="h-3 w-3 fill-current" />
                        <span>Play All</span>
                      </GlassButton>
                    </div>
                  )}
                  {likedTracks.length === 0 ? (
                    <p className="py-12 text-center text-xs text-glass-muted">
                      Tap the heart on any stream track to save it here.
                    </p>
                  ) : (
                    likedTracks.map((track) => (
                      <LibraryTrackRow
                        key={track.id}
                        track={track}
                        loading={loadingTrackId === track.jiosaavnId}
                        onPlay={
                          onPlayTrack
                            ? () => onPlayTrack(track, likedTracks)
                            : undefined
                        }
                      />
                    ))
                  )}
                </>
              ))}

            {section === "playlists" && !playlists.activePlaylist && (
                  <div className="space-y-3">
                    <form
                      onSubmit={(e) => void handleCreate(e)}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={newPlaylistName}
                        onChange={(e) => setNewPlaylistName(e.target.value)}
                        placeholder="New playlist name..."
                        className="min-w-0 flex-1 rounded-full border border-white/12 bg-white/5 px-3.5 py-2 text-xs text-glass-primary placeholder:text-glass-muted focus:border-white/25 focus:outline-none"
                      />
                      <GlassButton type="submit" size="sm" variant="accent">
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add</span>
                      </GlassButton>
                    </form>

                    {playlists.playlists.length === 0 ? (
                      <p className="py-8 text-center text-xs text-glass-muted">
                        No playlists yet. Create your first one above.
                      </p>
                    ) : (
                      playlists.playlists.map((pl) => (
                        <div
                          key={pl.id}
                          className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-3"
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
                          <GlassButton
                            size="icon-sm"
                            variant="danger"
                            onClick={() => void playlists.deletePlaylist(pl.id)}
                            aria-label={`Delete ${pl.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </GlassButton>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {section === "playlists" && playlists.activePlaylist && (() => {
                  const active = playlists.activePlaylist;
                  const activeTracks = active.tracks.map((entry) => entry.track);
                  const isEditing = editingPlaylistId === active.id;

                  return (
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPlaylistId(null);
                          playlists.setActivePlaylist(null);
                        }}
                        className="inline-flex items-center gap-1 text-xs text-glass-secondary hover:text-glass-primary"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        All playlists
                      </button>

                      <div className="flex items-center justify-between gap-2">
                        {isEditing ? (
                          <form
                            onSubmit={(e) => void handleSaveRename(e, active.id)}
                            className="flex flex-1 items-center gap-2"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              className="min-w-0 flex-1 rounded-full border border-white/20 bg-white/8 px-3 py-1.5 text-xs text-white focus:border-white/35 focus:outline-none"
                            />
                            <GlassButton
                              type="submit"
                              size="icon-sm"
                              variant="accent"
                              aria-label="Save playlist name"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </GlassButton>
                          </form>
                        ) : (
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <h3 className="truncate text-sm font-semibold text-glass-primary">
                              {active.name}
                            </h3>
                            <button
                              type="button"
                              aria-label="Rename playlist"
                              onClick={() => {
                                setEditingPlaylistId(active.id);
                                setEditingName(active.name);
                              }}
                              className="rounded-full p-1 text-glass-muted hover:bg-white/10 hover:text-white"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}

                        {activeTracks.length > 0 && onPlayAll && !isEditing && (
                          <GlassButton
                            size="xs"
                            variant="accent"
                            onClick={() => onPlayAll(activeTracks)}
                          >
                            <Play className="h-3 w-3 fill-current" />
                            <span>Play All</span>
                          </GlassButton>
                        )}
                      </div>

                      {active.tracks.length === 0 ? (
                        <p className="py-8 text-center text-xs text-glass-muted">
                          Add tracks from Stream using the + button.
                        </p>
                      ) : (
                        active.tracks.map((entry, idx) => (
                          <LibraryTrackRow
                            key={entry.track.id}
                            track={entry.track}
                            loading={loadingTrackId === entry.track.jiosaavnId}
                            onPlay={
                              onPlayTrack
                                ? () => onPlayTrack(entry.track, activeTracks)
                                : undefined
                            }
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
                                  disabled={idx === active.tracks.length - 1}
                                  aria-label="Move down"
                                  className="rounded p-1 text-glass-muted hover:text-glass-primary disabled:opacity-30"
                                >
                                  <ArrowDown className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void playlists.removeTrackFromPlaylist(
                                      active.id,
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
                  );
                })()}

                {section === "history" &&
                  (!isAuthenticated ? (
                    <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
                      <p className="max-w-xs text-sm text-glass-secondary">
                        Sign in to see songs you recently played.
                      </p>
                      <GlassButton
                        size="sm"
                        variant="accent"
                        onClick={() => {
                          onClose();
                          onOpenAuth();
                        }}
                      >
                        Sign in
                      </GlassButton>
                    </div>
                  ) : (
                    <>
                      {historyTracks.length === 0 ? (
                        <p className="py-12 text-center text-xs text-glass-muted">
                          Songs you listen to will appear here.
                        </p>
                      ) : (
                        history.history.map((entry) => (
                          <div key={entry.id} className="space-y-0.5">
                            <LibraryTrackRow
                              track={entry.track}
                              loading={loadingTrackId === entry.track.jiosaavnId}
                              onPlay={
                                onPlayTrack
                                  ? () => onPlayTrack(entry.track, historyTracks)
                                  : undefined
                              }
                            />
                            <p className="px-3 text-right text-[10px] text-glass-muted">
                              {formatRelativeTime(entry.playedAt)}
                            </p>
                          </div>
                        ))
                      )}
                    </>
                  ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
