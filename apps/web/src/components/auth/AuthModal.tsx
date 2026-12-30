"use client";

import { useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import { cn } from "@sagopy/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";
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
      // Inline message shown below.
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
      <GlassCard variant="elevated" className="w-full max-w-[380px] space-y-5 rounded-3xl p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-glass-primary shadow-glass">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 128 128"
                fill="none"
                className="h-[18px] w-[18px]"
                aria-hidden="true"
              >
                <path
                  d="M76 28H50C36 28 28 36 28 46C28 56 36 64 50 64H78C92 64 100 72 100 82C100 92 92 100 78 100H52"
                  stroke="currentColor"
                  strokeWidth="16"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="100" cy="28" r="8" fill="currentColor" />
                <circle cx="28" cy="100" r="8" fill="currentColor" />
              </svg>
            </div>
            <div>
              <h2 className="text-[16px] font-semibold text-glass-primary">
                {mode === "login" ? "Sign in to Sagopy" : "Create account"}
              </h2>
              <p className="text-[12px] text-glass-secondary">
                Keep your music everywhere you listen.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              auth.clearError();
              onClose();
            }}
            aria-label="Close"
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
              "rounded-full py-1.5 text-[12px] font-medium transition",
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
              "rounded-full py-1.5 text-[12px] font-medium transition",
              mode === "register"
                ? "bg-white/15 text-glass-primary"
                : "text-glass-secondary hover:text-glass-primary",
            )}
          >
            Create account
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          {mode === "register" && (
            <label className="block space-y-1">
              <span className="text-[12px] text-glass-secondary">Display name</span>
              <input
                type="text"
                required
                minLength={2}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className="h-[40px] w-full rounded-xl border border-white/12 bg-white/5 px-3.5 text-[13px] text-glass-primary placeholder:text-glass-muted focus:border-accent/50 focus:outline-none"
              />
            </label>
          )}

          <label className="block space-y-1">
            <span className="text-[12px] text-glass-secondary">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-[40px] w-full rounded-xl border border-white/12 bg-white/5 px-3.5 text-[13px] text-glass-primary placeholder:text-glass-muted focus:border-accent/50 focus:outline-none"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[12px] text-glass-secondary">Password</span>
            <input
              type="password"
              required
              minLength={mode === "register" ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "register" ? "At least 8 characters" : "••••••••"}
              className="h-[40px] w-full rounded-xl border border-white/12 bg-white/5 px-3.5 text-[13px] text-glass-primary placeholder:text-glass-muted focus:border-accent/50 focus:outline-none"
            />
          </label>

          {auth.error && (
            <p className="rounded-xl border border-red-400/25 bg-red-500/10 px-3 py-2 text-[12px] text-red-200">
              {auth.error}
            </p>
          )}

          <GlassButton
            type="submit"
            size="default"
            variant="accent"
            fullWidth
            disabled={auth.isSubmitting}
          >
            {auth.isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{mode === "login" ? "Sign in" : "Create account"}</span>
          </GlassButton>
        </form>
      </GlassCard>
    </div>
  );
}
