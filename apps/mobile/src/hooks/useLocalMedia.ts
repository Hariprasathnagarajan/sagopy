import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform } from "react-native";
import * as MediaLibrary from "expo-media-library";
import {
  pickAmbientColor,
  stripFileExtension,
  type MediaItem,
} from "@sagopy/shared";

const PAGE_SIZE = 50;

interface CachedScan {
  items: MediaItem[];
  endCursor: string | undefined;
  hasNextPage: boolean;
  scannedOnce: boolean;
}

// Module-level cache keeps Library switching instantaneous without re-scanning device storage.
let audioCache: CachedScan = {
  items: [],
  endCursor: undefined,
  hasNextPage: true,
  scannedOnce: false,
};

function getAudioPermissions(): MediaLibrary.GranularPermission[] | undefined {
  if (Platform.OS === "android" && Number(Platform.Version) >= 33) {
    return ["audio"];
  }
  return undefined;
}

/**
 * Audio-only device scanner powered by `expo-media-library`.
 * Uses Android 13+ granular `audio` permission only (no video scanning or thumbnails).
 */
export function useLocalMedia() {
  const [audioItems, setAudioItems] = useState<MediaItem[]>(audioCache.items);
  const [permissionStatus, setPermissionStatus] = useState<
    MediaLibrary.PermissionStatus | "undetermined"
  >("undetermined");
  const [isScanningAudio, setIsScanningAudio] = useState(false);
  const [hasMoreAudio, setHasMoreAudio] = useState(audioCache.hasNextPage);
  const [scannedOnce, setScannedOnce] = useState(audioCache.scannedOnce);
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      const granular = getAudioPermissions();
      const existing = await MediaLibrary.getPermissionsAsync(false, granular);
      if (existing.granted) {
        if (mountedRef.current) setPermissionStatus(existing.status);
        return true;
      }
      const next = await MediaLibrary.requestPermissionsAsync(false, granular);
      if (mountedRef.current) setPermissionStatus(next.status);
      return next.granted;
    } catch (err) {
      if (mountedRef.current) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to request audio library permission.",
        );
      }
      return false;
    }
  }, []);

  const scanAudioPage = useCallback(
    async (reset = false) => {
      if (isScanningAudio) return;
      const granted = await requestPermission();
      if (!granted) {
        audioCache.scannedOnce = true;
        if (mountedRef.current) setScannedOnce(true);
        return;
      }

      setIsScanningAudio(true);
      setError(null);
      try {
        const after = reset ? undefined : audioCache.endCursor;
        const page = await MediaLibrary.getAssetsAsync({
          mediaType: [MediaLibrary.MediaType.audio],
          first: PAGE_SIZE,
          after,
          sortBy: [MediaLibrary.SortBy.modificationTime],
        });

        const mapped: MediaItem[] = page.assets.map((asset) => {
          const id = `local:audio:${asset.id}`;
          return {
            id,
            title: stripFileExtension(asset.filename),
            artist: "Local Audio",
            source: "local",
            type: "audio",
            uri: asset.uri,
            coverUrl: null,
            duration: asset.duration || 0,
            accentColor: pickAmbientColor(id),
          };
        });

        const nextItems = reset
          ? mapped
          : [
              ...audioCache.items,
              ...mapped.filter(
                (item) => !audioCache.items.some((e) => e.id === item.id),
              ),
            ];

        audioCache = {
          items: nextItems,
          endCursor: page.endCursor,
          hasNextPage: page.hasNextPage,
          scannedOnce: true,
        };

        if (mountedRef.current) {
          setAudioItems(nextItems);
          setHasMoreAudio(page.hasNextPage);
          setScannedOnce(true);
        }
      } catch (err) {
        if (mountedRef.current) {
          setError(
            err instanceof Error ? err.message : "Failed to scan local music.",
          );
        }
      } finally {
        if (mountedRef.current) setIsScanningAudio(false);
      }
    },
    [isScanningAudio, requestPermission],
  );

  const filteredAudio = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return audioItems;
    return audioItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.artist.toLowerCase().includes(q),
    );
  }, [audioItems, searchQuery]);

  return {
    audioItems,
    filteredAudio,
    searchQuery,
    setSearchQuery,
    permissionStatus,
    isScanningAudio,
    hasMoreAudio,
    scannedOnce,
    error,
    requestPermission,
    scanAudioPage,
  };
}
