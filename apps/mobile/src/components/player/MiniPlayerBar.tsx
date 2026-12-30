import { Image, Pressable, Text, View } from "react-native";
import { GlassCard } from "@/components/ui/GlassCard";
import { mobileCustomSlots } from "@/components/custom";
import { usePlayer } from "@/hooks/usePlayer";
import { useMobileLibrary } from "@/lib/library-context";

/**
 * Persistent floating glass audio mini-player rendered above the 3-tab bar.
 */
export function MiniPlayerBar() {
  const player = usePlayer();
  const library = useMobileLibrary();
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

  const ratio =
    player.durationSec > 0
      ? Math.min(100, (player.positionSec / player.durationSec) * 100)
      : 0;
  const liked = library.likes.isLiked(item);

  return (
    <View className="absolute bottom-[64px] left-2 right-2 z-40">
      <View
        className="overflow-hidden rounded-md"
        style={{ backgroundColor: "#242424" }}
      >
        <View className="flex-row items-center gap-2.5 px-2.5 py-2">
          <View className="h-10 w-10 items-center justify-center overflow-hidden rounded bg-[#282828]">
            {item.coverUrl ? (
              <Image
                source={{ uri: item.coverUrl }}
                className="h-full w-full"
                resizeMode="cover"
              />
            ) : (
              <Text className="text-base text-[#a7a7a7]">♪</Text>
            )}
          </View>

          <View className="flex-1">
            <Text
              numberOfLines={1}
              className="text-sm font-semibold text-white"
            >
              {item.title}
            </Text>
            <Text numberOfLines={1} className="text-xs text-[#b3b3b3]">
              {item.artist}
            </Text>
          </View>

          {item.source === "online" ? (
            <View className="flex-row items-center">
              <Pressable
                onPress={() => void library.likes.toggleLike(item)}
                className="h-8 w-8 items-center justify-center rounded-full"
              >
                <Text
                  className="text-base"
                  style={{ color: liked ? "#1ed760" : "#b3b3b3" }}
                >
                  {liked ? "♥" : "♡"}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => library.promptAddToPlaylist(item)}
                className="h-8 w-8 items-center justify-center rounded-full"
              >
                <Text className="text-base text-[#b3b3b3]">+</Text>
              </Pressable>
            </View>
          ) : null}

          <View className="flex-row items-center gap-0.5">
            <Pressable
              onPress={() => void player.previous()}
              className="h-8 w-8 items-center justify-center rounded-full"
            >
              <Text className="text-sm text-[#e5e5e5]">⏮</Text>
            </Pressable>
            <Pressable
              onPress={() => void player.togglePlayPause()}
              className="h-9 w-9 items-center justify-center rounded-full bg-white"
            >
              <Text className="text-xs font-bold text-black">
                {player.isPlaying ? "❚❚" : "▶"}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void player.next()}
              className="h-8 w-8 items-center justify-center rounded-full"
            >
              <Text className="text-sm text-[#e5e5e5]">⏭</Text>
            </Pressable>
          </View>
        </View>

        <View className="h-[2px] w-full bg-white/20">
          <View
            style={{ width: `${ratio}%`, backgroundColor: "#ffffff" }}
            className="h-full"
          />
        </View>
      </View>
    </View>
  );
}
