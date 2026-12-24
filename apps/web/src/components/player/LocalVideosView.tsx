"use client";

import { useRef, useState, type DragEvent } from "react";
import { Film, Play, Trash2, Upload } from "lucide-react";
import {
  cn,
  formatDuration,
  formatFileSize,
  type MediaItem,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { customSlots } from "@/components/custom";
import { usePlayer } from "@/hooks/usePlayer";
import type { useLocalMedia } from "@/hooks/useLocalMedia";

export interface LocalVideosViewProps {
  localMedia: ReturnType<typeof useLocalMedia>;
}

export function LocalVideosView({ localMedia }: LocalVideosViewProps) {
  const player = usePlayer();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files.length > 0) {
      void localMedia.ingestFiles(event.dataTransfer.files);
    }
  };

  const handlePlay = (item: MediaItem) => {
    void player.playMedia(item, localMedia.filteredVideos);
  };

  return (
    <div className="space-y-5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <GlassCard
          variant={isDragging ? "elevated" : "subtle"}
          className={cn(
            "flex flex-col items-center justify-center gap-3 border-dashed py-8 text-center transition",
            isDragging && "border-accent/60 bg-white/12",
          )}
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/8">
            <Upload className="h-5 w-5 text-glass-primary" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-glass-primary">
              Drop local video files here
            </p>
            <p className="text-xs text-glass-muted">
              MP4, MOV, WebM, MKV — instant client-side thumbnails & glass player
            </p>
          </div>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium text-glass-primary transition hover:bg-white/20"
          >
            Choose video files
          </button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="video/*,.mp4,.mov,.mkv,.webm,.m4v"
            className="hidden"
            onChange={(e) => {
              if (e.target.files) {
                void localMedia.ingestFiles(e.target.files);
                e.target.value = "";
              }
            }}
          />
        </GlassCard>
      </div>

      {localMedia.videoItems.length > 0 && (
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-semibold text-glass-primary">
            Your videos ({localMedia.filteredVideos.length})
          </h2>
          <button
            type="button"
            onClick={() => localMedia.clearByType("video")}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-glass-secondary transition hover:border-red-400/30 hover:bg-red-500/15 hover:text-red-200"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear all
          </button>
        </div>
      )}

      {localMedia.filteredVideos.length === 0 ? (
        <GlassCard variant="subtle" className="flex flex-col items-center gap-2 py-12 text-center">
          <Film className="h-6 w-6 text-glass-muted" />
          <p className="text-sm text-glass-secondary">
            No local videos loaded yet.
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {localMedia.filteredVideos.map((item) => {
            const isActive = player.currentItem?.id === item.id;
            if (customSlots.VideoCard) {
              const CustomVideoCard = customSlots.VideoCard;
              return (
                <CustomVideoCard
                  key={item.id}
                  item={item}
                  isActive={isActive}
                  isPlaying={isActive && player.isPlaying}
                  onPlay={handlePlay}
                  onRemove={localMedia.removeItem}
                />
              );
            }
            return (
              <GlassCard
                key={item.id}
                variant="interactive"
                glow={isActive}
                padded={false}
                className="group overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => handlePlay(item)}
                  className="relative block aspect-video w-full overflow-hidden bg-black/50"
                >
                  {item.coverUrl ? (
                    <img
                      src={item.coverUrl}
                      alt={item.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <Film className="h-8 w-8 text-glass-muted" />
                    </div>
                  )}
                  <span className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition group-hover:opacity-100">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/30 bg-white/15 backdrop-blur-md">
                      <Play className="h-5 w-5 translate-x-0.5 fill-white text-white" />
                    </span>
                  </span>
                  <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-2 py-0.5 text-[11px] font-medium tabular-nums text-white backdrop-blur-sm">
                    {formatDuration(item.duration)}
                  </span>
                </button>
                <div className="flex items-start justify-between gap-2 p-3.5">
                  <button
                    type="button"
                    onClick={() => handlePlay(item)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm font-medium text-glass-primary">
                      {item.title}
                    </p>
                    <p className="text-xs text-glass-muted">
                      {formatFileSize(item.size) || "Local Video"}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => localMedia.removeItem(item.id)}
                    aria-label={`Remove ${item.title}`}
                    className="rounded-full p-1.5 text-glass-muted transition hover:bg-red-500/15 hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
