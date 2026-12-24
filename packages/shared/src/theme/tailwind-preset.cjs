/**
 * Shared Tailwind CSS v3 / NativeWind v4 preset for Sagopy.
 * Both `apps/web/tailwind.config.ts` and `apps/mobile/tailwind.config.js`
 * extend this single source of truth.
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: "#090b0f",
          elevated: "#0f131a",
        },
        glass: {
          subtle: "rgba(255, 255, 255, 0.04)",
          DEFAULT: "rgba(255, 255, 255, 0.08)",
          default: "rgba(255, 255, 255, 0.08)",
          elevated: "rgba(255, 255, 255, 0.12)",
          hover: "rgba(255, 255, 255, 0.14)",
          pressed: "rgba(255, 255, 255, 0.18)",
          "border-subtle": "rgba(255, 255, 255, 0.08)",
          border: "rgba(255, 255, 255, 0.12)",
          "border-strong": "rgba(255, 255, 255, 0.22)",
          primary: "#f8fafc",
          secondary: "rgba(248, 250, 252, 0.72)",
          muted: "rgba(248, 250, 252, 0.48)",
        },
        accent: {
          DEFAULT: "#14b8a6",
          soft: "rgba(20, 184, 166, 0.20)",
          secondary: "#0ea5e9",
          warm: "#f59e0b",
        },
      },
      borderRadius: {
        "glass-sm": "0.75rem",
        "glass-md": "1rem",
        "glass-lg": "1.25rem",
        "glass-xl": "1.5rem",
      },
      backdropBlur: {
        xs: "4px",
        glass: "24px",
        "glass-heavy": "40px",
      },
      boxShadow: {
        glass:
          "0 8px 32px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.10)",
        "glass-lg":
          "0 16px 48px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.14)",
        "glass-glow":
          "0 0 0 1px rgba(255, 255, 255, 0.14), 0 12px 40px -12px var(--ambient-color, rgba(20, 184, 166, 0.35))",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
      },
      transitionTimingFunction: {
        glass: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
};
