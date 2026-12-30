import type { FastifyPluginAsync } from "fastify";
import type { ApiSuccessBody, RealtimeTokenResponse } from "@sagopy/shared";
import { requireAuth } from "../lib/auth.js";
import { issueRealtimeToken } from "../lib/realtime.js";

export const realtimeRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    "/api/realtime/token",
    { preHandler: requireAuth },
    async (_request, reply) => {
      const data = issueRealtimeToken();
      const body: ApiSuccessBody<RealtimeTokenResponse> = {
        success: true,
        data,
      };
      return reply.send(body);
    },
  );
};
