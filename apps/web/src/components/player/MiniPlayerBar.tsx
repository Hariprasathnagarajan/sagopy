"use client";

import { useState } from "react";
import {
  Disc3,
  Heart,
  Loader2,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  cn,
  formatDuration,
  type MediaItem,
  type PlaylistSummary,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { customSlots } from "@/components/custom";
import { usePlayer } from "@/hooks/usePlayer";

export interface MiniPlayerBarProps {
  isLiked?: (item: MediaItem) => boolean;
  onToggleLike?: (item: MediaItem) => void;
  playlists?: PlaylistSummary[];
  onAddToPlaylist?: (playlistId: string, item: MediaItem) => void;
  onRequireAuth?: () => void;
}

export function MiniPlayerBar({
  isLiked,
  onToggleLike,
  playlists = [],
  onAddToPlaylist,
  onRequireAuth,
}: MiniPlayerBarProps) {
  const player = usePlayer();
  const [playlistMenuOpen, setPlaylistMenuOpen] = useState(false);
  const item = player.currentItem;

  if (!item || player.isVideoMode) return null;

  if (customSlots.MiniPlayer) {
    const CustomMini = customSlots.MiniPlayer;
    return (
      <div className="fixed inset-x-0 bottom-4 z-40 mx-auto max-w-4xl px-4">
        <CustomMini
          item={item}
          isPlaying={player.isPlaying}
          isBuffering={player.isBuffering}
          positionSec={player.positionSec}
          durationSec={player.durationSec}
          volume={player.volume}
          isMuted={player.isMuted}
          isShuffled={player.isShuffled}
          repeatMode={player.repeatMode}
          onTogglePlay={() => void player.togglePlayPause()}
          onNext={() => void player.next()}
          onPrevious={() => void player.previous()}
          onSeek={(sec) => void player.seek(sec)}
          onSetVolume={(v) => void player.setVolume(v)}
          onToggleMute={() => void player.toggleMute()}
          onToggleShuffle={player.toggleShuffle}
          onCycleRepeat={player.cycleRepeatMode}
        />
      </div>
    );
  }

  const liked = isLiked?.(item) ?? false;

  return (
    <div className="fixed inset-x-0 bottom-4 z-40 mx-auto max-w-4xl px-4">
      <GlassCard variant="elevated" glow padded={false} className="overflow-visible px-4 py-3">
        <div className="flex items-center gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-white/8">
              {item.coverUrl ? (
                <img
                  src={item.coverUrl}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Disc3
                  className={cn(
                    "h-5 w-5 text-glass-secondary",
                    player.isPlaying && "animate-spin",
                  )}
                />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-glass-primary">
                {item.title}
              </p>
              <p className="truncate text-xs text-glass-secondary">
                {item.artist} · {item.source === "online" ? "Stream" : "Local"}
              </p>
            </div>
            {item.source === "online" && (
              <div className="relative ml-1 flex shrink-0 items-center gap-0.5">
                {onToggleLike && (
                  <button
                    type="button"
                    onClick={() => onToggleLike(item)}
                    aria-label={liked ? "Unlike track" : "Like track"}
                    className={cn(
                      "rounded-full p-1.5 transition hover:bg-white/10",
                      liked ? "text-accent" : "text-glass-muted hover:text-glass-primary",
                    )}
                  >
                    <Heart className={cn("h-4 w-4", liked && "fill-current")} />
                  </button>
                )}
                {onAddToPlaylist && (
                  <button
                    type="button"
                    onClick={() => {
                      if (playlists.length === 0) {
                        onRequireAuth?.();
                        return;
                      }
                      setPlaylistMenuOpen((prev) => !prev);
                    }}
                    aria-label="Add current track to playlist"
                    className="rounded-full p-1.5 text-glass-muted transition hover:bg-white/10 hover:text-glass-primary"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                )}
                {playlistMenuOpen && (
                  <div className="absolute bottom-10 left-0 z-50 w-44 rounded-2xl border border-white/15 bg-[#12161f]/95 p-1.5 shadow-glass-lg backdrop-blur-xl">
                    {playlists.map((pl) => (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => {
                          onAddToPlaylist?.(pl.id, item);
                          setPlaylistMenuOpen(false);
                        }}
                        className="w-full truncate rounded-xl px-2.5 py-1.5 text-left text-xs text-glass-primary hover:bg-white/10"
                      >
                        + {pl.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={player.toggleShuffle}
              aria-label="Toggle shuffle"
              className={cn(
                "hidden rounded-full p-2 transition sm:inline-flex",
                player.isShuffled
                  ? "text-accent"
                  : "text-glass-muted hover:text-glass-primary",
              )}
            >
              <Shuffle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => void player.previous()}
              aria-label="Previous track"
              className="rounded-full p-2 text-glass-secondary transition hover:bg-white/10 hover:text-glass-primary"
            >
              <SkipBack className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => void player.togglePlayPause()}
              aria-label={player.isPlaying ? "Pause" : "Play"}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/90 text-canvas transition hover:scale-105 active:scale-95"
            >
              {player.isBuffering ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : player.isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 translate-x-0.5 fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void player.next()}
              aria-label="Next track"
              className="rounded-full p-2 text-glass-secondary transition hover:bg-white/10 hover:text-glass-primary"
            >
              <SkipForward className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={player.cycleRepeatMode}
              aria-label="Cycle repeat mode"
              className={cn(
                "hidden rounded-full p-2 transition sm:inline-flex",
                player.repeatMode !== "off"
                  ? "text-accent"
                  : "text-glass-muted hover:text-glass-primary",
              )}
            >
              {player.repeatMode === "one" ? (
                <Repeat1 className="h-4 w-4" />
              ) : (
                <Repeat className="h-4 w-4" />
              )}
            </button>
          </div>

          <div className="hidden w-32 shrink-0 items-center gap-2 md:flex">
            <button
              type="button"
              onClick={() => void player.toggleMute()}
              aria-label={player.isMuted ? "Unmute" : "Mute"}
              className="rounded-full p-1.5 text-glass-secondary hover:text-glass-primary"
            >
              {player.isMuted || player.volume === 0 ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={player.isMuted ? 0 : player.volume}
              onChange={(e) => void player.setVolume(Number(e.target.value))}
              aria-label="Volume"
              className="sagopy-range w-full"
            />
          </div>
        </div>

        <div className="mt-2.5 flex items-center gap-2.5">
          <span className="w-10 text-right text-[11px] tabular-nums text-glass-muted">
            {formatDuration(player.positionSec)}
          </span>
          <input
            type="range"
            min={0}
            max={Math.max(1, player.durationSec)}
            step={0.5}
            value={Math.min(player.positionSec, Math.max(1, player.durationSec))}
            onChange={(e) => void player.seek(Number(e.target.value))}
            aria-label="Seek position"
            className="sagopy-range flex-1"
          />
          <span className="w-10 text-[11px] tabular-nums text-glass-muted">
            {formatDuration(player.durationSec)}
          </span>
        </div>

        {player.error && (
          <p className="mt-1.5 text-center text-[11px] text-red-300">
            {player.error}
          </p>
        )}
      </GlassCard>
    </div>
  );
}
