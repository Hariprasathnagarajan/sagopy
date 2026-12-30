import { useState } from "react";
import { Image, Modal, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { formatDuration, translate } from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { usePlayer } from "@/hooks/usePlayer";
import { useMobileLibrary } from "@/lib/library-context";
import { DevicesModal } from "./DevicesModal";

export interface NowPlayingModalProps {
  visible: boolean;
  onClose: () => void;
}

export function NowPlayingModal({ visible, onClose }: NowPlayingModalProps) {
  const player = usePlayer();
  const library = useMobileLibrary();
  const [devicesOpen, setDevicesOpen] = useState(false);

  const item = player.currentItem;
  if (!item) return null;

  const uiLang = library.connect.profile?.uiLanguage ?? "en";
  const liked = library.likes.isLiked(item);
  const ratio =
    player.durationSec > 0
      ? Math.min(100, (player.positionSec / player.durationSec) * 100)
      : 0;

  const activeDevice =
    library.connect.devices.find(
      (d) =>
        d.id === library.connect.playbackState?.activeDeviceId || d.isActive,
    ) ?? null;
  const activeOtherDevice =
    activeDevice && activeDevice.id !== library.connect.myDevice?.id
      ? activeDevice
      : null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-[#090b0f]">
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: -80,
            left: -60,
            width: 340,
            height: 340,
            borderRadius: 170,
            backgroundColor: player.ambientColor,
            opacity: 0.22,
          }}
        />
        <SafeAreaView className="flex-1 justify-between px-5 py-4">
          {/* Header */}
          <View className="flex-row items-center justify-between">
            <Pressable
              onPress={onClose}
              className="h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10"
            >
              <Text className="text-base text-white">⌄</Text>
            </Pressable>
            <Text className="text-xs font-medium text-glass-secondary">
              {item.source === "online" ? "Now playing" : "On device"}
            </Text>
            <View className="w-9" />
          </View>

          {/* Proportional Artwork */}
          <View className="items-center justify-center py-4">
            <View
              className="aspect-square w-[74%] max-w-[300px] overflow-hidden rounded-3xl border border-white/20 bg-white/8"
              style={{
                shadowColor: player.ambientColor,
                shadowOpacity: 0.35,
                shadowRadius: 28,
                elevation: 10,
              }}
            >
              {item.coverUrl ? (
                <Image
                  source={{ uri: item.coverUrl }}
                  className="h-full w-full"
                  resizeMode="cover"
                />
              ) : (
                <View className="flex-1 items-center justify-center">
                  <Text className="text-5xl text-glass-secondary">♪</Text>
                </View>
              )}
            </View>
          </View>

          {/* Controls Glass Card */}
          <GlassCard variant="elevated" className="gap-4 rounded-3xl p-4">
            <View className="flex-row items-center justify-between gap-3">
              <View className="min-w-0 flex-1">
                <Text
                  numberOfLines={1}
                  className="text-lg font-bold text-white"
                >
                  {item.title}
                </Text>
                <Text
                  numberOfLines={1}
                  className="mt-0.5 text-xs text-glass-secondary"
                >
                  {item.artist}
                </Text>
              </View>
              {item.source === "online" ? (
                <Pressable
                  onPress={() => void library.likes.toggleLike(item)}
                  hitSlop={8}
                  className="h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/8"
                >
                  <Text
                    className={`text-lg ${
                      liked ? "text-accent" : "text-glass-muted"
                    }`}
                  >
                    {liked ? "♥" : "♡"}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {/* Scrubber Strip */}
            <View className="gap-1.5">
              <View className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                <View
                  style={{
                    width: `${ratio}%`,
                    backgroundColor: player.ambientColor,
                  }}
                  className="h-full rounded-full"
                />
              </View>
              <View className="flex-row justify-between">
                <Text
                  className="text-[11px] text-glass-muted"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {formatDuration(player.positionSec)}
                </Text>
                <Text
                  className="text-[11px] text-glass-muted"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {formatDuration(player.durationSec)}
                </Text>
              </View>
            </View>

            {/* Transport Buttons */}
            <View className="flex-row items-center justify-between px-2">
              <Pressable
                onPress={player.toggleShuffle}
                hitSlop={8}
                className="p-2"
              >
                <Text
                  className={`text-sm font-semibold ${
                    player.isShuffled ? "text-accent" : "text-glass-muted"
                  }`}
                >
                  ⇄
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void player.previous()}
                hitSlop={8}
                className="h-11 w-11 items-center justify-center rounded-full bg-white/10"
              >
                <Text className="text-base text-white">⏮</Text>
              </Pressable>

              <Pressable
                onPress={() => void player.togglePlayPause()}
                className="h-14 w-14 items-center justify-center rounded-full bg-accent"
              >
                <Text className="text-base font-bold text-canvas">
                  {player.isPlaying ? "❚❚" : "▶"}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void player.next()}
                hitSlop={8}
                className="h-11 w-11 items-center justify-center rounded-full bg-white/10"
              >
                <Text className="text-base text-white">⏭</Text>
              </Pressable>

              <Pressable
                onPress={player.cycleRepeatMode}
                hitSlop={8}
                className="p-2"
              >
                <Text
                  className={`text-sm font-semibold ${
                    player.repeatMode !== "off"
                      ? "text-accent"
                      : "text-glass-muted"
                  }`}
                >
                  {player.repeatMode === "one" ? "↻1" : "↻"}
                </Text>
              </Pressable>
            </View>

            {/* Quiet Device Pill */}
            <Pressable
              onPress={() => setDevicesOpen(true)}
              className="flex-row items-center justify-center gap-1.5 self-center rounded-full border border-white/12 bg-white/[0.06] px-3.5 py-1.5"
            >
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: "#34d399",
                }}
              />
              <Text className="text-xs font-medium text-glass-secondary">
                {activeOtherDevice
                  ? `${translate(uiLang, "connect_playing_on")} ${activeOtherDevice.name}`
                  : translate(uiLang, "connect_this_device")}
              </Text>
            </Pressable>
          </GlassCard>
        </SafeAreaView>

        <DevicesModal
          visible={devicesOpen}
          onClose={() => setDevicesOpen(false)}
          uiLanguage={uiLang}
          devices={library.connect.devices}
          myDeviceId={library.connect.myDevice?.id}
          activeDeviceId={library.connect.playbackState?.activeDeviceId}
          isAuthenticated={library.auth.isAuthenticated}
          isPlaying={player.isPlaying}
          volume={player.volume}
          onSetVolume={(v) => void player.setVolume(v)}
          onOpenAuth={() => {
            setDevicesOpen(false);
            onClose();
            library.openAuthModal();
          }}
          onTransfer={(deviceId) =>
            void library.connect.transferToDevice(deviceId)
          }
          onRenameDevice={(deviceId, name) =>
            library.connect.renameDevice(deviceId, name)
          }
          onRemoveDevice={(deviceId) =>
            library.connect.removeDevice(deviceId)
          }
        />
      </View>
    </Modal>
  );
}
