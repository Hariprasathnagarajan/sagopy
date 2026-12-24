const sagopyPreset = require("@sagopy/shared/tailwind-preset");

/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [require("nativewind/preset"), sagopyPreset],
  content: [
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
    "../../packages/shared/src/theme/**/*.{ts,js}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
