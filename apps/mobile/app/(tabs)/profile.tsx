import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  UI_LANGUAGE_LABELS,
  formatQualityLabel,
  translate,
  type AudioQuality,
  type UiLanguage,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { DevicesModal } from "@/components/player/DevicesModal";
import { useMobileLibrary } from "@/lib/library-context";
import { usePlayer } from "@/hooks/usePlayer";

const QUALITIES: AudioQuality[] = ["96kbps", "160kbps", "320kbps"];
const UI_LANGS: UiLanguage[] = ["en", "ta", "ml", "hi"];
const AUDIO_LANGS = ["tamil", "malayalam", "hindi", "english", "telugu", "kannada"];
const GENRE_OPTIONS = ["Pop", "Melody", "Lo-Fi", "Indie", "Hip-Hop", "Classical"];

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
  const connect = library.connect;
  const [devicesVisible, setDevicesVisible] = useState(false);

  const profile = connect.profile;
  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bio, setBio] = useState("");
  const [country, setCountry] = useState("IN");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [selectedUiLang, setSelectedUiLang] = useState<UiLanguage>("en");
  const [audioLangs, setAudioLangs] = useState<string[]>(["tamil"]);
  const [genres, setGenres] = useState<string[]>([]);
  const [crossfadeSec, setCrossfadeSec] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const [allowExplicit, setAllowExplicit] = useState(true);
  const [showNowPlaying, setShowNowPlaying] = useState(true);
  const [notificationsOn, setNotificationsOn] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  useEffect(() => {
    setDisplayName(profile?.displayName ?? library.auth.user?.displayName ?? "");
    setAvatarUrl(profile?.avatarUrl ?? "");
    setBio(profile?.bio ?? "");
    setCountry(profile?.country ?? "IN");
    setTimezone(profile?.timezone ?? "Asia/Kolkata");
    setSelectedUiLang((profile?.uiLanguage as UiLanguage) ?? "en");
    setAudioLangs(profile?.preferredAudioLangs ?? ["tamil"]);
    setGenres(profile?.preferredGenres ?? []);
    setCrossfadeSec(profile?.crossfadeSec ?? 0);
    setAutoplay(profile?.autoplay ?? true);
    setAllowExplicit(profile?.allowExplicit ?? true);
    setShowNowPlaying(profile?.showNowPlaying ?? true);
    setNotificationsOn(profile?.notificationsOn ?? true);
  }, [library.auth.user?.displayName, profile]);

  const user = library.auth.user;
  const uiLang = selectedUiLang;

  const toggleItem = (list: string[], value: string, setter: (next: string[]) => void) => {
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  };

  const handleSave = async () => {
    if (!library.auth.isAuthenticated) return;
    setSaving(true);
    setSavedBanner(null);
    try {
      await connect.updateProfile({
        displayName: displayName.trim() || undefined,
        avatarUrl: avatarUrl.trim() ? avatarUrl.trim() : null,
        bio: bio.trim(),
        country: country.trim() || "IN",
        timezone: timezone.trim() || "Asia/Kolkata",
        uiLanguage: selectedUiLang,
        preferredAudioLangs: audioLangs,
        preferredGenres: genres,
        audioQuality: player.audioQuality,
        crossfadeSec,
        autoplay,
        allowExplicit,
        showNowPlaying,
        notificationsOn,
        onboardingCompleted: true,
      });
      await library.auth.refreshMe();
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
        contentContainerStyle={{ paddingBottom: 175 }}
      >
        <View className="mb-3 mt-2 flex-row items-center justify-between">
          <Text className="text-[20px] font-bold text-glass-primary">
            {translate(uiLang, "profile_title")}
          </Text>
          {library.auth.isAuthenticated ? (
            <Pressable
              onPress={() => void library.auth.logout()}
              className="rounded-full border border-red-400/25 bg-red-500/15 px-3.5 py-1"
            >
              <Text className="text-xs font-medium text-red-200">
                {translate(uiLang, "profile_sign_out")}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {/* Identity Card */}
        <GlassCard variant="elevated" className="mb-3.5 rounded-2xl p-4">
          <View className="flex-row items-center gap-3.5">
            <View
              className="items-center justify-center overflow-hidden rounded-full border border-white/20 bg-white/10"
              style={{ width: 58, height: 58 }}
            >
              {avatarUrl ? (
                <Image
                  source={{ uri: avatarUrl }}
                  className="h-full w-full"
                  resizeMode="cover"
                />
              ) : (
                <Text className="text-lg font-bold text-white">
                  {library.auth.isAuthenticated && user
                    ? getInitials(displayName || user.displayName, user.email)
                    : "SG"}
                </Text>
              )}
            </View>

            <View className="min-w-0 flex-1 gap-0.5">
              <Text numberOfLines={1} className="text-[16px] font-semibold text-white">
                {library.auth.isAuthenticated && user
                  ? displayName || user.displayName
                  : "Guest listener"}
              </Text>
              <Text numberOfLines={1} className="text-[12px] text-glass-secondary">
                {library.auth.isAuthenticated && user
                  ? user.email
                  : "Sign in to keep your music everywhere you listen."}
              </Text>
            </View>
          </View>

          {!library.auth.isAuthenticated ? (
            <Pressable
              onPress={library.openAuthModal}
              className="mt-3.5 items-center rounded-full bg-accent py-2"
            >
              <Text className="text-xs font-semibold text-canvas">
                {translate(uiLang, "profile_sign_in")}
              </Text>
            </Pressable>
          ) : null}

          <View className="mt-3.5 flex-row border-t border-white/10 pt-3">
            <Pressable onPress={() => router.push("/(tabs)/library")} className="flex-1 items-center">
              <Text
                className="text-base font-semibold text-white"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {library.localMedia.audioItems.length}
              </Text>
              <Text className="text-[11px] text-glass-muted">
                {translate(uiLang, "nav_music")}
              </Text>
            </Pressable>
            <Pressable onPress={() => router.push("/(tabs)/library")} className="flex-1 items-center">
              <Text
                className="text-base font-semibold text-white"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {library.auth.isAuthenticated ? library.likes.likedSongs.length : "—"}
              </Text>
              <Text className="text-[11px] text-glass-muted">
                {translate(uiLang, "library_liked_songs")}
              </Text>
            </Pressable>
            <Pressable onPress={() => router.push("/(tabs)/library")} className="flex-1 items-center">
              <Text
                className="text-base font-semibold text-white"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {library.auth.isAuthenticated ? library.playlists.playlists.length : "—"}
              </Text>
              <Text className="text-[11px] text-glass-muted">
                {translate(uiLang, "library_playlists")}
              </Text>
            </Pressable>
          </View>
        </GlassCard>

        {library.auth.isAuthenticated ? (
          <>
            {/* About You */}
            <GlassCard variant="subtle" className="mb-3.5 gap-2.5 rounded-2xl p-4">
              <Text className="text-[14px] font-semibold text-white">About you</Text>
              <TextInput
                value={displayName}
                onChangeText={setDisplayName}
                placeholder={translate(uiLang, "profile_display_name")}
                placeholderTextColor="rgba(248,250,252,0.4)"
                className="h-[38px] rounded-xl border border-white/10 bg-white/[0.05] px-3 text-[13px] text-white"
              />
              <TextInput
                value={avatarUrl}
                onChangeText={setAvatarUrl}
                placeholder={`${translate(uiLang, "profile_avatar_url")} (https://...)`}
                placeholderTextColor="rgba(248,250,252,0.4)"
                autoCapitalize="none"
                className="h-[38px] rounded-xl border border-white/10 bg-white/[0.05] px-3 text-[12px] text-white"
              />
              <TextInput
                value={bio}
                onChangeText={setBio}
                placeholder={translate(uiLang, "profile_bio")}
                placeholderTextColor="rgba(248,250,252,0.4)"
                multiline
                maxLength={280}
                className="min-h-[54px] rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-[13px] text-white"
              />
              <View className="flex-row gap-2">
                <TextInput
                  value={country}
                  onChangeText={setCountry}
                  placeholder={translate(uiLang, "profile_country")}
                  placeholderTextColor="rgba(248,250,252,0.4)"
                  className="h-[38px] flex-1 rounded-xl border border-white/10 bg-white/[0.05] px-3 text-[12px] text-white"
                />
                <TextInput
                  value={timezone}
                  onChangeText={setTimezone}
                  placeholder={translate(uiLang, "profile_timezone")}
                  placeholderTextColor="rgba(248,250,252,0.4)"
                  className="h-[38px] flex-1 rounded-xl border border-white/10 bg-white/[0.05] px-3 text-[12px] text-white"
                />
              </View>
            </GlassCard>

            {/* Preferences */}
            <GlassCard variant="subtle" className="mb-3.5 gap-3.5 rounded-2xl p-4">
              <Text className="text-[14px] font-semibold text-white">
                {translate(uiLang, "profile_preferences")}
              </Text>

              <View className="gap-1.5">
                <Text className="text-xs text-glass-secondary">
                  {translate(uiLang, "profile_ui_language")}
                </Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {UI_LANGS.map((code) => {
                    const active = selectedUiLang === code;
                    return (
                      <Pressable
                        key={code}
                        onPress={() => setSelectedUiLang(code)}
                        className={`rounded-full border px-3 py-1 ${
                          active ? "border-accent/50 bg-accent/20" : "border-white/10 bg-white/5"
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

              <View className="gap-1.5">
                <Text className="text-xs text-glass-secondary">
                  {translate(uiLang, "profile_audio_languages")}
                </Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {AUDIO_LANGS.map((lang) => {
                    const active = audioLangs.includes(lang);
                    return (
                      <Pressable
                        key={lang}
                        onPress={() => toggleItem(audioLangs, lang, setAudioLangs)}
                        className={`rounded-full border px-3 py-1 ${
                          active ? "border-accent/50 bg-accent/20" : "border-white/10 bg-white/5"
                        }`}
                      >
                        <Text className="text-xs capitalize text-white">{lang}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View className="gap-1.5">
                <Text className="text-xs text-glass-secondary">
                  {translate(uiLang, "profile_genres")}
                </Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {GENRE_OPTIONS.map((genre) => {
                    const active = genres.includes(genre);
                    return (
                      <Pressable
                        key={genre}
                        onPress={() => toggleItem(genres, genre, setGenres)}
                        className={`rounded-full border px-3 py-1 ${
                          active ? "border-sky-400/50 bg-sky-500/20" : "border-white/10 bg-white/5"
                        }`}
                      >
                        <Text className="text-xs text-white">{genre}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View className="gap-1.5">
                <Text className="text-xs text-glass-secondary">
                  {translate(uiLang, "profile_audio_quality")}
                </Text>
                <View className="flex-row rounded-full border border-white/10 bg-white/5 p-1">
                  {QUALITIES.map((quality) => {
                    const selected = player.audioQuality === quality;
                    return (
                      <Pressable
                        key={quality}
                        onPress={() => player.setAudioQuality(quality)}
                        className={`flex-1 items-center rounded-full py-1.5 ${
                          selected ? "bg-accent" : ""
                        }`}
                      >
                        <Text
                          className={`text-xs font-medium ${
                            selected ? "text-canvas" : "text-glass-primary"
                          }`}
                        >
                          {formatQualityLabel(quality, uiLang)}
                        </Text>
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
                    <Text className="text-xs font-bold text-white">−</Text>
                  </Pressable>
                  <Text
                    className="w-7 text-center text-xs font-semibold text-white"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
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

              <View className="gap-1.5">
                {([
                  { label: translate(uiLang, "profile_autoplay"), val: autoplay, set: setAutoplay },
                  { label: translate(uiLang, "profile_explicit"), val: allowExplicit, set: setAllowExplicit },
                  { label: translate(uiLang, "profile_show_now_playing"), val: showNowPlaying, set: setShowNowPlaying },
                  { label: translate(uiLang, "profile_notifications"), val: notificationsOn, set: setNotificationsOn },
                ] as const).map((item) => (
                  <Pressable
                    key={item.label}
                    onPress={() => item.set(!item.val)}
                    className="flex-row items-center justify-between py-1.5"
                  >
                    <Text className="text-[13px] text-glass-primary">{item.label}</Text>
                    <View
                      className={`h-5 w-9 rounded-full p-0.5 ${
                        item.val ? "bg-accent items-end" : "bg-white/15 items-start"
                      }`}
                    >
                      <View className="h-4 w-4 rounded-full bg-white" />
                    </View>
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
          </>
        ) : null}

        {/* Your Devices */}
        <GlassCard variant="subtle" className="gap-2.5 rounded-2xl p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-[14px] font-semibold text-white">
              {translate(uiLang, "profile_your_devices")}
            </Text>
            <Pressable
              onPress={() => setDevicesVisible(true)}
              className="rounded-full bg-white/10 px-3.5 py-1"
            >
              <Text className="text-xs font-medium text-white">
                {translate(uiLang, "player_devices")}
              </Text>
            </Pressable>
          </View>
          {connect.devices.length === 0 ? (
            <Text className="text-xs text-glass-muted">
              Open Sagopy on another device to see it here.
            </Text>
          ) : (
            connect.devices.slice(0, 3).map((d) => {
              const isMe = d.id === connect.myDevice?.id;
              const isActive =
                d.id === connect.playbackState?.activeDeviceId || d.isActive;
              return (
                <View key={d.id} className="flex-row items-center justify-between py-1">
                  <View className="flex-row items-center gap-2">
                    <View
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: d.isOnline ? "#34d399" : "rgba(255,255,255,0.25)",
                      }}
                    />
                    <Text className="text-[13px] text-white">
                      {isMe ? translate(uiLang, "connect_this_device") : d.name}
                    </Text>
                  </View>
                  <Text className="text-[11px] text-glass-muted">
                    {isActive
                      ? translate(uiLang, "connect_active")
                      : d.isOnline
                        ? translate(uiLang, "connect_online")
                        : translate(uiLang, "connect_offline")}
                  </Text>
                </View>
              );
            })
          )}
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
        isPlaying={player.isPlaying}
        volume={player.volume}
        onSetVolume={(v) => void player.setVolume(v)}
        onOpenAuth={library.openAuthModal}
        onTransfer={(deviceId) => void connect.transferToDevice(deviceId)}
        onRenameDevice={(deviceId, name) => connect.renameDevice(deviceId, name)}
        onRemoveDevice={(deviceId) => connect.removeDevice(deviceId)}
      />
    </SafeAreaView>
  );
}
