"use client";

import { Disc3, ListMusic, Pause, Play, Trash2, X } from "lucide-react";
import { cn, formatDuration } from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";
import { usePlayer } from "@/hooks/usePlayer";

export interface QueueDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function QueueDrawer({ open, onClose }: QueueDrawerProps) {
  const player = usePlayer();

  if (!open) return null;

  const current = player.currentItem;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="h-full w-full max-w-md p-3 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <GlassCard
          variant="elevated"
          className="flex h-full flex-col gap-4 rounded-3xl p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ListMusic className="h-4 w-4 text-accent" />
              <h2 className="text-base font-semibold text-glass-primary">
                Play Queue
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {player.queue.length > 0 && (
                <GlassButton
                  size="xs"
                  variant="danger"
                  onClick={player.clearQueue}
                >
                  Clear
                </GlassButton>
              )}
              <GlassButton
                size="icon-sm"
                variant="subtle"
                aria-label="Close queue"
                onClick={onClose}
              >
                <X className="h-4 w-4" />
              </GlassButton>
            </div>
          </div>

          <div className="no-scrollbar flex-1 space-y-5 overflow-y-auto pr-0.5">
            {current && (
              <section className="space-y-2">
                <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-glass-muted">
                  Now Playing
                </p>
                <div className="flex items-center gap-3 rounded-2xl border border-white/18 bg-white/10 p-3">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-white/8">
                    {current.coverUrl ? (
                      <img
                        src={current.coverUrl}
                        alt={current.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Disc3 className="h-5 w-5 text-glass-secondary" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-accent">
                      {current.title}
                    </p>
                    <p className="truncate text-xs text-glass-secondary">
                      {current.artist}
                    </p>
                  </div>
                  <GlassButton
                    size="icon-sm"
                    variant="accent"
                    aria-label={player.isPlaying ? "Pause" : "Play"}
                    onClick={() => void player.togglePlayPause()}
                  >
                    {player.isPlaying ? (
                      <Pause className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />
                    )}
                  </GlassButton>
                </div>
              </section>
            )}

            <section className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-glass-muted">
                  Up Next
                </p>
                <span className="text-[11px] tabular-nums text-glass-muted">
                  {player.queue.length} queued
                </span>
              </div>

              {player.queue.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-10 text-center text-xs text-glass-muted">
                  Your queue is empty. Play a track or tap + to add songs up next.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {player.queue.map((item, idx) => {
                    const isCurrent = current?.id === item.id;
                    return (
                      <div
                        key={`${item.id}-${idx}`}
                        className={cn(
                          "group flex items-center gap-3 rounded-2xl border px-2.5 py-2 transition",
                          isCurrent
                            ? "border-white/20 bg-white/12"
                            : "border-white/8 bg-white/[0.04] hover:bg-white/10",
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (isCurrent) {
                              void player.togglePlayPause();
                            } else {
                              void player.playMedia(item, player.queue);
                            }
                          }}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white/8">
                            {item.coverUrl ? (
                              <img
                                src={item.coverUrl}
                                alt={item.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Disc3 className="h-4 w-4 text-glass-muted" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p
                              className={cn(
                                "truncate text-sm font-medium",
                                isCurrent ? "text-accent" : "text-glass-primary",
                              )}
                            >
                              {item.title}
                            </p>
                            <p className="truncate text-xs text-glass-muted">
                              {item.artist} · {item.source === "online" ? "Stream" : "Local"}
                            </p>
                          </div>
                        </button>

                        <span className="text-[11px] tabular-nums text-glass-muted">
                          {formatDuration(item.duration)}
                        </span>

                        {!isCurrent && (
                          <button
                            type="button"
                            onClick={() => player.removeFromQueue(idx)}
                            aria-label={`Remove ${item.title} from queue`}
                            className="rounded-full p-1.5 text-glass-muted transition hover:bg-red-500/15 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
