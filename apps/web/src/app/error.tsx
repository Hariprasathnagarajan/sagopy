"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/glass-button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Sagopy route error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen w-full items-center justify-center p-6">
      <GlassCard
        variant="elevated"
        glow
        className="w-full max-w-md space-y-5 rounded-3xl border-red-400/20 p-8 text-center"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-400/25 bg-red-500/15 text-red-200 shadow-glass">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-200/80">
            Playback Error
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Something hit a sour note
          </h1>
          <p className="text-sm text-glass-secondary">
            {error.message || "An unexpected error occurred while rendering Sagopy."}
          </p>
        </div>
        <div className="flex justify-center">
          <GlassButton variant="accent" size="default" onClick={reset}>
            <RefreshCw className="h-4 w-4" />
            <span>Try again</span>
          </GlassButton>
        </div>
      </GlassCard>
    </div>
  );
}
