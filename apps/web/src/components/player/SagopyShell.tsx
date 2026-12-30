"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Laptop, Library, Music2, Radio, User } from "lucide-react";
import {
  cn,
  translate,
  usePlayerStore,
  type LibraryTrack,
  type TrendingPlaylist,
} from "@sagopy/shared";
import { LiquidNavbar, type LiquidNavItem } from "@/components/ui/liquid-glass-navbar";
import { GlassButton } from "@/components/ui/glass-button";
import { AuthModal } from "@/components/auth/AuthModal";
import { createWebAudioAdapter } from "@/lib/audio-adapter";
import { resolveOnlineStream } from "@/lib/stream-resolver";
import { resolveLibraryBatch, resolveLibraryTrack } from "@/lib/track-loader";
import { usePlayer } from "@/hooks/usePlayer";
import { useLocalMedia } from "@/hooks/useLocalMedia";
import { useAuth } from "@/hooks/useAuth";
import { useLikes } from "@/hooks/useLikes";
import { usePlaylist } from "@/hooks/usePlaylist";
import { useHistory } from "@/hooks/useHistory";
import { useConnect } from "@/hooks/useConnect";
import { StreamView } from "./StreamView";
import { LocalMusicView } from "./LocalMusicView";
import { ProfileView } from "./ProfileView";
import { LibrarySidebar } from "./LibrarySidebar";
import { MiniPlayerBar } from "./MiniPlayerBar";
import { NowPlayingModal } from "./NowPlayingModal";
import { QueueDrawer } from "./QueueDrawer";
import { LibraryDrawer, type LibrarySection } from "./LibraryDrawer";
import { CreatePlaylistModal } from "./CreatePlaylistModal";
import { RemotePlaylistModal } from "./RemotePlaylistModal";
import { DevicesPopover } from "./DevicesPopover";

type TabKey = "stream" | "music" | "profile";

const TAB_KEYS: TabKey[] = ["stream", "music", "profile"];

function SagopyMark() {
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1ed760] text-black">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 128 128"
        fill="none"
        className="h-[18px] w-[18px]"
        width="18"
        height="18"
        aria-hidden="true"
      >
        <path
          d="M76 28H50C36 28 28 36 28 46C28 56 36 64 50 64H78C92 64 100 72 100 82C100 92 92 100 78 100H52"
          stroke="currentColor"
          strokeWidth="16"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="100" cy="28" r="8" fill="currentColor" />
        <circle cx="28" cy="100" r="8" fill="currentColor" />
      </svg>
    </div>
  );
}

