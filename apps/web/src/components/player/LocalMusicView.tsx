"use client";

import { useRef, useState, type DragEvent } from "react";
import { Music2, Search, Trash2, Upload, X } from "lucide-react";
import { cn, type MediaItem } from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { usePlayer } from "@/hooks/usePlayer";
import type { useLocalMedia } from "@/hooks/useLocalMedia";
import { MediaRow } from "./MediaRow";

export interface LocalMusicViewProps {
  localMedia: ReturnType<typeof useLocalMedia>;
}

export function LocalMusicView({ localMedia }: LocalMusicViewProps) {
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
    if (player.currentItem?.id === item.id) {
      void player.togglePlayPause();
      return;
    }
    void player.playMedia(item, localMedia.filteredAudio);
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
              Drop local audio files here
            </p>
            <p className="text-xs text-glass-muted">
              MP3, M4A, WAV, FLAC, AAC, OGG — plays instantaneously in-browser
            </p>
          </div>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium text-glass-primary transition hover:bg-white/20"
          >
            Choose audio files
          </button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="audio/*,.mp3,.m4a,.wav,.flac,.ogg,.opus,.aac"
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

      {localMedia.audioItems.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <GlassCard variant="subtle" padded={false} className="min-w-[220px] flex-1 p-1.5">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-glass-muted" />
              <input
                id="sagopy-local-audio-search"
                type="text"
                value={localMedia.searchQuery}
                onChange={(e) => localMedia.setSearchQuery(e.target.value)}
                placeholder="Filter local audio..."
                className="w-full rounded-full bg-transparent py-1.5 pl-10 pr-8 text-sm text-glass-primary placeholder:text-glass-muted focus:outline-none"
              />
              {localMedia.searchQuery && (
                <button
                  type="button"
                  onClick={() => localMedia.setSearchQuery("")}
                  aria-label="Clear filter"
                  className="absolute right-2 rounded-full p-1 text-glass-muted hover:text-glass-primary"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </GlassCard>
          <button
            type="button"
            onClick={() => localMedia.clearByType("audio")}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-xs text-glass-secondary transition hover:border-red-400/30 hover:bg-red-500/15 hover:text-red-200"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear all
          </button>
        </div>
      )}

      {localMedia.filteredAudio.length === 0 ? (
        <GlassCard variant="subtle" className="flex flex-col items-center gap-2 py-12 text-center">
          <Music2 className="h-6 w-6 text-glass-muted" />
          <p className="text-sm text-glass-secondary">
            {localMedia.audioItems.length === 0
              ? "No local audio loaded yet."
              : "No local tracks match your filter."}
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-2">
          {localMedia.filteredAudio.map((item) => (
            <MediaRow
              key={item.id}
              item={item}
              isActive={player.currentItem?.id === item.id}
              isPlaying={player.isPlaying}
              onPlay={handlePlay}
              onAddToQueue={player.addToQueue}
              onRemove={localMedia.removeItem}
            />
          ))}
        </div>
      )}
    </div>
  );
}
