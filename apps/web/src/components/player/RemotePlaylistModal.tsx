"use client";

import { useEffect, useMemo, useState } from "react";
import { Disc3, Loader2, Play, X } from "lucide-react";
import {
  trackToMediaItem,
  type MediaItem,
  type PlaylistSummary,
  type RemotePlaylistDetail,
  type TrendingPlaylist,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";
import { fetchRemotePlaylist } from "@/lib/stream-resolver";
import { usePlayer } from "@/hooks/usePlayer";
import { MediaRow } from "./MediaRow";

export interface RemotePlaylistModalProps {
  playlist: TrendingPlaylist | null;
  onClose: () => void;
  isLiked: (item: MediaItem) => boolean;
  onToggleLike: (item: MediaItem) => void;
  playlists: PlaylistSummary[];
  onAddToPlaylist: (playlistId: string, item: MediaItem) => void;
  onCreatePlaylist: () => void;
}

export function RemotePlaylistModal({
  playlist,
  onClose,
  isLiked,
  onToggleLike,
  playlists,
  onAddToPlaylist,
  onCreatePlaylist,
}: RemotePlaylistModalProps) {
  const player = usePlayer();
  const [detail, setDetail] = useState<RemotePlaylistDetail | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!playlist) {
      setDetail(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    void fetchRemotePlaylist(playlist.id, playlist.provider ?? "jiosaavn")
      .then((res) => {
        if (!cancelled) setDetail(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load playlist tracks.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [playlist]);

  const mediaItems = useMemo<MediaItem[]>(() => {
    if (!detail) return [];
    return detail.tracks.map((track) =>
      trackToMediaItem(track, player.audioQuality),
    );
  }, [detail, player.audioQuality]);

  if (!playlist) return null;

  const handlePlayItem = (item: MediaItem) => {
    if (player.currentItem?.id === item.id) {
      void player.togglePlayPause();
      return;
    }
    void player.playMedia(item, mediaItems);
  };

  const handlePlayAll = () => {
    const first = mediaItems[0];
    if (first) {
      void player.playMedia(first, mediaItems);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <GlassCard
          variant="elevated"
          padded={false}
          className="flex max-h-[88vh] flex-col overflow-hidden rounded-3xl p-5 sm:p-6"
        >
          <div className="mb-4 flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-white/8 shadow-glass">
                {detail?.imageUrl || playlist.imageUrl ? (
                  <img
                    src={detail?.imageUrl || playlist.imageUrl || ""}
                    alt={detail?.title || playlist.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Disc3 className="h-8 w-8 text-glass-muted" />
                  </div>
                )}
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                  Featured Playlist ·{" "}
                  {(detail?.provider ?? playlist.provider) === "ytmusic"
                    ? "YT Music"
                    : "JioSaavn"}
                </p>
                <h2 className="truncate text-lg font-bold text-white sm:text-xl">
                  {detail?.title || playlist.title}
                </h2>
                <p className="truncate text-xs text-glass-secondary">
                  {detail?.subtitle || playlist.subtitle || "Curated tracks"}
                  {detail ? ` · ${detail.trackCount} tracks` : ""}
                </p>
              </div>
            </div>

            <GlassButton
              size="icon-sm"
              variant="subtle"
              onClick={onClose}
              aria-label="Close playlist modal"
            >
              <X className="h-4 w-4" />
            </GlassButton>
          </div>

          {mediaItems.length > 0 && !isLoading && (
            <div className="mb-3 flex items-center gap-2">
              <GlassButton size="sm" variant="accent" onClick={handlePlayAll}>
                <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />
                <span>Play All</span>
              </GlassButton>
            </div>
          )}

          <div className="no-scrollbar flex-1 space-y-0.5 overflow-y-auto pr-0.5">
            {isLoading && (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-glass-secondary">
                <Loader2 className="h-4 w-4 animate-spin text-accent" />
                Loading playlist tracks...
              </div>
            )}

            {!isLoading && error && (
              <p className="py-10 text-center text-sm text-red-300">{error}</p>
            )}

            {!isLoading && !error && mediaItems.length === 0 && (
              <p className="py-10 text-center text-sm text-glass-muted">
                No playable tracks found in this playlist.
              </p>
            )}

            {!isLoading &&
              !error &&
              mediaItems.map((item, idx) => (
                <MediaRow
                  key={item.id}
                  index={idx}
                  item={item}
                  isActive={player.currentItem?.id === item.id}
                  isPlaying={player.isPlaying}
                  isLiked={isLiked(item)}
                  playlists={playlists}
                  onPlay={handlePlayItem}
                  onAddToQueue={player.addToQueue}
                  onToggleLike={onToggleLike}
                  onAddToPlaylist={onAddToPlaylist}
                  onCreatePlaylist={onCreatePlaylist}
                />
              ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
