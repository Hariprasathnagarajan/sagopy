"use client";

import { useCallback, useEffect, useState } from "react";
import type { TrendingQuery } from "@sagopy/shared";

export type MusicLanguage = TrendingQuery["language"];

export interface LanguageOption {
  value: MusicLanguage;
  label: string;
  nativeLabel: string;
  accent: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { value: "tamil", label: "Tamil", nativeLabel: "தமிழ்", accent: "#14b8a6" },
  { value: "hindi", label: "Hindi", nativeLabel: "हिन्दी", accent: "#f97316" },
  { value: "english", label: "English", nativeLabel: "English", accent: "#38bdf8" },
  { value: "telugu", label: "Telugu", nativeLabel: "తెలుగు", accent: "#a855f7" },
  { value: "malayalam", label: "Malayalam", nativeLabel: "മലയാളം", accent: "#10b981" },
  { value: "kannada", label: "Kannada", nativeLabel: "ಕನ್ನಡ", accent: "#eab308" },
  { value: "punjabi", label: "Punjabi", nativeLabel: "ਪੰਜਾਬੀ", accent: "#ec4899" },
  { value: "bengali", label: "Bengali", nativeLabel: "বাংলা", accent: "#f43f5e" },
  { value: "marathi", label: "Marathi", nativeLabel: "मराठी", accent: "#6366f1" },
  { value: "gujarati", label: "Gujarati", nativeLabel: "ગુજરાતી", accent: "#f59e0b" },
];

const VALID_SET = new Set<string>(LANGUAGE_OPTIONS.map((l) => l.value));
const STORAGE_KEY = "sagopy_languages_v1";

function readStoredLanguages(): MusicLanguage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (v): v is MusicLanguage => typeof v === "string" && VALID_SET.has(v),
    );
  } catch {
    return [];
  }
}

function writeStoredLanguages(langs: MusicLanguage[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(langs));
  } catch {
    // Ignore storage quota errors gracefully.
  }
}

/**
 * Stores the user's chosen music language preferences in `localStorage` so
 * Sagopy never hardcodes a default language — instead prompting with a
 * Spotify-style picker on first visit.
 */
export function useLanguagePreference() {
  const [selectedLanguages, setSelectedLanguages] = useState<MusicLanguage[]>([]);
  const [activeLanguage, setActiveLanguage] = useState<MusicLanguage | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const stored = readStoredLanguages();
    setSelectedLanguages(stored);
    setActiveLanguage(stored[0] ?? null);
    setIsLoaded(true);
  }, []);

  const saveLanguages = useCallback((langs: MusicLanguage[]) => {
    const unique = Array.from(new Set(langs)).filter((l) => VALID_SET.has(l));
    if (unique.length === 0) return;
    writeStoredLanguages(unique);
    setSelectedLanguages(unique);
    setActiveLanguage((prev) => (prev && unique.includes(prev) ? prev : unique[0]!));
  }, []);

  const selectActiveLanguage = useCallback(
    (lang: MusicLanguage) => {
      if (!VALID_SET.has(lang)) return;
      setActiveLanguage(lang);
      setSelectedLanguages((prev) => {
        if (prev.includes(lang)) return prev;
        const next = [...prev, lang];
        writeStoredLanguages(next);
        return next;
      });
    },
    [],
  );

  const needsSelection = isLoaded && selectedLanguages.length === 0;

  return {
    selectedLanguages,
    activeLanguage,
    setActiveLanguage: selectActiveLanguage,
    saveLanguages,
    isLoaded,
    needsSelection,
  };
}
