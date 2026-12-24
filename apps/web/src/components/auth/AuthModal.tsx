"use client";

import { useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import { cn } from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import type { useAuth } from "@/hooks/useAuth";

export interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  auth: ReturnType<typeof useAuth>;
}

export function AuthModal({ open, onClose, auth }: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");

  if (!open) return null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      if (mode === "login") {
        await auth.login({ email, password });
      } else {
        await auth.register({ email, password, displayName });
      }
      setPassword("");
      onClose();
    } catch {
      // Error message is displayed inside the modal.
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
      <GlassCard variant="elevated" className="w-full max-w-md space-y-5 p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-glass-primary">
              {mode === "login" ? "Sign in to Sagopy" : "Create your account"}
            </h2>
            <p className="mt-0.5 text-xs text-glass-secondary">
              Sync liked songs, playlists, and listening history across Web & Mobile.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              auth.clearError();
              onClose();
            }}
            aria-label="Close auth modal"
            className="rounded-full p-1.5 text-glass-muted transition hover:bg-white/10 hover:text-glass-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-full border border-white/10 bg-white/5 p-1">
          <button
            type="button"
            onClick={() => {
              auth.clearError();
              setMode("login");
            }}
            className={cn(
              "rounded-full py-1.5 text-xs font-medium transition",
              mode === "login"
                ? "bg-white/15 text-glass-primary"
                : "text-glass-secondary hover:text-glass-primary",
            )}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              auth.clearError();
              setMode("register");
            }}
            className={cn(
              "rounded-full py-1.5 text-xs font-medium transition",
              mode === "register"
                ? "bg-white/15 text-glass-primary"
                : "text-glass-secondary hover:text-glass-primary",
            )}
          >
            Create account
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
          {mode === "register" && (
            <label className="block space-y-1">
              <span className="text-xs text-glass-secondary">Display name</span>
              <input
                type="text"
                required
                minLength={2}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Hari"
                className="w-full rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 text-sm text-glass-primary placeholder:text-glass-muted focus:border-white/25 focus:outline-none"
              />
            </label>
          )}

          <label className="block space-y-1">
            <span className="text-xs text-glass-secondary">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 text-sm text-glass-primary placeholder:text-glass-muted focus:border-white/25 focus:outline-none"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs text-glass-secondary">Password</span>
            <input
              type="password"
              required
              minLength={mode === "register" ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "register" ? "At least 8 characters" : "••••••••"}
              className="w-full rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 text-sm text-glass-primary placeholder:text-glass-muted focus:border-white/25 focus:outline-none"
            />
          </label>

          {auth.error && (
            <p className="rounded-xl border border-red-400/25 bg-red-500/10 px-3 py-2 text-xs text-red-200">
              {auth.error}
            </p>
          )}

          <button
            type="submit"
            disabled={auth.isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-white py-2.5 text-sm font-semibold text-canvas transition hover:bg-white/90 disabled:opacity-60"
          >
            {auth.isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>
      </GlassCard>
    </div>
  );
}
