"use client";

import {
  usePlayerStore,
  type MediaItem,
  type Track,
} from "@sagopy/shared";

/**
 * Unified UI-agnostic player facade hook for Web.
 * Handles Online Streams, Local Audio, and Local Videos via one Zustand store.
 */
export function usePlayer() {
  const currentItem = usePlayerStore((s) => s.currentItem);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isBuffering = usePlayerStore((s) => s.isBuffering);
  const positionSec = usePlayerStore((s) => s.positionSec);
  const bufferedSec = usePlayerStore((s) => s.bufferedSec);
  const durationSec = usePlayerStore((s) => s.durationSec);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const isShuffled = usePlayerStore((s) => s.isShuffled);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const audioQuality = usePlayerStore((s) => s.audioQuality);
  const playbackRate = usePlayerStore((s) => s.playbackRate);
  const isVideoMode = usePlayerStore((s) => s.isVideoMode);
  const isFullscreen = usePlayerStore((s) => s.isFullscreen);
  const isPip = usePlayerStore((s) => s.isPip);
  const aspectRatio = usePlayerStore((s) => s.aspectRatio);
  const ambientColor = usePlayerStore((s) => s.ambientColor);
  const error = usePlayerStore((s) => s.error);

  const playMedia = usePlayerStore((s) => s.playMedia);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const pause = usePlayerStore((s) => s.pause);
  const resume = usePlayerStore((s) => s.resume);
  const playNext = usePlayerStore((s) => s.playNext);
  const playPrevious = usePlayerStore((s) => s.playPrevious);
  const seek = usePlayerStore((s) => s.seek);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const setPlaybackRate = usePlayerStore((s) => s.setPlaybackRate);
  const setAspectRatio = usePlayerStore((s) => s.setAspectRatio);
  const toggleFullscreen = usePlayerStore((s) => s.toggleFullscreen);
  const setFullscreen = usePlayerStore((s) => s.setFullscreen);
  const togglePip = usePlayerStore((s) => s.togglePip);
  const setPip = usePlayerStore((s) => s.setPip);
  const closeVideo = usePlayerStore((s) => s.closeVideo);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeatMode = usePlayerStore((s) => s.cycleRepeatMode);
  const setAudioQuality = usePlayerStore((s) => s.setAudioQuality);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const clearQueue = usePlayerStore((s) => s.clearQueue);
  const setPlaybackState = usePlayerStore((s) => s.setPlaybackState);
  const clearError = usePlayerStore((s) => s.clearError);
  const registerAdapter = usePlayerStore((s) => s.registerAdapter);
  const unregisterAdapter = usePlayerStore((s) => s.unregisterAdapter);

  const progressRatio = durationSec > 0 ? Math.min(1, positionSec / durationSec) : 0;

  return {
    currentItem,
    currentTrack,
    queue,
    currentIndex,
    isPlaying,
    isBuffering,
    positionSec,
    bufferedSec,
    durationSec,
    progressRatio,
    volume,
    isMuted,
    isShuffled,
    repeatMode,
    audioQuality,
    playbackRate,
    isVideoMode,
    isFullscreen,
    isPip,
    aspectRatio,
    ambientColor,
    error,
    playMedia: (item: MediaItem, nextQueue?: MediaItem[]) =>
      playMedia(item, nextQueue),
    play: (track: Track, nextQueue?: Track[]) => playTrack(track, nextQueue),
    togglePlayPause,
    pause,
    resume,
    next: () => playNext(false),
    previous: playPrevious,
    seek,
    setVolume,
    toggleMute,
    setPlaybackRate,
    setAspectRatio,
    toggleFullscreen,
    setFullscreen,
    togglePip,
    setPip,
    closeVideo,
    toggleShuffle,
    cycleRepeatMode,
    setAudioQuality,
    addToQueue,
    removeFromQueue,
    clearQueue,
    setPlaybackState,
    clearError,
    registerAdapter,
    unregisterAdapter,
  };
}
