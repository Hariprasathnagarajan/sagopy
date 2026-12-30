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
import { customSlots } from "@/components/custom";

export interface MediaRowProps {
  item: MediaItem;
  index?: number;
  isActive: boolean;
  isPlaying: boolean;
  isLiked?: boolean;
  playlists?: PlaylistSummary[];
  onPlay: (item: MediaItem) => void;
  onAddToQueue?: (item: MediaItem) => void;
  onToggleLike?: (item: MediaItem) => void;
  onAddToPlaylist?: (playlistId: string, item: MediaItem) => void;
  onCreatePlaylist?: () => void;
  onRequireAuth?: () => void;
  onRemove?: (id: string) => void;
}

export function MediaRow({
  item,
  index,
  isActive,
  isPlaying,
  isLiked = false,
  playlists = [],
  onPlay,
  onAddToQueue,
  onToggleLike,
  onAddToPlaylist,
  onCreatePlaylist,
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
    <div
      className={cn(
        "group relative flex items-center gap-3 rounded-2xl border px-3 py-2 transition duration-200",
        isActive
          ? "border-white/20 bg-white/[0.11] shadow-[0_8px_24px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.18)]"
          : "border-transparent bg-transparent hover:border-white/10 hover:bg-white/[0.06]",
      )}
    >
      {/* Track Number / Animated Equalizer / Hover Play Button */}
      <button
        type="button"
        onClick={() => onPlay(item)}
        aria-label={isActive && isPlaying ? `Pause ${item.title}` : `Play ${item.title}`}
        className="hidden h-8 w-7 shrink-0 items-center justify-center sm:flex"
      >
        {isActive && isPlaying ? (
          <>
            <span className="flex h-3 items-end gap-[2px] group-hover:hidden">
              <span className="sagopy-eq-bar" style={{ animationDelay: "0ms" }} />
              <span className="sagopy-eq-bar" style={{ animationDelay: "180ms" }} />
              <span className="sagopy-eq-bar" style={{ animationDelay: "340ms" }} />
            </span>
            <Pause className="hidden h-3.5 w-3.5 fill-white text-white group-hover:block" />
          </>
        ) : (
          <>
            {typeof index === "number" ? (
              <span
                className={cn(
                  "text-xs tabular-nums group-hover:hidden",
                  isActive ? "font-semibold text-accent" : "text-glass-muted",
                )}
              >
                {index + 1}
              </span>
            ) : (
              <Play className="h-3.5 w-3.5 translate-x-[1px] fill-glass-muted text-glass-muted group-hover:hidden" />
            )}
            <Play className="hidden h-3.5 w-3.5 translate-x-[1px] fill-white text-white group-hover:block" />
          </>
        )}
      </button>

      {/* Cover Art + Title/Artist */}
      <button
        type="button"
        onClick={() => onPlay(item)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/12 bg-white/6">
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
              "absolute inset-0 flex items-center justify-center bg-black/45 transition-opacity sm:hidden",
              isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100",
            )}
          >
            {isActive && isPlaying ? (
              <Pause className="h-4 w-4 fill-white text-white" />
            ) : (
              <Play className="h-4 w-4 translate-x-0.5 fill-white text-white" />
            )}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "truncate text-sm font-medium",
              isActive ? "text-accent" : "text-glass-primary",
            )}
          >
            {item.title}
          </p>
          <p className="flex items-center gap-1.5 truncate text-xs text-glass-secondary">
            <span className="truncate">
              {item.artist}
              {item.size ? ` · ${formatFileSize(item.size)}` : ""}
            </span>
            {item.provider === "ytmusic" && (
              <span className="shrink-0 rounded-full border border-rose-300/25 bg-rose-500/15 px-1.5 py-px text-[9px] font-semibold uppercase tracking-wide text-rose-200">
                YT Music
              </span>
            )}
          </p>
        </div>
      </button>

      {/* Album column (Spotify desktop layout) */}
      <span className="hidden w-40 shrink-0 truncate text-xs text-glass-muted md:block lg:w-48">
        {item.albumName || (item.source === "local" ? "Local Audio" : "Single")}
      </span>

      {/* Actions */}
      <div className="relative flex shrink-0 items-center gap-1">
        {item.source === "online" && onToggleLike && (
          <button
            type="button"
            onClick={() => onToggleLike(item)}
            title={isLiked ? "Remove like" : "Like track"}
            aria-label={isLiked ? `Unlike ${item.title}` : `Like ${item.title}`}
            className={cn(
              "rounded-full p-1.5 transition hover:bg-white/10",
              isLiked
                ? "text-accent"
                : "text-glass-muted opacity-80 hover:text-glass-primary sm:opacity-0 sm:group-hover:opacity-100",
            )}
          >
            <Heart className={cn("h-4 w-4", isLiked && "fill-current")} />
          </button>
        )}

        {(onAddToPlaylist || onAddToQueue) && (
          <button
            type="button"
            onClick={() => {
              if (item.source === "online" && (onAddToPlaylist || onCreatePlaylist)) {
                setMenuOpen((prev) => !prev);
              } else {
                onAddToQueue?.(item);
              }
            }}
            title={
              item.source === "online" && onAddToPlaylist
                ? "Add to playlist"
                : "Add to queue"
            }
            aria-label={`Add ${item.title}`}
            className="rounded-full p-1.5 text-glass-muted transition hover:bg-white/10 hover:text-glass-primary sm:opacity-0 sm:group-hover:opacity-100"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}

        {menuOpen && (
          <div className="absolute right-0 top-9 z-30 w-48 rounded-2xl border border-white/15 bg-[#12161f]/95 p-1.5 shadow-glass-lg backdrop-blur-xl">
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
            {(onCreatePlaylist || onRequireAuth) && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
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

      <span className="w-10 shrink-0 text-right text-xs tabular-nums text-glass-muted">
        {formatDuration(item.duration)}
      </span>
    </div>
  );
}
