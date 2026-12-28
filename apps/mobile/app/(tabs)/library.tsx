import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  formatDuration,
  trackToMediaItem,
  type LibraryTrack,
  type Track,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { apiRequest } from "@/lib/api-client";
import { useMobileLibrary } from "@/lib/library-context";
import { usePlayer } from "@/hooks/usePlayer";

type LibraryTab = "likes" | "playlists" | "history";

export default function LibraryScreen() {
  const library = useMobileLibrary();
  const player = usePlayer();
  const [section, setSection] = useState<LibraryTab>("likes");
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [loadingTrackId, setLoadingTrackId] = useState<string | null>(null);

  const playLibraryTrack = async (track: LibraryTrack) => {
    setLoadingTrackId(track.jiosaavnId);
    try {
      const fullTrack = await apiRequest<Track>(
        `/api/song/${encodeURIComponent(track.jiosaavnId)}`,
      );
      const item = trackToMediaItem(fullTrack, player.audioQuality);
      await player.playMedia(item, [item]);
    } catch (err) {
      Alert.alert(
        "Playback unavailable",
        err instanceof Error ? err.message : "Could not load track.",
      );
    } finally {
      setLoadingTrackId(null);
    }
  };

  const handleCreatePlaylist = async () => {
    const trimmed = newPlaylistName.trim();
    if (!trimmed) return;
    await library.playlists.createPlaylist({ name: trimmed, isPublic: false });
    setNewPlaylistName("");
  };

  const renderTrackRow = (track: LibraryTrack, key: string, trailing?: React.ReactNode) => {
    const isLoading = loadingTrackId === track.jiosaavnId;
    return (
      <GlassCard key={key} variant="subtle" padded={false} className="mb-2 rounded-2xl p-3">
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => void playLibraryTrack(track)}
            disabled={isLoading}
            className="flex-1 flex-row items-center gap-3"
          >
            {track.imageUrl ? (
              <Image
                source={{ uri: track.imageUrl }}
                className="h-11 w-11 rounded-xl bg-white/10"
              />
            ) : (
              <View className="h-11 w-11 items-center justify-center rounded-xl bg-white/10">
                <Text className="text-base text-glass-muted">♪</Text>
              </View>
            )}
            <View className="min-w-0 flex-1">
              <Text
                numberOfLines={1}
                className="text-sm font-medium text-glass-primary"
              >
                {track.title}
              </Text>
              <Text
                numberOfLines={1}
                className="text-xs text-glass-secondary"
              >
                {track.artistName}
              </Text>
            </View>
          </Pressable>
          {isLoading ? (
            <ActivityIndicator size="small" color="#14b8a6" />
          ) : (
            <Text className="text-[11px] text-glass-muted">
              {formatDuration(track.durationSec)}
            </Text>
          )}
          {trailing}
        </View>
      </GlassCard>
    );
  };

  return (
    <SafeAreaView edges={["top"]} className="flex-1 px-4">
      <View className="mb-4 mt-2">
        <Text className="text-xl font-bold text-glass-primary">Your Library</Text>
        <Text className="text-xs text-glass-muted">
          Liked songs, playlists, and listening history
        </Text>
      </View>

      {!library.auth.isAuthenticated ? (
        <GlassCard variant="elevated" className="items-center gap-3 rounded-3xl p-6">
          <Text className="text-center text-sm text-glass-secondary">
            Sign in to sync your Liked Songs, Playlists, and History across Web & Mobile.
          </Text>
          <Pressable
            onPress={library.openAuthModal}
            className="rounded-full bg-accent px-6 py-2.5"
          >
            <Text className="text-sm font-semibold text-canvas">Sign in</Text>
          </Pressable>
        </GlassCard>
      ) : (
        <>
          <View className="mb-4 flex-row rounded-full border border-white/10 bg-white/5 p-1">
            {([
              { key: "likes", label: "Liked" },
              { key: "playlists", label: "Playlists" },
              { key: "history", label: "History" },
            ] as const).map((tab) => {
              const active = section === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => {
                    setSection(tab.key);
                    if (tab.key !== "playlists") {
                      library.playlists.setActivePlaylist(null);
                    }
                  }}
                  className={`flex-1 items-center rounded-full py-2 ${
                    active ? "bg-white/15" : ""
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      active ? "text-glass-primary" : "text-glass-secondary"
                    }`}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 170 }}
          >
            {section === "likes" && (
              library.likes.likedSongs.length === 0 ? (
                <GlassCard variant="subtle" className="items-center rounded-3xl py-10">
                  <Text className="text-xs text-glass-muted">
                    Tap the heart on any track to save it here.
                  </Text>
                </GlassCard>
              ) : (
                library.likes.likedSongs.map((entry) =>
                  renderTrackRow(entry.track, entry.track.id),
                )
              )
            )}

            {section === "playlists" && !library.playlists.activePlaylist && (
              <View className="gap-3">
                <View className="flex-row items-center gap-2">
                  <TextInput
                    value={newPlaylistName}
                    onChangeText={setNewPlaylistName}
                    placeholder="New playlist name..."
                    placeholderTextColor="rgba(248,250,252,0.4)"
                    className="flex-1 rounded-full border border-white/15 bg-white/10 px-4 py-2.5 text-sm text-glass-primary"
                  />
                  <Pressable
                    onPress={() => void handleCreatePlaylist()}
                    className="rounded-full bg-accent px-4 py-2.5"
                  >
                    <Text className="text-xs font-semibold text-canvas">Add</Text>
                  </Pressable>
                </View>

                {library.playlists.playlists.length === 0 ? (
                  <GlassCard variant="subtle" className="items-center rounded-3xl py-10">
                    <Text className="text-xs text-glass-muted">
                      No playlists yet. Create your first one above.
                    </Text>
                  </GlassCard>
                ) : (
                  library.playlists.playlists.map((pl) => (
                    <GlassCard key={pl.id} variant="subtle" padded={false} className="rounded-2xl p-3.5">
                      <View className="flex-row items-center justify-between gap-3">
                        <Pressable
                          onPress={() => void library.playlists.fetchPlaylistDetail(pl.id)}
                          className="min-w-0 flex-1"
                        >
                          <Text
                            numberOfLines={1}
                            className="text-sm font-semibold text-glass-primary"
                          >
                            {pl.name}
                          </Text>
                          <Text className="text-xs text-glass-muted">
                            {pl.trackCount} tracks
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() => void library.playlists.deletePlaylist(pl.id)}
                          className="rounded-full bg-red-500/20 px-3 py-1.5"
                        >
                          <Text className="text-xs font-medium text-red-200">
                            Delete
                          </Text>
                        </Pressable>
                      </View>
                    </GlassCard>
                  ))
                )}
              </View>
            )}

            {section === "playlists" && library.playlists.activePlaylist && (
              <View className="gap-2">
                <Pressable
                  onPress={() => library.playlists.setActivePlaylist(null)}
                  className="mb-1 self-start rounded-full border border-white/15 bg-white/10 px-3 py-1"
                >
                  <Text className="text-xs text-glass-secondary">← All playlists</Text>
                </Pressable>
                <Text className="mb-2 text-lg font-bold text-glass-primary">
                  {library.playlists.activePlaylist.name}
                </Text>
                {library.playlists.activePlaylist.tracks.length === 0 ? (
                  <GlassCard variant="subtle" className="items-center rounded-3xl py-10">
                    <Text className="text-xs text-glass-muted">
                      Add tracks from Stream using the + button.
                    </Text>
                  </GlassCard>
                ) : (
                  library.playlists.activePlaylist.tracks.map((entry) =>
                    renderTrackRow(
                      entry.track,
                      entry.track.id,
                      <Pressable
                        onPress={() =>
                          void library.playlists.removeTrackFromPlaylist(
                            library.playlists.activePlaylist!.id,
                            entry.track.id,
                          )
                        }
                        className="rounded-full bg-red-500/15 px-2.5 py-1"
                      >
                        <Text className="text-[11px] text-red-200">✕</Text>
                      </Pressable>,
                    ),
                  )
                )}
              </View>
            )}

            {section === "history" && (
              library.history.history.length === 0 ? (
                <GlassCard variant="subtle" className="items-center rounded-3xl py-10">
                  <Text className="text-xs text-glass-muted">
                    Stream any song for 10+ seconds to record history.
                  </Text>
                </GlassCard>
              ) : (
                library.history.history.map((entry) =>
                  renderTrackRow(entry.track, entry.id),
                )
              )
            )}
          </ScrollView>
        </>
      )}
    </SafeAreaView>
  );
}
