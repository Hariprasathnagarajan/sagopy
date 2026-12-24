import { useEffect } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { formatDuration, type MediaItem } from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { mobileCustomSlots } from "@/components/custom";
import { useLocalMedia } from "@/hooks/useLocalMedia";
import { usePlayer } from "@/hooks/usePlayer";

export default function LocalVideosScreen() {
  const player = usePlayer();
  const localMedia = useLocalMedia();

  useEffect(() => {
    if (localMedia.videoItems.length === 0) {
      void localMedia.scanVideoPage(true);
    }
  }, []);

  const handlePlay = (item: MediaItem) => {
    void player.playMedia(item, localMedia.filteredVideos);
  };

  return (
    <SafeAreaView edges={["top"]} className="flex-1 px-4">
      <View className="mb-4 mt-2 flex-row items-center justify-between">
        <View>
          <Text className="text-xl font-bold text-glass-primary">
            Local Videos
          </Text>
          <Text className="text-xs text-glass-muted">
            {localMedia.videoItems.length} videos · cached thumbnails
          </Text>
        </View>
        <Pressable
          onPress={() => void localMedia.scanVideoPage(true)}
          className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5"
        >
          <Text className="text-xs font-medium text-glass-primary">Rescan</Text>
        </Pressable>
      </View>

      {localMedia.permissionStatus === "denied" ? (
        <GlassCard variant="subtle" className="items-center gap-3 py-8">
          <Text className="text-center text-sm text-glass-secondary">
            Allow video media permission to browse device videos.
          </Text>
          <Pressable
            onPress={() => void localMedia.scanVideoPage(true)}
            className="rounded-full bg-white px-5 py-2"
          >
            <Text className="text-xs font-semibold text-black">Grant Access</Text>
          </Pressable>
        </GlassCard>
      ) : (
        <FlatList
          data={localMedia.filteredVideos}
          numColumns={2}
          keyExtractor={(item) => item.id}
          columnWrapperStyle={{ gap: 12, marginBottom: 12 }}
          contentContainerStyle={{ paddingBottom: 170 }}
          showsVerticalScrollIndicator={false}
          onEndReached={() => {
            if (localMedia.hasMoreVideo && !localMedia.isScanningVideo) {
              void localMedia.scanVideoPage(false);
            }
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            localMedia.isScanningVideo ? (
              <ActivityIndicator className="my-4" color="#14b8a6" />
            ) : null
          }
          renderItem={({ item }) => {
            const isActive = player.currentItem?.id === item.id;
            if (mobileCustomSlots.VideoCard) {
              const CustomVideoCard = mobileCustomSlots.VideoCard;
              return (
                <View className="flex-1">
                  <CustomVideoCard
                    item={item}
                    isActive={isActive}
                    isPlaying={isActive && player.isPlaying}
                    onPress={handlePlay}
                  />
                </View>
              );
            }
            return (
              <Pressable
                onPress={() => handlePlay(item)}
                className="flex-1"
              >
                <GlassCard padded={false} className="overflow-hidden">
                  <View className="aspect-video w-full items-center justify-center bg-black/50">
                    {item.coverUrl ? (
                      <Image
                        source={{ uri: item.coverUrl }}
                        className="h-full w-full"
                        resizeMode="cover"
                      />
                    ) : (
                      <Text className="text-xl text-glass-muted">▶</Text>
                    )}
                    <View className="absolute bottom-1.5 right-1.5 rounded bg-black/75 px-1.5 py-0.5">
                      <Text className="text-[10px] font-medium text-white">
                        {formatDuration(item.duration)}
                      </Text>
                    </View>
                  </View>
                  <View className="p-2.5">
                    <Text
                      numberOfLines={1}
                      className="text-xs font-medium text-glass-primary"
                    >
                      {item.title}
                    </Text>
                  </View>
                </GlassCard>
              </Pressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}
