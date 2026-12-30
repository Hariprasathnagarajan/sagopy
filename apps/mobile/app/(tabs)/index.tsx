import { useEffect, useMemo } from "react";
import {
  ActivityIndicator,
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
  computeLivePositionMs,
  trackToMediaItem,
  translate,
  type MediaItem,
  type TrendingQuery,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { MediaRowItem } from "@/components/player/MediaRowItem";
import { usePlayer } from "@/hooks/usePlayer";
import { useSearch } from "@/hooks/useSearch";
import { useTrending } from "@/hooks/useTrending";
import { useMobileLibrary } from "@/lib/library-context";

const LANGUAGES: TrendingQuery["language"][] = [
  "tamil",
  "malayalam",
  "hindi",
  "english",
  "telugu",
  "punjabi",
];

const SUPPORTED_TRENDING_LANGS = new Set<string>(LANGUAGES);

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return "Good morning";
  if (hr < 17) return "Good afternoon";
  return "Good evening";
}

export default function HomeScreen() {
  const player = usePlayer();
  const library = useMobileLibrary();
  const uiLang = library.connect.profile?.uiLanguage ?? "en";

  const preferredLangRaw =
    library.connect.profile?.preferredAudioLangs?.[0]?.toLowerCase() ?? null;
  const preferredTrendingLang: TrendingQuery["language"] =
    preferredLangRaw && SUPPORTED_TRENDING_LANGS.has(preferredLangRaw)
      ? (preferredLangRaw as TrendingQuery["language"])
      : "tamil";

  const trending = useTrending(preferredTrendingLang, 20);
  const search = useSearch(320, 24, preferredLangRaw ?? trending.language);

  useEffect(() => {
    if (
      preferredLangRaw &&
      SUPPORTED_TRENDING_LANGS.has(preferredLangRaw) &&
      trending.language !== preferredLangRaw
    ) {
      trending.setLanguage(preferredLangRaw as TrendingQuery["language"]);
    }
  }, [preferredLangRaw, trending.language, trending.setLanguage]);

  const isSearching = search.query.trim().length > 0;
  const items = useMemo<MediaItem[]>(() => {
    const source = isSearching ? search.tracks : trending.tracks;
    return source.map((track) => trackToMediaItem(track, player.audioQuality));
  }, [isSearching, player.audioQuality, search.tracks, trending.tracks]);

  const loading = isSearching ? search.isLoading : trending.isLoading;
  const error = isSearching ? search.error : trending.error;

  const handlePlay = (item: MediaItem) => {
    if (player.currentItem?.id === item.id) {
      void player.togglePlayPause();
      return;
    }
    void player.playMedia(item, items);
  };

  const snap = library.connect.playbackState?.trackSnapshot ?? null;
  const continueItem =
    player.currentItem ??
    (snap
      ? {
          title: snap.title,
          artist: snap.artist,
          coverUrl: snap.coverUrl,
        }
      : null);
  const continueDur = Math.max(
    1,
    player.currentItem ? player.durationSec : (snap?.durationSec ?? 1),
  );
  const continuePos = player.currentItem
    ? player.positionSec
    : library.connect.playbackState
      ? computeLivePositionMs(
          library.connect.playbackState,
          library.connect.clockOffsetMs,
        ) / 1000
      : 0;
  const continuePct = Math.min(100, Math.max(0, (continuePos / continueDur) * 100));

  const carouselItems = !isSearching ? items.slice(0, 8) : [];

  return (
    <SafeAreaView edges={["top"]} className="flex-1 px-4">
      {/* Greeting + Profile/Sign-in */}
      <View className="mb-3 mt-2 flex-row items-center justify-between gap-2">
        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="text-[20px] font-bold text-glass-primary"
          >
            {library.auth.isAuthenticated && library.auth.user?.displayName
              ? `${getGreeting()}, ${library.auth.user.displayName}`
              : getGreeting()}
          </Text>
        </View>
        {!library.auth.isAuthenticated ? (
          <Pressable
            onPress={library.openAuthModal}
            className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5"
          >
            <Text className="text-xs font-medium text-glass-primary">
              {translate(uiLang, "profile_sign_in")}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Sleek 42px Search Input */}
      <GlassCard
        variant="subtle"
        padded={false}
        className="mb-3 h-[42px] justify-center rounded-full px-4"
      >
        <TextInput
          value={search.query}
          onChangeText={search.setQuery}
          placeholder="Search songs, artists, or albums"
          placeholderTextColor="rgba(248,250,252,0.48)"
          className="text-[13px] text-glass-primary"
          returnKeyType="search"
        />
      </GlassCard>

      {!isSearching ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-3 max-h-9"
          contentContainerStyle={{ gap: 8 }}
        >
          {LANGUAGES.map((lang) => {
            const active = trending.language === lang;
            return (
              <Pressable
                key={lang}
                onPress={() => trending.setLanguage(lang)}
                className={`rounded-full border px-3.5 py-1 ${
                  active
                    ? "border-accent/50 bg-accent/20"
                    : "border-white/10 bg-white/5"
                }`}
              >
                <Text className="text-xs font-medium capitalize text-glass-primary">
                  {lang}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#14b8a6" />
        </View>
      ) : error ? (
        <GlassCard variant="subtle" className="items-center gap-2 rounded-2xl py-8">
          <Text className="text-[13px] font-medium text-red-200">
            {translate(uiLang, "empty_playback_error")}
          </Text>
          <Pressable
            onPress={() => void trending.refresh()}
            className="rounded-full bg-white/10 px-4 py-1.5"
          >
            <Text className="text-xs font-medium text-white">Try again</Text>
          </Pressable>
        </GlassCard>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 175 }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            !isSearching ? (
              <View className="mb-3 gap-3.5">
                {continueItem ? (
                  <GlassCard
                    variant="elevated"
                    padded={false}
                    className="rounded-2xl px-3 py-2.5"
                  >
                    <View className="flex-row items-center gap-3">
                      <View className="h-12 w-12 overflow-hidden rounded-xl border border-white/15 bg-white/10">
                        {continueItem.coverUrl ? (
                          <Image
                            source={{ uri: continueItem.coverUrl }}
                            className="h-full w-full"
                            resizeMode="cover"
                          />
                        ) : (
                          <View className="flex-1 items-center justify-center">
                            <Text className="text-lg text-glass-secondary">♪</Text>
                          </View>
                        )}
                      </View>
                      <View className="flex-1 gap-1">
                        <Text className="text-[11px] font-medium text-accent">
                          {translate(uiLang, "home_continue_listening")}
                        </Text>
                        <Text
                          numberOfLines={1}
                          className="text-[13px] font-semibold text-white"
                        >
                          {continueItem.title}
                        </Text>
                        <View className="h-[2.5px] w-full overflow-hidden rounded-full bg-white/15">
                          <View
                            style={{
                              width: `${continuePct}%`,
                              backgroundColor: player.ambientColor,
                            }}
                            className="h-full rounded-full"
                          />
                        </View>
                      </View>
                      <Pressable
                        onPress={() => void player.togglePlayPause()}
                        className="h-9 w-9 items-center justify-center rounded-full bg-accent"
                      >
                        <Text className="text-xs font-bold text-canvas">
                          {player.isPlaying ? "❚❚" : "▶"}
                        </Text>
                      </Pressable>
                    </View>
                  </GlassCard>
                ) : null}

                {carouselItems.length > 0 ? (
                  <View className="gap-2">
                    <Text className="text-[15px] font-semibold text-glass-primary">
                      Picked for you
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 10 }}
                    >
                      {carouselItems.map((item) => (
                        <Pressable
                          key={`card-${item.id}`}
                          onPress={() => handlePlay(item)}
                          style={{ width: 138 }}
                        >
                          <GlassCard
                            variant="subtle"
                            padded={false}
                            className="overflow-hidden rounded-2xl p-2"
                          >
                            <View className="mb-1.5 aspect-square w-full overflow-hidden rounded-xl bg-white/8">
                              {item.coverUrl ? (
                                <Image
                                  source={{ uri: item.coverUrl }}
                                  className="h-full w-full"
                                  resizeMode="cover"
                                />
                              ) : (
                                <View className="flex-1 items-center justify-center">
                                  <Text className="text-xl text-glass-muted">♪</Text>
                                </View>
                              )}
                            </View>
                            <Text
                              numberOfLines={1}
                              className="text-[12px] font-semibold text-white"
                            >
                              {item.title}
                            </Text>
                            <Text
                              numberOfLines={1}
                              className="text-[11px] text-glass-muted"
                            >
                              {item.artist}
                            </Text>
                          </GlassCard>
                        </Pressable>
                      ))}
                    </ScrollView>
                  </View>
                ) : null}

                <Text className="text-[15px] font-semibold text-glass-primary">
                  Popular now
                </Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <MediaRowItem
              item={item}
              isActive={player.currentItem?.id === item.id}
              isPlaying={player.isPlaying}
              isLiked={library.likes.isLiked(item)}
              onPress={handlePlay}
              onToggleLike={(target) => void library.likes.toggleLike(target)}
              onAddToPlaylist={library.promptAddToPlaylist}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}
