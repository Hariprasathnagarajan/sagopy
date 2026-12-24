import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform } from "react-native";
import * as MediaLibrary from "expo-media-library";
import * as VideoThumbnails from "expo-video-thumbnails";
import {
  pickAmbientColor,
  stripFileExtension,
  type MediaItem,
} from "@sagopy/shared";

const PAGE_SIZE = 40;

interface CachedScan {
  items: MediaItem[];
  endCursor: string | undefined;
  hasNextPage: boolean;
}

// Module-level caches keep tab switches instantaneous without re-scanning storage.
const scanCache: Record<"audio" | "video", CachedScan> = {
  audio: { items: [], endCursor: undefined, hasNextPage: true },
  video: { items: [], endCursor: undefined, hasNextPage: true },
};
const thumbnailCache = new Map<string, string>();

async function getVideoThumbnail(assetId: string, uri: string): Promise<string | null> {
  const cached = thumbnailCache.get(assetId);
  if (cached) return cached;
  try {
    // Note: on Expo SDK 53+ consider migrating to expo-video's generateThumbnailsAsync.
    const { uri: thumbUri } = await VideoThumbnails.getThumbnailAsync(uri, {
      time: 1000,
      quality: 0.65,
    });
    thumbnailCache.set(assetId, thumbUri);
    return thumbUri;
  } catch {
    return null;
  }
}

function getGranularPermissions(): MediaLibrary.GranularPermission[] | undefined {
  if (Platform.OS === "android" && Number(Platform.Version) >= 33) {
    return ["audio", "video"];
  }
  return undefined;
}

/**
 * Device media scanner hook powered by `expo-media-library` & `expo-video-thumbnails`.
 * Separately scans, paginates, and caches audio and video assets with Android 13+ granular permissions.
 */
export function useLocalMedia() {
  const [audioItems, setAudioItems] = useState<MediaItem[]>(scanCache.audio.items);
  const [videoItems, setVideoItems] = useState<MediaItem[]>(scanCache.video.items);
  const [permissionStatus, setPermissionStatus] = useState<
    MediaLibrary.PermissionStatus | "undetermined"
  >("undetermined");
  const [isScanningAudio, setIsScanningAudio] = useState(false);
  const [isScanningVideo, setIsScanningVideo] = useState(false);
  const [hasMoreAudio, setHasMoreAudio] = useState(scanCache.audio.hasNextPage);
  const [hasMoreVideo, setHasMoreVideo] = useState(scanCache.video.hasNextPage);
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
      const granular = getGranularPermissions();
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
            : "Failed to request media library permissions.",
        );
      }
      return false;
    }
  }, []);

  const scanAudioPage = useCallback(
    async (reset = false) => {
      if (isScanningAudio) return;
      const granted = await requestPermission();
      if (!granted) return;

      setIsScanningAudio(true);
      setError(null);
      try {
        const after = reset ? undefined : scanCache.audio.endCursor;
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
            artist: "Device Audio",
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
              ...scanCache.audio.items,
              ...mapped.filter(
                (item) => !scanCache.audio.items.some((e) => e.id === item.id),
              ),
            ];

        scanCache.audio = {
          items: nextItems,
          endCursor: page.endCursor,
          hasNextPage: page.hasNextPage,
        };

        if (mountedRef.current) {
          setAudioItems(nextItems);
          setHasMoreAudio(page.hasNextPage);
        }
      } catch (err) {
        if (mountedRef.current) {
          setError(
            err instanceof Error ? err.message : "Failed to scan local audio.",
          );
        }
      } finally {
        if (mountedRef.current) setIsScanningAudio(false);
      }
    },
    [isScanningAudio, requestPermission],
  );

  const scanVideoPage = useCallback(
    async (reset = false) => {
      if (isScanningVideo) return;
      const granted = await requestPermission();
      if (!granted) return;

      setIsScanningVideo(true);
      setError(null);
      try {
        const after = reset ? undefined : scanCache.video.endCursor;
        const page = await MediaLibrary.getAssetsAsync({
          mediaType: [MediaLibrary.MediaType.video],
          first: PAGE_SIZE,
          after,
          sortBy: [MediaLibrary.SortBy.modificationTime],
        });

        const mapped: MediaItem[] = await Promise.all(
          page.assets.map(async (asset) => {
            const id = `local:video:${asset.id}`;
            const coverUrl = await getVideoThumbnail(asset.id, asset.uri);
            return {
              id,
              title: stripFileExtension(asset.filename),
              artist: "Device Video",
              source: "local",
              type: "video",
              uri: asset.uri,
              coverUrl,
              duration: asset.duration || 0,
              accentColor: pickAmbientColor(id),
            };
          }),
        );

        const nextItems = reset
          ? mapped
          : [
              ...scanCache.video.items,
              ...mapped.filter(
                (item) => !scanCache.video.items.some((e) => e.id === item.id),
              ),
            ];

        scanCache.video = {
          items: nextItems,
          endCursor: page.endCursor,
          hasNextPage: page.hasNextPage,
        };

        if (mountedRef.current) {
          setVideoItems(nextItems);
          setHasMoreVideo(page.hasNextPage);
        }
      } catch (err) {
        if (mountedRef.current) {
          setError(
            err instanceof Error ? err.message : "Failed to scan local videos.",
          );
        }
      } finally {
        if (mountedRef.current) setIsScanningVideo(false);
      }
    },
    [isScanningVideo, requestPermission],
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

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return videoItems;
    return videoItems.filter((item) => item.title.toLowerCase().includes(q));
  }, [videoItems, searchQuery]);

  return {
    audioItems,
    videoItems,
    filteredAudio,
    filteredVideos,
    searchQuery,
    setSearchQuery,
    permissionStatus,
    isScanningAudio,
    isScanningVideo,
    hasMoreAudio,
    hasMoreVideo,
    error,
    requestPermission,
    scanAudioPage,
    scanVideoPage,
  };
}
