# Sagopy — Hybrid Media Player

Cross-platform **Online JioSaavn Streaming + Local Audio & Video Player** built with **Turborepo**, **Next.js 15 (Tailwind CSS v3.4)**, **Expo SDK 52 (NativeWind v4 + `expo-video` + `react-native-track-player`)**, **Fastify 5**, **Zustand + Zod**, and **PostgreSQL + Prisma ORM 7**.

## Workspace Layout

- `@sagopy/shared` (`packages/shared`) — Unified `MediaItem` contract, `trackToMediaItem()` & `mediaItemToLibraryInput()` helpers, Zod schemas (`music`, `auth`, `library`, `api`), `PlayerEngineAdapter`, shared `usePlayerStore` (audio + video mode) and `useAuthStore` (injectable storage adapter), Glassmorphism tokens, and Tailwind/NativeWind preset.
- `@sagopy/db` (`packages/db`) — Normalized, indexed PostgreSQL Prisma 7 schema (`User`, `Track`, `Playlist`, `PlaylistTrack`, `LikedSong`, `ListeningHistory`), `prisma.config.ts`, lazy `@prisma/adapter-pg` client singleton, and seed script.
- `@sagopy/api` (`apps/api`) — Fastify 5 backend & JioSaavn proxy:
  - Music Proxy: `GET /api/health`, `GET /api/search`, `GET /api/song/:id`, `GET /api/trending` (DES-ECB decryption via `node-forge`, HTML entity decoding, LRU memory cache with optional Redis fallback).
  - Auth (`@fastify/jwt` + `node:crypto` `scrypt`): `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`.
  - Library (protected, ownership-enforced): `GET /api/likes`, `POST /api/likes/toggle`, `GET/POST /api/playlists`, `GET/PATCH/DELETE /api/playlists/:id`, `POST /api/playlists/:id/tracks`, `DELETE /api/playlists/:id/tracks/:trackId`, `PATCH /api/playlists/:id/reorder`, `GET/POST /api/history`.
- `@sagopy/web` (`apps/web`) — WebGL2 Liquid Glass logo reveal splash (`GlassIconReveal` + `SagopyIntro`), 3-tab glass shell (**Stream**, **Local Music**, **Local Videos**), **LibraryDrawer**, glassy **AuthModal**, HTML5 `<audio>` adapter, Drag-and-Drop / Picker local media engine (`URL.revokeObjectURL` cleanup + client-side video thumbnails), floating `MiniPlayerBar`, and full-screen glass `VideoPlayerModal`.
- `@sagopy/mobile` (`apps/mobile`) — Native splash parity (`SagopySplash`), Expo Router 3-tab floating glass shell, `expo-secure-store` JWT persistence, `expo-media-library` scanner (Android 13+ `READ_MEDIA_AUDIO`/`READ_MEDIA_VIDEO`), `expo-video-thumbnails` cache, `react-native-track-player` background service, and `expo-video` hardware-accelerated video modal.

## Run Locally

### 1. Environment & Install
```bash
cp .env.example .env
pnpm install
pnpm db:generate
```

Configure `DATABASE_URL` and a 32+ character `JWT_SECRET` in `.env` (production fails closed if `JWT_SECRET` is missing or shorter than 32 characters). Then apply migrations:

```bash
pnpm db:migrate
```

### 2. Backend Proxy & API (`@sagopy/api`)
```bash
pnpm --filter @sagopy/api dev      # http://localhost:4000
```

### 3. Web App (`@sagopy/web`)
```bash
pnpm --filter @sagopy/web dev      # http://localhost:3000
```

### 4. Mobile App (`@sagopy/mobile`)
`react-native-track-player`, `expo-video`, and `expo-secure-store` require a native dev build:
```bash
pnpm --filter @sagopy/mobile prebuild
pnpm --filter @sagopy/mobile android   # or: pnpm --filter @sagopy/mobile ios
```

## Plug-and-Play Custom UI Slots
Drop custom components into `apps/web/src/components/custom/` (or `apps/mobile/src/components/custom/`) and register them in `index.ts` (`MediaCard`/`MediaRow`, `VideoCard`, `MiniPlayer`, `VideoPlayer`, `SearchResults`). Business logic and playback stay decoupled inside `usePlayer()`, `useLocalMedia()`, `useSearch()`, `useTrending()`, `useAuth()`, `useLikes()`, `usePlaylist()`, and `useHistory()`.
