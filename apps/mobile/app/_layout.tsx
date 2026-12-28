import "../global.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import TrackPlayer from "react-native-track-player";
import { useAuthStore, type MediaItem } from "@sagopy/shared";
import { AmbientGlow } from "@/components/ui/AmbientGlow";
import { SagopySplash } from "@/components/ui/SagopySplash";
import { AuthModal } from "@/components/auth/AuthModal";
import { MiniPlayerBar } from "@/components/player/MiniPlayerBar";
import { VideoPlayerModal } from "@/components/player/VideoPlayerModal";
import { createTrackPlayerAdapter } from "@/lib/track-player-adapter";
import { playbackService } from "@/lib/playback-service";
import { secureAuthStorage } from "@/lib/secure-storage";
import { MobileLibraryContext } from "@/lib/library-context";
import { usePlayer } from "@/hooks/usePlayer";
import { useAuth } from "@/hooks/useAuth";
import { useLikes } from "@/hooks/useLikes";
import { usePlaylist } from "@/hooks/usePlaylist";
import { useHistory } from "@/hooks/useHistory";

TrackPlayer.registerPlaybackService(() => playbackService);

export default function RootLayout() {
  const {
    registerAdapter,
    unregisterAdapter,
    currentItem,
    isVideoMode,
    isPlaying,
    positionSec,
  } = usePlayer();
  const [showSplash, setShowSplash] = useState(true);
  const [authVisible, setAuthVisible] = useState(false);

  const auth = useAuth();
  const openAuthModal = useCallback(() => setAuthVisible(true), []);
  const likes = useLikes(openAuthModal);
  const playlists = usePlaylist(openAuthModal);
  const history = useHistory();

  useEffect(() => {
    useAuthStore.getState().configureStorage(secureAuthStorage);
    void useAuthStore.getState().hydrate();
  }, []);

  useEffect(() => {
    registerAdapter(createTrackPlayerAdapter());
    return () => unregisterAdapter();
  }, [registerAdapter, unregisterAdapter]);

  // Auto-log online track plays once playback crosses 10 seconds.
  const loggedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!currentItem || currentItem.source !== "online" || isVideoMode) return;
    if (positionSec < 2) {
      loggedRef.current = null;
      return;
    }
    if (
      auth.isAuthenticated &&
      isPlaying &&
      positionSec >= 10 &&
      loggedRef.current !== currentItem.id
    ) {
      loggedRef.current = currentItem.id;
      void history.logPlay(currentItem, "TRENDING", Math.round(positionSec), false);
    }
  }, [auth.isAuthenticated, currentItem, history, isPlaying, isVideoMode, positionSec]);

  const promptAddToPlaylist = useCallback(
    (item: MediaItem) => {
      if (!auth.isAuthenticated) {
        openAuthModal();
        return;
      }
      if (playlists.playlists.length === 0) {
        Alert.alert("No playlists yet", "Create a playlist to save tracks.");
        return;
      }
      Alert.alert(
        "Add to playlist",
        item.title,
        [
          ...playlists.playlists.slice(0, 4).map((pl) => ({
            text: pl.name,
            onPress: () => void playlists.addTrackToPlaylist(pl.id, item),
          })),
          { text: "Cancel", style: "cancel" },
        ],
      );
    },
    [auth.isAuthenticated, openAuthModal, playlists],
  );

  return (
    <SafeAreaProvider>
      <MobileLibraryContext.Provider
        value={{ auth, likes, playlists, history, openAuthModal, promptAddToPlaylist }}
      >
        <StatusBar style="light" />
        <AmbientGlow>
          <Slot />
          <MiniPlayerBar />
          <VideoPlayerModal />
          <AuthModal
            visible={authVisible}
            onClose={() => setAuthVisible(false)}
            auth={auth}
          />
          {showSplash ? (
            <SagopySplash onComplete={() => setShowSplash(false)} />
          ) : null}
        </AmbientGlow>
      </MobileLibraryContext.Provider>
    </SafeAreaProvider>
  );
}
