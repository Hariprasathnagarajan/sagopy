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
  Music2,
  Pencil,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import {
  cn,
  formatDuration,
  formatRelativeTime,
  translate,
  type LibraryTrack,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";
import type { useLikes } from "@/hooks/useLikes";
import type { useHistory } from "@/hooks/useHistory";
import type { usePlaylist } from "@/hooks/usePlaylist";
import type { useLocalMedia } from "@/hooks/useLocalMedia";
import { LocalMusicView } from "./LocalMusicView";

export type WebLibraryTab = "playlists" | "likes" | "history" | "local";

export interface LibraryViewProps {
  uiLanguage?: string;
  initialSection?: WebLibraryTab;
  isAuthenticated: boolean;
  likes: ReturnType<typeof useLikes>;
  playlists: ReturnType<typeof usePlaylist>;
  history: ReturnType<typeof useHistory>;
  localMedia: ReturnType<typeof useLocalMedia>;
  loadingTrackId?: string | null;
  onPlayTrack: (track: LibraryTrack, siblings?: LibraryTrack[]) => void;
  onPlayAll: (tracks: LibraryTrack[]) => void;
  onOpenAuth: () => void;
}

function CompactLibraryRow({
  track,
  loading = false,
  meta,
  onPlay,
  trailing,
}: {
  track: LibraryTrack;
  loading?: boolean;
  meta?: string;
  onPlay: () => void;
  trailing?: React.ReactNode;
}) {
  return (
    <div className="group flex min-h-[50px] items-center gap-3 rounded-xl border border-transparent px-2.5 py-1.5 transition hover:border-white/10 hover:bg-white/[0.06]">
      <button
        type="button"
        onClick={onPlay}
        disabled={loading}
        className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:opacity-75"
      >
        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-white/8">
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
          <span
            className={cn(
              "absolute inset-0 flex items-center justify-center bg-black/45 transition-opacity",
              loading ? "opacity-100" : "opacity-0 group-hover:opacity-100",
            )}
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
            ) : (
              <Play className="h-3.5 w-3.5 translate-x-[1px] fill-white text-white" />
            )}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium leading-tight text-glass-primary">
            {track.title}
          </p>
          <p className="mt-0.5 truncate text-[12px] text-glass-secondary">
            {track.artistName}
            {meta ? ` · ${meta}` : ""}
          </p>
        </div>
      </button>
      <span className="shrink-0 text-[11px] tabular-nums text-glass-muted">
        {formatDuration(track.durationSec)}
      </span>
      {trailing}
    </div>
  );
}

