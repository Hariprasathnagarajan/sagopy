# Sagopy Custom Component Slots (`apps/web/src/components/custom/`)

Drop any custom React component into this folder and bind it in `index.ts` (`customSlots`).
All state and playback controls stay isolated inside `usePlayer()`, `useLocalMedia()`, `useSearch()`, `useTrending()`, and `usePlaylist()`.

## Available Slots

- `MediaCard` — replaces online stream / local audio rows.
- `VideoCard` — replaces thumbnail tiles in the Local Videos grid.
- `MiniPlayer` — replaces the floating glass audio bar.
- `VideoPlayer` — replaces the full-screen glass video modal.
- `SearchResults` — replaces the Stream search result grid.

## Styling with Sagopy Glass Tokens

```tsx
import { GlassCard } from "@/components/ui/GlassCard";
import type { CustomMediaCardProps } from "@/components/custom";

export function MyMediaCard({ item, isActive, onPlay }: CustomMediaCardProps) {
  return (
    <GlassCard
      as="button"
      variant="interactive"
      glow={isActive}
      onClick={() => onPlay(item)}
      className="w-full text-left"
    >
      <p className="font-medium text-glass-primary">{item.title}</p>
      <p className="text-sm text-glass-secondary">{item.artist}</p>
    </GlassCard>
  );
}
```
