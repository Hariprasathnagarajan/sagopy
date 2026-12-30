"use client";

import { useState, type CSSProperties } from "react";
import {
  Disc3,
  Heart,
  ListMusic,
  Loader2,
  Maximize2,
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
import { GlassButton } from "@/components/ui/glass-button";
import { customSlots } from "@/components/custom";
import { usePlayer } from "@/hooks/usePlayer";

export interface MiniPlayerBarProps {
  isLiked?: (item: MediaItem) => boolean;
  onToggleLike?: (item: MediaItem) => void;
  playlists?: PlaylistSummary[];
  onAddToPlaylist?: (playlistId: string, item: MediaItem) => void;
  onCreatePlaylist?: () => void;
  onRequireAuth?: () => void;
  onExpand?: () => void;
  onOpenQueue?: () => void;
}

export function MiniPlayerBar({
  isLiked,
  onToggleLike,
  playlists = [],
  onAddToPlaylist,
  onCreatePlaylist,
  onRequireAuth,
  onExpand,
  onOpenQueue,
}: MiniPlayerBarProps) {
  const player = usePlayer();
  const [playlistMenuOpen, setPlaylistMenuOpen] = useState(false);
  const item = player.currentItem;

  if (!item) return null;

  if (customSlots.MiniPlayer) {
    const CustomMini = customSlots.MiniPlayer;
    return (
      <div className="fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-7xl px-3 md:bottom-4 md:z-40 md:px-4">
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
  const maxDuration = Math.max(1, player.durationSec);
  const progressPct = Math.min(100, Math.max(0, (player.positionSec / maxDuration) * 100));
  const volumeLevel = player.isMuted ? 0 : player.volume;
  const volumePct = Math.min(100, Math.max(0, volumeLevel * 100));

  return (
    <div className="fixed inset-x-0 bottom-[calc(4.9rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-7xl px-3 md:bottom-4 md:z-40 md:px-4">
      <GlassCard
        variant="elevated"
        glow
        padded={false}
        className="relative overflow-visible rounded-2xl border-white/18 bg-[#0b1017]/68 px-3 py-2.5 shadow-[0_18px_52px_rgba(0,0,0,0.58),inset_0_1px_0_rgba(255,255,255,0.2)] md:rounded-3xl md:px-5 md:py-3"
      >
        {/* Dynamic top ambient hairline */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 h-px opacity-80"
          style={{
            background:
              "linear-gradient(90deg, transparent, color-mix(in srgb, var(--ambient-color) 75%, white), transparent)",
          }}
        />

        <div className="flex items-center gap-3 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)] md:gap-4">
          {/* LEFT: Album Art + Track Meta + Like/Add */}
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={onExpand}
              aria-label="Expand now playing view"
              className="flex min-w-0 flex-1 items-center gap-3 text-left transition hover:opacity-90"
            >
              <div
                className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/18 bg-white/8 md:h-[52px] md:w-[52px]"
                style={{
                  boxShadow:
                    "0 8px 22px color-mix(in srgb, var(--ambient-color) 25%, rgba(0,0,0,0.45))",
                }}
              >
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

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">
                  {item.title}
                </p>
                <p className="truncate text-xs text-glass-secondary">
                  {item.artist}
                  <span className="hidden sm:inline">
                    {" "}
                    · {item.source === "online" ? "Stream" : "Local"}
                  </span>
                </p>
              </div>
            </button>

            {item.source === "online" && (
              <div className="relative ml-0.5 flex shrink-0 items-center gap-1">
                {onToggleLike && (
                  <button
                    type="button"
                    onClick={() => onToggleLike(item)}
                    aria-label={liked ? "Unlike track" : "Like track"}
                    className={cn(
                      "rounded-full p-1.5 transition hover:bg-white/10",
                      liked ? "text-accent" : "text-glass-muted hover:text-white",
                    )}
                  >
                    <Heart className={cn("h-4 w-4", liked && "fill-current")} />
                  </button>
                )}
                {onAddToPlaylist && (
                  <button
                    type="button"
                    onClick={() => setPlaylistMenuOpen((prev) => !prev)}
                    aria-label="Add current track to playlist"
                    className="hidden rounded-full p-1.5 text-glass-muted transition hover:bg-white/10 hover:text-white sm:inline-flex"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                )}
                {playlistMenuOpen && (
                  <div className="absolute bottom-11 left-0 z-50 w-48 rounded-2xl border border-white/15 bg-[#12161f]/95 p-1.5 shadow-glass-lg backdrop-blur-xl">
                    {(onCreatePlaylist || onRequireAuth) && (
                      <button
                        type="button"
                        onClick={() => {
                          setPlaylistMenuOpen(false);
                          if (onCreatePlaylist) onCreatePlaylist();
                          else onRequireAuth?.();
                        }}
                        className="w-full rounded-xl px-2.5 py-1.5 text-left text-xs font-medium text-accent hover:bg-white/10"
                      >
                        + New playlist...
                      </button>
                    )}
                    {playlists.length > 0 && (
                      <div className="my-1 h-px bg-white/10" />
                    )}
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

          {/* CENTER: Spotify Transport Controls + Seek Slider */}
          <div className="flex shrink-0 flex-col items-center gap-1.5 md:w-full">
            <div className="flex items-center gap-1.5 md:gap-2.5">
              <button
                type="button"
                onClick={player.toggleShuffle}
                aria-label="Toggle shuffle"
                className={cn(
                  "hidden rounded-full p-1.5 transition hover:bg-white/10 md:inline-flex",
                  player.isShuffled ? "text-accent" : "text-glass-muted hover:text-white",
                )}
              >
                <Shuffle className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => void player.previous()}
                aria-label="Previous track"
                className="hidden rounded-full p-1.5 text-glass-secondary transition hover:bg-white/10 hover:text-white sm:inline-flex"
              >
                <SkipBack className="h-4 w-4 fill-current" />
              </button>

              <GlassButton
                size="icon"
                variant="accent"
                onClick={() => void player.togglePlayPause()}
                aria-label={player.isPlaying ? "Pause" : "Play"}
              >
                {player.isBuffering ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : player.isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                )}
              </GlassButton>

              <button
                type="button"
                onClick={() => void player.next()}
                aria-label="Next track"
                className="rounded-full p-1.5 text-glass-secondary transition hover:bg-white/10 hover:text-white"
              >
                <SkipForward className="h-4 w-4 fill-current" />
              </button>

              <button
                type="button"
                onClick={player.cycleRepeatMode}
                aria-label="Cycle repeat mode"
                className={cn(
                  "hidden rounded-full p-1.5 transition hover:bg-white/10 md:inline-flex",
                  player.repeatMode !== "off"
                    ? "text-accent"
                    : "text-glass-muted hover:text-white",
                )}
              >
                {player.repeatMode === "one" ? (
                  <Repeat1 className="h-4 w-4" />
                ) : (
                  <Repeat className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="hidden w-full items-center gap-2 md:flex">
              <span className="w-9 text-right text-[11px] tabular-nums text-glass-muted">
                {formatDuration(player.positionSec)}
              </span>
              <input
                type="range"
                min={0}
                max={maxDuration}
                step={0.5}
                value={Math.min(player.positionSec, maxDuration)}
                onChange={(e) => void player.seek(Number(e.target.value))}
                aria-label="Seek position"
                style={{ "--range-progress": `${progressPct}%` } as CSSProperties}
                className="sagopy-range flex-1"
              />
              <span className="w-9 text-[11px] tabular-nums text-glass-muted">
                {formatDuration(player.durationSec)}
              </span>
            </div>
          </div>

          {/* RIGHT: Queue + Quality Badge + Volume + Expand */}
          <div className="hidden items-center justify-end gap-2 md:flex">
            {onOpenQueue && (
              <button
                type="button"
                onClick={onOpenQueue}
                aria-label="Open queue"
                title="Queue"
                className="rounded-full p-1.5 text-glass-secondary transition hover:bg-white/10 hover:text-white"
              >
                <ListMusic className="h-4 w-4" />
              </button>
            )}
            {item.source === "online" && (
              <span className="rounded-full border border-white/12 bg-white/8 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-glass-secondary">
                {player.audioQuality.replace("kbps", "k")}
              </span>
            )}
            <button
              type="button"
              onClick={() => void player.toggleMute()}
              aria-label={player.isMuted ? "Unmute" : "Mute"}
              className="rounded-full p-1.5 text-glass-secondary transition hover:bg-white/10 hover:text-white"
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
              value={volumeLevel}
              onChange={(e) => void player.setVolume(Number(e.target.value))}
              aria-label="Volume"
              style={{ "--range-progress": `${volumePct}%` } as CSSProperties}
              className="sagopy-range sagopy-range-always-thumb w-20 lg:w-24"
            />
            {onExpand && (
              <button
                type="button"
                onClick={onExpand}
                aria-label="Full screen player"
                title="Expand player"
                className="rounded-full p-1.5 text-glass-secondary transition hover:bg-white/10 hover:text-white"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Mobile slim progress strip */}
        <div className="pointer-events-none mt-2 h-[2.5px] w-full overflow-hidden rounded-full bg-white/12 md:hidden">
          <div
            className="h-full rounded-full transition-[width] duration-200"
            style={{
              width: `${progressPct}%`,
              background:
                "linear-gradient(90deg, var(--ambient-color), #f8fafc)",
            }}
          />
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
