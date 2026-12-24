"use client";

import { useEffect, useRef } from "react";
import {
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  cn,
  formatDuration,
  type PlaybackRate,
  type VideoAspectRatio,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { customSlots } from "@/components/custom";
import { usePlayer } from "@/hooks/usePlayer";

const SPEED_OPTIONS: PlaybackRate[] = [0.5, 0.75, 1, 1.25, 1.5, 2];
const ASPECT_OPTIONS: VideoAspectRatio[] = ["contain", "cover", "fill"];

export function VideoPlayerModal() {
  const player = usePlayer();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const item = player.currentItem;
  const active = Boolean(player.isVideoMode && item);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !active) return;
    video.playbackRate = player.playbackRate;
  }, [active, player.playbackRate]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !active) return;
    video.volume = player.volume;
    video.muted = player.isMuted;
  }, [active, player.isMuted, player.volume]);

  useEffect(() => {
    if (!active) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const video = videoRef.current;
      if (!video) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }

      switch (event.code) {
        case "Space":
          event.preventDefault();
          if (video.paused) void video.play();
          else video.pause();
          break;
        case "ArrowRight":
          event.preventDefault();
          video.currentTime = Math.min(video.duration || 0, video.currentTime + 10);
          break;
        case "ArrowLeft":
          event.preventDefault();
          video.currentTime = Math.max(0, video.currentTime - 10);
          break;
        case "ArrowUp":
          event.preventDefault();
          void player.setVolume(Math.min(1, player.volume + 0.1));
          break;
        case "ArrowDown":
          event.preventDefault();
          void player.setVolume(Math.max(0, player.volume - 0.1));
          break;
        case "KeyM":
          void player.toggleMute();
          break;
        case "KeyF":
          if (document.fullscreenElement) {
            void document.exitFullscreen();
          } else {
            void containerRef.current?.requestFullscreen?.();
          }
          break;
        case "Escape":
          if (!document.fullscreenElement) {
            void player.closeVideo();
          }
          break;
        default:
          break;
      }
    };

    const handleFsChange = () => {
      player.setFullscreen(Boolean(document.fullscreenElement));
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("fullscreenchange", handleFsChange);
    };
  }, [active, player]);

  if (!active || !item) return null;

  if (customSlots.VideoPlayer) {
    const CustomVideoPlayer = customSlots.VideoPlayer;
    return (
      <CustomVideoPlayer
        item={item}
        playbackRate={player.playbackRate}
        aspectRatio={player.aspectRatio}
        isFullscreen={player.isFullscreen}
        isPip={player.isPip}
        onClose={() => void player.closeVideo()}
        onSetPlaybackRate={(rate) => void player.setPlaybackRate(rate)}
        onSetAspectRatio={player.setAspectRatio}
        onToggleFullscreen={() => void containerRef.current?.requestFullscreen?.()}
        onTogglePip={player.togglePip}
      />
    );
  }

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play();
    else video.pause();
  };

  const toggleFullscreen = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await containerRef.current?.requestFullscreen?.();
    }
  };

  const togglePip = async () => {
    const video = videoRef.current;
    if (!video || !("pictureInPictureEnabled" in document)) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        player.setPip(false);
      } else {
        await video.requestPictureInPicture();
        player.setPip(true);
      }
    } catch {
      player.setPip(false);
    }
  };

  const cycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(player.playbackRate);
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length] ?? 1;
    void player.setPlaybackRate(next);
  };

  const cycleAspect = () => {
    const idx = ASPECT_OPTIONS.indexOf(player.aspectRatio);
    const next = ASPECT_OPTIONS[(idx + 1) % ASPECT_OPTIONS.length] ?? "contain";
    player.setAspectRatio(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-xl sm:p-6">
      <div
        ref={containerRef}
        className="relative flex h-full max-h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-black shadow-glass-lg"
      >
        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-white">
              {item.title}
            </h2>
            <p className="text-xs text-white/60">
              Space Play/Pause · Arrows Seek/Volume · F Fullscreen · M Mute
            </p>
          </div>
          <button
            type="button"
            onClick={() => void player.closeVideo()}
            aria-label="Close video player"
            className="rounded-full border border-white/15 bg-white/10 p-2 text-white backdrop-blur-md transition hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-hidden bg-black">
          <video
            ref={videoRef}
            src={item.uri}
            autoPlay
            playsInline
            onClick={togglePlay}
            onPlay={() => player.setPlaybackState({ isPlaying: true })}
            onPause={() => player.setPlaybackState({ isPlaying: false })}
            onTimeUpdate={(e) => {
              const el = e.currentTarget;
              player.setPlaybackState({
                positionSec: el.currentTime,
                durationSec: Number.isFinite(el.duration) ? el.duration : item.duration,
              });
            }}
            onLoadedMetadata={(e) => {
              const el = e.currentTarget;
              player.setPlaybackState({
                durationSec: Number.isFinite(el.duration) ? el.duration : item.duration,
              });
            }}
            className={cn(
              "h-full w-full cursor-pointer",
              player.aspectRatio === "contain" && "object-contain",
              player.aspectRatio === "cover" && "object-cover",
              player.aspectRatio === "fill" && "object-fill",
            )}
          />
        </div>

        <div className="p-3 sm:p-4">
          <GlassCard variant="elevated" padded={false} className="space-y-2.5 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="w-11 text-right text-[11px] tabular-nums text-glass-muted">
                {formatDuration(player.positionSec)}
              </span>
              <input
                type="range"
                min={0}
                max={Math.max(1, player.durationSec)}
                step={0.5}
                value={Math.min(player.positionSec, Math.max(1, player.durationSec))}
                onChange={(e) => {
                  const sec = Number(e.target.value);
                  if (videoRef.current) videoRef.current.currentTime = sec;
                  player.setPlaybackState({ positionSec: sec });
                }}
                aria-label="Video seek bar"
                className="sagopy-range flex-1"
              />
              <span className="w-11 text-[11px] tabular-nums text-glass-muted">
                {formatDuration(player.durationSec)}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={player.isPlaying ? "Pause video" : "Play video"}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-canvas transition hover:scale-105"
                >
                  {player.isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 translate-x-0.5 fill-current" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void player.toggleMute()}
                  aria-label="Toggle mute"
                  className="rounded-full p-2 text-glass-secondary hover:bg-white/10 hover:text-white"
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
                  aria-label="Video volume"
                  className="sagopy-range w-24"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cycleSpeed}
                  className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-glass-primary transition hover:bg-white/20"
                >
                  {player.playbackRate}x
                </button>
                <button
                  type="button"
                  onClick={cycleAspect}
                  className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium capitalize text-glass-primary transition hover:bg-white/20"
                >
                  {player.aspectRatio}
                </button>
                <button
                  type="button"
                  onClick={() => void togglePip()}
                  aria-label="Picture in Picture"
                  className="rounded-full border border-white/15 bg-white/10 p-2 text-glass-primary transition hover:bg-white/20"
                >
                  <PictureInPicture2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void toggleFullscreen()}
                  aria-label="Toggle fullscreen"
                  className="rounded-full border border-white/15 bg-white/10 p-2 text-glass-primary transition hover:bg-white/20"
                >
                  {player.isFullscreen ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
