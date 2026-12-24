import type { Config } from "tailwindcss";
import sagopyPreset from "@sagopy/shared/tailwind-preset";

const config: Config = {
  presets: [sagopyPreset],
  darkMode: "class",
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/hooks/**/*.{ts,tsx}",
    "../../packages/shared/src/theme/**/*.{ts,js}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};

export default config;
