"use client";

import type {
  ComponentPropsWithoutRef,
  ElementType,
  ReactNode,
} from "react";
import {
  cn,
  glassVariantClassMap,
  type GlassVariant,
} from "@sagopy/shared";

export type GlassCardProps<T extends ElementType = "div"> = {
  as?: T;
  variant?: GlassVariant;
  glow?: boolean;
  padded?: boolean;
  className?: string;
  children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "className" | "children">;

/**
 * Reusable frosted-glass surface wrapper for Sagopy (Web).
 * Accepts any element tag via `as` (e.g. `section`, `article`, `button`).
 */
export function GlassCard<T extends ElementType = "div">({
  as,
  variant = "default",
  glow = false,
  padded = true,
  className,
  children,
  ...rest
}: GlassCardProps<T>) {
  const Component = (as ?? "div") as ElementType;

  return (
    <Component
      className={cn(
        "relative overflow-hidden",
        glassVariantClassMap[variant],
        padded && "p-5",
        glow && "shadow-glass-glow",
        className,
      )}
      {...rest}
    >
      {/* Subtle top-edge specular highlight for authentic frosted glass depth */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
      />
      {children}
    </Component>
  );
}
