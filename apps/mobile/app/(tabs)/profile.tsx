import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import type { AudioQuality } from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { useMobileLibrary } from "@/lib/library-context";
import { usePlayer } from "@/hooks/usePlayer";

const QUALITIES: AudioQuality[] = ["96kbps", "160kbps", "320kbps"];

function getInitials(displayName?: string | null, email?: string | null): string {
  const source = displayName?.trim() || email?.split("@")[0] || "SG";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function ProfileScreen() {
  const library = useMobileLibrary();
  const player = usePlayer();
  const user = library.auth.user;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 px-4">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 170 }}
      >
        <View className="mb-4 mt-2">
          <Text className="text-xl font-bold text-glass-primary">Profile</Text>
          <Text className="text-xs text-glass-muted">
            Account, stats, and streaming quality
          </Text>
        </View>

        <GlassCard variant="elevated" className="mb-4 items-center gap-3 rounded-3xl p-6">
          <View className="h-20 w-20 items-center justify-center rounded-full border border-white/25 bg-white/10">
            <Text className="text-2xl font-bold text-white">
              {library.auth.isAuthenticated && user
                ? getInitials(user.displayName, user.email)
                : "SG"}
            </Text>
          </View>

          <View className="items-center gap-1">
            <Text className="text-xl font-bold text-glass-primary">
              {library.auth.isAuthenticated && user
                ? user.displayName
                : "Guest Listener"}
            </Text>
            <Text className="text-xs text-glass-secondary">
              {library.auth.isAuthenticated && user
                ? user.email
                : "Sign in to sync your library across Web & Mobile"}
            </Text>
          </View>

          {library.auth.isAuthenticated ? (
            <Pressable
              onPress={() => void library.auth.logout()}
              className="mt-1 rounded-full border border-red-400/30 bg-red-500/20 px-6 py-2"
            >
              <Text className="text-xs font-semibold text-red-200">Sign out</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={library.openAuthModal}
              className="mt-1 rounded-full bg-accent px-6 py-2.5"
            >
              <Text className="text-xs font-semibold text-canvas">
                Sign in / Create Account
              </Text>
            </Pressable>
          )}
        </GlassCard>

        <View className="mb-4 flex-row gap-2.5">
          <Pressable
            onPress={() => router.push("/(tabs)/library")}
            className="flex-1"
          >
            <GlassCard variant="subtle" className="items-center rounded-2xl p-3.5">
              <Text className="text-lg font-bold text-white">
                {library.auth.isAuthenticated
                  ? library.likes.likedSongs.length
                  : "—"}
              </Text>
              <Text className="text-[11px] text-glass-muted">Liked</Text>
            </GlassCard>
          </Pressable>

          <Pressable
            onPress={() => router.push("/(tabs)/library")}
            className="flex-1"
          >
            <GlassCard variant="subtle" className="items-center rounded-2xl p-3.5">
              <Text className="text-lg font-bold text-white">
                {library.auth.isAuthenticated
                  ? library.playlists.playlists.length
                  : "—"}
              </Text>
              <Text className="text-[11px] text-glass-muted">Playlists</Text>
            </GlassCard>
          </Pressable>

          <Pressable
            onPress={() => router.push("/(tabs)/library")}
            className="flex-1"
          >
            <GlassCard variant="subtle" className="items-center rounded-2xl p-3.5">
              <Text className="text-lg font-bold text-white">
                {library.auth.isAuthenticated
                  ? library.history.history.length
                  : "—"}
              </Text>
              <Text className="text-[11px] text-glass-muted">History</Text>
            </GlassCard>
          </Pressable>
        </View>

        <GlassCard variant="subtle" className="gap-3 rounded-3xl p-5">
          <View>
            <Text className="text-sm font-semibold text-glass-primary">
              Streaming Audio Quality
            </Text>
            <Text className="text-xs text-glass-muted">
              Preferred JioSaavn bitrate for new streams
            </Text>
          </View>
          <View className="flex-row gap-2">
            {QUALITIES.map((quality) => {
              const selected = player.audioQuality === quality;
              return (
                <Pressable
                  key={quality}
                  onPress={() => player.setAudioQuality(quality)}
                  className={`flex-1 items-center rounded-full border py-2 ${
                    selected
                      ? "border-accent bg-accent"
                      : "border-white/15 bg-white/8"
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      selected ? "text-canvas" : "text-glass-primary"
                    }`}
                  >
                    {quality}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </GlassCard>
      </ScrollView>
    </SafeAreaView>
  );
}
