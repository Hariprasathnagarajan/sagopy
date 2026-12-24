# Sagopy Custom Component Slots (`apps/mobile/src/components/custom/`)

Drop custom React Native components here and bind them in `index.ts` (`mobileCustomSlots`).
Consume `usePlayer()`, `useLocalMedia()`, `useSearch()`, `useTrending()`, and `usePlaylist()` while wrapping surfaces in `<GlassCard />` from `@/components/ui/GlassCard`.

## Available Slots
- `MediaRow` — replaces stream & local audio list rows.
- `VideoCard` — replaces tiles in the 2-column Local Videos grid.
- `MiniPlayer` — replaces the floating glass audio bar above the tab bar.
- `VideoPlayer` — replaces the full-screen `expo-video` glass modal.
- `SearchResults` — replaces Stream search result rendering.
