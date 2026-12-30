import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform, type AppStateStatus } from "react-native";
import * as SecureStore from "expo-secure-store";
import {
  computeLivePositionMs,
  useAuthStore,
  usePlayerStore,
  type PlaybackStateDTO,
  type RealtimeTransport,
  type UpdateUserProfileInput,
  type UserDeviceDTO,
  type UserProfileDTO,
} from "@sagopy/shared";
import { apiRequest } from "@/lib/api-client";

const DEVICE_KEY_STORAGE = "sagopy.connect.deviceKey";
const POLL_STATE_MS = 2_500;
const POLL_DEVICES_MS = 15_000;
const HEARTBEAT_MS = 30_000;

async function getOrCreateMobileDeviceKey(): Promise<string> {
  try {
    const existing = await SecureStore.getItemAsync(DEVICE_KEY_STORAGE);
    if (existing && existing.length >= 4) return existing;
    const created = `${Platform.OS}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    await SecureStore.setItemAsync(DEVICE_KEY_STORAGE, created);
    return created;
  } catch {
    return `${Platform.OS}_${Date.now()}`;
  }
}

/**
 * Sagopy Connect sync hook for Mobile using pure PostgreSQL-backed adaptive
 * foreground polling (pauses automatically when `AppState !== "active"`).
 */
export function useConnect() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  const [transport] = useState<RealtimeTransport>("polling");
  const [devices, setDevices] = useState<UserDeviceDTO[]>([]);
  const [myDevice, setMyDevice] = useState<UserDeviceDTO | null>(null);
  const [profile, setProfile] = useState<UserProfileDTO | null>(null);
  const [playbackState, setPlaybackState] = useState<PlaybackStateDTO | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);

  const versionRef = useRef(0);
  const myDeviceIdRef = useRef<string | null>(null);
  const myDeviceKeyRef = useRef<string | null>(null);

  const applyRemotePlaybackState = useCallback((incoming: PlaybackStateDTO) => {
    if (incoming.version < versionRef.current) return;
    versionRef.current = incoming.version;
    setClockOffsetMs(incoming.serverNowMs - Date.now());
    setPlaybackState(incoming);

    const store = usePlayerStore.getState();
    const isMeActive = Boolean(
      myDeviceIdRef.current && incoming.activeDeviceId === myDeviceIdRef.current,
    );

    if (!isMeActive && store.isPlaying) {
      void store.pause();
    }

    if (!store.currentItem && incoming.trackSnapshot) {
      const snap = incoming.trackSnapshot;
      const liveSec =
        computeLivePositionMs(incoming, incoming.serverNowMs - Date.now()) / 1000;
      usePlayerStore.setState({
        currentItem: {
          id:
            snap.provider === "ytmusic"
              ? `online:ytmusic:${snap.id}`
              : `online:${snap.id}`,
          title: snap.title,
          artist: snap.artist,
          source: "online",
          type: "audio",
          provider: snap.provider,
          uri: "",
          coverUrl: snap.coverUrl,
          duration: snap.durationSec,
          albumName: snap.albumName ?? undefined,
          accentColor: snap.accentColor,
        },
        positionSec: Math.max(0, liveSec),
        durationSec: snap.durationSec,
        ambientColor: snap.accentColor,
        isPlaying: false,
      });
    }
  }, []);

  const refreshDevices = useCallback(async () => {
    if (!useAuthStore.getState().isAuthenticated) return;
    try {
      const list = await apiRequest<UserDeviceDTO[]>("/api/devices");
      setDevices(list);
      const mine = list.find((d) => d.deviceKey === myDeviceKeyRef.current) ?? null;
      if (mine) {
        setMyDevice(mine);
        myDeviceIdRef.current = mine.id;
      }
    } catch {
      // Keep last device list on transient error.
    }
  }, []);

  const refreshPlaybackState = useCallback(async () => {
    if (!useAuthStore.getState().isAuthenticated) return;
    try {
      const state = await apiRequest<PlaybackStateDTO>("/api/playback/state");
      applyRemotePlaybackState(state);
    } catch {
      // Ignore transient poll errors.
    }
  }, [applyRemotePlaybackState]);

  const sendHeartbeat = useCallback(async () => {
    if (!useAuthStore.getState().isAuthenticated || !myDeviceIdRef.current) return;
    try {
      await apiRequest("/api/devices/heartbeat", {
        method: "POST",
        body: JSON.stringify({ deviceId: myDeviceIdRef.current }),
      });
    } catch {
      // Non-fatal.
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!useAuthStore.getState().isAuthenticated) return;
    try {
      const data = await apiRequest<UserProfileDTO>("/api/profile");
      setProfile(data);
    } catch {
      // Non-fatal.
    }
  }, []);

  const updateProfile = useCallback(async (patch: UpdateUserProfileInput) => {
    if (!useAuthStore.getState().isAuthenticated) return null;
    const updated = await apiRequest<UserProfileDTO>("/api/profile", {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    setProfile(updated);
    if (patch.audioQuality) {
      usePlayerStore.getState().setAudioQuality(patch.audioQuality);
    }
    return updated;
  }, []);

  const transferToDevice = useCallback(
    async (targetDeviceId: string, play?: boolean) => {
      if (!useAuthStore.getState().isAuthenticated) return null;
      const store = usePlayerStore.getState();
      const dto = await apiRequest<PlaybackStateDTO>("/api/playback/transfer", {
        method: "POST",
        body: JSON.stringify({
          targetDeviceId,
          positionMs: Math.round(Math.max(0, store.positionSec * 1000)),
          play: play ?? store.isPlaying,
          commandId: `mxfer_${Date.now()}`,
        }),
      });
      applyRemotePlaybackState(dto);
      void refreshDevices();
      return dto;
    },
    [applyRemotePlaybackState, refreshDevices],
  );

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setDevices([]);
      setMyDevice(null);
      setProfile(null);
      setPlaybackState(null);
      versionRef.current = 0;
      myDeviceIdRef.current = null;
      return;
    }

    let cancelled = false;
    let stateTimer: ReturnType<typeof setInterval> | null = null;
    let devicesTimer: ReturnType<typeof setInterval> | null = null;
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

    const clearPolling = () => {
      if (stateTimer) clearInterval(stateTimer);
      if (devicesTimer) clearInterval(devicesTimer);
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      stateTimer = null;
      devicesTimer = null;
      heartbeatTimer = null;
    };

    const startPolling = () => {
      clearPolling();
      if (AppState.currentState !== "active") return;
      stateTimer = setInterval(() => void refreshPlaybackState(), POLL_STATE_MS);
      devicesTimer = setInterval(() => void refreshDevices(), POLL_DEVICES_MS);
      heartbeatTimer = setInterval(() => void sendHeartbeat(), HEARTBEAT_MS);
    };

    const appStateSub = AppState.addEventListener("change", (next: AppStateStatus) => {
      if (next !== "active") {
        clearPolling();
      } else {
        void refreshPlaybackState();
        void refreshDevices();
        void sendHeartbeat();
        startPolling();
      }
    });

    const bootstrap = async () => {
      try {
        const deviceKey = await getOrCreateMobileDeviceKey();
        if (cancelled) return;
        myDeviceKeyRef.current = deviceKey;

        const registered = await apiRequest<UserDeviceDTO>(
          "/api/devices/register",
          {
            method: "POST",
            body: JSON.stringify({
              deviceKey,
              name: Platform.OS === "ios" ? "Sagopy iOS" : "Sagopy Android",
              platform: Platform.OS === "ios" ? "ios" : "android",
            }),
          },
        );
        if (cancelled) return;
        setMyDevice(registered);
        myDeviceIdRef.current = registered.id;

        await Promise.all([
          refreshProfile(),
          refreshDevices(),
          refreshPlaybackState(),
        ]);
      } finally {
        if (!cancelled) startPolling();
      }
    };

    void bootstrap();

    return () => {
      cancelled = true;
      clearPolling();
      appStateSub.remove();
    };
  }, [
    isAuthenticated,
    refreshDevices,
    refreshPlaybackState,
    refreshProfile,
    sendHeartbeat,
    user?.id,
  ]);

  return {
    transport,
    devices,
    myDevice,
    profile,
    playbackState,
    clockOffsetMs,
    refreshDevices,
    refreshPlaybackState,
    refreshProfile,
    updateProfile,
    transferToDevice,
  };
}
