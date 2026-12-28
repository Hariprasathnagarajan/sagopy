"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  pickAmbientColor,
  stripFileExtension,
  type MediaItem,
} from "@sagopy/shared";

const AUDIO_EXTENSIONS = /\.(mp3|m4a|aac|wav|flac|ogg|opus)$/i;

function isAudioFile(file: File): boolean {
  if (file.type.startsWith("audio/")) return true;
  return AUDIO_EXTENSIONS.test(file.name);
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

/**
 * Browser local audio hook supporting File Picker & Drag-and-Drop.
 * Tracks every `blob:` URL for strict `URL.revokeObjectURL` cleanup.
 */
export function useLocalMedia() {
  const [audioItems, setAudioItems] = useState<MediaItem[]>([]);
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

  const ingestFiles = useCallback(async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setIsScanning(true);
    setError(null);

    const added: MediaItem[] = [];
    let skipped = 0;

    for (const file of files) {
      if (!isAudioFile(file)) {
        skipped += 1;
        continue;
      }

      const dedupeKey = `${file.name}:${file.size}:${file.lastModified}`;
      if (seenKeysRef.current.has(dedupeKey)) {
        continue;
      }

      const uri = URL.createObjectURL(file);
      objectUrlsRef.current.add(uri);
      seenKeysRef.current.add(dedupeKey);

      const id = `local:audio:${dedupeKey}`;
      const duration = await probeAudioDuration(uri);
      added.push({
        id,
        title: stripFileExtension(file.name),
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
    }

    if (added.length > 0) {
      setAudioItems((prev) => [...added, ...prev]);
    }
    if (skipped > 0 && added.length === 0) {
      setError("No supported audio files were selected.");
    }

    setIsScanning(false);
  }, []);

  const removeItem = useCallback(
    (id: string) => {
      const dedupeKey = id.startsWith("local:audio:")
        ? id.slice("local:audio:".length)
        : id;
      seenKeysRef.current.delete(dedupeKey);

      setAudioItems((prev) => {
        const target = prev.find((entry) => entry.id === id);
        if (target) revokeUrl(target.uri);
        return prev.filter((entry) => entry.id !== id);
      });
    },
    [revokeUrl],
  );

  const clearAudio = useCallback(() => {
    setAudioItems((prev) => {
      prev.forEach((entry) => revokeUrl(entry.uri));
      return [];
    });
    seenKeysRef.current.clear();
  }, [revokeUrl]);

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
    isScanning,
    error,
    ingestFiles,
    removeItem,
    clearAudio,
  };
}
