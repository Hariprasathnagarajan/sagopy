"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  computeLivePositionMs,
  useAuthStore,
  usePlayerStore,
  type PlaybackCommandPayload,
  type PlaybackStateDTO,
  type RealtimeTransport,
  type UpdateUserProfileInput,
  type UserDeviceDTO,
  type UserProfileDTO,
} from "@sagopy/shared";
import { apiRequest } from "@/lib/api-client";

const DEVICE_KEY_STORAGE = "sagopy_device_key_v1";
const POLL_STATE_MS = 2_500;
const POLL_DEVICES_MS = 15_000;
const HEARTBEAT_MS = 30_000;

function getOrCreateDeviceKey(): string {
  if (typeof window === "undefined") return "web_ssr";
  try {
    const existing = window.localStorage.getItem(DEVICE_KEY_STORAGE);
    if (existing && existing.length >= 4) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `web_${crypto.randomUUID()}`
        : `web_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(DEVICE_KEY_STORAGE, generated);
    return generated;
  } catch {
    return `web_${Date.now()}`;
  }
}

function getDefaultDeviceName(): string {
  if (typeof navigator === "undefined") return "Web Browser";
  const ua = navigator.userAgent;
  if (/Edg\//.test(ua)) return "Edge on Web";
  if (/Chrome\//.test(ua)) return "Chrome on Web";
  if (/Firefox\//.test(ua)) return "Firefox on Web";
  if (/Safari\//.test(ua)) return "Safari on Web";
  return "Sagopy Web";
}

function makeCommandId(prefix = "cmd"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Sagopy Connect sync hook using pure PostgreSQL-backed adaptive polling
 * (pauses timers automatically when the browser tab is hidden and re-syncs on focus).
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
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const versionRef = useRef(0);
  const myDeviceIdRef = useRef<string | null>(null);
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
    const isMeActive = Boolean(myId && incoming.activeDeviceId === myId);

    // Active-device audio mutex: pause locally ONLY when a *different* device owns playback.
    if (anotherDeviceIsActive && store.isPlaying) {
      lastRemoteApplyAtRef.current = Date.now();
      void store.pause();
    }

    // Restore missing track metadata from server trackSnapshot after refresh.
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
        loadedItemId: null,
      });
    }

    if (isMeActive && incoming.isPlaying && !store.isPlaying && store.currentItem) {
      lastRemoteApplyAtRef.current = Date.now();
      void store.resume().catch((err: unknown) => {
        if (err instanceof Error && err.name === "NotAllowedError") {
          setAutoplayBlocked(true);
        }
      });
    }
  }, []);

  const refreshDevices = useCallback(async () => {
    if (!useAuthStore.getState().isAuthenticated) return;
    try {
      const list = await apiRequest<UserDeviceDTO[]>("/api/devices");
      setDevices(list);
      const myKey = getOrCreateDeviceKey();
      const mine = list.find((d) => d.deviceKey === myKey) ?? null;
      if (mine) {
        setMyDevice(mine);
        myDeviceIdRef.current = mine.id;
      }
    } catch {
      // Keep last known device list on transient network hiccup.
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
    if (!useAuthStore.getState().isAuthenticated) return;
    const deviceId = myDeviceIdRef.current;
    if (!deviceId) return;
    try {
      await apiRequest("/api/devices/heartbeat", {
        method: "POST",
        body: JSON.stringify({ deviceId }),
      });
    } catch {
      // Non-fatal heartbeat failure.
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!useAuthStore.getState().isAuthenticated) return;
    try {
      const data = await apiRequest<UserProfileDTO>("/api/profile");
      setProfile(data);
    } catch {
      // Non-fatal profile fetch failure.
    }
  }, []);

  const updateProfile = useCallback(
    async (patch: UpdateUserProfileInput): Promise<UserProfileDTO | null> => {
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
    },
    [],
  );

  const sendCommand = useCallback(
    async (
      partial: Omit<PlaybackCommandPayload, "commandId" | "deviceId" | "expectedVersion">,
    ): Promise<PlaybackStateDTO | null> => {
      if (!useAuthStore.getState().isAuthenticated) return null;
      const commandId = makeCommandId("web");
      try {
        const dto = await apiRequest<PlaybackStateDTO>("/api/playback/command", {
          method: "POST",
          body: JSON.stringify({
            ...partial,
            commandId,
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

  const transferToDevice = useCallback(
    async (targetDeviceId: string, play?: boolean): Promise<PlaybackStateDTO | null> => {
      if (!useAuthStore.getState().isAuthenticated) return null;
      const store = usePlayerStore.getState();
      const positionMs = Math.round(Math.max(0, store.positionSec * 1000));
      const commandId = makeCommandId("xfer");
      try {
        const dto = await apiRequest<PlaybackStateDTO>("/api/playback/transfer", {
          method: "POST",
          body: JSON.stringify({
            targetDeviceId,
            positionMs,
            play: play ?? store.isPlaying,
            commandId,
          }),
        });
        applyRemotePlaybackState(dto);
        void refreshDevices();
        return dto;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Transfer failed");
        return null;
      }
    },
    [applyRemotePlaybackState, refreshDevices],
  );

  const renameDevice = useCallback(
    async (deviceId: string, name: string) => {
      if (!useAuthStore.getState().isAuthenticated) return;
      const trimmed = name.trim();
      if (!trimmed) return;
      await apiRequest<UserDeviceDTO>(`/api/devices/${deviceId}`, {
        method: "PATCH",
        body: JSON.stringify({ name: trimmed }),
      });
      await refreshDevices();
    },
    [refreshDevices],
  );

  const removeDevice = useCallback(
    async (deviceId: string) => {
      if (!useAuthStore.getState().isAuthenticated) return;
      await apiRequest(`/api/devices/${deviceId}`, { method: "DELETE" });
      await refreshDevices();
    },
    [refreshDevices],
  );

  const unlockAutoplay = useCallback(async () => {
    setAutoplayBlocked(false);
    try {
      await usePlayerStore.getState().resume();
    } catch (err) {
      if (err instanceof Error && err.name === "NotAllowedError") {
        setAutoplayBlocked(true);
      }
    }
  }, []);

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

    const clearPollingTimers = () => {
      if (stateTimer) clearInterval(stateTimer);
      if (devicesTimer) clearInterval(devicesTimer);
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      stateTimer = null;
      devicesTimer = null;
      heartbeatTimer = null;
    };

    const startPollingTimers = () => {
      clearPollingTimers();
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      stateTimer = setInterval(() => void refreshPlaybackState(), POLL_STATE_MS);
      devicesTimer = setInterval(() => void refreshDevices(), POLL_DEVICES_MS);
      heartbeatTimer = setInterval(() => void sendHeartbeat(), HEARTBEAT_MS);
    };

    const onVisibilityChange = () => {
      if (typeof document === "undefined") return;
      if (document.visibilityState === "hidden") {
        clearPollingTimers();
      } else {
        void refreshPlaybackState();
        void refreshDevices();
        void sendHeartbeat();
        startPollingTimers();
      }
    };

    const bootstrap = async () => {
      setIsSyncing(true);
      setError(null);
      try {
        const deviceKey = getOrCreateDeviceKey();
        const registered = await apiRequest<UserDeviceDTO>(
          "/api/devices/register",
          {
            method: "POST",
            body: JSON.stringify({
              deviceKey,
              name: getDefaultDeviceName(),
              platform: "web",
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
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Connect sync unavailable",
          );
        }
      } finally {
        if (!cancelled) {
          setIsSyncing(false);
          startPollingTimers();
        }
      }
    };

    void bootstrap();
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibilityChange);
    }

    return () => {
      cancelled = true;
      clearPollingTimers();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
    };
  }, [
    isAuthenticated,
    refreshDevices,
    refreshPlaybackState,
    refreshProfile,
    sendHeartbeat,
    user?.id,
  ]);

  // Publish local online playback state transitions (PLAY / PAUSE) so Postgres stays authoritative.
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

  const isThisDeviceActive = Boolean(
    myDevice?.id && playbackState?.activeDeviceId === myDevice.id,
  );

  return {
    transport,
    devices,
    myDevice,
    profile,
    playbackState,
    clockOffsetMs,
    isThisDeviceActive,
    autoplayBlocked,
    isSyncing,
    error,
    refreshDevices,
    refreshPlaybackState,
    refreshProfile,
    updateProfile,
    sendCommand,
    transferToDevice,
    renameDevice,
    removeDevice,
    unlockAutoplay,
    dismissAutoplayBanner: () => setAutoplayBlocked(false),
  };
}
