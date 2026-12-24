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

  if (!item || player.isVideoMode) return null;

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
    <View className="absolute bottom-24 left-4 right-4 z-40">
      <GlassCard variant="elevated" padded={false} className="overflow-hidden">
        <View className="flex-row items-center gap-2.5 px-3.5 py-2.5">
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

          <View className="flex-1">
            <Text
              numberOfLines={1}
              className="text-sm font-semibold text-glass-primary"
            >
              {item.title}
            </Text>
            <Text numberOfLines={1} className="text-xs text-glass-secondary">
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
                  className={`text-base ${
                    liked ? "text-accent" : "text-glass-muted"
                  }`}
                >
                  {liked ? "♥" : "♡"}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => library.promptAddToPlaylist(item)}
                className="h-8 w-8 items-center justify-center rounded-full"
              >
                <Text className="text-base text-glass-muted">+</Text>
              </Pressable>
            </View>
          ) : null}

          <View className="flex-row items-center gap-0.5">
            <Pressable
              onPress={() => void player.previous()}
              className="h-8 w-8 items-center justify-center rounded-full"
            >
              <Text className="text-sm text-glass-secondary">⏮</Text>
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
              <Text className="text-sm text-glass-secondary">⏭</Text>
            </Pressable>
          </View>
        </View>

        <View className="h-0.5 w-full bg-white/10">
          <View
            style={{ width: `${ratio}%`, backgroundColor: player.ambientColor }}
            className="h-full"
          />
        </View>
      </GlassCard>
    </View>
  );
}
