"use client";

import { useEffect, useState, type CSSProperties } from "react";
import {
  ChevronDown,
  Disc3,
  Heart,
  ListMusic,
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
  formatQualityLabel,
  translate,
  type MediaItem,
  type PlaylistSummary,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";
import { usePlayer } from "@/hooks/usePlayer";

export interface NowPlayingModalProps {
  open: boolean;
  uiLanguage?: string;
  activeDeviceName?: string | null;
  onOpenDevices?: () => void;
  onClose: () => void;
  onOpenQueue: () => void;
  isLiked?: (item: MediaItem) => boolean;
  onToggleLike?: (item: MediaItem) => void;
  playlists?: PlaylistSummary[];
  onAddToPlaylist?: (playlistId: string, item: MediaItem) => void;
  onCreatePlaylist?: () => void;
  onRequireAuth?: () => void;
}

export function NowPlayingModal({
  open,
  uiLanguage = "en",
  activeDeviceName = null,
  onOpenDevices,
  onClose,
  onOpenQueue,
  isLiked,
  onToggleLike,
  playlists = [],
  onAddToPlaylist,
  onCreatePlaylist,
  onRequireAuth,
}: NowPlayingModalProps) {
  const player = usePlayer();
  const [playlistMenuOpen, setPlaylistMenuOpen] = useState(false);
  const item = player.currentItem;

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      if (event.key === "Escape") onClose();
      if (event.code === "Space") {
        event.preventDefault();
        void player.togglePlayPause();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, open, player]);

  if (!open || !item) return null;

  const liked = isLiked?.(item) ?? false;
  const maxDuration = Math.max(1, player.durationSec);
  const progressPct = Math.min(100, Math.max(0, (player.positionSec / maxDuration) * 100));
  const volumeLevel = player.isMuted ? 0 : player.volume;
  const volumePct = Math.min(100, Math.max(0, volumeLevel * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#070a0e]/92 backdrop-blur-2xl">
      {/* Blurred Album Art Atmosphere */}
      {item.coverUrl && (
        <img
          src={item.coverUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-28 blur-3xl saturate-150"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 55% at 50% 30%, color-mix(in srgb, var(--ambient-color) 28%, transparent), rgba(7,10,14,0.88) 78%)",
        }}
      />

      <div className="relative flex h-full w-full max-w-2xl flex-col justify-between px-5 py-5 sm:px-8 sm:py-7">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3">
          <GlassButton
            size="icon-sm"
            variant="subtle"
            aria-label="Collapse now playing"
            onClick={onClose}
          >
            <ChevronDown className="h-4 w-4" />
          </GlassButton>

          <button
            type="button"
            onClick={onOpenDevices}
            className="text-center transition hover:opacity-90"
          >
            <p className="text-[11px] font-medium text-glass-muted">
              {activeDeviceName
                ? `${translate(uiLanguage, "connect_playing_on")} ${activeDeviceName}`
                : translate(uiLanguage, "connect_this_device")}
            </p>
            <p className="text-[12px] font-medium text-glass-secondary">
              {item.source === "online"
                ? formatQualityLabel(player.audioQuality, uiLanguage)
                : "On device"}
            </p>
          </button>

          <GlassButton
            size="icon-sm"
            variant="subtle"
            aria-label={translate(uiLanguage, "player_up_next")}
            onClick={() => {
              onClose();
              onOpenQueue();
            }}
          >
            <ListMusic className="h-4 w-4" />
          </GlassButton>
        </div>

        {/* Center Artwork */}
        <div className="my-6 flex flex-1 items-center justify-center">
          <div
            className={cn(
              "relative aspect-square w-full max-w-[320px] overflow-hidden rounded-[2rem] border border-white/25 bg-white/8 transition-transform duration-500 sm:max-w-[360px]",
              player.isPlaying ? "scale-100" : "scale-[0.94]",
            )}
            style={{
              boxShadow:
                "0 28px 80px color-mix(in srgb, var(--ambient-color) 35%, rgba(0,0,0,0.72)), inset 0 1px 0 rgba(255,255,255,0.28)",
            }}
          >
            {item.coverUrl ? (
              <img
                src={item.coverUrl}
                alt={item.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Disc3
                  className={cn(
                    "h-24 w-24 text-glass-secondary",
                    player.isPlaying && "animate-spin",
                  )}
                />
              </div>
            )}
          </div>
        </div>

        {/* Bottom Glass Controls Panel */}
        <GlassCard
          variant="elevated"
          glow
          padded={false}
          className="space-y-4 overflow-visible rounded-3xl border-white/18 bg-[#0b1017]/58 p-5 sm:p-6"
        >
          {/* Track Meta + Like / Add */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-xl font-bold tracking-tight text-white sm:text-2xl">
                {item.title}
              </h2>
              <p className="mt-0.5 truncate text-sm text-glass-secondary">
                {item.artist}
                {item.albumName ? ` · ${item.albumName}` : ""}
              </p>
            </div>

            {item.source === "online" && (
              <div className="relative flex shrink-0 items-center gap-2">
                {onToggleLike && (
                  <GlassButton
                    size="icon-sm"
                    variant={liked ? "default" : "subtle"}
                    active={liked}
                    aria-label={liked ? "Unlike track" : "Like track"}
                    onClick={() => onToggleLike(item)}
                  >
                    <Heart
                      className={cn("h-4 w-4", liked && "fill-current text-accent")}
                    />
                  </GlassButton>
                )}
                {onAddToPlaylist && (
                  <GlassButton
                    size="icon-sm"
                    variant="subtle"
                    aria-label="Add to playlist"
                    onClick={() => setPlaylistMenuOpen((prev) => !prev)}
                  >
                    <Plus className="h-4 w-4" />
                  </GlassButton>
                )}

                {playlistMenuOpen && (
                  <div className="absolute bottom-11 right-0 z-50 w-48 rounded-2xl border border-white/15 bg-[#12161f]/95 p-1.5 shadow-glass-lg backdrop-blur-xl">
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

          {/* Seek Bar */}
          <div className="space-y-1.5">
            <input
              type="range"
              min={0}
              max={maxDuration}
              step={0.5}
              value={Math.min(player.positionSec, maxDuration)}
              onChange={(e) => void player.seek(Number(e.target.value))}
              aria-label="Seek track position"
              style={{ "--range-progress": `${progressPct}%` } as CSSProperties}
              className="sagopy-range sagopy-range-always-thumb w-full"
            />
            <div className="flex justify-between text-[11px] tabular-nums text-glass-muted">
              <span>{formatDuration(player.positionSec)}</span>
              <span>{formatDuration(player.durationSec)}</span>
            </div>
          </div>

          {/* Big Transport Controls */}
          <div className="flex items-center justify-center gap-4 sm:gap-6">
            <button
              type="button"
              onClick={player.toggleShuffle}
              aria-label="Toggle shuffle"
              className={cn(
                "rounded-full p-2 transition hover:bg-white/10",
                player.isShuffled ? "text-accent" : "text-glass-muted hover:text-white",
              )}
            >
              <Shuffle className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            <GlassButton
              size="icon"
              variant="subtle"
              aria-label="Previous track"
              onClick={() => void player.previous()}
            >
              <SkipBack className="h-4 w-4 fill-current" />
            </GlassButton>

            <GlassButton
              size="icon-lg"
              variant="accent"
              aria-label={player.isPlaying ? "Pause" : "Play"}
              onClick={() => void player.togglePlayPause()}
            >
              {player.isBuffering ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : player.isPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="h-5 w-5 translate-x-[1px] fill-current" />
              )}
            </GlassButton>

            <GlassButton
              size="icon"
              variant="subtle"
              aria-label="Next track"
              onClick={() => void player.next()}
            >
              <SkipForward className="h-4 w-4 fill-current" />
            </GlassButton>

            <button
              type="button"
              onClick={player.cycleRepeatMode}
              aria-label="Cycle repeat mode"
              className={cn(
                "rounded-full p-2 transition hover:bg-white/10",
                player.repeatMode !== "off"
                  ? "text-accent"
                  : "text-glass-muted hover:text-white",
              )}
            >
              {player.repeatMode === "one" ? (
                <Repeat1 className="h-4 w-4 sm:h-5 sm:w-5" />
              ) : (
                <Repeat className="h-4 w-4 sm:h-5 sm:w-5" />
              )}
            </button>
          </div>

          {/* Volume Row */}
          <div className="hidden items-center gap-3 pt-1 sm:flex">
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
              className="sagopy-range sagopy-range-always-thumb flex-1"
            />
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
