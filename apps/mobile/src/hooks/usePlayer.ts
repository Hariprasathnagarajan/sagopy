import { usePlayerStore, type MediaItem, type Track } from "@sagopy/shared";

/**
 * Unified UI-agnostic mobile audio player hook sharing the same Zustand store as Web.
 */
export function usePlayer() {
  const currentItem = usePlayerStore((s) => s.currentItem);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const queue = usePlayerStore((s) => s.queue);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isBuffering = usePlayerStore((s) => s.isBuffering);
  const positionSec = usePlayerStore((s) => s.positionSec);
  const durationSec = usePlayerStore((s) => s.durationSec);
  const volume = usePlayerStore((s) => s.volume);
  const isShuffled = usePlayerStore((s) => s.isShuffled);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const audioQuality = usePlayerStore((s) => s.audioQuality);
  const playbackRate = usePlayerStore((s) => s.playbackRate);
  const ambientColor = usePlayerStore((s) => s.ambientColor);
  const error = usePlayerStore((s) => s.error);

  const playMedia = usePlayerStore((s) => s.playMedia);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const playNext = usePlayerStore((s) => s.playNext);
  const playPrevious = usePlayerStore((s) => s.playPrevious);
  const seek = usePlayerStore((s) => s.seek);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const setPlaybackRate = usePlayerStore((s) => s.setPlaybackRate);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeatMode = usePlayerStore((s) => s.cycleRepeatMode);
  const setAudioQuality = usePlayerStore((s) => s.setAudioQuality);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const setPlaybackState = usePlayerStore((s) => s.setPlaybackState);
  const registerAdapter = usePlayerStore((s) => s.registerAdapter);
  const unregisterAdapter = usePlayerStore((s) => s.unregisterAdapter);

  return {
    currentItem,
    currentTrack,
    queue,
    isPlaying,
    isBuffering,
    positionSec,
    durationSec,
    volume,
    isShuffled,
    repeatMode,
    audioQuality,
    playbackRate,
    ambientColor,
    error,
    playMedia: (item: MediaItem, nextQueue?: MediaItem[]) =>
      playMedia(item, nextQueue),
    play: (track: Track, nextQueue?: Track[]) => playTrack(track, nextQueue),
    togglePlayPause,
    next: () => playNext(false),
    previous: playPrevious,
    seek,
    setVolume,
    setPlaybackRate,
    toggleShuffle,
    cycleRepeatMode,
    setAudioQuality,
    addToQueue,
    setPlaybackState,
    registerAdapter,
    unregisterAdapter,
  };
}