export function SagopyShell() {
  const [activeTab, setActiveTab] = useState<TabKey>("stream");
  const [authOpen, setAuthOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [librarySection, setLibrarySection] = useState<LibrarySection>("likes");
  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);
  const [createPlaylistOpen, setCreatePlaylistOpen] = useState(false);
  const [devicesOpen, setDevicesOpen] = useState(false);
  const [selectedFeaturedPlaylist, setSelectedFeaturedPlaylist] =
    useState<TrendingPlaylist | null>(null);
  const [loadingTrackId, setLoadingTrackId] = useState<string | null>(null);

  const auth = useAuth();
  const connect = useConnect();
  const openAuth = () => setAuthOpen(true);
  const openLibrary = (section: LibrarySection = "likes") => {
    setLibrarySection(section);
    setLibraryOpen(true);
  };
  const openCreatePlaylist = () => setCreatePlaylistOpen(true);

  const likes = useLikes(openAuth);
  const playlists = usePlaylist(openAuth);
  const history = useHistory();
  const { logPlay } = history;
  const {
    registerAdapter,
    unregisterAdapter,
    setStreamResolver,
    preloadCurrentItem,
    isHydrated,
    playMedia,
    audioQuality,
    currentItem,
    positionSec,
    isPlaying,
  } = usePlayer();
  const localMedia = useLocalMedia();

  // Mount HTML5 audio adapter & dynamic stream resolver for fresh CDN URLs.
  useEffect(() => {
    setStreamResolver(resolveOnlineStream);
    registerAdapter(createWebAudioAdapter());
    return () => {
      setStreamResolver(null);
      unregisterAdapter();
    };
  }, [registerAdapter, setStreamResolver, unregisterAdapter]);

  // Preload persisted online track paused at saved position after refresh.
  const preloadedOnceRef = useRef(false);
  useEffect(() => {
    if (!isHydrated || preloadedOnceRef.current) return;
    if (currentItem) {
      preloadedOnceRef.current = true;
      void preloadCurrentItem();
    }
  }, [currentItem, isHydrated, preloadCurrentItem]);

  // Auto-log online track plays once playback crosses 10 seconds (deduped per track session).
  const loggedItemRef = useRef<string | null>(null);
  useEffect(() => {
    if (!currentItem || currentItem.source !== "online") return;
    if (positionSec < 2) {
      loggedItemRef.current = null;
      return;
    }
    if (
      auth.isAuthenticated &&
      isPlaying &&
      positionSec >= 10 &&
      loggedItemRef.current !== currentItem.id
    ) {
      loggedItemRef.current = currentItem.id;
      void logPlay(currentItem, "TRENDING", Math.round(positionSec), false);
    }
  }, [auth.isAuthenticated, currentItem, isPlaying, logPlay, positionSec]);

  const handlePlayLibraryTrack = useCallback(
    async (track: LibraryTrack, siblings?: LibraryTrack[]) => {
      setLoadingTrackId(track.jiosaavnId);
      try {
        const media = await resolveLibraryTrack(track, audioQuality);
        await playMedia(media, [media]);
        if (siblings && siblings.length > 1) {
          const rest = siblings.filter((t) => t.jiosaavnId !== track.jiosaavnId);
          void resolveLibraryBatch(rest, audioQuality, 10).then((resolved) => {
            const store = usePlayerStore.getState();
            if (store.currentItem?.id !== media.id) return;
            for (const item of resolved) {
              store.addToQueue(item);
            }
          });
        }
      } catch {
        // Keep UI responsive on transient network lookup errors.
      } finally {
        setLoadingTrackId((prev) => (prev === track.jiosaavnId ? null : prev));
      }
    },
    [audioQuality, playMedia],
  );

  const handlePlayAllLibrary = useCallback(
    async (tracks: LibraryTrack[]) => {
      const first = tracks[0];
      if (!first) return;
      await handlePlayLibraryTrack(first, tracks);
    },
    [handlePlayLibraryTrack],
  );

  const handleOpenUserPlaylist = useCallback(
    (playlistId: string) => {
      void playlists.fetchPlaylistDetail(playlistId);
      openLibrary("playlists");
    },
    [playlists],
  );

  const showMiniPlayer = Boolean(currentItem);
  const uiLang = connect.profile?.uiLanguage ?? "en";
  const navItems: LiquidNavItem[] = [
    {
      label: translate(uiLang, "nav_home"),
      icon: <Radio className="h-[18px] w-[18px]" strokeWidth={1.8} />,
      fx: "wave",
    },
    {
      label: translate(uiLang, "nav_music"),
      icon: <Music2 className="h-[18px] w-[18px]" strokeWidth={1.8} />,
      fx: "drop",
    },
    {
      label: translate(uiLang, "nav_profile"),
      icon: <User className="h-[18px] w-[18px]" strokeWidth={1.8} />,
      fx: "glow",
    },
  ];

  return (
    <div className="relative min-h-screen w-full bg-black text-white">
      <header className="fixed inset-x-0 top-0 z-40 h-14 bg-black/95 px-3 md:px-4">
        <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab("stream")}
              className="inline-flex items-center gap-2 rounded-full pr-2 transition hover:opacity-90"
            >
              <SagopyMark />
              <span className="text-base font-bold tracking-tight text-white">
                Sagopy
              </span>
            </button>

            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-1 rounded-full bg-[#121212] p-1 md:flex"
            >
              {TAB_KEYS.map((key, idx) => {
                const nav = navItems[idx];
                const active = activeTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                      active
                        ? "bg-white text-black"
                        : "text-[#a7a7a7] hover:text-white",
                    )}
                  >
                    {nav?.icon}
                    <span>{nav?.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDevicesOpen(true)}
              aria-label={translate(uiLang, "player_devices")}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#1f1f1f] px-3 text-xs font-semibold text-[#e5e5e5] transition hover:bg-[#2a2a2a] hover:text-white"
            >
              <Laptop className="h-3.5 w-3.5 text-[#1ed760]" />
              <span className="hidden sm:inline">
                {translate(uiLang, "player_devices")}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openLibrary("playlists")}
              aria-label={translate(uiLang, "nav_library")}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#1f1f1f] px-3 text-xs font-semibold text-[#e5e5e5] transition hover:bg-[#2a2a2a] hover:text-white"
            >
              <Library className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {translate(uiLang, "nav_library")}
              </span>
            </button>

            {auth.isAuthenticated && auth.user ? (
              <button
                type="button"
                onClick={() => setActiveTab("profile")}
                aria-label={translate(uiLang, "nav_profile")}
                className={cn(
                  "inline-flex h-8 items-center gap-2 rounded-full px-3 text-xs font-bold transition",
                  activeTab === "profile"
                    ? "bg-[#1ed760] text-black"
                    : "bg-[#282828] text-white hover:bg-[#333333]",
                )}
              >
                <User className="h-3.5 w-3.5" />
                <span className="hidden max-w-[110px] truncate lg:inline">
                  {auth.user.displayName}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={openAuth}
                className="inline-flex h-8 items-center rounded-full bg-white px-4 text-xs font-bold text-black transition hover:scale-[1.03]"
              >
                {translate(uiLang, "profile_sign_in")}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Spotify-style flat mobile bottom tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex h-[58px] items-center justify-around border-t border-white/10 bg-black/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        {TAB_KEYS.map((key, idx) => {
          const nav = navItems[idx];
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={cn(
                "flex flex-col items-center gap-1 px-4 py-1 text-[10px] font-semibold transition",
                active ? "text-white" : "text-[#a7a7a7]",
              )}
            >
              {nav?.icon}
              <span>{nav?.label}</span>
            </button>
          );
        })}
      </nav>

      <div
        className={cn(
          "mx-auto w-full max-w-[1600px] px-2 pt-[60px] md:px-3",
          showMiniPlayer ? "pb-36 md:pb-[88px]" : "pb-20 md:pb-6",
        )}
      >
        <div className="grid grid-cols-1 gap-2 lg:grid-cols-[260px_minmax(0,1fr)]">
          <LibrarySidebar
            isAuthenticated={auth.isAuthenticated}
            likes={likes}
            playlists={playlists}
            history={history}
            localAudioCount={localMedia.audioItems.length}
            onOpenLibrary={openLibrary}
            onOpenAuth={openAuth}
            onSelectTab={setActiveTab}
          />

          <main
            className="min-w-0 flex-1 rounded-lg p-3 sm:p-5"
            style={{
              background:
                activeTab === "stream"
                  ? "linear-gradient(180deg, color-mix(in srgb, var(--ambient-color) 18%, #121212) 0%, #121212 260px, #121212 100%)"
                  : "#121212",
            }}
          >
            {activeTab === "stream" && (
              <StreamView
                isLiked={likes.isLiked}
                onToggleLike={(item) => void likes.toggleLike(item)}
                playlists={playlists.playlists}
                isGuestMode={playlists.isGuestMode}
                preferredAudioLangs={connect.profile?.preferredAudioLangs}
                onSyncAudioLanguages={(langs) => {
                  if (auth.isAuthenticated) {
                    void connect.updateProfile({
                      preferredAudioLangs: langs,
                      onboardingCompleted: true,
                    });
                  }
                }}
                onAddToPlaylist={(playlistId, item) =>
                  void playlists.addTrackToPlaylist(playlistId, item)
                }
                onCreatePlaylist={openCreatePlaylist}
                onOpenUserPlaylist={handleOpenUserPlaylist}
                onOpenFeaturedPlaylist={setSelectedFeaturedPlaylist}
                onRequireAuth={openAuth}
              />
            )}
            {activeTab === "music" && <LocalMusicView localMedia={localMedia} />}
            {activeTab === "profile" && (
              <ProfileView
                auth={auth}
                connect={connect}
                likes={likes}
                playlists={playlists}
                history={history}
                localAudioCount={localMedia.audioItems.length}
                loadingTrackId={loadingTrackId}
                onPlayTrack={(track, siblings) =>
                  void handlePlayLibraryTrack(track, siblings)
                }
                onOpenAuth={openAuth}
                onOpenLibrary={openLibrary}
                onOpenDevices={() => setDevicesOpen(true)}
                onNavigateTab={setActiveTab}
              />
            )}
          </main>
        </div>
      </div>

      <MiniPlayerBar
        isLiked={likes.isLiked}
        onToggleLike={(item) => void likes.toggleLike(item)}
        playlists={playlists.playlists}
        onAddToPlaylist={(playlistId, item) =>
          void playlists.addTrackToPlaylist(playlistId, item)
        }
        onCreatePlaylist={openCreatePlaylist}
        onRequireAuth={openAuth}
        onExpand={() => setNowPlayingOpen(true)}
        onOpenQueue={() => setQueueOpen(true)}
      />
      <NowPlayingModal
        open={nowPlayingOpen}
        onClose={() => setNowPlayingOpen(false)}
        onOpenQueue={() => setQueueOpen(true)}
        isLiked={likes.isLiked}
        onToggleLike={(item) => void likes.toggleLike(item)}
        playlists={playlists.playlists}
        onAddToPlaylist={(playlistId, item) =>
          void playlists.addTrackToPlaylist(playlistId, item)
        }
        onCreatePlaylist={openCreatePlaylist}
        onRequireAuth={openAuth}
      />
      <QueueDrawer open={queueOpen} onClose={() => setQueueOpen(false)} />
      <LibraryDrawer
        open={libraryOpen}
        initialSection={librarySection}
        onClose={() => setLibraryOpen(false)}
        isAuthenticated={auth.isAuthenticated}
        onOpenAuth={openAuth}
        likes={likes}
        playlists={playlists}
        history={history}
        loadingTrackId={loadingTrackId}
        onPlayTrack={(track, siblings) =>
          void handlePlayLibraryTrack(track, siblings)
        }
        onPlayAll={(tracks) => void handlePlayAllLibrary(tracks)}
      />
      <CreatePlaylistModal
        open={createPlaylistOpen}
        isGuestMode={playlists.isGuestMode}
        onClose={() => setCreatePlaylistOpen(false)}
        onCreate={(input) => playlists.createPlaylist({ ...input, isPublic: false })}
      />
      <RemotePlaylistModal
        playlist={selectedFeaturedPlaylist}
        onClose={() => setSelectedFeaturedPlaylist(null)}
        isLiked={likes.isLiked}
        onToggleLike={(item) => void likes.toggleLike(item)}
        playlists={playlists.playlists}
        onAddToPlaylist={(playlistId, item) =>
          void playlists.addTrackToPlaylist(playlistId, item)
        }
        onCreatePlaylist={openCreatePlaylist}
      />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} auth={auth} />
      <DevicesPopover
        open={devicesOpen}
        onClose={() => setDevicesOpen(false)}
        uiLanguage={connect.profile?.uiLanguage ?? "en"}
        devices={connect.devices}
        myDeviceId={connect.myDevice?.id}
        activeDeviceId={connect.playbackState?.activeDeviceId}
        isAuthenticated={auth.isAuthenticated}
        onOpenAuth={openAuth}
        onRefresh={() => void connect.refreshDevices()}
        onTransfer={(deviceId) => void connect.transferToDevice(deviceId)}
        onRenameDevice={(deviceId, name) => connect.renameDevice(deviceId, name)}
        onRemoveDevice={(deviceId) => void connect.removeDevice(deviceId)}
      />
      {connect.autoplayBlocked && (
        <div className="fixed left-1/2 top-20 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full border border-accent/40 bg-[#0b1017]/90 px-4 py-2 text-xs text-white shadow-glass-lg backdrop-blur-xl">
          <span>Browser blocked autoplay — tap to resume synced playback.</span>
          <GlassButton size="xs" variant="accent" onClick={() => void connect.unlockAutoplay()}>
            Resume
          </GlassButton>
          <button
            type="button"
            onClick={connect.dismissAutoplayBanner}
            className="text-glass-muted hover:text-white"
            aria-label="Dismiss autoplay banner"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
