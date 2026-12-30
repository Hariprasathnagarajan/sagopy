"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Check,
  Clock,
  Disc3,
  Globe,
  Heart,
  Laptop,
  ListMusic,
  Loader2,
  LogOut,
  MoreHorizontal,
  Music2,
  Pencil,
  Play,
  Plus,
  Smartphone,
  Speaker,
  Trash2,
  User,
} from "lucide-react";
import {
  UI_LANGUAGE_LABELS,
  cn,
  formatDuration,
  formatQualityLabel,
  translate,
  type AudioQuality,
  type LibraryTrack,
  type UiLanguage,
  type UpdateUserProfileInput,
  type UserDeviceDTO,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";
import { usePlayer } from "@/hooks/usePlayer";
import type { useAuth } from "@/hooks/useAuth";
import type { useLikes } from "@/hooks/useLikes";
import type { usePlaylist } from "@/hooks/usePlaylist";
import type { useHistory } from "@/hooks/useHistory";
import type { useConnect } from "@/hooks/useConnect";

const QUALITY_VALUES: AudioQuality[] = ["96kbps", "160kbps", "320kbps"];
const AUDIO_LANG_OPTIONS = [
  "tamil",
  "malayalam",
  "hindi",
  "english",
  "telugu",
  "kannada",
  "punjabi",
];
const GENRE_OPTIONS = [
  "Pop",
  "Melody",
  "Lo-Fi",
  "Indie",
  "Hip-Hop",
  "Classical",
  "Workout",
  "Party",
];
const TIMEZONE_OPTIONS = [
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
  "UTC",
];
const UI_LANG_CODES: UiLanguage[] = ["en", "ta", "ml", "hi"];

export interface ProfileViewProps {
  auth: ReturnType<typeof useAuth>;
  connect?: ReturnType<typeof useConnect>;
  likes: ReturnType<typeof useLikes>;
  playlists: ReturnType<typeof usePlaylist>;
  history: ReturnType<typeof useHistory>;
  localAudioCount: number;
  loadingTrackId?: string | null;
  onPlayTrack?: (track: LibraryTrack, siblings?: LibraryTrack[]) => void;
  onOpenAuth: () => void;
  onOpenLibrary: (section: "likes" | "playlists" | "history") => void;
  onOpenDevices?: () => void;
  onNavigateTab: (tab: "stream" | "music" | "profile") => void;
}

function getInitials(displayName?: string | null, email?: string | null): string {
  const source = displayName?.trim() || email?.split("@")[0] || "SG";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function DeviceGlyph({ platform }: { platform: UserDeviceDTO["platform"] }) {
  if (platform === "android" || platform === "ios") {
    return <Smartphone className="h-3.5 w-3.5" />;
  }
  if (platform === "desktop") return <Speaker className="h-3.5 w-3.5" />;
  return <Laptop className="h-3.5 w-3.5" />;
}

export function ProfileView({
  auth,
  connect,
  likes,
  playlists,
  history,
  localAudioCount,
  loadingTrackId,
  onPlayTrack,
  onOpenAuth,
  onOpenLibrary,
  onOpenDevices,
  onNavigateTab,
}: ProfileViewProps) {
  const player = usePlayer();
  const profile = connect?.profile ?? null;

  const [playlistName, setPlaylistName] = useState("");
  const [showAvatarEditor, setShowAvatarEditor] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bio, setBio] = useState("");
  const [country, setCountry] = useState("IN");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [selectedUiLang, setSelectedUiLang] = useState<UiLanguage>("en");
  const [preferredAudioLangs, setPreferredAudioLangs] = useState<string[]>(["tamil"]);
  const [preferredGenres, setPreferredGenres] = useState<string[]>([]);
  const [crossfadeSec, setCrossfadeSec] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const [allowExplicit, setAllowExplicit] = useState(true);
  const [showNowPlaying, setShowNowPlaying] = useState(true);
  const [notificationsOn, setNotificationsOn] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deviceMenuId, setDeviceMenuId] = useState<string | null>(null);
  const [editingDeviceId, setEditingDeviceId] = useState<string | null>(null);
  const [editingDeviceName, setEditingDeviceName] = useState("");

  useEffect(() => {
    setDisplayName(profile?.displayName ?? auth.user?.displayName ?? "");
    setAvatarUrl(profile?.avatarUrl ?? "");
    setBio(profile?.bio ?? "");
    setCountry(profile?.country ?? "IN");
    setTimezone(profile?.timezone ?? "Asia/Kolkata");
    setSelectedUiLang((profile?.uiLanguage as UiLanguage) ?? "en");
    setPreferredAudioLangs(profile?.preferredAudioLangs ?? ["tamil"]);
    setPreferredGenres(profile?.preferredGenres ?? []);
    setCrossfadeSec(profile?.crossfadeSec ?? 0);
    setAutoplay(profile?.autoplay ?? true);
    setAllowExplicit(profile?.allowExplicit ?? true);
    setShowNowPlaying(profile?.showNowPlaying ?? true);
    setNotificationsOn(profile?.notificationsOn ?? true);
  }, [auth.user?.displayName, profile]);

  const uiLang = selectedUiLang;

  const toggleChip = (list: string[], value: string, setter: (next: string[]) => void) => {
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  };

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    if (!connect || !auth.isAuthenticated) return;
    setSaving(true);
    setSaveMessage(null);
    setSaveError(null);
    try {
      const payload: UpdateUserProfileInput = {
        displayName: displayName.trim() || undefined,
        avatarUrl: avatarUrl.trim() ? avatarUrl.trim() : null,
        bio: bio.trim(),
        country: country.trim() || "IN",
        timezone: timezone.trim() || "Asia/Kolkata",
        uiLanguage: selectedUiLang,
        preferredAudioLangs,
        preferredGenres,
        audioQuality: player.audioQuality,
        crossfadeSec,
        autoplay,
        allowExplicit,
        showNowPlaying,
        notificationsOn,
        onboardingCompleted: true,
      };
      await connect.updateProfile(payload);
      if (payload.displayName || payload.avatarUrl !== undefined) {
        await auth.refreshMe();
      }
      setSaveMessage(translate(selectedUiLang, "profile_saved"));
      setTimeout(() => setSaveMessage(null), 2200);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Could not save right now—try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRenameDevice = async (event: FormEvent, deviceId: string) => {
    event.preventDefault();
    const trimmed = editingDeviceName.trim();
    if (!trimmed || !connect) return;
    await connect.renameDevice(deviceId, trimmed);
    setEditingDeviceId(null);
    setEditingDeviceName("");
  };

  const handleCreatePlaylist = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = playlistName.trim();
    if (!trimmed) return;
    await playlists.createPlaylist({ name: trimmed, isPublic: false });
    setPlaylistName("");
  };

  return (
    <div className="mx-auto max-w-[820px] space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h1 className="text-[20px] font-semibold tracking-tight text-white sm:text-[22px]">
          {translate(uiLang, "profile_title")}
        </h1>
        {auth.isAuthenticated && (
          <GlassButton
            size="xs"
            variant="danger"
            onClick={() => void auth.logout()}
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{translate(uiLang, "profile_sign_out")}</span>
          </GlassButton>
        )}
      </div>

      {/* Compact Identity Hero */}
      <GlassCard variant="elevated" className="rounded-2xl p-[18px] sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative flex h-[60px] w-[60px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-white/10 text-lg font-semibold text-white">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName || "Profile"}
                className="h-full w-full object-cover"
              />
            ) : auth.isAuthenticated && auth.user ? (
              <span>{getInitials(displayName || auth.user.displayName, auth.user.email)}</span>
            ) : (
              <User className="h-6 w-6 text-glass-secondary" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-0.5">
            <h2 className="truncate text-[18px] font-semibold text-white">
              {auth.isAuthenticated && auth.user
                ? displayName || auth.user.displayName
                : "Guest listener"}
            </h2>
            <p className="truncate text-[12px] text-glass-secondary">
              {auth.isAuthenticated && auth.user
                ? auth.user.email
                : "Sign in to keep your playlists, liked songs, and preferences with you."}
            </p>
          </div>

          {!auth.isAuthenticated ? (
            <GlassButton size="sm" variant="accent" onClick={onOpenAuth}>
              {translate(uiLang, "profile_sign_in")}
            </GlassButton>
          ) : (
            <GlassButton
              size="xs"
              variant="subtle"
              onClick={() => setShowAvatarEditor((prev) => !prev)}
            >
              <Pencil className="h-3 w-3" />
              <span>Photo</span>
            </GlassButton>
          )}
        </div>

        {/* Compact Stats Row */}
        <div className="mt-4 grid grid-cols-4 gap-2 border-t border-white/10 pt-3.5 text-center">
          <button
            type="button"
            onClick={() => onOpenLibrary("likes")}
            className="rounded-xl py-1.5 transition hover:bg-white/[0.06]"
          >
            <p className="text-[16px] font-semibold tabular-nums text-white">
              {auth.isAuthenticated ? likes.likedSongs.length : "—"}
            </p>
            <p className="text-[11px] text-glass-muted">
              {translate(uiLang, "library_liked_songs")}
            </p>
          </button>
          <button
            type="button"
            onClick={() => onOpenLibrary("playlists")}
            className="rounded-xl py-1.5 transition hover:bg-white/[0.06]"
          >
            <p className="text-[16px] font-semibold tabular-nums text-white">
              {playlists.playlists.length}
            </p>
            <p className="text-[11px] text-glass-muted">
              {translate(uiLang, "library_playlists")}
            </p>
          </button>
          <button
            type="button"
            onClick={() => onOpenLibrary("history")}
            className="rounded-xl py-1.5 transition hover:bg-white/[0.06]"
          >
            <p className="text-[16px] font-semibold tabular-nums text-white">
              {auth.isAuthenticated ? history.history.length : "—"}
            </p>
            <p className="text-[11px] text-glass-muted">
              {translate(uiLang, "library_history")}
            </p>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab("music")}
            className="rounded-xl py-1.5 transition hover:bg-white/[0.06]"
          >
            <p className="text-[16px] font-semibold tabular-nums text-white">
              {localAudioCount}
            </p>
            <p className="text-[11px] text-glass-muted">
              {translate(uiLang, "nav_music")}
            </p>
          </button>
        </div>
      </GlassCard>

      {auth.isAuthenticated && connect && (
        <form
          onSubmit={(e) => void handleSaveProfile(e)}
          className="grid grid-cols-1 gap-4 md:grid-cols-2"
        >
          {/* Left Column: Details + Your Devices */}
          <div className="space-y-4">
            <GlassCard variant="subtle" className="space-y-3 rounded-2xl p-[18px]">
              <h3 className="text-[15px] font-semibold text-white">
                About you
              </h3>

              <label className="block space-y-1">
                <span className="text-[12px] text-glass-secondary">
                  {translate(uiLang, "profile_display_name")}
                </span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="h-[38px] w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 text-[13px] text-white focus:border-accent/50 focus:outline-none"
                />
              </label>

              {showAvatarEditor && (
                <label className="block space-y-1">
                  <span className="text-[12px] text-glass-secondary">
                    {translate(uiLang, "profile_avatar_url")}
                  </span>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    className="h-[38px] w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 text-[13px] text-white placeholder:text-glass-muted focus:border-accent/50 focus:outline-none"
                  />
                </label>
              )}

              <label className="block space-y-1">
                <span className="text-[12px] text-glass-secondary">
                  {translate(uiLang, "profile_bio")}
                </span>
                <textarea
                  rows={2}
                  maxLength={280}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="A short line about what you listen to..."
                  className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-[13px] text-white placeholder:text-glass-muted focus:border-accent/50 focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <span className="text-[12px] text-glass-secondary">
                    {translate(uiLang, "profile_country")}
                  </span>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="h-[38px] w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 text-[12px] text-white focus:border-accent/50 focus:outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[12px] text-glass-secondary">
                    {translate(uiLang, "profile_timezone")}
                  </span>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="h-[38px] w-full rounded-xl border border-white/10 bg-[#12161f] px-2.5 text-[12px] text-white focus:border-accent/50 focus:outline-none"
                  >
                    {TIMEZONE_OPTIONS.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </GlassCard>

            {/* Your Devices Card */}
            <GlassCard variant="subtle" className="space-y-3 rounded-2xl p-[18px]">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-white">
                  {translate(uiLang, "profile_your_devices")}
                </h3>
                {onOpenDevices && (
                  <button
                    type="button"
                    onClick={onOpenDevices}
                    className="text-[12px] font-medium text-accent hover:underline"
                  >
                    {translate(uiLang, "player_devices")}
                  </button>
                )}
              </div>

              {connect.devices.length === 0 ? (
                <p className="text-[12px] text-glass-muted">
                  Open Sagopy on another device to see it here.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.08]">
                  {connect.devices.map((d) => {
                    const isMe = d.id === connect.myDevice?.id;
                    const isActive =
                      d.id === connect.playbackState?.activeDeviceId || d.isActive;
                    const editing = editingDeviceId === d.id;
                    const showMenu = deviceMenuId === d.id;

                    return (
                      <div key={d.id} className="relative py-2.5 first:pt-0 last:pb-0">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={cn(
                              "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
                              isActive
                                ? "border-accent/35 bg-accent/15 text-accent"
                                : "border-white/10 bg-white/[0.05] text-glass-secondary",
                            )}
                          >
                            <DeviceGlyph platform={d.platform} />
                          </div>

                          <div className="min-w-0 flex-1">
                            {editing ? (
                              <form
                                onSubmit={(e) => void handleRenameDevice(e, d.id)}
                                className="flex items-center gap-1.5"
                              >
                                <input
                                  type="text"
                                  autoFocus
                                  value={editingDeviceName}
                                  onChange={(e) => setEditingDeviceName(e.target.value)}
                                  className="h-7 min-w-0 flex-1 rounded-lg border border-white/20 bg-white/10 px-2 text-[12px] text-white focus:outline-none"
                                />
                                <button
                                  type="submit"
                                  className="rounded-lg bg-accent p-1 text-canvas"
                                >
                                  <Check className="h-3 w-3" />
                                </button>
                              </form>
                            ) : (
                              <>
                                <p className="truncate text-[13px] font-medium text-white">
                                  {isMe ? translate(uiLang, "connect_this_device") : d.name}
                                </p>
                                <p className="flex items-center gap-1.5 text-[11px] text-glass-muted">
                                  <span
                                    className={cn(
                                      "h-1.5 w-1.5 rounded-full",
                                      d.isOnline ? "bg-[#34d399]" : "bg-white/25",
                                    )}
                                  />
                                  <span>
                                    {isActive
                                      ? translate(uiLang, "connect_active")
                                      : d.isOnline
                                        ? translate(uiLang, "connect_online")
                                        : translate(uiLang, "connect_offline")}
                                  </span>
                                </p>
                              </>
                            )}
                          </div>

                          {!isActive && !editing && d.isOnline && (
                            <button
                              type="button"
                              onClick={() => void connect.transferToDevice(d.id)}
                              className="rounded-full bg-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-accent hover:text-canvas"
                            >
                              {translate(uiLang, "connect_transfer")}
                            </button>
                          )}

                          {!editing && (
                            <button
                              type="button"
                              onClick={() =>
                                setDeviceMenuId((prev) => (prev === d.id ? null : d.id))
                              }
                              aria-label="More options"
                              className="rounded-full p-1 text-glass-muted hover:bg-white/10 hover:text-white"
                            >
                              <MoreHorizontal className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        {showMenu && (
                          <div className="absolute right-0 top-10 z-20 w-32 rounded-xl border border-white/15 bg-[#12161f]/95 p-1 shadow-glass-lg backdrop-blur-xl">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDeviceId(d.id);
                                setEditingDeviceName(d.name);
                                setDeviceMenuId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] text-white hover:bg-white/10"
                            >
                              <Pencil className="h-3 w-3" />
                              <span>{translate(uiLang, "devices_rename")}</span>
                            </button>
                            {!isMe && (
                              <button
                                type="button"
                                onClick={() => {
                                  setDeviceMenuId(null);
                                  void connect.removeDevice(d.id);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] text-red-300 hover:bg-red-500/15"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>{translate(uiLang, "devices_remove")}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </GlassCard>
          </div>

          {/* Right Column: Music & App Preferences */}
          <GlassCard variant="subtle" className="space-y-4 rounded-2xl p-[18px]">
            <h3 className="text-[15px] font-semibold text-white">
              {translate(uiLang, "profile_preferences")}
            </h3>

            {/* UI Language */}
            <div className="space-y-2">
              <span className="flex items-center gap-1.5 text-[12px] text-glass-secondary">
                <Globe className="h-3.5 w-3.5 text-accent" />
                {translate(uiLang, "profile_ui_language")}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {UI_LANG_CODES.map((code) => {
                  const selected = selectedUiLang === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setSelectedUiLang(code)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-[12px] font-medium transition",
                        selected
                          ? "border-accent/50 bg-accent/20 text-white"
                          : "border-white/10 bg-white/[0.04] text-glass-secondary hover:text-white",
                      )}
                    >
                      {UI_LANGUAGE_LABELS[code]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Music Languages */}
            <div className="space-y-2 border-t border-white/[0.08] pt-3.5">
              <span className="text-[12px] text-glass-secondary">
                {translate(uiLang, "profile_audio_languages")}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {AUDIO_LANG_OPTIONS.map((lang) => {
                  const selected = preferredAudioLangs.includes(lang);
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => toggleChip(preferredAudioLangs, lang, setPreferredAudioLangs)}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[12px] capitalize transition",
                        selected
                          ? "border-accent/50 bg-accent/20 text-white"
                          : "border-white/10 bg-white/[0.04] text-glass-muted hover:text-white",
                      )}
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Favourite Genres */}
            <div className="space-y-2 border-t border-white/[0.08] pt-3.5">
              <span className="text-[12px] text-glass-secondary">
                {translate(uiLang, "profile_genres")}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {GENRE_OPTIONS.map((genre) => {
                  const selected = preferredGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => toggleChip(preferredGenres, genre, setPreferredGenres)}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[12px] transition",
                        selected
                          ? "border-sky-400/50 bg-sky-500/20 text-white"
                          : "border-white/10 bg-white/[0.04] text-glass-muted hover:text-white",
                      )}
                    >
                      {genre}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sound Quality */}
            <div className="space-y-2 border-t border-white/[0.08] pt-3.5">
              <span className="text-[12px] text-glass-secondary">
                {translate(uiLang, "profile_audio_quality")}
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1">
                {QUALITY_VALUES.map((val) => {
                  const selected = player.audioQuality === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => player.setAudioQuality(val)}
                      className={cn(
                        "rounded-full py-1.5 text-[12px] font-medium transition",
                        selected ? "bg-accent text-canvas" : "text-glass-secondary hover:text-white",
                      )}
                    >
                      {formatQualityLabel(val, uiLang)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Crossfade */}
            <div className="space-y-1.5 border-t border-white/[0.08] pt-3.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-glass-secondary">
                  {translate(uiLang, "profile_crossfade")}
                </span>
                <span className="tabular-nums text-white">{crossfadeSec}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                value={crossfadeSec}
                onChange={(e) => setCrossfadeSec(Number(e.target.value))}
                className="sagopy-range w-full"
              />
            </div>

            {/* Grouped Toggles */}
            <div className="divide-y divide-white/[0.08] border-t border-white/[0.08] pt-1">
              {([
                { label: translate(uiLang, "profile_autoplay"), checked: autoplay, set: setAutoplay },
                { label: translate(uiLang, "profile_explicit"), checked: allowExplicit, set: setAllowExplicit },
                { label: translate(uiLang, "profile_show_now_playing"), checked: showNowPlaying, set: setShowNowPlaying },
                { label: translate(uiLang, "profile_notifications"), checked: notificationsOn, set: setNotificationsOn },
              ] as const).map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => item.set(!item.checked)}
                  className="flex w-full items-center justify-between py-2.5 text-[13px] transition hover:text-white"
                >
                  <span className="text-glass-primary">{item.label}</span>
                  <span
                    className={cn(
                      "flex h-5 w-9 items-center rounded-full p-0.5 transition",
                      item.checked ? "bg-accent" : "bg-white/15",
                    )}
                  >
                    <span
                      className={cn(
                        "h-4 w-4 rounded-full bg-white shadow transition-transform",
                        item.checked && "translate-x-4",
                      )}
                    />
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="text-[12px]">
                {saveMessage && (
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <Check className="h-3.5 w-3.5" />
                    {saveMessage}
                  </span>
                )}
                {saveError && <span className="text-red-300">{saveError}</span>}
              </div>
              <GlassButton type="submit" size="sm" variant="accent" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>{translate(uiLang, "profile_save")}</span>
                )}
              </GlassButton>
            </div>
          </GlassCard>
        </form>
      )}

      {/* Playlists & Recent History Shortcut */}
      {auth.isAuthenticated && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <GlassCard variant="subtle" className="space-y-3 rounded-2xl p-[18px]">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-white">
                {translate(uiLang, "library_playlists")}
              </h3>
              <span className="text-[12px] tabular-nums text-glass-muted">
                {playlists.playlists.length}
              </span>
            </div>
            <form
              onSubmit={(e) => void handleCreatePlaylist(e)}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={playlistName}
                onChange={(e) => setPlaylistName(e.target.value)}
                placeholder={`${translate(uiLang, "library_new_playlist")}...`}
                className="h-[38px] min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.05] px-3 text-[12px] text-white placeholder:text-glass-muted focus:border-accent/50 focus:outline-none"
              />
              <GlassButton type="submit" size="xs" variant="accent">
                <Plus className="h-3.5 w-3.5" />
              </GlassButton>
            </form>
            {playlists.playlists.slice(0, 4).map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  void playlists.fetchPlaylistDetail(pl.id);
                  onOpenLibrary("playlists");
                }}
                className="flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left transition hover:bg-white/[0.06]"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/8 text-glass-secondary">
                  <ListMusic className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-white">{pl.name}</p>
                  <p className="text-[11px] tabular-nums text-glass-muted">
                    {pl.trackCount} {pl.trackCount === 1 ? "song" : "songs"}
                  </p>
                </div>
              </button>
            ))}
          </GlassCard>

          <GlassCard variant="subtle" className="space-y-3 rounded-2xl p-[18px]">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-white">
                {translate(uiLang, "library_recently_played")}
              </h3>
              <button
                type="button"
                onClick={() => onOpenLibrary("history")}
                className="text-[12px] font-medium text-accent hover:underline"
              >
                See all
              </button>
            </div>
            {history.history.length === 0 ? (
              <p className="py-6 text-center text-[12px] text-glass-muted">
                Songs you listen to will appear here.
              </p>
            ) : (
              history.history.slice(0, 4).map((entry) => {
                const historyTracks = history.history.map((h) => h.track);
                const loading = loadingTrackId === entry.track.jiosaavnId;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    disabled={!onPlayTrack || loading}
                    onClick={() => onPlayTrack?.(entry.track, historyTracks)}
                    className="group flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left transition hover:bg-white/[0.06]"
                  >
                    <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-white/10">
                      {entry.track.imageUrl ? (
                        <img
                          src={entry.track.imageUrl}
                          alt={entry.track.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <Disc3 className="h-3.5 w-3.5 text-glass-muted" />
                        </div>
                      )}
                      {onPlayTrack && (
                        <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition group-hover:opacity-100">
                          {loading ? (
                            <Loader2 className="h-3 w-3 animate-spin text-white" />
                          ) : (
                            <Play className="h-3 w-3 fill-white text-white" />
                          )}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-white">
                        {entry.track.title}
                      </p>
                      <p className="truncate text-[11px] text-glass-secondary">
                        {entry.track.artistName}
                      </p>
                    </div>
                    <span className="text-[11px] tabular-nums text-glass-muted">
                      {formatDuration(entry.track.durationSec)}
                    </span>
                  </button>
                );
              })
            )}
          </GlassCard>
        </div>
      )}

      {!auth.isAuthenticated && (
        <GlassCard
          variant="subtle"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl p-[18px]"
        >
          <div>
            <h3 className="text-[14px] font-semibold text-white">
              {translate(uiLang, "nav_music")}
            </h3>
            <p className="text-[12px] text-glass-muted">
              Play MP3, FLAC, WAV, or M4A right from this device.
            </p>
          </div>
          <GlassButton size="xs" variant="default" onClick={() => onNavigateTab("music")}>
            <Music2 className="h-3.5 w-3.5" />
            <span>Open ({localAudioCount})</span>
          </GlassButton>
        </GlassCard>
      )}
    </div>
  );
}