export function LibraryView({
  uiLanguage = "en",
  initialSection = "playlists",
  isAuthenticated,
  likes,
  playlists,
  history,
  localMedia,
  loadingTrackId,
  onPlayTrack,
  onPlayAll,
  onOpenAuth,
}: LibraryViewProps) {
  const [section, setSection] = useState<WebLibraryTab>(initialSection);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editingPlaylistId, setEditingPlaylistId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = newPlaylistName.trim();
    if (!trimmed) return;
    await playlists.createPlaylist({ name: trimmed, isPublic: false });
    setNewPlaylistName("");
    setShowCreate(false);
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-0.5">
        <h1 className="text-[20px] font-semibold tracking-tight text-white sm:text-[22px]">
          {translate(uiLanguage, "nav_library")}
        </h1>

        {section === "playlists" && !playlists.activePlaylist && (
          <GlassButton
            size="xs"
            variant="accent"
            onClick={() => setShowCreate((prev) => !prev)}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{translate(uiLanguage, "library_new_playlist")}</span>
          </GlassButton>
        )}
      </div>

      {/* Compact Liquid Glass Segmented Switcher */}
      <div className="no-scrollbar flex w-full max-w-md items-center gap-1 overflow-x-auto rounded-full border border-white/10 bg-white/[0.05] p-1 backdrop-blur-xl">
        {([
          { key: "playlists", label: translate(uiLanguage, "library_playlists"), icon: ListMusic },
          { key: "likes", label: translate(uiLanguage, "library_liked_songs"), icon: Heart },
          { key: "history", label: translate(uiLanguage, "library_history"), icon: Clock },
          { key: "local", label: translate(uiLanguage, "nav_music"), icon: Music2 },
        ] as const).map(({ key, label, icon: Icon }) => {
          const active = section === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setSection(key);
                setConfirmDeleteId(null);
                setEditingPlaylistId(null);
                if (key !== "playlists") playlists.setActivePlaylist(null);
              }}
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-medium transition",
                active
                  ? "bg-white/15 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                  : "text-glass-secondary hover:text-white",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {section === "local" && <LocalMusicView localMedia={localMedia} />}

      {section === "playlists" && !playlists.activePlaylist && (
        <div className="space-y-4">
          {showCreate && (
            <GlassCard variant="subtle" className="rounded-2xl p-3.5">
              <form
                onSubmit={(e) => void handleCreate(e)}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  autoFocus
                  value={newPlaylistName}
                  onChange={(e) => setNewPlaylistName(e.target.value)}
                  placeholder={`${translate(uiLanguage, "library_new_playlist")}...`}
                  className="h-10 min-w-0 flex-1 rounded-xl border border-white/12 bg-white/[0.06] px-3.5 text-[13px] text-white placeholder:text-glass-muted focus:border-white/30 focus:outline-none"
                />
                <GlassButton type="submit" size="sm" variant="accent">
                  {translate(uiLanguage, "library_save")}
                </GlassButton>
                <GlassButton
                  type="button"
                  size="sm"
                  variant="subtle"
                  onClick={() => setShowCreate(false)}
                >
                  {translate(uiLanguage, "library_cancel")}
                </GlassButton>
              </form>
            </GlassCard>
          )}

          {playlists.playlists.length === 0 ? (
            <GlassCard
              variant="subtle"
              className="flex flex-col items-center justify-center gap-2 rounded-2xl py-10 text-center"
            >
              <ListMusic className="h-6 w-6 text-glass-muted" />
              <p className="text-[13px] font-medium text-glass-primary">
                {translate(uiLanguage, "empty_no_playlists")}
              </p>
              <p className="text-[12px] text-glass-muted">
                Tap + New playlist to keep your favourite songs together.
              </p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {playlists.playlists.map((pl) => {
                const confirming = confirmDeleteId === pl.id;
                return (
                  <GlassCard
                    key={pl.id}
                    variant="interactive"
                    padded={false}
                    className="group relative flex flex-col overflow-hidden rounded-2xl p-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => void playlists.fetchPlaylistDetail(pl.id)}
                      className="text-left"
                    >
                      <div className="relative mb-2 aspect-square w-full overflow-hidden rounded-xl border border-white/10 bg-white/[0.06]">
                        {pl.coverUrl ? (
                          <img
                            src={pl.coverUrl}
                            alt={pl.name}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <ListMusic className="h-7 w-7 text-glass-muted" />
                          </div>
                        )}
                      </div>
                      <p className="truncate text-[13px] font-medium text-glass-primary">
                        {pl.name}
                      </p>
                      <p className="text-[12px] tabular-nums text-glass-muted">
                        {pl.trackCount} {pl.trackCount === 1 ? "song" : "songs"}
                      </p>
                    </button>

                    <div className="mt-2 flex items-center justify-end gap-1">
                      {confirming ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              void playlists.deletePlaylist(pl.id);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-full bg-red-500/25 px-2 py-0.5 text-[11px] font-medium text-red-200 hover:bg-red-500/35"
                          >
                            {translate(uiLanguage, "library_delete")}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-glass-secondary hover:text-white"
                          >
                            {translate(uiLanguage, "library_cancel")}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(pl.id)}
                          aria-label={`Delete ${pl.name}`}
                          className="rounded-full p-1 text-glass-muted opacity-70 transition hover:bg-red-500/15 hover:text-red-300 hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          )}
        </div>
      )}

      {section === "playlists" && playlists.activePlaylist && (() => {
        const active = playlists.activePlaylist;
        const activeTracks = active.tracks.map((entry) => entry.track);
        const isEditing = editingPlaylistId === active.id;

        return (
          <GlassCard variant="subtle" className="space-y-3 rounded-2xl p-4">
            <button
              type="button"
              onClick={() => {
                setEditingPlaylistId(null);
                playlists.setActivePlaylist(null);
              }}
              className="inline-flex items-center gap-1 text-[12px] text-glass-secondary hover:text-white"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              {translate(uiLanguage, "library_playlists")}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2">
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
                    className="h-9 min-w-0 flex-1 rounded-xl border border-white/20 bg-white/[0.08] px-3 text-[13px] text-white focus:outline-none"
                  />
                  <GlassButton
                    type="submit"
                    size="icon-sm"
                    variant="accent"
                    aria-label={translate(uiLanguage, "library_save")}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </GlassButton>
                </form>
              ) : (
                <div className="flex min-w-0 items-center gap-2">
                  <h2 className="truncate text-[16px] font-semibold text-white">
                    {active.name}
                  </h2>
                  <button
                    type="button"
                    aria-label={translate(uiLanguage, "devices_rename")}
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

              {activeTracks.length > 0 && !isEditing && (
                <GlassButton
                  size="xs"
                  variant="accent"
                  onClick={() => onPlayAll(activeTracks)}
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>{translate(uiLanguage, "player_play")}</span>
                </GlassButton>
              )}
            </div>

            {active.tracks.length === 0 ? (
              <p className="py-8 text-center text-[12px] text-glass-muted">
                Tap + on any song to add it here.
              </p>
            ) : (
              <div className="space-y-0.5">
                {active.tracks.map((entry, idx) => (
                  <CompactLibraryRow
                    key={entry.track.id}
                    track={entry.track}
                    loading={loadingTrackId === entry.track.jiosaavnId}
                    onPlay={() => onPlayTrack(entry.track, activeTracks)}
                    trailing={
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => moveTrack(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move up"
                          className="rounded p-1 text-glass-muted hover:text-white disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveTrack(idx, 1)}
                          disabled={idx === active.tracks.length - 1}
                          aria-label="Move down"
                          className="rounded p-1 text-glass-muted hover:text-white disabled:opacity-30"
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
                          aria-label={translate(uiLanguage, "devices_remove")}
                          className="rounded p-1 text-glass-muted hover:text-red-300"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    }
                  />
                ))}
              </div>
            )}
          </GlassCard>
        );
      })()}

      {section === "likes" &&
        (!isAuthenticated ? (
          <GlassCard
            variant="subtle"
            className="flex flex-col items-center gap-3 rounded-2xl py-10 text-center"
          >
            <Heart className="h-6 w-6 text-accent" />
            <p className="text-[13px] text-glass-secondary">
              Sign in to see your liked songs everywhere you listen.
            </p>
            <GlassButton size="sm" variant="accent" onClick={onOpenAuth}>
              {translate(uiLanguage, "profile_sign_in")}
            </GlassButton>
          </GlassCard>
        ) : (
          <GlassCard variant="subtle" className="space-y-2 rounded-2xl p-3">
            {likedTracks.length > 0 && (
              <div className="flex items-center justify-between px-2 pb-1">
                <span className="text-[12px] tabular-nums text-glass-muted">
                  {likedTracks.length} {likedTracks.length === 1 ? "song" : "songs"}
                </span>
                <GlassButton
                  size="xs"
                  variant="accent"
                  onClick={() => onPlayAll(likedTracks)}
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>{translate(uiLanguage, "player_play")}</span>
                </GlassButton>
              </div>
            )}
            {likedTracks.length === 0 ? (
              <p className="py-10 text-center text-[12px] text-glass-muted">
                Tap the heart on any song to save it here.
              </p>
            ) : (
              likedTracks.map((track) => (
                <CompactLibraryRow
                  key={track.id}
                  track={track}
                  loading={loadingTrackId === track.jiosaavnId}
                  onPlay={() => onPlayTrack(track, likedTracks)}
                />
              ))
            )}
          </GlassCard>
        ))}

      {section === "history" &&
        (!isAuthenticated ? (
          <GlassCard
            variant="subtle"
            className="flex flex-col items-center gap-3 rounded-2xl py-10 text-center"
          >
            <Clock className="h-6 w-6 text-glass-muted" />
            <p className="text-[13px] text-glass-secondary">
              Sign in to keep track of songs you recently played.
            </p>
            <GlassButton size="sm" variant="accent" onClick={onOpenAuth}>
              {translate(uiLanguage, "profile_sign_in")}
            </GlassButton>
          </GlassCard>
        ) : (
          <GlassCard variant="subtle" className="space-y-0.5 rounded-2xl p-3">
            {historyTracks.length === 0 ? (
              <p className="py-10 text-center text-[12px] text-glass-muted">
                Songs you listen to will appear here.
              </p>
            ) : (
              history.history.map((entry) => (
                <CompactLibraryRow
                  key={entry.id}
                  track={entry.track}
                  meta={formatRelativeTime(entry.playedAt)}
                  loading={loadingTrackId === entry.track.jiosaavnId}
                  onPlay={() => onPlayTrack(entry.track, historyTracks)}
                />
              ))
            )}
          </GlassCard>
        ))}
    </div>
  );
}
