"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Home, Laptop, Library, Search, User } from "lucide-react";
import {
  cn,
  translate,
  usePlayerStore,
  type LibraryTrack,
  type TrendingPlaylist,
} from "@sagopy/shared";
import {
  LiquidNavbar,
  type LiquidNavItem,
} from "@/components/ui/liquid-glass-navbar";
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
import { LibraryView, type WebLibraryTab } from "./LibraryView";
import { ProfileView } from "./ProfileView";
import { LibrarySidebar } from "./LibrarySidebar";
import { MiniPlayerBar } from "./MiniPlayerBar";
import { NowPlayingModal } from "./NowPlayingModal";
import { QueueDrawer } from "./QueueDrawer";
import { LibraryDrawer, type LibrarySection } from "./LibraryDrawer";
import { CreatePlaylistModal } from "./CreatePlaylistModal";
import { RemotePlaylistModal } from "./RemotePlaylistModal";
import { DevicesPopover } from "./DevicesPopover";

type TabKey = "home" | "search" | "library" | "profile";

const TAB_KEYS: TabKey[] = ["home", "search", "library", "profile"];

function SagopyMark() {
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-glass-primary shadow-glass backdrop-blur-xl">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 128 128"
        fill="none"
        className="h-[16px] w-[16px]"
        width="16"
        height="16"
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
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [libraryTab, setLibraryTab] = useState<WebLibraryTab>("playlists");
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
  const openLibrarySection = (section: WebLibraryTab = "playlists") => {
    setLibraryTab(section);
    setActiveTab("library");
  };
  const openLibraryDrawer = (section: LibrarySection = "likes") => {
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

  // Mount audio engine & dynamic stream URL resolver.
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

  // Auto-focus search input when selecting Search tab.
  useEffect(() => {
    if (activeTab !== "search") return;
    const timer = setTimeout(() => {
      document.getElementById("sagopy-stream-search")?.focus();
    }, 60);
    return () => clearTimeout(timer);
  }, [activeTab]);

  // Global "/" shortcut focuses Search cleanly.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "/") {
        event.preventDefault();
        setActiveTab("search");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Auto-log online track plays once playback crosses 10 seconds.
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
        // Keep UI calm on transient lookup errors.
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
      setLibraryTab("playlists");
      setActiveTab("library");
    },
    [playlists],
  );

  const showMiniPlayer = Boolean(currentItem);
  const uiLang = connect.profile?.uiLanguage ?? "en";

  const activeDevice =
    connect.devices.find(
      (d) => d.id === connect.playbackState?.activeDeviceId || d.isActive,
    ) ?? null;
  const activeOtherDevice =
    activeDevice && activeDevice.id !== connect.myDevice?.id
      ? activeDevice
      : null;

  const navItems: LiquidNavItem[] = [
    {
      label: translate(uiLang, "nav_home"),
      icon: <Home className="h-[18px] w-[18px]" strokeWidth={1.8} />,
      fx: "glow",
    },
    {
      label: translate(uiLang, "nav_search"),
      icon: <Search className="h-[18px] w-[18px]" strokeWidth={1.8} />,
      fx: "spin",
    },
    {
      label: translate(uiLang, "nav_library"),
      icon: <Library className="h-[18px] w-[18px]" strokeWidth={1.8} />,
      fx: "drop",
    },
    {
      label: translate(uiLang, "nav_profile"),
      icon: <User className="h-[18px] w-[18px]" strokeWidth={1.8} />,
      fx: "wave",
    },
  ];

  return (
    <div className="relative min-h-screen w-full">
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-3 pt-3 md:px-5 md:pt-3.5">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveTab("home")}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0b1017]/55 py-1 pl-1 pr-3.5 shadow-[0_10px_28px_rgba(0,0,0,0.4)] backdrop-blur-xl transition hover:border-white/25 hover:bg-[#0b1017]/75"
          >
            <SagopyMark />
            <span className="text-[13px] font-semibold tracking-tight text-white">
              Sagopy
            </span>
          </button>

          <div className="pointer-events-auto flex items-center gap-2">
            <GlassButton
              size="sm"
              variant="subtle"
              onClick={() => setDevicesOpen(true)}
              aria-label={translate(uiLang, "player_devices")}
            >
              <Laptop
                className={cn(
                  "h-3.5 w-3.5",
                  activeOtherDevice && "text-accent",
                )}
              />
              <span className="hidden sm:inline">
                {activeOtherDevice
                  ? activeOtherDevice.name
                  : translate(uiLang, "player_devices")}
              </span>
            </GlassButton>

            {auth.isAuthenticated && auth.user ? (
              <GlassButton
                size="sm"
                variant={activeTab === "profile" ? "accent" : "default"}
                onClick={() => setActiveTab("profile")}
                aria-label={translate(uiLang, "nav_profile")}
              >
                <User className="h-3.5 w-3.5" />
                <span className="hidden max-w-[96px] truncate lg:inline">
                  {auth.user.displayName}
                </span>
              </GlassButton>
            ) : (
              <GlassButton size="sm" variant="accent" onClick={openAuth}>
                <span>{translate(uiLang, "profile_sign_in")}</span>
              </GlassButton>
            )}
          </div>
        </div>
      </header>

      {/* Preserved WebGL LiquidNavbar: bottom on mobile, top-center on tablet/desktop */}
      <div className="pointer-events-auto fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 z-40 -translate-x-1/2 transition-all duration-300 md:bottom-auto md:top-3">
        <LiquidNavbar
          tone="dark"
          active={Math.max(0, TAB_KEYS.indexOf(activeTab))}
          onChange={(index) => {
            const next = TAB_KEYS[index];
            if (next) setActiveTab(next);
          }}
          items={navItems}
        />
      </div>

      <div
        className={cn(
          "mx-auto w-full max-w-[1200px] px-3 pt-16 sm:px-5 md:pt-20",
          showMiniPlayer ? "pb-44 md:pb-28" : "pb-24 md:pb-12",
        )}
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[248px_minmax(0,1fr)]">
          <LibrarySidebar
            uiLanguage={uiLang}
            isAuthenticated={auth.isAuthenticated}
            likes={likes}
            playlists={playlists}
            history={history}
            localAudioCount={localMedia.audioItems.length}
            onOpenLibrary={openLibrarySection}
            onOpenAuth={openAuth}
          />

          <main className="min-w-0 flex-1">
            {(activeTab === "home" || activeTab === "search") && (
              <StreamView
                mode={activeTab}
                uiLanguage={uiLang}
                greetingName={auth.isAuthenticated ? auth.user?.displayName : undefined}
                isLiked={likes.isLiked}
                onToggleLike={(item) => void likes.toggleLike(item)}
                playlists={playlists.playlists}
                isGuestMode={playlists.isGuestMode}
                preferredAudioLangs={connect.profile?.preferredAudioLangs}
                playbackState={connect.playbackState}
                devices={connect.devices}
                myDeviceId={connect.myDevice?.id}
                clockOffsetMs={connect.clockOffsetMs}
                onOpenDevices={() => setDevicesOpen(true)}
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
            {activeTab === "library" && (
              <LibraryView
                uiLanguage={uiLang}
                initialSection={libraryTab}
                isAuthenticated={auth.isAuthenticated}
                likes={likes}
                playlists={playlists}
                history={history}
                localMedia={localMedia}
                loadingTrackId={loadingTrackId}
                onPlayTrack={(track, siblings) =>
                  void handlePlayLibraryTrack(track, siblings)
                }
                onPlayAll={(tracks) => void handlePlayAllLibrary(tracks)}
                onOpenAuth={openAuth}
              />
            )}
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
                onOpenLibrary={(section) => openLibrarySection(section)}
                onOpenDevices={() => setDevicesOpen(true)}
                onNavigateTab={(tab) => {
                  if (tab === "music") openLibrarySection("local");
                  else if (tab === "stream") setActiveTab("home");
                  else setActiveTab("profile");
                }}
              />
            )}
          </main>
        </div>
      </div>

      <MiniPlayerBar
        uiLanguage={uiLang}
        activeDeviceName={activeOtherDevice?.name ?? null}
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
        onOpenDevices={() => setDevicesOpen(true)}
      />
      <NowPlayingModal
        open={nowPlayingOpen}
        uiLanguage={uiLang}
        activeDeviceName={activeOtherDevice?.name ?? null}
        onOpenDevices={() => {
          setNowPlayingOpen(false);
          setDevicesOpen(true);
        }}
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
        uiLanguage={uiLang}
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
        <div className="fixed bottom-[calc(9.75rem+env(safe-area-inset-bottom))] left-1/2 z-50 flex -translate-x-1/2 items-center gap-2.5 rounded-full border border-white/20 bg-[#0b1017]/90 px-3.5 py-1.5 text-[12px] text-white shadow-glass-lg backdrop-blur-xl md:bottom-[5.25rem]">
          <button
            type="button"
            onClick={() => void connect.unlockAutoplay()}
            className="font-medium text-white hover:text-accent"
          >
            {translate(uiLang, "devices_tap_to_play")}
          </button>
          <button
            type="button"
            onClick={connect.dismissAutoplayBanner}
            className="text-glass-muted hover:text-white"
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
