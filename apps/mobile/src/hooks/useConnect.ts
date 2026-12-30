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
  const lastRemoteApplyAtRef = useRef(0);
  const lastLocalSnapshotRef = useRef<string>("");

  const applyRemotePlaybackState = useCallback((incoming: PlaybackStateDTO) => {
    if (incoming.version < versionRef.current) return;
    versionRef.current = incoming.version;
    setClockOffsetMs(incoming.serverNowMs - Date.now());
    setPlaybackState(incoming);

    const store = usePlayerStore.getState();
    const myId = myDeviceIdRef.current;
    const anotherDeviceIsActive = Boolean(
      incoming.activeDeviceId && myId && incoming.activeDeviceId !== myId,
    );

    if (anotherDeviceIsActive && store.isPlaying) {
      lastRemoteApplyAtRef.current = Date.now();
      void store.pause();
    }

    if (!store.currentItem && incoming.trackSnapshot) {
      const snap = incoming.trackSnapshot;
      const liveSec =
        computeLivePositionMs(incoming, incoming.serverNowMs - Date.now()) / 1000;
      lastRemoteApplyAtRef.current = Date.now();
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

  const renameDevice = useCallback(
    async (deviceId: string, name: string) => {
      if (!useAuthStore.getState().isAuthenticated) return;
      await apiRequest(`/api/devices/${encodeURIComponent(deviceId)}`, {
        method: "PATCH",
        body: JSON.stringify({ name }),
      });
      await refreshDevices();
    },
    [refreshDevices],
  );

  const removeDevice = useCallback(
    async (deviceId: string) => {
      if (!useAuthStore.getState().isAuthenticated) return;
      await apiRequest(`/api/devices/${encodeURIComponent(deviceId)}`, {
        method: "DELETE",
      });
      await refreshDevices();
    },
    [refreshDevices],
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

  const sendCommand = useCallback(
    async (
      partial: Omit<
        {
          type: "PLAY" | "PAUSE" | "RESUME" | "SEEK" | "SYNC_POSITION";
          isPlaying?: boolean;
          positionMs?: number;
          trackSnapshot?: PlaybackStateDTO["trackSnapshot"];
        },
        never
      >,
    ) => {
      if (!useAuthStore.getState().isAuthenticated || !myDeviceIdRef.current) return null;
      try {
        const dto = await apiRequest<PlaybackStateDTO>("/api/playback/command", {
          method: "POST",
          body: JSON.stringify({
            ...partial,
            commandId: `mob_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            deviceId: myDeviceIdRef.current,
            expectedVersion: versionRef.current || undefined,
            clientSentAtMs: Date.now(),
          }),
        });
        applyRemotePlaybackState(dto);
        return dto;
      } catch {
        await refreshPlaybackState();
        return null;
      }
    },
    [applyRemotePlaybackState, refreshPlaybackState],
  );

  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;

    const unsub = usePlayerStore.subscribe((state, prev) => {
      if (!myDeviceIdRef.current) return;
      if (Date.now() - lastRemoteApplyAtRef.current < 1_500) return;

      const item = state.currentItem;
      if (!item || item.source !== "online") return;

      const itemChanged = item.id !== prev.currentItem?.id;
      const playChanged = state.isPlaying !== prev.isPlaying;
      if (!itemChanged && !playChanged) return;

      const key = `${item.id}:${state.isPlaying ? "1" : "0"}`;
      if (lastLocalSnapshotRef.current === key) return;
      lastLocalSnapshotRef.current = key;

      const rawId =
        item.trackMeta?.id ?? item.id.replace(/^online:(ytmusic:|jiosaavn:)?/, "");
      const provider =
        item.provider ??
        item.trackMeta?.provider ??
        (item.id.startsWith("online:ytmusic:") ? "ytmusic" : "jiosaavn");

      void sendCommand({
        type: state.isPlaying ? (itemChanged ? "PLAY" : "RESUME") : "PAUSE",
        isPlaying: state.isPlaying,
        positionMs: Math.round(Math.max(0, state.positionSec * 1000)),
        trackSnapshot: {
          id: rawId,
          provider,
          title: item.title,
          artist: item.artist,
          albumName: item.albumName ?? null,
          coverUrl: item.coverUrl ?? null,
          durationSec: Math.max(0, item.duration || 0),
          accentColor: item.accentColor || "#14b8a6",
        },
      });
    });

    return () => unsub();
  }, [isAuthenticated, sendCommand, user?.id]);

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
    sendCommand,
    transferToDevice,
    renameDevice,
    removeDevice,
  };
}
