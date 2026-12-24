"use client";

import { useState } from "react";
import { Disc3, Heart, Pause, Play, Plus, Trash2 } from "lucide-react";
import {
  cn,
  formatDuration,
  formatFileSize,
  type MediaItem,
  type PlaylistSummary,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { customSlots } from "@/components/custom";

export interface MediaRowProps {
  item: MediaItem;
  isActive: boolean;
  isPlaying: boolean;
  isLiked?: boolean;
  playlists?: PlaylistSummary[];
  onPlay: (item: MediaItem) => void;
  onAddToQueue?: (item: MediaItem) => void;
  onToggleLike?: (item: MediaItem) => void;
  onAddToPlaylist?: (playlistId: string, item: MediaItem) => void;
  onRequireAuth?: () => void;
  onRemove?: (id: string) => void;
}

export function MediaRow({
  item,
  isActive,
  isPlaying,
  isLiked = false,
  playlists = [],
  onPlay,
  onAddToQueue,
  onToggleLike,
  onAddToPlaylist,
  onRequireAuth,
  onRemove,
}: MediaRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  if (customSlots.MediaCard) {
    const CustomCard = customSlots.MediaCard;
    return (
      <CustomCard
        item={item}
        isActive={isActive}
        isPlaying={isPlaying}
        onPlay={onPlay}
        onAddToQueue={onAddToQueue}
        onRemove={onRemove}
      />
    );
  }

  return (
    <GlassCard
      variant={isActive ? "elevated" : "interactive"}
      glow={isActive}
      padded={false}
      className={cn(
        "group relative flex items-center gap-3.5 overflow-visible px-3 py-2.5",
        isActive && "border-white/25",
      )}
    >
      <button
        type="button"
        onClick={() => onPlay(item)}
        aria-label={isActive && isPlaying ? `Pause ${item.title}` : `Play ${item.title}`}
        className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/5"
      >
        {item.coverUrl ? (
          <img
            src={item.coverUrl}
            alt={item.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <Disc3 className="h-5 w-5 text-glass-secondary" />
        )}
        <span
          className={cn(
            "absolute inset-0 flex items-center justify-center bg-black/45 transition-opacity",
            isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100",
          )}
        >
          {isActive && isPlaying ? (
            <Pause className="h-4 w-4 fill-white text-white" />
          ) : (
            <Play className="h-4 w-4 translate-x-0.5 fill-white text-white" />
          )}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onPlay(item)}
        className="min-w-0 flex-1 text-left"
      >
        <p className="truncate text-sm font-medium text-glass-primary">
          {item.title}
        </p>
        <p className="truncate text-xs text-glass-secondary">
          {item.artist}
          {item.albumName ? ` · ${item.albumName}` : ""}
          {item.size ? ` · ${formatFileSize(item.size)}` : ""}
        </p>
      </button>

      <span className="hidden shrink-0 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-glass-muted sm:inline-flex">
        {item.source === "online" ? "Stream" : "Local"}
      </span>

      <span className="w-11 shrink-0 text-right text-xs tabular-nums text-glass-muted">
        {formatDuration(item.duration)}
      </span>

      <div className="relative flex shrink-0 items-center gap-1">
        {item.source === "online" && onToggleLike && (
          <button
            type="button"
            onClick={() => onToggleLike(item)}
            title={isLiked ? "Remove like" : "Like track"}
            aria-label={isLiked ? `Unlike ${item.title}` : `Like ${item.title}`}
            className={cn(
              "rounded-full p-1.5 transition hover:bg-white/10",
              isLiked ? "text-accent" : "text-glass-muted hover:text-glass-primary",
            )}
          >
            <Heart className={cn("h-4 w-4", isLiked && "fill-current")} />
          </button>
        )}

        {(onAddToPlaylist || onAddToQueue) && (
          <button
            type="button"
            onClick={() => {
              if (item.source === "online" && onAddToPlaylist) {
                if (playlists.length === 0) {
                  onRequireAuth?.();
                  return;
                }
                setMenuOpen((prev) => !prev);
              } else {
                onAddToQueue?.(item);
              }
            }}
            title={item.source === "online" && onAddToPlaylist ? "Add to playlist" : "Add to queue"}
            aria-label={`Add ${item.title}`}
            className="rounded-full p-1.5 text-glass-muted transition hover:bg-white/10 hover:text-glass-primary"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}

        {menuOpen && (
          <div className="absolute right-0 top-9 z-30 w-44 rounded-2xl border border-white/15 bg-[#12161f]/95 p-1.5 shadow-glass-lg backdrop-blur-xl">
            {onAddToQueue && (
              <button
                type="button"
                onClick={() => {
                  onAddToQueue(item);
                  setMenuOpen(false);
                }}
                className="w-full rounded-xl px-2.5 py-1.5 text-left text-xs text-glass-secondary hover:bg-white/10 hover:text-glass-primary"
              >
                Add to Queue
              </button>
            )}
            {playlists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  onAddToPlaylist?.(pl.id, item);
                  setMenuOpen(false);
                }}
                className="w-full truncate rounded-xl px-2.5 py-1.5 text-left text-xs text-glass-primary hover:bg-white/10"
              >
                + {pl.name}
              </button>
            ))}
          </div>
        )}

        {onRemove && (
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            title="Remove local file"
            aria-label={`Remove ${item.title}`}
            className="rounded-full p-1.5 text-glass-muted transition hover:bg-red-500/15 hover:text-red-300"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </GlassCard>
  );
}
