import type { FastifyPluginAsync } from "fastify";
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
    return reply.send({
      success: true,
      data: {
        status: "ok",
        service: "sagopy-api",
        provider: opts.jiosaavn.providerName,
        providers: ["jiosaavn", "ytmusic"],
        uptimeSec: Math.round(process.uptime()),
        cache: opts.cache.getStats(),
      },
    });
  });
};
