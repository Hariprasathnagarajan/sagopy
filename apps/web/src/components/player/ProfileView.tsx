"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Check,
  Clock,
  Disc3,
  Globe,
  Heart,
  Laptop,
  Library,
  ListMusic,
  Loader2,
  LogOut,
  Music2,
  Play,
  Plus,
  Radio,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import {
  UI_LANGUAGE_LABELS,
  cn,
  formatDuration,
  translate,
  type AudioQuality,
  type LibraryTrack,
  type UiLanguage,
  type UpdateUserProfileInput,
} from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";
import { usePlayer } from "@/hooks/usePlayer";
import type { useAuth } from "@/hooks/useAuth";
import type { useLikes } from "@/hooks/useLikes";
import type { usePlaylist } from "@/hooks/usePlaylist";
import type { useHistory } from "@/hooks/useHistory";
import type { useConnect } from "@/hooks/useConnect";

const QUALITY_OPTIONS: Array<{ value: AudioQuality; label: string; note: string }> = [
  { value: "96kbps", label: "96 kbps", note: "Saver" },
  { value: "160kbps", label: "160 kbps", note: "Balanced" },
  { value: "320kbps", label: "320 kbps", note: "High" },
];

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
  const uiLang = profile?.uiLanguage ?? "en";

  const [playlistName, setPlaylistName] = useState("");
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
      setTimeout(() => setSaveMessage(null), 2500);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Could not save preferences.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCreatePlaylist = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = playlistName.trim();
    if (!trimmed) return;
    await playlists.createPlaylist({ name: trimmed, isPublic: false });
    setPlaylistName("");
  };

  return (
    <div className="space-y-6">
      {/* Liquid Glass Profile Hero */}
      <GlassCard
        variant="elevated"
        glow
        padded={false}
        className="relative overflow-hidden rounded-[20px] p-6 sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-24 h-64 w-64 rounded-full blur-3xl"
          style={{
            background: "color-mix(in srgb, var(--ambient-color) 32%, transparent)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-12 h-60 w-60 rounded-full bg-sky-500/20 blur-3xl"
        />

        <div className="relative flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/25 bg-gradient-to-br from-white/20 via-white/8 to-transparent text-2xl font-semibold tracking-tight text-white shadow-glass-lg backdrop-blur-xl sm:h-28 sm:w-28 sm:text-3xl">
            {avatarUrl ? (
              <img src={avatarUrl} alt={displayName || "Avatar"} className="h-full w-full object-cover" />
            ) : auth.isAuthenticated && auth.user ? (
              <span>{getInitials(displayName || auth.user.displayName, auth.user.email)}</span>
            ) : (
              <User className="h-10 w-10 text-glass-primary" strokeWidth={1.6} />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-glass-secondary backdrop-blur-md">
              {auth.isAuthenticated ? (
                <>
                  <ShieldCheck className="h-3 w-3 text-accent" />
                  {translate(uiLang, "connect_synced_badge")}
                </>
              ) : (
                <>
                  <Sparkles className="h-3 w-3 text-accent" />
                  Guest Mode
                </>
              )}
            </div>

            <h2 className="truncate text-2xl font-bold tracking-tight text-white sm:text-4xl">
              {auth.isAuthenticated && auth.user
                ? displayName || auth.user.displayName
                : translate(uiLang, "profile_title")}
            </h2>
            <p className="max-w-xl text-sm text-glass-secondary">
              {auth.isAuthenticated && auth.user
                ? `${auth.user.email} · ${likes.likedSongs.length} liked songs · ${playlists.playlists.length} playlists`
                : "Sign in to sync your Profile, Preferences, Connected Devices, Liked Songs, and Playlists via PostgreSQL."}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {auth.isAuthenticated ? (
                <>
                  <GlassButton
                    size="sm"
                    variant="accent"
                    onClick={() => onOpenLibrary("playlists")}
                  >
                    <Library className="h-3.5 w-3.5" />
                    <span>{translate(uiLang, "nav_library")}</span>
                  </GlassButton>
                  {onOpenDevices && (
                    <GlassButton size="sm" variant="subtle" onClick={onOpenDevices}>
                      <Laptop className="h-3.5 w-3.5 text-accent" />
                      <span>{translate(uiLang, "player_devices")}</span>
                    </GlassButton>
                  )}
                  <GlassButton
                    size="sm"
                    variant="danger"
                    onClick={() => void auth.logout()}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>{translate(uiLang, "profile_sign_out")}</span>
                  </GlassButton>
                </>
              ) : (
                <>
                  <GlassButton size="default" variant="accent" onClick={onOpenAuth}>
                    <User className="h-4 w-4" />
                    <span>{translate(uiLang, "profile_sign_in")}</span>
                  </GlassButton>
                  <GlassButton
                    size="default"
                    variant="subtle"
                    onClick={() => onNavigateTab("stream")}
                  >
                    <Radio className="h-4 w-4" />
                    <span>{translate(uiLang, "nav_home")}</span>
                  </GlassButton>
                </>
              )}
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <button type="button" onClick={() => onOpenLibrary("likes")} className="text-left">
          <GlassCard variant="interactive" className="h-full space-y-2 rounded-[20px] p-4 sm:p-5">
            <Heart className="h-4 w-4 text-accent" />
            <p className="text-2xl font-bold tabular-nums text-white">
              {auth.isAuthenticated ? likes.likedSongs.length : "—"}
            </p>
            <p className="text-xs text-glass-muted">Liked Songs</p>
          </GlassCard>
        </button>

        <button type="button" onClick={() => onOpenLibrary("playlists")} className="text-left">
          <GlassCard variant="interactive" className="h-full space-y-2 rounded-[20px] p-4 sm:p-5">
            <ListMusic className="h-4 w-4 text-sky-300" />
            <p className="text-2xl font-bold tabular-nums text-white">
              {playlists.playlists.length}
            </p>
            <p className="text-xs text-glass-muted">Playlists</p>
          </GlassCard>
        </button>

        <button type="button" onClick={() => onOpenLibrary("history")} className="text-left">
          <GlassCard variant="interactive" className="h-full space-y-2 rounded-[20px] p-4 sm:p-5">
            <Clock className="h-4 w-4 text-amber-300" />
            <p className="text-2xl font-bold tabular-nums text-white">
              {auth.isAuthenticated ? history.history.length : "—"}
            </p>
            <p className="text-xs text-glass-muted">Recent Plays</p>
          </GlassCard>
        </button>

        <button type="button" onClick={() => onNavigateTab("music")} className="text-left">
          <GlassCard variant="interactive" className="h-full space-y-2 rounded-[20px] p-4 sm:p-5">
            <Disc3 className="h-4 w-4 text-purple-300" />
            <p className="text-2xl font-bold tabular-nums text-white">
              {localAudioCount}
            </p>
            <p className="text-xs text-glass-muted">Local Music</p>
          </GlassCard>
        </button>
      </div>

      {/* Synced Profile & Preferences Two-Column Form */}
      {auth.isAuthenticated && connect && (
        <form onSubmit={(e) => void handleSaveProfile(e)} className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Left: Identity + Devices Summary */}
          <div className="space-y-4">
            <GlassCard variant="subtle" className="space-y-3.5 rounded-[20px] p-5">
              <h3 className="text-sm font-semibold text-white">
                {translate(uiLang, "profile_title")}
              </h3>
              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="text-xs text-glass-secondary">
                    {translate(uiLang, "profile_display_name")}
                  </span>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#11131A]/80 px-3.5 py-2 text-sm text-white focus:border-accent/50 focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs text-glass-secondary">
                    {translate(uiLang, "profile_avatar_url")}
                  </span>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#11131A]/80 px-3.5 py-2 text-sm text-white placeholder:text-glass-muted focus:border-accent/50 focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs text-glass-secondary">
                    {translate(uiLang, "profile_bio")}
                  </span>
                  <textarea
                    rows={2}
                    maxLength={280}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Late-night melodies & lo-fi..."
                    className="w-full rounded-xl border border-white/10 bg-[#11131A]/80 px-3.5 py-2 text-sm text-white placeholder:text-glass-muted focus:border-accent/50 focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-xs text-glass-secondary">
                      {translate(uiLang, "profile_country")}
                    </span>
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#11131A]/80 px-3 py-2 text-xs text-white focus:border-accent/50 focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-glass-secondary">
                      {translate(uiLang, "profile_timezone")}
                    </span>
                    <input
                      type="text"
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#11131A]/80 px-3 py-2 text-xs text-white focus:border-accent/50 focus:outline-none"
                    />
                  </label>
                </div>
              </div>
            </GlassCard>

            <GlassCard variant="subtle" className="space-y-3 rounded-[20px] p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                  {translate(uiLang, "player_devices")}
                </h3>
                {onOpenDevices && (
                  <GlassButton size="xs" variant="subtle" type="button" onClick={onOpenDevices}>
                    Manage
                  </GlassButton>
                )}
              </div>
              {connect.devices.length === 0 ? (
                <p className="text-xs text-glass-muted">No connected devices yet.</p>
              ) : (
                <div className="space-y-2">
                  {connect.devices.slice(0, 4).map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs"
                    >
                      <span className="flex items-center gap-2 text-glass-primary">
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full",
                            d.isOnline ? "bg-[#22C55E]" : "bg-white/25",
                          )}
                        />
                        {d.name}
                      </span>
                      <span className="text-[11px] text-glass-muted">
                        {d.isActive ? "Active" : d.isOnline ? "Online" : "Offline"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>

          {/* Right: Languages, Quality, Crossfade & Toggles */}
          <GlassCard variant="subtle" className="space-y-5 rounded-[20px] p-5">
            <h3 className="text-sm font-semibold text-white">
              {translate(uiLang, "profile_preferences")}
            </h3>

            {/* UI Language */}
            <div className="space-y-2">
              <span className="flex items-center gap-1.5 text-xs text-glass-secondary">
                <Globe className="h-3.5 w-3.5 text-accent" />
                {translate(uiLang, "profile_ui_language")}
              </span>
              <div className="flex flex-wrap gap-2">
                {UI_LANG_CODES.map((code) => {
                  const selected = selectedUiLang === code;
                  return (
                    <GlassButton
                      key={code}
                      type="button"
                      size="xs"
                      variant={selected ? "accent" : "subtle"}
                      active={selected}
                      onClick={() => setSelectedUiLang(code)}
                    >
                      {UI_LANGUAGE_LABELS[code]}
                    </GlassButton>
                  );
                })}
              </div>
            </div>

            {/* Preferred Audio Languages */}
            <div className="space-y-2">
              <span className="text-xs text-glass-secondary">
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
                        "rounded-full border px-3 py-1 text-xs capitalize transition",
                        selected
                          ? "border-accent/50 bg-accent/20 text-white"
                          : "border-white/10 bg-white/5 text-glass-muted hover:text-white",
                      )}
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preferred Genres */}
            <div className="space-y-2">
              <span className="text-xs text-glass-secondary">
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
                        "rounded-full border px-3 py-1 text-xs transition",
                        selected
                          ? "border-sky-400/50 bg-sky-500/20 text-white"
                          : "border-white/10 bg-white/5 text-glass-muted hover:text-white",
                      )}
                    >
                      {genre}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Audio Quality */}
            <div className="space-y-2">
              <span className="text-xs text-glass-secondary">
                {translate(uiLang, "profile_audio_quality")}
              </span>
              <div className="flex flex-wrap gap-2">
                {QUALITY_OPTIONS.map((opt) => {
                  const selected = player.audioQuality === opt.value;
                  return (
                    <GlassButton
                      key={opt.value}
                      type="button"
                      size="xs"
                      variant={selected ? "accent" : "subtle"}
                      active={selected}
                      onClick={() => player.setAudioQuality(opt.value)}
                    >
                      {opt.label} · {opt.note}
                    </GlassButton>
                  );
                })}
              </div>
            </div>

            {/* Crossfade Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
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

            {/* Toggles */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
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
                  className={cn(
                    "flex items-center justify-between rounded-xl border px-3 py-2.5 transition",
                    item.checked
                      ? "border-accent/40 bg-accent/15 text-white"
                      : "border-white/10 bg-white/[0.04] text-glass-muted",
                  )}
                >
                  <span className="truncate pr-2">{item.label}</span>
                  <span
                    className={cn(
                      "h-2.5 w-2.5 shrink-0 rounded-full",
                      item.checked ? "bg-[#22C55E]" : "bg-white/25",
                    )}
                  />
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-xs">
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

      {/* Playlists & Recent History */}
      {auth.isAuthenticated && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <GlassCard variant="subtle" className="space-y-4 rounded-[20px] p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-glass-primary">Your Playlists</h3>
              <span className="text-xs tabular-nums text-glass-muted">
                {playlists.playlists.length} total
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
                placeholder="New playlist name..."
                className="min-w-0 flex-1 rounded-full border border-white/12 bg-white/6 px-4 py-2 text-xs text-glass-primary placeholder:text-glass-muted focus:border-white/30 focus:outline-none"
              />
              <GlassButton type="submit" size="sm" variant="accent">
                <Plus className="h-3.5 w-3.5" />
                <span>Create</span>
              </GlassButton>
            </form>

            {playlists.playlists.length === 0 ? (
              <p className="py-6 text-center text-xs text-glass-muted">
                No playlists yet. Create one above to organize your streams.
              </p>
            ) : (
              <div className="space-y-2">
                {playlists.playlists.map((pl) => (
                  <div
                    key={pl.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 transition hover:bg-white/8"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        void playlists.fetchPlaylistDetail(pl.id);
                        onOpenLibrary("playlists");
                      }}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/8 text-glass-secondary">
                        <ListMusic className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-glass-primary">
                          {pl.name}
                        </p>
                        <p className="text-xs text-glass-muted">{pl.trackCount} tracks</p>
                      </div>
                    </button>
                    <GlassButton
                      size="icon-sm"
                      variant="danger"
                      aria-label={`Delete ${pl.name}`}
                      onClick={() => void playlists.deletePlaylist(pl.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </GlassButton>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

          <GlassCard variant="subtle" className="space-y-4 rounded-[20px] p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-glass-primary">Recently Played</h3>
              <GlassButton
                size="xs"
                variant="subtle"
                onClick={() => onOpenLibrary("history")}
              >
                View all
              </GlassButton>
            </div>

            {history.history.length === 0 ? (
              <p className="py-10 text-center text-xs text-glass-muted">
                Stream any song for 10+ seconds to see it appear here.
              </p>
            ) : (
              <div className="space-y-2">
                {history.history.slice(0, 6).map((entry) => {
                  const historyTracks = history.history.map((h) => h.track);
                  const isLoadingTrack = loadingTrackId === entry.track.jiosaavnId;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      disabled={!onPlayTrack || isLoadingTrack}
                      onClick={() => onPlayTrack?.(entry.track, historyTracks)}
                      className="group flex w-full items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.04] px-3 py-2 text-left transition hover:border-white/15 hover:bg-white/10 disabled:opacity-80"
                    >
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-white/10">
                        {entry.track.imageUrl ? (
                          <img
                            src={entry.track.imageUrl}
                            alt={entry.track.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Disc3 className="h-4 w-4 text-glass-muted" />
                          </div>
                        )}
                        {onPlayTrack && (
                          <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                            {isLoadingTrack ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
                            ) : (
                              <Play className="h-3.5 w-3.5 translate-x-[1px] fill-white text-white" />
                            )}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-glass-primary">
                          {entry.track.title}
                        </p>
                        <p className="truncate text-xs text-glass-secondary">
                          {entry.track.artistName}
                        </p>
                      </div>
                      <span className="text-[11px] tabular-nums text-glass-muted">
                        {formatDuration(entry.track.durationSec)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </GlassCard>
        </div>
      )}

      {/* Local Music Shortcut */}
      {!auth.isAuthenticated && (
        <GlassCard variant="subtle" className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] p-5">
          <div>
            <h3 className="text-sm font-semibold text-glass-primary">Local Music</h3>
            <p className="mt-0.5 text-xs text-glass-muted">
              Play MP3, FLAC, WAV, or M4A directly from this device.
            </p>
          </div>
          <GlassButton size="sm" variant="default" onClick={() => onNavigateTab("music")}>
            <Music2 className="h-3.5 w-3.5" />
            <span>Open Music ({localAudioCount})</span>
          </GlassButton>
        </GlassCard>
      )}
    </div>
  );
}
