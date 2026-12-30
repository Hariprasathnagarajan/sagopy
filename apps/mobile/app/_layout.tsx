import "../global.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Slot, type ErrorBoundaryProps } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import TrackPlayer from "react-native-track-player";
import { useAuthStore, type MediaItem } from "@sagopy/shared";
import { AmbientGlow } from "@/components/ui/AmbientGlow";
import { SagopySplash } from "@/components/ui/SagopySplash";
import { AuthModal } from "@/components/auth/AuthModal";
import { MiniPlayerBar } from "@/components/player/MiniPlayerBar";
import { createTrackPlayerAdapter } from "@/lib/track-player-adapter";
import { playbackService } from "@/lib/playback-service";
import { secureAuthStorage } from "@/lib/secure-storage";
import { MobileLibraryContext } from "@/lib/library-context";
import { usePlayer } from "@/hooks/usePlayer";
import { useLocalMedia } from "@/hooks/useLocalMedia";
import { useAuth } from "@/hooks/useAuth";
import { useLikes } from "@/hooks/useLikes";
import { usePlaylist } from "@/hooks/usePlaylist";
import { useHistory } from "@/hooks/useHistory";
import { useConnect } from "@/hooks/useConnect";

try {
  TrackPlayer.registerPlaybackService(() => playbackService);
} catch {
  // Never crash at module load if playback service is already registered or unavailable.
}

/**
 * Root ErrorBoundary so any unexpected JS runtime error renders a readable
 * recovery screen instead of silently terminating the APK.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#090b0f",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <Text
        style={{
          color: "#f8fafc",
          fontSize: 18,
          fontWeight: "700",
          marginBottom: 8,
        }}
      >
        Sagopy ran into an error
      </Text>
      <Text
        style={{
          color: "rgba(248,250,252,0.7)",
          fontSize: 13,
          textAlign: "center",
          marginBottom: 20,
        }}
      >
        {error.message || "Unexpected runtime error"}
      </Text>
      <Pressable
        onPress={() => void retry()}
        style={{
          backgroundColor: "#14b8a6",
          borderRadius: 999,
          paddingHorizontal: 24,
          paddingVertical: 10,
        }}
      >
        <Text style={{ color: "#061012", fontWeight: "700", fontSize: 14 }}>
          Try again
        </Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  const {
    registerAdapter,
    unregisterAdapter,
    currentItem,
    isPlaying,
    positionSec,
  } = usePlayer();
  const [showSplash, setShowSplash] = useState(true);
  const [authVisible, setAuthVisible] = useState(false);

  const auth = useAuth();
  const connect = useConnect();
  const openAuthModal = useCallback(() => setAuthVisible(true), []);
  const likes = useLikes(openAuthModal);
  const playlists = usePlaylist(openAuthModal);
  const history = useHistory();
  const localMedia = useLocalMedia();
  const { logPlay } = history;

  useEffect(() => {
    try {
      useAuthStore.getState().configureStorage(secureAuthStorage);
      void useAuthStore.getState().hydrate().catch(() => {});
    } catch {
      // Safe fallback to guest mode if Keystore is unavailable.
    }
  }, []);

  useEffect(() => {
    registerAdapter(createTrackPlayerAdapter());
    return () => unregisterAdapter();
  }, [registerAdapter, unregisterAdapter]);

  // Auto-log online track plays once playback crosses 10 seconds.
  const loggedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!currentItem || currentItem.source !== "online") return;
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
      void logPlay(currentItem, "TRENDING", Math.round(positionSec), false);
    }
  }, [auth.isAuthenticated, currentItem, isPlaying, logPlay, positionSec]);

  const promptAddToPlaylist = useCallback(
    (item: MediaItem) => {
      if (!auth.isAuthenticated) {
        openAuthModal();
        return;
      }
      if (playlists.playlists.length === 0) {
        Alert.alert("No playlists yet", "Create a playlist in Library first.");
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
        value={{
          auth,
          connect,
          likes,
          playlists,
          history,
          localMedia,
          openAuthModal,
          promptAddToPlaylist,
        }}
      >
        <StatusBar style="light" />
        <AmbientGlow>
          <Slot />
          <MiniPlayerBar />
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
