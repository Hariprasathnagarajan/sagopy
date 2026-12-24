import type { FastifyPluginAsync } from "fastify";
import {
  SearchQuerySchema,
  TrendingQuerySchema,
  type ApiSuccessBody,
  type SearchResult,
  type Track,
  type TrendingFeed,
} from "@sagopy/shared";
import { BadRequestError } from "../lib/errors.js";
import type { CacheService } from "../services/cache.service.js";
import type { JioSaavnService } from "../services/jiosaavn.service.js";

export interface MusicRouteOptions {
  cache: CacheService;
  jiosaavn: JioSaavnService;
  defaultTtlSec: number;
}

const SONG_CACHE_TTL_SEC = 1800; // 30 minutes
const TRENDING_CACHE_TTL_SEC = 600; // 10 minutes

export const musicRoutes: FastifyPluginAsync<MusicRouteOptions> = async (
  app,
  opts,
) => {
  /**
   * GET /api/search?q=<term>&page=1&limit=20&type=songs|all
   * Also accepts `?query=` as an ergonomic alias for `?q=`.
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

    const { q, page, limit, type } = parsed.data;
    const cacheKey = `sg:search:${opts.jiosaavn.providerName}:${type}:${q.toLowerCase()}:${page}:${limit}`;
    const cached = await opts.cache.get<SearchResult>(cacheKey);

    if (cached) {
      reply.header("X-Cache", "HIT");
      reply.header("Cache-Control", `public, max-age=${Math.min(opts.defaultTtlSec, 120)}`);
      const body: ApiSuccessBody<SearchResult> = {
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

    const result = await opts.jiosaavn.search({ q, page, limit, type });
    await opts.cache.set(cacheKey, result, opts.defaultTtlSec);

    reply.header("X-Cache", "MISS");
    reply.header("Cache-Control", `public, max-age=${Math.min(opts.defaultTtlSec, 120)}`);
    const body: ApiSuccessBody<SearchResult> = {
      success: true,
      data: result,
      meta: {
        cached: false,
        cacheSource: "none",
        provider: opts.jiosaavn.providerName,
        tookMs: Date.now() - startedAt,
      },
    };
    return reply.send(body);
  });

  /**
   * GET /api/song/:id
   */
  app.get<{ Params: { id: string } }>("/api/song/:id", async (request, reply) => {
    const startedAt = Date.now();
    const id = request.params.id?.trim();
    if (!id || !/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
      throw new BadRequestError("Invalid song ID format");
    }

    const cacheKey = `sg:song:${opts.jiosaavn.providerName}:${id}`;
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
          provider: opts.jiosaavn.providerName,
          tookMs: Date.now() - startedAt,
        },
      };
      return reply.send(body);
    }

    const track = await opts.jiosaavn.getSongById(id);
    await opts.cache.set(cacheKey, track, SONG_CACHE_TTL_SEC);

    reply.header("X-Cache", "MISS");
    reply.header("Cache-Control", "public, max-age=300");
    const body: ApiSuccessBody<Track> = {
      success: true,
      data: track,
      meta: {
        cached: false,
        cacheSource: "none",
        provider: opts.jiosaavn.providerName,
        tookMs: Date.now() - startedAt,
      },
    };
    return reply.send(body);
  });

  /**
   * GET /api/trending?language=hindi&limit=20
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
    const cacheKey = `sg:trending:${opts.jiosaavn.providerName}:${language}:${limit}`;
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
