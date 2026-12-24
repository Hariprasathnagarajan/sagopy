"use client";

import { useEffect, useRef, useState } from "react";
import { Film, Library, LogOut, Music2, Radio, User } from "lucide-react";
import { cn } from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { AuthModal } from "@/components/auth/AuthModal";
import { createWebAudioAdapter } from "@/lib/audio-adapter";
import { usePlayer } from "@/hooks/usePlayer";
import { useLocalMedia } from "@/hooks/useLocalMedia";
import { useAuth } from "@/hooks/useAuth";
import { useLikes } from "@/hooks/useLikes";
import { usePlaylist } from "@/hooks/usePlaylist";
import { useHistory } from "@/hooks/useHistory";
import { StreamView } from "./StreamView";
import { LocalMusicView } from "./LocalMusicView";
import { LocalVideosView } from "./LocalVideosView";
import { MiniPlayerBar } from "./MiniPlayerBar";
import { VideoPlayerModal } from "./VideoPlayerModal";
import { LibraryDrawer } from "./LibraryDrawer";

type TabKey = "stream" | "music" | "videos";

const TABS: Array<{ key: TabKey; label: string; icon: typeof Radio }> = [
  { key: "stream", label: "Stream", icon: Radio },
  { key: "music", label: "Local Music", icon: Music2 },
  { key: "videos", label: "Local Videos", icon: Film },
];

export function SagopyShell() {
  const [activeTab, setActiveTab] = useState<TabKey>("stream");
  const [authOpen, setAuthOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);

  const auth = useAuth();
  const openAuth = () => setAuthOpen(true);
  const likes = useLikes(openAuth);
  const playlists = usePlaylist(openAuth);
  const history = useHistory();
  const {
    registerAdapter,
    unregisterAdapter,
    currentItem,
    isVideoMode,
    positionSec,
    isPlaying,
  } = usePlayer();
  const localMedia = useLocalMedia();

  useEffect(() => {
    registerAdapter(createWebAudioAdapter());
    return () => unregisterAdapter();
  }, [registerAdapter, unregisterAdapter]);

  // Auto-log online track plays once playback crosses 10 seconds (deduped per track session).
  const loggedItemRef = useRef<string | null>(null);
  useEffect(() => {
    if (!currentItem || currentItem.source !== "online" || isVideoMode) return;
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
      void history.logPlay(currentItem, "TRENDING", Math.round(positionSec), false);
    }
  }, [auth.isAuthenticated, currentItem, history, isPlaying, isVideoMode, positionSec]);

  const showMiniPlayer = Boolean(currentItem && !isVideoMode);

  return (
    <div
      className={cn(
        "mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 pt-6 sm:px-6",
        showMiniPlayer ? "pb-36" : "pb-12",
      )}
    >
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-3 sm:justify-start">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-glass-primary shadow-glass backdrop-blur-xl">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 128 128"
                fill="none"
                className="h-5 w-5"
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
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-glass-primary">
                Sagopy
              </h1>
              <p className="text-xs text-glass-muted">
                Hybrid Streaming & Local Media Player
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <GlassCard variant="subtle" padded={false} className="inline-flex w-fit items-center gap-1 rounded-full p-1">
            {TABS.map(({ key, label, icon: Icon }) => {
              const active = activeTab === key;
              const count =
                key === "music"
                  ? localMedia.audioItems.length
                  : key === "videos"
                    ? localMedia.videoItems.length
                    : 0;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition",
                    active
                      ? "bg-white/15 text-glass-primary shadow-sm"
                      : "text-glass-secondary hover:bg-white/8 hover:text-glass-primary",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                  {count > 0 && (
                    <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] tabular-nums text-glass-primary">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </GlassCard>

          <button
            type="button"
            onClick={() => setLibraryOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/8 px-3.5 py-2 text-xs font-medium text-glass-primary backdrop-blur-md transition hover:bg-white/15"
          >
            <Library className="h-3.5 w-3.5" />
            <span>Library</span>
          </button>

          {auth.isAuthenticated && auth.user ? (
            <button
              type="button"
              onClick={() => void auth.logout()}
              title={`Sign out (${auth.user.email})`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/8 px-3 py-2 text-xs text-glass-secondary backdrop-blur-md transition hover:bg-white/15 hover:text-glass-primary"
            >
              <span className="max-w-[100px] truncate">{auth.user.displayName}</span>
              <LogOut className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={openAuth}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/12 px-3.5 py-2 text-xs font-medium text-glass-primary backdrop-blur-md transition hover:bg-white/20"
            >
              <User className="h-3.5 w-3.5" />
              <span>Sign in</span>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1">
        {activeTab === "stream" && (
          <StreamView
            isLiked={likes.isLiked}
            onToggleLike={(item) => void likes.toggleLike(item)}
            playlists={playlists.playlists}
            onAddToPlaylist={(playlistId, item) =>
              void playlists.addTrackToPlaylist(playlistId, item)
            }
            onRequireAuth={openAuth}
          />
        )}
        {activeTab === "music" && <LocalMusicView localMedia={localMedia} />}
        {activeTab === "videos" && <LocalVideosView localMedia={localMedia} />}
      </main>

      <MiniPlayerBar
        isLiked={likes.isLiked}
        onToggleLike={(item) => void likes.toggleLike(item)}
        playlists={playlists.playlists}
        onAddToPlaylist={(playlistId, item) =>
          void playlists.addTrackToPlaylist(playlistId, item)
        }
        onRequireAuth={openAuth}
      />
      <VideoPlayerModal />
      <LibraryDrawer
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        isAuthenticated={auth.isAuthenticated}
        onOpenAuth={openAuth}
        likes={likes}
        playlists={playlists}
        history={history}
      />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} auth={auth} />
    </div>
  );
}
