"use client";

import { useState, type FormEvent } from "react";
import { ListPlus, X } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";

export interface CreatePlaylistModalProps {
  open: boolean;
  isGuestMode?: boolean;
  onClose: () => void;
  onCreate: (input: { name: string; description?: string }) => Promise<unknown>;
}

export function CreatePlaylistModal({
  open,
  isGuestMode = false,
  onClose,
  onCreate,
}: CreatePlaylistModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please enter a playlist name.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await onCreate({
        name: trimmed,
        description: description.trim() || undefined,
      });
      setName("");
      setDescription("");
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create playlist.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <GlassCard variant="elevated" className="space-y-4 rounded-3xl p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-accent">
                <ListPlus className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">
                  Create Playlist
                </h2>
                <p className="text-[11px] text-glass-muted">
                  {isGuestMode
                    ? "Saved locally on this device"
                    : "Synced to your Sagopy account"}
                </p>
              </div>
            </div>
            <GlassButton
              size="icon-sm"
              variant="subtle"
              onClick={onClose}
              aria-label="Close create playlist modal"
            >
              <X className="h-4 w-4" />
            </GlassButton>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
            <div className="space-y-1.5">
              <label
                htmlFor="sagopy-playlist-name"
                className="block text-xs font-medium text-glass-secondary"
              >
                Playlist name
              </label>
              <input
                id="sagopy-playlist-name"
                type="text"
                autoFocus
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Late Night Drives"
                className="w-full rounded-2xl border border-white/15 bg-white/6 px-4 py-2.5 text-sm text-white placeholder:text-glass-muted focus:border-white/30 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="sagopy-playlist-desc"
                className="block text-xs font-medium text-glass-secondary"
              >
                Description (optional)
              </label>
              <input
                id="sagopy-playlist-desc"
                type="text"
                maxLength={240}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Chill beats, Tamil classics, remixes..."
                className="w-full rounded-2xl border border-white/15 bg-white/6 px-4 py-2.5 text-sm text-white placeholder:text-glass-muted focus:border-white/30 focus:outline-none"
              />
            </div>

            {error && <p className="text-xs text-red-300">{error}</p>}

            <div className="flex items-center justify-end gap-2 pt-2">
              <GlassButton type="button" size="sm" variant="subtle" onClick={onClose}>
                Cancel
              </GlassButton>
              <GlassButton
                type="submit"
                size="sm"
                variant="accent"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Creating..." : "Create"}
              </GlassButton>
            </div>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
