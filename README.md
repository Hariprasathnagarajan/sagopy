# Sagopy — Hybrid Audio Player

Cross-platform **Dual-Provider Music Streaming (JioSaavn + YouTube Music) + Local Audio Player** built with **Turborepo**, **Next.js 15 (Tailwind CSS v3.4)**, **Expo SDK 52 (NativeWind v4 + `react-native-track-player`)**, **Fastify 5**, **Zustand + Zod**, **Neon PostgreSQL (Prisma ORM 7)**, and **Upstash Redis** — **100% Vercel-ready** (zero Render dependency).

## Workspace Layout

- `@sagopy/shared` (`packages/shared`) — Unified audio-only `MediaItem` contract, dual-provider `Track` & `StreamResolution` Zod schemas, `parseOnlineMediaId()`, `trackToMediaItem()` & `mediaItemToLibraryInput()`, persisted `usePlayerStore` (`sagopy_player_v1`, filtering out ephemeral `blob:` URLs), `useAuthStore` (injectable storage adapter), Glassmorphism tokens, and Tailwind/NativeWind preset.
- `@sagopy/db` (`packages/db`) — Normalized, indexed PostgreSQL Prisma 7 schema (`User`, `Track`, `Playlist`, `PlaylistTrack`, `LikedSong`, `ListeningHistory`), `prisma.config.ts`, lazy global `@prisma/adapter-pg` client singleton optimized for Neon pooled `DATABASE_URL` (`?sslmode=require`) and Vercel serverless warm reuse.
- `@sagopy/api` (`apps/api`) — Fastify 5 backend & dual-provider music proxy (also ships with Vercel Serverless adapter `api/index.ts` + `vercel.json`):
  - **Music Proxy:**
    - `GET /api/health` — service status, cache stats, and active providers.
    - `GET /api/search?q=<term>&provider=all|jiosaavn|ytmusic&page=1&limit=20&type=songs|all` — queries JioSaavn (`direct` with automatic `saavn_dev` fallback) and YouTube Music (Piped + Invidious failover, 5s timeout) in parallel, merging & deduplicating by normalized title + artist.
    - `GET /api/stream/:provider/:id` — dynamically resolves fresh audio stream URLs (`audio/mp4` / `audio/webm` or decrypted JioSaavn AAC) so expired CDN links never break playback.
    - `GET /api/playlist/:id?provider=jiosaavn|ytmusic` — fetches full playable tracklists for JioSaavn and YouTube Music playlists.
    - `GET /api/song/:id` — song lookup (supports JioSaavn IDs and prefixed `ytmusic:<videoId>`).
    - `GET /api/trending?language=hindi&limit=20` — returns both `tracks` and `featuredPlaylists` / `playlists`.
  - **Cache:** LRU memory cache with automatic **Upstash Redis TLS (`rediss://`)** upgrade when `REDIS_URL` is set, degrading silently to memory if unreachable.
  - **Auth (`@fastify/jwt` + `node:crypto` `scrypt`):** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`.
  - **Library (protected, ownership-enforced):** `GET /api/likes`, `POST /api/likes/toggle`, `GET/POST /api/playlists`, `GET/PATCH/DELETE /api/playlists/:id`, `POST /api/playlists/:id/tracks`, `DELETE /api/playlists/:id/tracks/:trackId`, `PATCH /api/playlists/:id/reorder`, `GET/POST /api/history`.
- `@sagopy/web` (`apps/web`) — WebGL2 Liquid Glass logo reveal (`GlassIconReveal` + `SagopyIntro`), responsive WebGL `LiquidNavbar`, **Stream** (hero banner, quick picks, **Featured Playlists**, **Your Playlists** with instant guest `localStorage` playlists & cloud sync, provider filter chips), **Local Music** (drag-and-drop / picker audio library), **Profile**, `LibraryDrawer`, `CreatePlaylistModal`, `RemotePlaylistModal`, `NowPlayingModal`, `QueueDrawer`, `AuthModal`, and persistent floating `MiniPlayerBar` (preloads saved track paused on refresh!).
- `@sagopy/mobile` (`apps/mobile`) — Native splash parity (`SagopySplash`), audio-only Expo Router shell with `expo-secure-store` JWT persistence, `expo-media-library` local audio scanner inside Library, and `react-native-track-player` background audio service.

## Run Locally

### 1. Environment & Install
```bash
cp .env.example .env
pnpm install
pnpm db:generate
```

Configure `DATABASE_URL` and a 32+ character `JWT_SECRET` in `.env` (production fails closed if `JWT_SECRET` is missing or shorter than 32 characters). Then push/migrate your database:

```bash
pnpm db:push    # or: pnpm db:migrate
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
`react-native-track-player` and `expo-secure-store` require a native dev build:
```bash
pnpm --filter @sagopy/mobile prebuild
pnpm --filter @sagopy/mobile android   # or: pnpm --filter @sagopy/mobile ios
```

## Deploy 100% on Vercel (No Render Required)

Deploy this monorepo as **two Vercel projects** connected to the same GitHub repository, plus **Neon PostgreSQL** and optional **Upstash Redis**:

### Project 1 — Backend API (`apps/api`)
1. In Vercel, import the repository and set **Root Directory** to `apps/api`.
2. Vercel auto-reads `apps/api/vercel.json`, which builds `@sagopy/shared`, `@sagopy/db` (including `prisma generate`), and `@sagopy/api`, and routes `/api/(.*)` to `api/index.ts`.
3. Add Environment Variables in Vercel Project 1:
   - `NODE_ENV=production`
   - `DATABASE_URL` — your Neon **pooled** connection string ending in `?sslmode=require`
   - `JWT_SECRET` — random 32+ character string
   - `JWT_EXPIRES_IN=7d`
   - `CORS_ORIGINS` — comma-separated web origins (e.g. `https://your-web.vercel.app`)
   - `REDIS_URL` *(optional)* — Upstash Redis TLS URL (`rediss://default:...@...upstash.io:6379`)
   - `JIOSAAVN_MODE=direct`
   - `JIOSAAVN_FALLBACK_URL=https://saavn.sumit.co/api`
   - `PIPED_API_INSTANCES` *(optional override)*
   - `INVIDIOUS_API_INSTANCES` *(optional override)*
4. Deploy and copy the live API URL (e.g. `https://sagopy-api.vercel.app`). Verify `GET https://sagopy-api.vercel.app/api/health`.

### Project 2 — Web App (`apps/web`)
1. In Vercel, import the same repository and set **Root Directory** to `apps/web`.
2. Set the Environment Variable:
   - `NEXT_PUBLIC_API_URL=https://sagopy-api.vercel.app` *(no trailing slash; `NEXT_PUBLIC_API_BASE_URL` is also supported)*
3. Deploy and verify `https://your-web.vercel.app`.

## Plug-and-Play Custom UI Slots
Drop custom components into `apps/web/src/components/custom/` (or `apps/mobile/src/components/custom/`) and register them in `index.ts` (`MediaCard`/`MediaRow`, `MiniPlayer`, `SearchResults`). Business logic and playback stay decoupled inside `usePlayer()`, `useLocalMedia()`, `useSearch()`, `useTrending()`, `useAuth()`, `useLikes()`, `usePlaylist()`, and `useHistory()`.
