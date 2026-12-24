"use client";

import { useEffect, type ReactNode } from "react";
import { usePlayerStore } from "@sagopy/shared";

export interface AmbientGlowProps {
  children: ReactNode;
  className?: string;
}

/**
 * Updates CSS custom property `--ambient-color` smoothly whenever
 * the currently playing track changes so the background mesh adapts softly.
 */
export function AmbientGlow({ children, className }: AmbientGlowProps) {
  const ambientColor = usePlayerStore((state) => state.ambientColor);

  useEffect(() => {
    document.documentElement.style.setProperty("--ambient-color", ambientColor);
  }, [ambientColor]);

  return (
    <div className={`ambient-mesh min-h-screen w-full ${className ?? ""}`}>
      {children}
    </div>
  );
}
