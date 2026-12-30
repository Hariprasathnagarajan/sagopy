"use client";

import { useEffect, useState } from "react";
import { Check, Globe, X } from "lucide-react";
import { cn } from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";
import {
  LANGUAGE_OPTIONS,
  type MusicLanguage,
} from "@/hooks/useLanguagePreference";

export interface LanguagePickerModalProps {
  open: boolean;
  required?: boolean;
  initialSelected: MusicLanguage[];
  onSave: (languages: MusicLanguage[]) => void;
  onClose?: () => void;
}

/**
 * Spotify-style Liquid Glass language selection modal shown on first visit
 * (or when the user taps "Languages" to customize their feed).
 */
export function LanguagePickerModal({
  open,
  required = false,
  initialSelected,
  onSave,
  onClose,
}: LanguagePickerModalProps) {
  const [draft, setDraft] = useState<MusicLanguage[]>(initialSelected);

  useEffect(() => {
    if (open) {
      setDraft(initialSelected);
    }
  }, [initialSelected, open]);

  if (!open) return null;

  const toggle = (lang: MusicLanguage) => {
    setDraft((prev) =>
      prev.includes(lang) ? prev.filter((item) => item !== lang) : [...prev, lang],
    );
  };

  const handleConfirm = () => {
    if (draft.length === 0) return;
    onSave(draft);
    onClose?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#05070b]/80 p-4 backdrop-blur-md"
      onClick={() => {
        if (!required) onClose?.();
      }}
    >
      <div
        className="w-full max-w-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <GlassCard
          variant="elevated"
          glow
          className="space-y-5 rounded-3xl border-white/18 p-6 sm:p-7"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                <Globe className="h-3 w-3" />
                Personalize Your Feed
              </div>
              <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                What music do you like?
              </h2>
              <p className="text-xs text-glass-secondary sm:text-sm">
                Choose one or more languages to show trending songs and playlists tailored to you.
              </p>
            </div>
            {!required && onClose && (
              <GlassButton
                size="icon-sm"
                variant="subtle"
                onClick={onClose}
                aria-label="Close language picker"
              >
                <X className="h-4 w-4" />
              </GlassButton>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {LANGUAGE_OPTIONS.map((opt) => {
              const selected = draft.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggle(opt.value)}
                  className={cn(
                    "group relative flex min-h-[76px] flex-col items-start justify-between overflow-hidden rounded-2xl border p-3.5 text-left transition duration-200",
                    selected
                      ? "border-white/40 bg-white/[0.15] shadow-[0_10px_28px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.28)]"
                      : "border-white/10 bg-white/[0.05] hover:border-white/25 hover:bg-white/[0.1]",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-4 -top-4 h-16 w-16 rounded-full opacity-30 blur-xl transition-opacity group-hover:opacity-50"
                    style={{ backgroundColor: opt.accent }}
                  />
                  <div className="relative flex w-full items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">
                      {opt.label}
                    </span>
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition",
                        selected
                          ? "border-transparent bg-accent text-[#041311]"
                          : "border-white/20 bg-white/5 text-transparent",
                      )}
                    >
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  </div>
                  <span className="relative text-xs font-medium text-glass-secondary">
                    {opt.nativeLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-glass-muted">
              {draft.length === 0
                ? "Select at least 1 language to continue"
                : `${draft.length} ${draft.length === 1 ? "language" : "languages"} selected`}
            </span>
            <GlassButton
              size="default"
              variant="accent"
              disabled={draft.length === 0}
              onClick={handleConfirm}
            >
              <span>{required ? "Continue" : "Save Languages"}</span>
            </GlassButton>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
