import { useEffect, useRef } from "react";
import {
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { VideoView, useVideoPlayer } from "expo-video";
import {
  formatDuration,
  type PlaybackRate,
  type VideoAspectRatio,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { mobileCustomSlots } from "@/components/custom";
import { usePlayer } from "@/hooks/usePlayer";

const SPEED_OPTIONS: PlaybackRate[] = [0.5, 0.75, 1, 1.25, 1.5, 2];
const ASPECT_OPTIONS: VideoAspectRatio[] = ["contain", "cover", "fill"];

function VideoPlayerContent() {
  const playerState = usePlayer();
  const item = playerState.currentItem;
  const videoViewRef = useRef<VideoView | null>(null);
  const lastTapRef = useRef(0);

  const videoPlayer = useVideoPlayer(item?.uri ?? "", (p) => {
    p.loop = false;
    p.playbackRate = playerState.playbackRate;
    p.play();
  });

  useEffect(() => {
    videoPlayer.playbackRate = playerState.playbackRate;
  }, [playerState.playbackRate, videoPlayer]);

  // Poll position cleanly to avoid SDK 52 native muted/time event feedback loops.
  const setPlaybackState = playerState.setPlaybackState;
  const fallbackDuration = item?.duration || 0;
  useEffect(() => {
    const id = setInterval(() => {
      try {
        setPlaybackState({
          positionSec: videoPlayer.currentTime || 0,
          durationSec: videoPlayer.duration || fallbackDuration,
          isPlaying: videoPlayer.playing,
        });
      } catch {
        // Player may be releasing during modal close.
      }
    }, 500);
    return () => clearInterval(id);
  }, [fallbackDuration, setPlaybackState, videoPlayer]);

  // Horizontal swipe gesture seeks ±10s cleanly across the video surface.
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_evt, gesture) =>
        Math.abs(gesture.dx) > 24 && Math.abs(gesture.dy) < 20,
      onPanResponderRelease: (_evt, gesture) => {
        const deltaSec = Math.round(gesture.dx / 15);
        if (Math.abs(deltaSec) >= 2) {
          const next = Math.max(
            0,
            Math.min(
              videoPlayer.duration || Number.MAX_SAFE_INTEGER,
              (videoPlayer.currentTime || 0) + deltaSec,
            ),
          );
          videoPlayer.currentTime = next;
          playerState.setPlaybackState({ positionSec: next });
        }
      },
    }),
  ).current;

  if (!item) return null;

  if (mobileCustomSlots.VideoPlayer) {
    const CustomVideoPlayer = mobileCustomSlots.VideoPlayer;
    return (
      <CustomVideoPlayer
        item={item}
        playbackRate={playerState.playbackRate}
        aspectRatio={playerState.aspectRatio}
        onClose={() => void playerState.closeVideo()}
        onSetPlaybackRate={(rate) => void playerState.setPlaybackRate(rate)}
        onSetAspectRatio={playerState.setAspectRatio}
      />
    );
  }

  const togglePlay = () => {
    if (videoPlayer.playing) {
      videoPlayer.pause();
    } else {
      videoPlayer.play();
    }
  };

  const handleSurfacePress = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      togglePlay();
    }
    lastTapRef.current = now;
  };

  const cycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(playerState.playbackRate);
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length] ?? 1;
    void playerState.setPlaybackRate(next);
  };

  const cycleAspect = () => {
    const idx = ASPECT_OPTIONS.indexOf(playerState.aspectRatio);
    const next = ASPECT_OPTIONS[(idx + 1) % ASPECT_OPTIONS.length] ?? "contain";
    playerState.setAspectRatio(next);
  };

  const ratio =
    playerState.durationSec > 0
      ? Math.min(100, (playerState.positionSec / playerState.durationSec) * 100)
      : 0;

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.titleWrap}>
          <Text numberOfLines={1} style={styles.title}>
            {item.title}
          </Text>
          <Text style={styles.subtitle}>
            Double-tap Play/Pause · Swipe left/right to seek
          </Text>
        </View>
        <Pressable
          onPress={() => void playerState.closeVideo()}
          style={styles.closeBtn}
        >
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
      </View>

      <View style={styles.videoWrap} {...panResponder.panHandlers}>
        <VideoView
          ref={videoViewRef}
          player={videoPlayer}
          contentFit={playerState.aspectRatio}
          allowsFullscreen
          allowsPictureInPicture
          nativeControls={false}
          style={StyleSheet.absoluteFill}
        />
        <Pressable onPress={handleSurfacePress} style={StyleSheet.absoluteFill} />
      </View>

      <View style={styles.controlsWrap}>
        <GlassCard variant="elevated" className="gap-3">
          <View className="flex-row items-center gap-2">
            <Text className="w-11 text-[11px] text-glass-muted">
              {formatDuration(playerState.positionSec)}
            </Text>
            <View className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">
              <View
                style={{
                  width: `${ratio}%`,
                  backgroundColor: playerState.ambientColor,
                }}
                className="h-full"
              />
            </View>
            <Text className="w-11 text-right text-[11px] text-glass-muted">
              {formatDuration(playerState.durationSec)}
            </Text>
          </View>

          <View className="flex-row items-center justify-between">
            <Pressable
              onPress={togglePlay}
              className="rounded-full bg-white px-5 py-2"
            >
              <Text className="text-xs font-semibold text-black">
                {playerState.isPlaying ? "Pause" : "Play"}
              </Text>
            </Pressable>

            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={cycleSpeed}
                className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5"
              >
                <Text className="text-xs font-medium text-glass-primary">
                  {playerState.playbackRate}x
                </Text>
              </Pressable>
              <Pressable
                onPress={cycleAspect}
                className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5"
              >
                <Text className="text-xs font-medium capitalize text-glass-primary">
                  {playerState.aspectRatio}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => void videoViewRef.current?.startPictureInPicture()}
                className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5"
              >
                <Text className="text-xs font-medium text-glass-primary">PiP</Text>
              </Pressable>
              <Pressable
                onPress={() => void videoViewRef.current?.enterFullscreen()}
                className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5"
              >
                <Text className="text-xs font-medium text-glass-primary">Full</Text>
              </Pressable>
            </View>
          </View>
        </GlassCard>
      </View>
    </View>
  );
}

/**
 * Hardware-accelerated local video modal powered by `expo-video`.
 */
export function VideoPlayerModal() {
  const { isVideoMode, currentItem, closeVideo } = usePlayer();
  const visible = Boolean(isVideoMode && currentItem);

  return (
    <Modal
      visible={visible}
      animationType="fade"
      presentationStyle="fullScreen"
      onRequestClose={() => void closeVideo()}
    >
      {visible ? <VideoPlayerContent /> : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 52,
    paddingHorizontal: 18,
    paddingBottom: 12,
    zIndex: 10,
  },
  titleWrap: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "600",
  },
  subtitle: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 11,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
  videoWrap: {
    flex: 1,
    backgroundColor: "#000000",
  },
  controlsWrap: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    paddingTop: 12,
  },
});
