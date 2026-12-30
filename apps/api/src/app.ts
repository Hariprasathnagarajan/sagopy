import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import fastifyJwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyInstance } from "fastify";
import { ZodError } from "zod";
import type { ApiErrorBody } from "@sagopy/shared";
import type { AppEnv } from "./config/env.js";
import { AppError } from "./lib/errors.js";
import { CacheService } from "./services/cache.service.js";
import { JioSaavnService } from "./services/jiosaavn.service.js";
import { YTMusicService } from "./services/ytmusic.service.js";
import { healthRoutes } from "./routes/health.routes.js";
import { musicRoutes } from "./routes/music.routes.js";
import { authRoutes } from "./routes/auth.routes.js";
import { likesRoutes } from "./routes/likes.routes.js";
import { playlistsRoutes } from "./routes/playlists.routes.js";
import { historyRoutes } from "./routes/history.routes.js";
import { realtimeRoutes } from "./routes/realtime.routes.js";
import { profileRoutes } from "./routes/profile.routes.js";
import { devicesRoutes } from "./routes/devices.routes.js";
import { playbackRoutes } from "./routes/playback.routes.js";

export interface BuiltApp {
  app: FastifyInstance;
  cache: CacheService;
}

export async function buildApp(env: AppEnv): Promise<BuiltApp> {
  const app = Fastify({
    logger:
      env.NODE_ENV === "test"
        ? false
        : {
            level: env.NODE_ENV === "production" ? "info" : "debug",
          },
    trustProxy: true,
  });

  await app.register(helmet, {
    crossOriginResourcePolicy: { policy: "cross-origin" },
  });

  const allowlist = env.corsOriginList.filter((origin) => origin !== "*");
  await app.register(cors, {
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      const normalizedOrigin = origin.replace(/\/+$/, "");
      if (allowlist.includes(normalizedOrigin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["X-Cache"],
  });

  await app.register(fastifyJwt, {
    secret: env.JWT_SECRET,
    sign: {
      expiresIn: env.JWT_EXPIRES_IN,
    },
  });

  await app.register(rateLimit, {
    max: env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_WINDOW,
  });

  const cache = new CacheService({
    redisUrl: env.REDIS_URL,
    defaultTtlSec: env.CACHE_DEFAULT_TTL_SEC,
    maxEntries: env.CACHE_MAX_ENTRIES,
  });
  const jiosaavn = new JioSaavnService(env);
  const ytmusic = new YTMusicService(env);

  app.setNotFoundHandler((request, reply) => {
    const body: ApiErrorBody = {
      success: false,
      error: {
        code: "NOT_FOUND",
        message: `Route ${request.method} ${request.url} not found`,
      },
    };
    return reply.status(404).send(body);
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      const body: ApiErrorBody = {
        success: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
      };
      return reply.status(error.statusCode).send(body);
    }

    if (error instanceof ZodError) {
      const body: ApiErrorBody = {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Request validation failed",
          details: error.issues,
        },
      };
      return reply.status(400).send(body);
    }

    const statusCode =
      typeof (error as { statusCode?: number }).statusCode === "number"
        ? (error as { statusCode: number }).statusCode
        : 500;

    request.log.error({ err: error }, "Unhandled request error");
    const body: ApiErrorBody = {
      success: false,
      error: {
        code: statusCode === 429 ? "RATE_LIMITED" : "INTERNAL_ERROR",
        message:
          statusCode === 429
            ? "Too many requests — please slow down"
            : env.NODE_ENV === "production"
              ? "An unexpected server error occurred"
              : error instanceof Error
                ? error.message
                : "Internal error",
      },
    };
    return reply.status(statusCode).send(body);
  });

  await app.register(healthRoutes, { cache, jiosaavn });
  await app.register(musicRoutes, {
    cache,
    jiosaavn,
    ytmusic,
    defaultTtlSec: env.CACHE_DEFAULT_TTL_SEC,
  });
  await app.register(authRoutes);
  await app.register(likesRoutes);
  await app.register(playlistsRoutes);
  await app.register(historyRoutes);
  await app.register(realtimeRoutes);
  await app.register(profileRoutes);
  await app.register(devicesRoutes);
  await app.register(playbackRoutes);

  app.addHook("onClose", async () => {
    await cache.close();
  });

  return { app, cache };
}
