"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  pickAmbientColor,
  stripFileExtension,
  type MediaItem,
} from "@sagopy/shared";

const AUDIO_EXTENSIONS = /\.(mp3|m4a|aac|wav|flac|ogg|opus|webm)$/i;
const VIDEO_EXTENSIONS = /\.(mp4|m4v|mov|mkv|webm|ogv)$/i;

function classifyFile(file: File): "audio" | "video" | null {
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("audio/")) return "audio";
  if (VIDEO_EXTENSIONS.test(file.name)) return "video";
  if (AUDIO_EXTENSIONS.test(file.name)) return "audio";
  return null;
}

function probeAudioDuration(objectUrl: string): Promise<number> {
  return new Promise((resolve) => {
    const el = document.createElement("audio");
    el.preload = "metadata";
    const done = (value: number) => {
      el.removeAttribute("src");
      el.load();
      resolve(Number.isFinite(value) && value > 0 ? value : 0);
    };
    const timer = window.setTimeout(() => done(0), 3500);
    el.onloadedmetadata = () => {
      window.clearTimeout(timer);
      done(el.duration);
    };
    el.onerror = () => {
      window.clearTimeout(timer);
      done(0);
    };
    el.src = objectUrl;
  });
}

function probeVideoMeta(
  objectUrl: string,
): Promise<{ duration: number; coverUrl: string | null }> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;

    let settled = false;
    const finish = (duration: number, coverUrl: string | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.pause();
      video.removeAttribute("src");
      video.load();
      resolve({
        duration: Number.isFinite(duration) && duration > 0 ? duration : 0,
        coverUrl,
      });
    };

    const timer = window.setTimeout(() => finish(video.duration || 0, null), 4500);

    video.onloadedmetadata = () => {
      const targetTime =
        Number.isFinite(video.duration) && video.duration > 1.5 ? 1 : 0;
      try {
        video.currentTime = targetTime;
      } catch {
        finish(video.duration || 0, null);
      }
    };

    video.onseeked = () => {
      try {
        const maxWidth = 480;
        const scale =
          video.videoWidth > maxWidth ? maxWidth / video.videoWidth : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round((video.videoWidth || 320) * scale));
        canvas.height = Math.max(1, Math.round((video.videoHeight || 180) * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          finish(video.duration || 0, null);
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        finish(video.duration || 0, canvas.toDataURL("image/jpeg", 0.72));
      } catch {
        finish(video.duration || 0, null);
      }
    };

    video.onerror = () => finish(0, null);
    video.src = objectUrl;
  });
}

/**
 * Browser local media hook supporting File Picker & Drag-and-Drop.
 * Creates `blob:` object URLs and tracks every URL for strict `URL.revokeObjectURL` cleanup.
 */
export function useLocalMedia() {
  const [audioItems, setAudioItems] = useState<MediaItem[]>([]);
  const [videoItems, setVideoItems] = useState<MediaItem[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const objectUrlsRef = useRef<Set<string>>(new Set());
  const seenKeysRef = useRef<Set<string>>(new Set());

  const revokeUrl = useCallback((url: string) => {
    if (objectUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      objectUrlsRef.current.delete(url);
    }
  }, []);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const ingestFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      setIsScanning(true);
      setError(null);

      const addedAudio: MediaItem[] = [];
      const addedVideo: MediaItem[] = [];
      let skipped = 0;

      for (const file of files) {
        const mediaType = classifyFile(file);
        if (!mediaType) {
          skipped += 1;
          continue;
        }

        const dedupeKey = `${mediaType}:${file.name}:${file.size}:${file.lastModified}`;
        if (seenKeysRef.current.has(dedupeKey)) {
          continue;
        }

        const uri = URL.createObjectURL(file);
        objectUrlsRef.current.add(uri);
        seenKeysRef.current.add(dedupeKey);

        const title = stripFileExtension(file.name);
        const id = `local:${mediaType}:${file.name}:${file.size}:${file.lastModified}`;

        if (mediaType === "audio") {
          const duration = await probeAudioDuration(uri);
          addedAudio.push({
            id,
            title,
            artist: "Local Audio",
            source: "local",
            type: "audio",
            uri,
            coverUrl: null,
            duration,
            mimeType: file.type || "audio/mpeg",
            size: file.size,
            accentColor: pickAmbientColor(id),
          });
        } else {
          const { duration, coverUrl } = await probeVideoMeta(uri);
          addedVideo.push({
            id,
            title,
            artist: "Local Video",
            source: "local",
            type: "video",
            uri,
            coverUrl,
            duration,
            mimeType: file.type || "video/mp4",
            size: file.size,
            accentColor: pickAmbientColor(id),
          });
        }
      }

      if (addedAudio.length > 0) {
        setAudioItems((prev) => [...addedAudio, ...prev]);
      }
      if (addedVideo.length > 0) {
        setVideoItems((prev) => [...addedVideo, ...prev]);
      }
      if (skipped > 0 && addedAudio.length === 0 && addedVideo.length === 0) {
        setError("No supported audio or video files were selected.");
      }

      setIsScanning(false);
    },
    [],
  );

  const removeItem = useCallback(
    (id: string) => {
      const dedupeKey = id.startsWith("local:") ? id.slice("local:".length) : id;
      seenKeysRef.current.delete(dedupeKey);

      setAudioItems((prev) => {
        const target = prev.find((entry) => entry.id === id);
        if (target) revokeUrl(target.uri);
        return prev.filter((entry) => entry.id !== id);
      });

      setVideoItems((prev) => {
        const target = prev.find((entry) => entry.id === id);
        if (target) revokeUrl(target.uri);
        return prev.filter((entry) => entry.id !== id);
      });
    },
    [revokeUrl],
  );

  const clearByType = useCallback(
    (type: "audio" | "video") => {
      if (type === "audio") {
        setAudioItems((prev) => {
          prev.forEach((entry) => revokeUrl(entry.uri));
          return [];
        });
        for (const key of Array.from(seenKeysRef.current)) {
          if (key.startsWith("audio:")) seenKeysRef.current.delete(key);
        }
      } else {
        setVideoItems((prev) => {
          prev.forEach((entry) => revokeUrl(entry.uri));
          return [];
        });
        for (const key of Array.from(seenKeysRef.current)) {
          if (key.startsWith("video:")) seenKeysRef.current.delete(key);
        }
      }
    },
    [revokeUrl],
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
    isScanning,
    error,
    ingestFiles,
    removeItem,
    clearByType,
  };
}
