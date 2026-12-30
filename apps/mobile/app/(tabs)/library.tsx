import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
  formatRelativeTime,
  trackToMediaItem,
  translate,
  type LibraryTrack,
  type MediaItem,
  type Track,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { MediaRowItem } from "@/components/player/MediaRowItem";
import { apiRequest } from "@/lib/api-client";
import { useMobileLibrary } from "@/lib/library-context";
import { usePlayer } from "@/hooks/usePlayer";

type LibrarySection = "local" | "likes" | "playlists" | "history";

const SECTIONS: Array<{ key: LibrarySection; label: string }> = [
  { key: "local", label: "Local" },
  { key: "likes", label: "Liked" },
  { key: "playlists", label: "Playlists" },
  { key: "history", label: "History" },
];

export default function LibraryScreen() {
  const { auth, connect, likes, playlists, history, localMedia, openAuthModal } =
    useMobileLibrary();
  const player = usePlayer();
  const [section, setSection] = useState<LibrarySection>("local");
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [loadingTrackId, setLoadingTrackId] = useState<string | null>(null);

  const attemptedScanRef = useRef(false);

  // Automatically scan device audio once when user opens the Local section inside Library.
  useEffect(() => {
    if (
      section === "local" &&
      !attemptedScanRef.current &&
      !localMedia.scannedOnce &&
      !localMedia.isScanningAudio
    ) {
      attemptedScanRef.current = true;
      void localMedia.scanAudioPage(true);
    }
  }, [localMedia, section]);

  const handlePlayLocal = (item: MediaItem) => {
    if (player.currentItem?.id === item.id) {
      void player.togglePlayPause();
      return;
    }
    void player.playMedia(item, localMedia.filteredAudio);
  };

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
    await playlists.createPlaylist({ name: trimmed, isPublic: false });
    setNewPlaylistName("");
  };

  const renderRemoteTrack = (
    track: LibraryTrack,
    key: string,
    trailing?: React.ReactNode,
  ) => {
    const isLoading = loadingTrackId === track.jiosaavnId;
    return (
      <GlassCard
        key={key}
        variant="subtle"
        padded={false}
        className="mb-2 rounded-2xl p-3"
      >
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => void playLibraryTrack(track)}
            disabled={isLoading}
            className="flex-1 flex-row items-center gap-3"
          >
            {track.imageUrl ? (
              <Image
                source={{ uri: track.imageUrl }}
                className="h-10 w-10 rounded-xl bg-white/10"
              />
            ) : (
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                <Text className="text-sm text-glass-muted">♪</Text>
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

  const activePlaylist = playlists.activePlaylist;
  const requiresAuth = section !== "local" && !auth.isAuthenticated;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 px-4">
      <View className="mb-3 mt-2 flex-row items-center justify-between">
        <View>
          <Text className="text-[20px] font-bold text-glass-primary">
            {translate(connect.profile?.uiLanguage, "nav_library")}
          </Text>
          <Text className="text-[12px] text-glass-muted">
            {section === "local"
              ? `${localMedia.audioItems.length} ${localMedia.audioItems.length === 1 ? "song" : "songs"} on device`
              : "Your music"}
          </Text>
        </View>
        {section === "local" ? (
          <Pressable
            onPress={() => void localMedia.scanAudioPage(true)}
            className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5"
          >
            <Text className="text-xs font-medium text-glass-primary">
              {localMedia.isScanningAudio ? "Scanning..." : "Refresh"}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Minimal segmented pill tabs */}
      <View className="mb-3.5 flex-row rounded-full border border-white/10 bg-white/5 p-1">
        {SECTIONS.map((tab) => {
          const active = section === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => {
                setSection(tab.key);
                if (tab.key !== "playlists") {
                  playlists.setActivePlaylist(null);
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

      {section === "local" ? (
        <View className="flex-1">
          <GlassCard variant="subtle" padded={false} className="mb-3 rounded-full px-4 py-2">
            <TextInput
              value={localMedia.searchQuery}
              onChangeText={localMedia.setSearchQuery}
              placeholder="Filter local music..."
              placeholderTextColor="rgba(248,250,252,0.4)"
              className="text-sm text-glass-primary"
            />
          </GlassCard>

          {localMedia.error ? (
            <Text className="mb-2 text-center text-xs text-red-300">
              {localMedia.error}
            </Text>
          ) : null}

          <FlatList
            data={localMedia.filteredAudio}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 170 }}
            onEndReached={() => {
              if (localMedia.hasMoreAudio && !localMedia.isScanningAudio) {
                void localMedia.scanAudioPage(false);
              }
            }}
            onEndReachedThreshold={0.4}
            renderItem={({ item }) => (
              <MediaRowItem
                item={item}
                isActive={player.currentItem?.id === item.id}
                isPlaying={player.isPlaying}
                onPress={handlePlayLocal}
              />
            )}
            ListEmptyComponent={
              <GlassCard variant="subtle" className="items-center gap-3 rounded-3xl py-10">
                {localMedia.isScanningAudio ? (
                  <ActivityIndicator size="small" color="#14b8a6" />
                ) : (
                  <>
                    <Text className="text-center text-xs text-glass-muted">
                      {localMedia.permissionStatus === "denied"
                        ? "Allow audio permission to show music stored on your phone."
                        : "No local audio files found yet."}
                    </Text>
                    <Pressable
                      onPress={() => void localMedia.scanAudioPage(true)}
                      className="rounded-full bg-accent px-5 py-2"
                    >
                      <Text className="text-xs font-semibold text-canvas">
                        Scan Local Music
                      </Text>
                    </Pressable>
                  </>
                )}
              </GlassCard>
            }
          />
        </View>
      ) : requiresAuth ? (
        <GlassCard variant="elevated" className="items-center gap-3 rounded-3xl p-6">
          <Text className="text-center text-sm text-glass-secondary">
            Sign in to access your synced Liked Songs, Playlists, and History.
          </Text>
          <Pressable
            onPress={openAuthModal}
            className="rounded-full bg-accent px-6 py-2.5"
          >
            <Text className="text-sm font-semibold text-canvas">Sign in</Text>
          </Pressable>
        </GlassCard>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 170 }}
        >
          {section === "likes" &&
            (likes.likedSongs.length === 0 ? (
              <GlassCard variant="subtle" className="items-center rounded-3xl py-10">
                <Text className="text-xs text-glass-muted">
                  Tap the heart on any track to save it here.
                </Text>
              </GlassCard>
            ) : (
              likes.likedSongs.map((entry) =>
                renderRemoteTrack(entry.track, entry.track.id),
              )
            ))}

          {section === "playlists" && !activePlaylist && (
            <View className="gap-3">
              <View className="flex-row items-center gap-2">
                <TextInput
                  value={newPlaylistName}
                  onChangeText={setNewPlaylistName}
                  placeholder="New playlist..."
                  placeholderTextColor="rgba(248,250,252,0.4)"
                  className="flex-1 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-glass-primary"
                />
                <Pressable
                  onPress={() => void handleCreatePlaylist()}
                  className="rounded-full bg-accent px-4 py-2.5"
                >
                  <Text className="text-xs font-semibold text-canvas">Add</Text>
                </Pressable>
              </View>

              {playlists.playlists.length === 0 ? (
                <GlassCard variant="subtle" className="items-center rounded-3xl py-10">
                  <Text className="text-xs text-glass-muted">
                    No playlists yet.
                  </Text>
                </GlassCard>
              ) : (
                playlists.playlists.map((pl) => (
                  <GlassCard
                    key={pl.id}
                    variant="subtle"
                    padded={false}
                    className="rounded-2xl p-3.5"
                  >
                    <View className="flex-row items-center justify-between gap-3">
                      <Pressable
                        onPress={() => void playlists.fetchPlaylistDetail(pl.id)}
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
                        onPress={() => void playlists.deletePlaylist(pl.id)}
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

          {section === "playlists" && activePlaylist && (
            <View className="gap-2">
              <Pressable
                onPress={() => playlists.setActivePlaylist(null)}
                className="mb-1 self-start rounded-full border border-white/15 bg-white/10 px-3 py-1"
              >
                <Text className="text-xs text-glass-secondary">← Playlists</Text>
              </Pressable>
              <Text className="mb-1 text-lg font-bold text-glass-primary">
                {activePlaylist.name}
              </Text>
              {activePlaylist.tracks.length === 0 ? (
                <GlassCard variant="subtle" className="items-center rounded-3xl py-10">
                  <Text className="text-xs text-glass-muted">
                    Add tracks from Stream with +.
                  </Text>
                </GlassCard>
              ) : (
                activePlaylist.tracks.map((entry) =>
                  renderRemoteTrack(
                    entry.track,
                    entry.track.id,
                    <Pressable
                      onPress={() =>
                        void playlists.removeTrackFromPlaylist(
                          activePlaylist.id,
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

          {section === "history" &&
            (history.history.length === 0 ? (
              <GlassCard variant="subtle" className="items-center rounded-2xl py-10">
                <Text className="text-xs text-glass-muted">
                  Songs you listen to will appear here.
                </Text>
              </GlassCard>
            ) : (
              history.history.map((entry) => (
                <View key={entry.id}>
                  {renderRemoteTrack(
                    entry.track,
                    `${entry.id}-row`,
                    <Text className="ml-1 text-[10px] text-glass-muted">
                      {formatRelativeTime(entry.playedAt)}
                    </Text>,
                  )}
                </View>
              ))
            ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
