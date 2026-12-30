import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  UI_LANGUAGE_LABELS,
  translate,
  type AudioQuality,
  type UiLanguage,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { DevicesModal } from "@/components/player/DevicesModal";
import { useMobileLibrary } from "@/lib/library-context";
import { usePlayer } from "@/hooks/usePlayer";
import { useConnect } from "@/hooks/useConnect";

const QUALITIES: AudioQuality[] = ["96kbps", "160kbps", "320kbps"];
const UI_LANGS: UiLanguage[] = ["en", "ta", "ml", "hi"];
const AUDIO_LANGS = ["tamil", "malayalam", "hindi", "english", "telugu", "kannada"];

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
  const connect = useConnect();
  const [devicesVisible, setDevicesVisible] = useState(false);

  const profile = connect.profile;
  const [selectedUiLang, setSelectedUiLang] = useState<UiLanguage>("en");
  const [audioLangs, setAudioLangs] = useState<string[]>(["tamil"]);
  const [crossfadeSec, setCrossfadeSec] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const [allowExplicit, setAllowExplicit] = useState(true);
  const [showNowPlaying, setShowNowPlaying] = useState(true);
  const [notificationsOn, setNotificationsOn] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  useEffect(() => {
    setSelectedUiLang((profile?.uiLanguage as UiLanguage) ?? "en");
    setAudioLangs(profile?.preferredAudioLangs ?? ["tamil"]);
    setCrossfadeSec(profile?.crossfadeSec ?? 0);
    setAutoplay(profile?.autoplay ?? true);
    setAllowExplicit(profile?.allowExplicit ?? true);
    setShowNowPlaying(profile?.showNowPlaying ?? true);
    setNotificationsOn(profile?.notificationsOn ?? true);
  }, [profile]);

  const user = library.auth.user;
  const uiLang = selectedUiLang;

  const toggleAudioLang = (lang: string) => {
    setAudioLangs((prev) =>
      prev.includes(lang) ? prev.filter((item) => item !== lang) : [...prev, lang],
    );
  };

  const handleSave = async () => {
    if (!library.auth.isAuthenticated) return;
    setSaving(true);
    setSavedBanner(null);
    try {
      await connect.updateProfile({
        uiLanguage: selectedUiLang,
        preferredAudioLangs: audioLangs,
        audioQuality: player.audioQuality,
        crossfadeSec,
        autoplay,
        allowExplicit,
        showNowPlaying,
        notificationsOn,
        onboardingCompleted: true,
      });
      setSavedBanner(translate(selectedUiLang, "profile_saved"));
      setTimeout(() => setSavedBanner(null), 2200);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={["top"]} className="flex-1 px-4">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 170 }}
      >
        <View className="mb-4 mt-2 flex-row items-center justify-between">
          <Text className="text-xl font-bold text-glass-primary">
            {translate(uiLang, "nav_profile")}
          </Text>
          {library.auth.isAuthenticated && (
            <View className="flex-row items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1">
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: "#22C55E",
                }}
              />
              <Text className="text-[10px] font-medium text-emerald-300">
                {translate(uiLang, "connect_synced_badge")}
              </Text>
            </View>
          )}
        </View>

        <GlassCard variant="elevated" className="mb-4 items-center gap-3 rounded-[20px] p-6">
          <View
            className="items-center justify-center rounded-full border border-white/25 bg-white/10"
            style={{ width: 72, height: 72 }}
          >
            <Text className="text-xl font-bold text-white">
              {library.auth.isAuthenticated && user
                ? getInitials(user.displayName, user.email)
                : "SG"}
            </Text>
          </View>

          <View className="items-center gap-1">
            <Text className="text-lg font-bold text-glass-primary">
              {library.auth.isAuthenticated && user ? user.displayName : "Guest"}
            </Text>
            <Text className="text-xs text-glass-secondary">
              {library.auth.isAuthenticated && user
                ? user.email
                : "Sign in to sync likes, playlists & preferences"}
            </Text>
          </View>

          {library.auth.isAuthenticated ? (
            <Pressable
              onPress={() => void library.auth.logout()}
              className="mt-1 rounded-full border border-red-400/30 bg-red-500/20 px-6 py-2"
            >
              <Text className="text-xs font-semibold text-red-200">
                {translate(uiLang, "profile_sign_out")}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={library.openAuthModal}
              className="mt-1 rounded-full bg-accent px-6 py-2"
            >
              <Text className="text-xs font-semibold text-canvas">
                {translate(uiLang, "profile_sign_in")}
              </Text>
            </Pressable>
          )}
        </GlassCard>

        <View className="mb-4 flex-row gap-2.5">
          <Pressable onPress={() => router.push("/(tabs)/library")} className="flex-1">
            <GlassCard variant="subtle" className="items-center rounded-2xl p-3.5">
              <Text className="text-lg font-bold text-white" style={{ fontVariant: ["tabular-nums"] }}>
                {library.localMedia.audioItems.length}
              </Text>
              <Text className="text-[11px] text-glass-muted">Local</Text>
            </GlassCard>
          </Pressable>

          <Pressable onPress={() => router.push("/(tabs)/library")} className="flex-1">
            <GlassCard variant="subtle" className="items-center rounded-2xl p-3.5">
              <Text className="text-lg font-bold text-white" style={{ fontVariant: ["tabular-nums"] }}>
                {library.auth.isAuthenticated ? library.likes.likedSongs.length : "—"}
              </Text>
              <Text className="text-[11px] text-glass-muted">Liked</Text>
            </GlassCard>
          </Pressable>

          <Pressable onPress={() => router.push("/(tabs)/library")} className="flex-1">
            <GlassCard variant="subtle" className="items-center rounded-2xl p-3.5">
              <Text className="text-lg font-bold text-white" style={{ fontVariant: ["tabular-nums"] }}>
                {library.auth.isAuthenticated ? library.playlists.playlists.length : "—"}
              </Text>
              <Text className="text-[11px] text-glass-muted">Playlists</Text>
            </GlassCard>
          </Pressable>
        </View>

        <GlassCard variant="subtle" className="mb-4 gap-3 rounded-[20px] p-5">
          <Text className="text-sm font-semibold text-glass-primary">
            {translate(uiLang, "profile_audio_quality")}
          </Text>
          <View className="flex-row gap-2">
            {QUALITIES.map((quality) => {
              const selected = player.audioQuality === quality;
              return (
                <Pressable
                  key={quality}
                  onPress={() => player.setAudioQuality(quality)}
                  className={`flex-1 items-center rounded-full border py-2 ${
                    selected ? "border-accent bg-accent" : "border-white/15 bg-white/8"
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

        {library.auth.isAuthenticated && (
          <GlassCard variant="subtle" className="mb-4 gap-4 rounded-[20px] p-5">
            <Text className="text-sm font-semibold text-glass-primary">
              {translate(uiLang, "profile_preferences")}
            </Text>

            <View className="gap-2">
              <Text className="text-xs text-glass-secondary">
                {translate(uiLang, "profile_ui_language")}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {UI_LANGS.map((code) => {
                  const active = selectedUiLang === code;
                  return (
                    <Pressable
                      key={code}
                      onPress={() => setSelectedUiLang(code)}
                      className={`rounded-full border px-3.5 py-1.5 ${
                        active ? "border-accent bg-accent/20" : "border-white/10 bg-white/5"
                      }`}
                    >
                      <Text className="text-xs text-white">
                        {UI_LANGUAGE_LABELS[code]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View className="gap-2">
              <Text className="text-xs text-glass-secondary">
                {translate(uiLang, "profile_audio_languages")}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {AUDIO_LANGS.map((lang) => {
                  const active = audioLangs.includes(lang);
                  return (
                    <Pressable
                      key={lang}
                      onPress={() => toggleAudioLang(lang)}
                      className={`rounded-full border px-3 py-1.5 ${
                        active ? "border-accent bg-accent/20" : "border-white/10 bg-white/5"
                      }`}
                    >
                      <Text className="text-xs capitalize text-white">{lang}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View className="flex-row items-center justify-between">
              <Text className="text-xs text-glass-secondary">
                {translate(uiLang, "profile_crossfade")}
              </Text>
              <View className="flex-row items-center gap-3">
                <Pressable
                  onPress={() => setCrossfadeSec((prev) => Math.max(0, prev - 1))}
                  className="rounded-full border border-white/15 bg-white/10 px-3 py-1"
                >
                  <Text className="text-xs font-bold text-white">-</Text>
                </Pressable>
                <Text className="text-xs font-semibold text-white" style={{ fontVariant: ["tabular-nums"] }}>
                  {crossfadeSec}s
                </Text>
                <Pressable
                  onPress={() => setCrossfadeSec((prev) => Math.min(12, prev + 1))}
                  className="rounded-full border border-white/15 bg-white/10 px-3 py-1"
                >
                  <Text className="text-xs font-bold text-white">+</Text>
                </Pressable>
              </View>
            </View>

            <View className="flex-row flex-wrap gap-2">
              {([
                { label: translate(uiLang, "profile_autoplay"), val: autoplay, set: setAutoplay },
                { label: translate(uiLang, "profile_explicit"), val: allowExplicit, set: setAllowExplicit },
                { label: translate(uiLang, "profile_show_now_playing"), val: showNowPlaying, set: setShowNowPlaying },
                { label: translate(uiLang, "profile_notifications"), val: notificationsOn, set: setNotificationsOn },
              ] as const).map((item) => (
                <Pressable
                  key={item.label}
                  onPress={() => item.set(!item.val)}
                  className={`rounded-full border px-3 py-1.5 ${
                    item.val ? "border-accent/50 bg-accent/20" : "border-white/10 bg-white/5"
                  }`}
                >
                  <Text className="text-xs text-white">
                    {item.val ? "● " : "○ "}
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View className="flex-row items-center justify-between pt-1">
              <Text className="text-xs text-emerald-300">{savedBanner ?? ""}</Text>
              <Pressable
                disabled={saving}
                onPress={() => void handleSave()}
                className="rounded-full bg-accent px-5 py-2"
              >
                <Text className="text-xs font-semibold text-canvas">
                  {saving ? "Saving..." : translate(uiLang, "profile_save")}
                </Text>
              </Pressable>
            </View>
          </GlassCard>
        )}

        <GlassCard variant="subtle" className="gap-3 rounded-[20px] p-5">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-sm font-semibold text-glass-primary">
                {translate(uiLang, "player_devices")}
              </Text>
              <Text className="text-[11px] text-glass-muted">
                {translate(uiLang, "connect_synced_badge")}
                {connect.devices.length > 0
                  ? ` · ${connect.devices.length} linked`
                  : ""}
              </Text>
            </View>
            <Pressable
              onPress={() => setDevicesVisible(true)}
              className="rounded-full bg-accent px-4 py-1.5"
            >
              <Text className="text-xs font-semibold text-canvas">Manage</Text>
            </Pressable>
          </View>
        </GlassCard>
      </ScrollView>

      <DevicesModal
        visible={devicesVisible}
        onClose={() => setDevicesVisible(false)}
        uiLanguage={uiLang}
        devices={connect.devices}
        myDeviceId={connect.myDevice?.id}
        activeDeviceId={connect.playbackState?.activeDeviceId}
        isAuthenticated={library.auth.isAuthenticated}
        onOpenAuth={library.openAuthModal}
        onTransfer={(deviceId) => void connect.transferToDevice(deviceId)}
      />
    </SafeAreaView>
  );
}
