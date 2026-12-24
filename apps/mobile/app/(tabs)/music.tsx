import { useEffect } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { MediaItem } from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { MediaRowItem } from "@/components/player/MediaRowItem";
import { useLocalMedia } from "@/hooks/useLocalMedia";
import { usePlayer } from "@/hooks/usePlayer";

export default function LocalMusicScreen() {
  const player = usePlayer();
  const localMedia = useLocalMedia();

  useEffect(() => {
    if (localMedia.audioItems.length === 0) {
      void localMedia.scanAudioPage(true);
    }
  }, []);

  const handlePlay = (item: MediaItem) => {
    if (player.currentItem?.id === item.id) {
      void player.togglePlayPause();
      return;
    }
    void player.playMedia(item, localMedia.filteredAudio);
  };

  return (
    <SafeAreaView edges={["top"]} className="flex-1 px-4">
      <View className="mb-4 mt-2 flex-row items-center justify-between">
        <View>
          <Text className="text-xl font-bold text-glass-primary">
            Local Music
          </Text>
          <Text className="text-xs text-glass-muted">
            {localMedia.audioItems.length} cached audio files
          </Text>
        </View>
        <Pressable
          onPress={() => void localMedia.scanAudioPage(true)}
          className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5"
        >
          <Text className="text-xs font-medium text-glass-primary">Rescan</Text>
        </Pressable>
      </View>

      <GlassCard variant="subtle" padded={false} className="mb-3 px-4 py-2.5">
        <TextInput
          value={localMedia.searchQuery}
          onChangeText={localMedia.setSearchQuery}
          placeholder="Filter device audio..."
          placeholderTextColor="rgba(248,250,252,0.48)"
          className="text-sm text-glass-primary"
        />
      </GlassCard>

      {localMedia.permissionStatus === "denied" ? (
        <GlassCard variant="subtle" className="items-center gap-3 py-8">
          <Text className="text-center text-sm text-glass-secondary">
            Allow audio media permission to browse your device library.
          </Text>
          <Pressable
            onPress={() => void localMedia.scanAudioPage(true)}
            className="rounded-full bg-white px-5 py-2"
          >
            <Text className="text-xs font-semibold text-black">Grant Access</Text>
          </Pressable>
        </GlassCard>
      ) : (
        <FlatList
          data={localMedia.filteredAudio}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 170 }}
          showsVerticalScrollIndicator={false}
          onEndReached={() => {
            if (localMedia.hasMoreAudio && !localMedia.isScanningAudio) {
              void localMedia.scanAudioPage(false);
            }
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            localMedia.isScanningAudio ? (
              <ActivityIndicator className="my-4" color="#14b8a6" />
            ) : null
          }
          renderItem={({ item }) => (
            <MediaRowItem
              item={item}
              isActive={player.currentItem?.id === item.id}
              isPlaying={player.isPlaying}
              onPress={handlePlay}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}
