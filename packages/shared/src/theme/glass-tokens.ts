/**
 * Single source of truth for Sagopy Glassmorphism design tokens.
 * Consumed by both Next.js (Tailwind CSS v3.4) and Expo (NativeWind v4).
 */

export const glassColors = {
  canvas: "#090b0f",
  canvasElevated: "#0f131a",
  surface: {
    subtle: "rgba(255, 255, 255, 0.04)",
    default: "rgba(255, 255, 255, 0.08)",
    elevated: "rgba(255, 255, 255, 0.12)",
    hover: "rgba(255, 255, 255, 0.14)",
    pressed: "rgba(255, 255, 255, 0.18)",
  },
  border: {
    subtle: "rgba(255, 255, 255, 0.08)",
    default: "rgba(255, 255, 255, 0.12)",
    strong: "rgba(255, 255, 255, 0.22)",
  },
  text: {
    primary: "#f8fafc",
    secondary: "rgba(248, 250, 252, 0.72)",
    muted: "rgba(248, 250, 252, 0.48)",
  },
  accent: {
    default: "#14b8a6",
    soft: "rgba(20, 184, 166, 0.20)",
    secondary: "#0ea5e9",
    warm: "#f59e0b",
  },
  status: {
    danger: "#f87171",
    success: "#34d399",
    warning: "#fbbf24",
  },
} as const;

export const glassBlur = {
  sm: 8,
  md: 16,
  xl: 24,
  "2xl": 40,
} as const;

export const glassRadii = {
  sm: "0.75rem",
  md: "1rem",
  lg: "1.25rem",
  xl: "1.5rem",
  pill: "9999px",
} as const;

/**
 * Balanced compact layout & sizing tokens shared by Web and Mobile.
 */
export const glassLayout = {
  pageMaxWidth: 1200,
  profileMaxWidth: 820,
  authMaxWidth: 380,
  cardWidthDesktop: 156,
  cardWidthMobile: 140,
  continueHeightDesktop: 76,
  continueHeightMobile: 70,
  rowHeightDesktop: 50,
  rowHeightMobile: 56,
  rowThumb: 40,
  playerBarDesktop: 68,
  miniPlayerMobile: 54,
  devicesPopoverWidth: 296,
  inputHeight: 40,
} as const;

/**
 * Reusable Tailwind / NativeWind utility class bundles so drop-in components
 * under `components/custom/` automatically match the frosted glass aesthetic.
 */
export const glassClasses = {
  panel:
    "bg-glass-default border border-glass-border rounded-glass-lg backdrop-blur-xl shadow-glass",
  panelSubtle:
    "bg-glass-subtle border border-glass-border-subtle rounded-glass-lg backdrop-blur-lg",
  panelElevated:
    "bg-glass-elevated border border-glass-border-strong rounded-glass-xl backdrop-blur-2xl shadow-glass-lg",
  interactive:
    "bg-glass-default border border-glass-border rounded-glass-lg backdrop-blur-xl shadow-glass transition-all duration-200 hover:bg-glass-hover hover:border-glass-border-strong active:scale-[0.99]",
  miniPlayer:
    "bg-glass-elevated border border-glass-border-strong rounded-glass-xl backdrop-blur-2xl shadow-glass-lg",
  pill:
    "bg-glass-default border border-glass-border rounded-full backdrop-blur-md px-3.5 py-1.5 text-glass-secondary",
  input:
    "bg-glass-subtle border border-glass-border rounded-full backdrop-blur-xl text-glass-primary placeholder:text-glass-muted focus:outline-none focus:border-glass-border-strong",
} as const;

export type GlassVariant = "subtle" | "default" | "elevated" | "interactive";

export const glassVariantClassMap: Record<GlassVariant, string> = {
  subtle: glassClasses.panelSubtle,
  default: glassClasses.panel,
  elevated: glassClasses.panelElevated,
  interactive: glassClasses.interactive,
};

/**
 * Deterministic calm ambient accent palette (avoids harsh neon clashes)
 * mapped from a track ID when album art color extraction is unavailable.
 */
export const ambientPalette = [
  "#14b8a6", // teal
  "#0ea5e9", // sky
  "#10b981", // emerald
  "#f59e0b", // amber
  "#38bdf8", // cyan-sky
  "#fb7185", // warm rose
  "#2dd4bf", // seafoam
  "#60a5fa", // soft blue
] as const;

export function pickAmbientColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return ambientPalette[hash % ambientPalette.length] ?? glassColors.accent.default;
}
