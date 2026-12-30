import { useEffect, useMemo } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  trackToMediaItem,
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

export default function StreamScreen() {
  const player = usePlayer();
  const library = useMobileLibrary();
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

  return (
    <SafeAreaView edges={["top"]} className="flex-1 px-4">
      <View className="mb-4 mt-2 flex-row items-center justify-between">
        <View>
          <Text className="text-xl font-bold text-glass-primary">Sagopy</Text>
          <Text className="text-xs text-glass-muted">
            JioSaavn Streaming Proxy
          </Text>
        </View>
        <Pressable
          onPress={() =>
            library.auth.isAuthenticated
              ? void library.auth.logout()
              : library.openAuthModal()
          }
          className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5"
        >
          <Text className="text-xs font-medium text-glass-primary">
            {library.auth.isAuthenticated
              ? library.auth.user?.displayName ?? "Sign out"
              : "Sign in"}
          </Text>
        </Pressable>
      </View>

      <GlassCard variant="subtle" padded={false} className="mb-3 px-4 py-2.5">
        <TextInput
          value={search.query}
          onChangeText={search.setQuery}
          placeholder="Search songs or artists..."
          placeholderTextColor="rgba(248,250,252,0.48)"
          className="text-sm text-glass-primary"
          returnKeyType="search"
        />
      </GlassCard>

      {!isSearching ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-3 max-h-10"
          contentContainerStyle={{ gap: 8 }}
        >
          {LANGUAGES.map((lang) => {
            const active = trending.language === lang;
            return (
              <Pressable
                key={lang}
                onPress={() => trending.setLanguage(lang)}
                className={`rounded-full border px-4 py-1.5 ${
                  active
                    ? "border-white/25 bg-white/15"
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
        <GlassCard variant="subtle" className="items-center py-8">
          <Text className="text-sm font-medium text-red-300">
            Proxy unavailable
          </Text>
          <Text className="mt-1 text-xs text-glass-muted">{error}</Text>
        </GlassCard>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 170 }}
          showsVerticalScrollIndicator={false}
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
