import type { FastifyPluginAsync } from "fastify";
import {
  MusicProviderSchema,
  SearchQuerySchema,
  TrendingQuerySchema,
  type ApiSuccessBody,
  type MusicProvider,
  type RemotePlaylistDetail,
  type SearchResult,
  type StreamResolution,
  type Track,
  type TrendingFeed,
} from "@sagopy/shared";
import { BadRequestError } from "../lib/errors.js";
import type { CacheService } from "../services/cache.service.js";
import type { JioSaavnService } from "../services/jiosaavn.service.js";
import type { YTMusicService } from "../services/ytmusic.service.js";

export interface MusicRouteOptions {
  cache: CacheService;
  jiosaavn: JioSaavnService;
  ytmusic: YTMusicService;
  defaultTtlSec: number;
}

const SONG_CACHE_TTL_SEC = 1800; // 30 minutes
const TRENDING_CACHE_TTL_SEC = 600; // 10 minutes
const PLAYLIST_CACHE_TTL_SEC = 600; // 10 minutes
const STREAM_JIOSAAVN_TTL_SEC = 600; // 10 minutes
const STREAM_YTMUSIC_TTL_SEC = 180; // 3 minutes (signed URLs expire)

function normalizeDedupeToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/\((official|lyric|lyrics|audio|video|full|hd|4k|remix)[^)]*\)/gi, "")
    .replace(/\[(official|lyric|lyrics|audio|video|full|hd|4k|remix)[^\]]*\]/gi, "")
    .replace(/\b(feat|ft)\.?\s+[^-|,]+/gi, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function buildTrackDedupeKey(track: Track): string {
  const titleKey = normalizeDedupeToken(track.title);
  const firstArtist = track.artistName.split(",")[0] ?? track.artistName;
  const artistKey = normalizeDedupeToken(firstArtist);
  return `${titleKey}::${artistKey || "unknown"}`;
}

/**
 * Merges JioSaavn and YouTube Music tracks with deduplication (preferring
 * JioSaavn's 320kbps non-expiring URLs when title+artist match) and gentle
 * interleaving so users see both providers immediately.
 */
export function mergeAndDedupeTracks(
  jiosaavnTracks: Track[],
  ytTracks: Track[],
  limit: number,
): Track[] {
  const seen = new Set<string>();
  const uniqueSaavn: Track[] = [];
  const uniqueYt: Track[] = [];

  for (const track of jiosaavnTracks) {
    const key = buildTrackDedupeKey(track);
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueSaavn.push(track);
  }

  for (const track of ytTracks) {
    const key = buildTrackDedupeKey(track);
    if (seen.has(key)) continue;
    // Also skip YouTube duplicates whose full title closely matches a JioSaavn title + artist prefix.
    const ytTitleNorm = normalizeDedupeToken(track.title);
    const matchesSaavnTitle =
      ytTitleNorm.length >= 6 &&
      uniqueSaavn.some((s) => {
        const sTitle = normalizeDedupeToken(s.title);
        const sArtist = normalizeDedupeToken(s.artistName.split(",")[0] ?? "");
        return (
          sTitle.length >= 4 &&
          ytTitleNorm === sTitle &&
          (!sArtist || normalizeDedupeToken(track.title + " " + track.artistName).includes(sArtist))
        );
      });
    if (matchesSaavnTitle) continue;
    seen.add(key);
    uniqueYt.push(track);
  }

  const merged: Track[] = [];
  let si = 0;
  let yi = 0;
  while (merged.length < limit && (si < uniqueSaavn.length || yi < uniqueYt.length)) {
    // 2 JioSaavn : 1 YouTube Music interleaving for broad catalog + reliable audio.
    if (si < uniqueSaavn.length) merged.push(uniqueSaavn[si++]!);
    if (merged.length < limit && si < uniqueSaavn.length) merged.push(uniqueSaavn[si++]!);
    if (merged.length < limit && yi < uniqueYt.length) merged.push(uniqueYt[yi++]!);
  }

  return merged.slice(0, limit);
}

/**
 * Stably boosts tracks matching preferred language(s) to the top of results
 * without hiding other languages or breaking search response shapes.
 */
export function boostTracksByLanguages(
  tracks: Track[],
  preferredLanguages: string[],
): Track[] {
  const normalized = preferredLanguages
    .map((lang) => lang.trim().toLowerCase())
    .filter(Boolean);
  if (normalized.length === 0 || tracks.length <= 1) return tracks;

  const preferredSet = new Set(normalized);
  const boosted: Track[] = [];
  const rest: Track[] = [];
  for (const track of tracks) {
    if (preferredSet.has(track.language.toLowerCase())) {
      boosted.push(track);
    } else {
      rest.push(track);
    }
  }
  return [...boosted, ...rest];
}

function detectPlaylistProvider(
  id: string,
  explicit?: string,
): { provider: MusicProvider; cleanId: string } {
  if (explicit === "ytmusic") {
    return { provider: "ytmusic", cleanId: id.replace(/^(ytmusic:|yt:)/, "") };
  }
  if (explicit === "jiosaavn") {
    return { provider: "jiosaavn", cleanId: id.replace(/^jiosaavn:/, "") };
  }
  if (id.startsWith("ytmusic:") || id.startsWith("yt:")) {
    return { provider: "ytmusic", cleanId: id.replace(/^(ytmusic:|yt:)/, "") };
  }
  if (id.startsWith("jiosaavn:")) {
    return { provider: "jiosaavn", cleanId: id.replace(/^jiosaavn:/, "") };
  }
  if (/^(PL|RDCLAK|OLAK5uy_|UU|FL)/.test(id)) {
    return { provider: "ytmusic", cleanId: id };
  }
  return { provider: "jiosaavn", cleanId: id };
}

export const musicRoutes: FastifyPluginAsync<MusicRouteOptions> = async (
  app,
  opts,
) => {
  /**
   * GET /api/search?q=<term>&provider=all|jiosaavn|ytmusic&page=1&limit=20&type=songs|all
   */
  app.get<{
    Querystring: Record<string, string | undefined>;
  }>("/api/search", async (request, reply) => {
    const startedAt = Date.now();
    const rawQuery = {
      ...request.query,
      q: request.query.q ?? request.query.query,
    };

    const parsed = SearchQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw new BadRequestError("Invalid search parameters", parsed.error.issues);
    }

    const { q, page, limit, type, provider, lang } = parsed.data;
    const cacheKey = `sg:search:v2:${provider}:${type}:${lang?.toLowerCase() ?? "any"}:${q.toLowerCase()}:${page}:${limit}`;
    const cached = await opts.cache.get<SearchResult>(cacheKey);

    if (cached) {
      reply.header("X-Cache", "HIT");
      reply.header(
        "Cache-Control",
        `public, max-age=${Math.min(opts.defaultTtlSec, 120)}`,
      );
      const body: ApiSuccessBody<SearchResult> = {
        success: true,
        data: cached.value,
        meta: {
          cached: true,
          cacheSource: cached.source,
          provider: provider === "all" ? "dual" : provider,
          tookMs: Date.now() - startedAt,
        },
      };
      return reply.send(body);
    }

    const providersQueried: MusicProvider[] =
      provider === "all" ? ["jiosaavn", "ytmusic"] : [provider];

    const saavnPromise =
      provider === "all" || provider === "jiosaavn"
        ? opts.jiosaavn.search({ q, page, limit, type })
        : Promise.resolve(null);

    const ytPromise =
      provider === "all" || provider === "ytmusic"
        ? opts.ytmusic.search({ q, limit })
        : Promise.resolve(null);

    const [saavnSettled, ytSettled] = await Promise.allSettled([
      saavnPromise,
      ytPromise,
    ]);

    const providerErrors: Partial<Record<MusicProvider, string>> = {};
    let saavnData: SearchResult | null = null;
    let ytData: { tracks: Track[]; playlists: SearchResult["playlists"] } | null = null;

    if (saavnSettled.status === "fulfilled") {
      saavnData = saavnSettled.value;
    } else if (provider === "all" || provider === "jiosaavn") {
      providerErrors.jiosaavn =
        saavnSettled.reason instanceof Error
          ? saavnSettled.reason.message
          : "JioSaavn search failed";
    }

    if (ytSettled.status === "fulfilled") {
      ytData = ytSettled.value;
    } else if (provider === "all" || provider === "ytmusic") {
      providerErrors.ytmusic =
        ytSettled.reason instanceof Error
          ? ytSettled.reason.message
          : "YouTube Music search failed";
    }

    // Fail only if every requested provider errored out.
    const failedAll =
      (provider === "jiosaavn" && saavnSettled.status === "rejected") ||
      (provider === "ytmusic" && ytSettled.status === "rejected") ||
      (provider === "all" &&
        saavnSettled.status === "rejected" &&
        ytSettled.status === "rejected");

    if (failedAll) {
      if (saavnSettled.status === "rejected") throw saavnSettled.reason;
      if (ytSettled.status === "rejected") throw ytSettled.reason;
    }

    const saavnTracks = saavnData?.tracks ?? [];
    const ytTracks = ytData?.tracks ?? [];
    const rawMergedTracks =
      provider === "all"
        ? mergeAndDedupeTracks(saavnTracks, ytTracks, limit)
        : provider === "ytmusic"
          ? ytTracks.slice(0, limit)
          : saavnTracks.slice(0, limit);
    const mergedTracks = lang
      ? boostTracksByLanguages(rawMergedTracks, [lang])
      : rawMergedTracks;

    const mergedPlaylists = [
      ...(saavnData?.playlists ?? []),
      ...(ytData?.playlists ?? []),
    ];

    const result: SearchResult = {
      query: q,
      page,
      limit,
      total: Math.max(saavnData?.total ?? 0, mergedTracks.length),
      tracks: mergedTracks,
      albums: saavnData?.albums ?? [],
      artists: saavnData?.artists ?? [],
      playlists: mergedPlaylists,
      providersQueried,
      ...(Object.keys(providerErrors).length > 0 ? { providerErrors } : {}),
    };

    if (mergedTracks.length > 0 || mergedPlaylists.length > 0) {
      await opts.cache.set(cacheKey, result, opts.defaultTtlSec);
    }

    reply.header("X-Cache", "MISS");
    reply.header(
      "Cache-Control",
      `public, max-age=${Math.min(opts.defaultTtlSec, 120)}`,
    );
    const body: ApiSuccessBody<SearchResult> = {
      success: true,
      data: result,
      meta: {
        cached: false,
        cacheSource: "none",
        provider: provider === "all" ? "dual" : provider,
        tookMs: Date.now() - startedAt,
      },
    };
    return reply.send(body);
  });

  /**
   * GET /api/stream/:provider/:id
   * Dynamically resolves a fresh playable audio stream URL so expiring CDN links never break playback.
   */
  app.get<{ Params: { provider: string; id: string } }>(
    "/api/stream/:provider/:id",
    async (request, reply) => {
      const startedAt = Date.now();
      const providerParsed = MusicProviderSchema.safeParse(request.params.provider);
      if (!providerParsed.success) {
        throw new BadRequestError("Provider must be 'jiosaavn' or 'ytmusic'");
      }
      const id = request.params.id?.trim();
      if (!id || !/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
        throw new BadRequestError("Invalid track ID format");
      }

      const provider = providerParsed.data;
      const cacheKey = `sg:stream:${provider}:${id}`;
      const cached = await opts.cache.get<StreamResolution>(cacheKey);

      if (cached) {
        reply.header("X-Cache", "HIT");
        reply.header("Cache-Control", "public, max-age=120");
        const body: ApiSuccessBody<StreamResolution> = {
          success: true,
          data: cached.value,
          meta: {
            cached: true,
            cacheSource: cached.source,
            provider,
            tookMs: Date.now() - startedAt,
          },
        };
        return reply.send(body);
      }

      let resolution: StreamResolution;
      if (provider === "ytmusic") {
        resolution = await opts.ytmusic.getStreamUrl(id);
      } else {
        const track = await opts.jiosaavn.getSongById(id);
        const bestUri =
          track.streamUrls.find((s) => s.quality === "320kbps")?.url ??
          track.streamUrls[0]?.url;
        if (!bestUri) {
          throw new BadRequestError(`No playable stream available for "${id}"`);
        }
        resolution = {
          provider: "jiosaavn",
          id,
          uri: bestUri,
          streamUrls: track.streamUrls,
          mimeType: "audio/mp4",
          expiresAt: null,
        };
      }

      await opts.cache.set(
        cacheKey,
        resolution,
        provider === "ytmusic" ? STREAM_YTMUSIC_TTL_SEC : STREAM_JIOSAAVN_TTL_SEC,
      );

      reply.header("X-Cache", "MISS");
      reply.header("Cache-Control", "public, max-age=120");
      const body: ApiSuccessBody<StreamResolution> = {
        success: true,
        data: resolution,
        meta: {
          cached: false,
          cacheSource: "none",
          provider,
          tookMs: Date.now() - startedAt,
        },
      };
      return reply.send(body);
    },
  );

  /**
   * GET /api/playlist/:id?provider=jiosaavn|ytmusic
   * Fetches full tracklists for JioSaavn or YouTube Music playlists.
   */
  app.get<{
    Params: { id: string };
    Querystring: { provider?: string };
  }>("/api/playlist/:id", async (request, reply) => {
    const startedAt = Date.now();
    const rawId = request.params.id?.trim();
    if (!rawId || !/^(ytmusic:|yt:|jiosaavn:)?[a-zA-Z0-9_-]{1,128}$/.test(rawId)) {
      throw new BadRequestError("Invalid playlist ID format");
    }

    const { provider, cleanId } = detectPlaylistProvider(
      rawId,
      request.query.provider,
    );
    const cacheKey = `sg:playlist:${provider}:${cleanId}`;
    const cached = await opts.cache.get<RemotePlaylistDetail>(cacheKey);

    if (cached) {
      reply.header("X-Cache", "HIT");
      reply.header("Cache-Control", "public, max-age=300");
      const body: ApiSuccessBody<RemotePlaylistDetail> = {
        success: true,
        data: cached.value,
        meta: {
          cached: true,
          cacheSource: cached.source,
          provider,
          tookMs: Date.now() - startedAt,
        },
      };
      return reply.send(body);
    }

    const detail =
      provider === "ytmusic"
        ? await opts.ytmusic.getPlaylistById(cleanId)
        : await opts.jiosaavn.getPlaylistById(cleanId);

    await opts.cache.set(cacheKey, detail, PLAYLIST_CACHE_TTL_SEC);

    reply.header("X-Cache", "MISS");
    reply.header("Cache-Control", "public, max-age=300");
    const body: ApiSuccessBody<RemotePlaylistDetail> = {
      success: true,
      data: detail,
      meta: {
        cached: false,
        cacheSource: "none",
        provider,
        tookMs: Date.now() - startedAt,
      },
    };
    return reply.send(body);
  });

  /**
   * GET /api/song/:id
   * Supports bare JioSaavn IDs and prefixed `ytmusic:<videoId>` IDs.
   */
  app.get<{ Params: { id: string } }>("/api/song/:id", async (request, reply) => {
    const startedAt = Date.now();
    const rawId = request.params.id?.trim();
    if (!rawId || !/^(ytmusic:)?[a-zA-Z0-9_-]{1,64}$/.test(rawId)) {
      throw new BadRequestError("Invalid song ID format");
    }

    const isYt = rawId.startsWith("ytmusic:");
    const cleanId = isYt ? rawId.slice("ytmusic:".length) : rawId;
    const provider: MusicProvider = isYt ? "ytmusic" : "jiosaavn";
    const cacheKey = `sg:song:${provider}:${cleanId}`;
    const cached = await opts.cache.get<Track>(cacheKey);

    if (cached) {
      reply.header("X-Cache", "HIT");
      reply.header("Cache-Control", "public, max-age=300");
      const body: ApiSuccessBody<Track> = {
        success: true,
        data: cached.value,
        meta: {
          cached: true,
          cacheSource: cached.source,
          provider,
          tookMs: Date.now() - startedAt,
        },
      };
      return reply.send(body);
    }

    const track = isYt
      ? await opts.ytmusic.getTrackById(cleanId)
      : await opts.jiosaavn.getSongById(cleanId);
    await opts.cache.set(
      cacheKey,
      track,
      isYt ? STREAM_YTMUSIC_TTL_SEC : SONG_CACHE_TTL_SEC,
    );

    reply.header("X-Cache", "MISS");
    reply.header("Cache-Control", "public, max-age=300");
    const body: ApiSuccessBody<Track> = {
      success: true,
      data: track,
      meta: {
        cached: false,
        cacheSource: "none",
        provider,
        tookMs: Date.now() - startedAt,
      },
    };
    return reply.send(body);
  });

  /**
   * GET /api/trending?language=hindi&limit=20
   * Returns both `tracks` and `featuredPlaylists`/`playlists`.
   */
  app.get<{
    Querystring: Record<string, string | undefined>;
  }>("/api/trending", async (request, reply) => {
    const startedAt = Date.now();
    const parsed = TrendingQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      throw new BadRequestError(
        "Invalid trending parameters",
        parsed.error.issues,
      );
    }

    const { language, limit } = parsed.data;
    const cacheKey = `sg:trending:v2:${opts.jiosaavn.providerName}:${language}:${limit}`;
    const cached = await opts.cache.get<TrendingFeed>(cacheKey);

    if (cached) {
      reply.header("X-Cache", "HIT");
      reply.header("Cache-Control", "public, max-age=300");
      const body: ApiSuccessBody<TrendingFeed> = {
        success: true,
        data: cached.value,
        meta: {
          cached: true,
          cacheSource: cached.source,
          provider: opts.jiosaavn.providerName,
          tookMs: Date.now() - startedAt,
        },
      };
      return reply.send(body);
    }

    const feed = await opts.jiosaavn.getTrending(language, limit);
    await opts.cache.set(cacheKey, feed, TRENDING_CACHE_TTL_SEC);

    reply.header("X-Cache", "MISS");
    reply.header("Cache-Control", "public, max-age=300");
    const body: ApiSuccessBody<TrendingFeed> = {
      success: true,
      data: feed,
      meta: {
        cached: false,
        cacheSource: "none",
        provider: opts.jiosaavn.providerName,
        tookMs: Date.now() - startedAt,
      },
    };
    return reply.send(body);
  });
};
