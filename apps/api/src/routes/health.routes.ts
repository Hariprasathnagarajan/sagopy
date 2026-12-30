import type { FastifyPluginAsync } from "fastify";
import { getRealtimeTransport } from "../lib/realtime.js";
import type { CacheService } from "../services/cache.service.js";
import type { JioSaavnService } from "../services/jiosaavn.service.js";

export interface HealthRouteOptions {
  cache: CacheService;
  jiosaavn: JioSaavnService;
}

export const healthRoutes: FastifyPluginAsync<HealthRouteOptions> = async (
  app,
  opts,
) => {
  app.get("/api/health", async (_request, reply) => {
    const realtimeTransport = getRealtimeTransport();
    const serverNowMs = Date.now();
    return reply.send({
      success: true,
      ok: true,
      realtimeTransport,
      serverNowMs,
      data: {
        ok: true,
        status: "ok",
        service: "sagopy-api",
        provider: opts.jiosaavn.providerName,
        providers: ["jiosaavn", "ytmusic"],
        realtimeTransport,
        serverNowMs,
        uptimeSec: Math.round(process.uptime()),
        cache: opts.cache.getStats(),
      },
    });
  });
};
