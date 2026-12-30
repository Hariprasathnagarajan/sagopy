import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { translate } from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { mobileCustomSlots } from "@/components/custom";
import { usePlayer } from "@/hooks/usePlayer";
import { useMobileLibrary } from "@/lib/library-context";
import { NowPlayingModal } from "./NowPlayingModal";

/**
 * Compact elevated Liquid Glass mini-player docked cleanly above the floating tab bar.
 */
export function MiniPlayerBar() {
  const player = usePlayer();
  const library = useMobileLibrary();
  const [expanded, setExpanded] = useState(false);
  const item = player.currentItem;

  if (!item) return null;

  if (mobileCustomSlots.MiniPlayer) {
    const CustomMini = mobileCustomSlots.MiniPlayer;
    return (
      <View className="absolute bottom-24 left-4 right-4 z-40">
        <CustomMini
          item={item}
          isPlaying={player.isPlaying}
          positionSec={player.positionSec}
          durationSec={player.durationSec}
          onTogglePlay={() => void player.togglePlayPause()}
          onNext={() => void player.next()}
          onPrevious={() => void player.previous()}
        />
      </View>
    );
  }

  const uiLang = library.connect.profile?.uiLanguage ?? "en";
  const ratio =
    player.durationSec > 0
      ? Math.min(100, (player.positionSec / player.durationSec) * 100)
      : 0;
  const liked = library.likes.isLiked(item);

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
    <>
      <View className="absolute bottom-[82px] left-4 right-4 z-40">
        <GlassCard variant="elevated" padded={false} className="overflow-hidden rounded-2xl">
          <Pressable
            onPress={() => setExpanded(true)}
            className="h-[54px] flex-row items-center gap-2.5 px-2.5"
          >
            <View className="h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-white/10">
              {item.coverUrl ? (
                <Image
                  source={{ uri: item.coverUrl }}
                  className="h-full w-full"
                  resizeMode="cover"
                />
              ) : (
                <Text className="text-base text-glass-secondary">♪</Text>
              )}
            </View>

            <View className="min-w-0 flex-1">
              <Text
                numberOfLines={1}
                className="text-[13px] font-semibold text-glass-primary"
              >
                {item.title}
              </Text>
              <Text numberOfLines={1} className="text-[11px] text-glass-secondary">
                {activeOtherDevice
                  ? `${translate(uiLang, "connect_playing_on")} ${activeOtherDevice.name}`
                  : item.artist}
              </Text>
            </View>

            {item.source === "online" ? (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  void library.likes.toggleLike(item);
                }}
                hitSlop={8}
                className="h-8 w-8 items-center justify-center rounded-full"
              >
                <Text
                  className={`text-base ${
                    liked ? "text-accent" : "text-glass-muted"
                  }`}
                >
                  {liked ? "♥" : "♡"}
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                void player.togglePlayPause();
              }}
              hitSlop={8}
              className="h-9 w-9 items-center justify-center rounded-full bg-white"
            >
              <Text className="text-xs font-bold text-black">
                {player.isPlaying ? "❚❚" : "▶"}
              </Text>
            </Pressable>
          </Pressable>

          <View className="h-[2px] w-full bg-white/12">
            <View
              style={{ width: `${ratio}%`, backgroundColor: player.ambientColor }}
              className="h-full"
            />
          </View>
        </GlassCard>
      </View>

      <NowPlayingModal
        visible={expanded}
        onClose={() => setExpanded(false)}
      />
    </>
  );
}
