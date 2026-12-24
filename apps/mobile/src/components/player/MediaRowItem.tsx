import { Image, Pressable, Text, View } from "react-native";
import { formatDuration, type MediaItem } from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { mobileCustomSlots } from "@/components/custom";

export interface MediaRowItemProps {
  item: MediaItem;
  isActive: boolean;
  isPlaying: boolean;
  isLiked?: boolean;
  onPress: (item: MediaItem) => void;
  onToggleLike?: (item: MediaItem) => void;
  onAddToPlaylist?: (item: MediaItem) => void;
}

export function MediaRowItem({
  item,
  isActive,
  isPlaying,
  isLiked = false,
  onPress,
  onToggleLike,
  onAddToPlaylist,
}: MediaRowItemProps) {
  if (mobileCustomSlots.MediaRow) {
    const CustomRow = mobileCustomSlots.MediaRow;
    return (
      <CustomRow
        item={item}
        isActive={isActive}
        isPlaying={isPlaying}
        onPress={onPress}
      />
    );
  }

  return (
    <Pressable onPress={() => onPress(item)} className="mb-2.5">
      <GlassCard
        variant={isActive ? "elevated" : "default"}
        padded={false}
        className="flex-row items-center gap-3 px-3 py-2.5"
      >
        <View className="h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/10">
          {item.coverUrl ? (
            <Image
              source={{ uri: item.coverUrl }}
              className="h-full w-full"
              resizeMode="cover"
            />
          ) : (
            <Text className="text-lg text-glass-secondary">♪</Text>
          )}
        </View>

        <View className="flex-1">
          <Text
            numberOfLines={1}
            className="text-sm font-semibold text-glass-primary"
          >
            {item.title}
          </Text>
          <Text
            numberOfLines={1}
            className="mt-0.5 text-xs text-glass-secondary"
          >
            {item.artist} · {item.source === "online" ? "Stream" : "Local"}
          </Text>
        </View>

        <View className="flex-row items-center gap-1">
          {item.source === "online" && onToggleLike ? (
            <Pressable
              onPress={() => onToggleLike(item)}
              hitSlop={8}
              className="h-8 w-8 items-center justify-center rounded-full"
            >
              <Text
                className={`text-base ${
                  isLiked ? "text-accent" : "text-glass-muted"
                }`}
              >
                {isLiked ? "♥" : "♡"}
              </Text>
            </Pressable>
          ) : null}
          {item.source === "online" && onAddToPlaylist ? (
            <Pressable
              onPress={() => onAddToPlaylist(item)}
              hitSlop={8}
              className="h-8 w-8 items-center justify-center rounded-full"
            >
              <Text className="text-lg text-glass-muted">+</Text>
            </Pressable>
          ) : null}
          <Text className="w-9 text-right text-xs text-glass-muted">
            {isActive ? (isPlaying ? "❚❚" : "▶") : formatDuration(item.duration)}
          </Text>
        </View>
      </GlassCard>
    </Pressable>
  );
}
