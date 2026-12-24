"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { cn } from "@sagopy/shared";
import { GlassIconReveal } from "@/components/ui/GlassIconReveal";

export interface SagopyIntroProps {
  children: ReactNode;
}

/**
 * Full-screen WebGL2 Liquid Glass splash intro that mounts above SagopyShell
 * so the shell warms underneath and reveals cleanly with zero layout shift.
 */
export function SagopyIntro({ children }: SagopyIntroProps) {
  const [phase, setPhase] = useState<"playing" | "exiting" | "done">("playing");

  const dismiss = useCallback(() => {
    setPhase((prev) => (prev === "playing" ? "exiting" : prev));
  }, []);

  useEffect(() => {
    if (phase !== "exiting") return;
    const timer = window.setTimeout(() => setPhase("done"), 520);
    return () => window.clearTimeout(timer);
  }, [phase]);

  // Safety timeout so users can never be blocked on slow/suspended tabs.
  useEffect(() => {
    if (phase !== "playing") return;
    const fallback = window.setTimeout(dismiss, 4000);
    return () => window.clearTimeout(fallback);
  }, [dismiss, phase]);

  useEffect(() => {
    if (phase !== "playing") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" ||
        event.key === "Enter" ||
        event.code === "Space"
      ) {
        event.preventDefault();
        dismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dismiss, phase]);

  return (
    <>
      <div
        aria-hidden={phase === "playing"}
        className={cn(
          "transition-opacity duration-500 ease-out",
          phase === "playing" ? "opacity-0" : "opacity-100",
        )}
      >
        {children}
      </div>

      {phase !== "done" && (
        <div
          id="sagopy-intro-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Sagopy intro"
          className={cn(
            "fixed inset-0 z-50 flex items-center justify-center bg-canvas transition-opacity duration-500 ease-out",
            phase === "exiting"
              ? "pointer-events-none opacity-0"
              : "opacity-100",
          )}
        >
          <GlassIconReveal
            look="dark"
            size={220}
            loop={false}
            background="#090b0f"
            plateColor="#0f131a"
            logoColor="#f8fafc"
            onComplete={dismiss}
          />

          <div className="pointer-events-none fixed inset-x-0 bottom-14 flex flex-col items-center gap-1.5">
            <span className="text-sm font-semibold tracking-[0.22em] uppercase text-glass-primary/90">
              Sagopy
            </span>
          </div>

          <button
            type="button"
            id="sagopy-intro-skip"
            onClick={dismiss}
            className="fixed bottom-6 right-6 rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-xs font-medium text-glass-secondary backdrop-blur-md transition hover:border-white/25 hover:bg-white/15 hover:text-glass-primary"
          >
            Skip
          </button>
        </div>
      )}
    </>
  );
}
