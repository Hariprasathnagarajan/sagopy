import type { FastifyPluginAsync } from "fastify";
import { prisma } from "@sagopy/db";
import {
  LogHistorySchema,
  PaginationQuerySchema,
  type ApiSuccessBody,
  type HistoryEntry,
} from "@sagopy/shared";
import { requireAuth } from "../lib/auth.js";
import { BadRequestError } from "../lib/errors.js";
import {
  toLibraryTrack,
  upsertCanonicalTrack,
} from "../services/track-sync.service.js";

export const historyRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("preHandler", requireAuth);

  app.get<{ Querystring: Record<string, string | undefined> }>(
    "/api/history",
    async (request, reply) => {
      const parsed = PaginationQuerySchema.safeParse(request.query);
      if (!parsed.success) {
        throw new BadRequestError("Invalid pagination parameters", parsed.error.issues);
      }

      const { page, limit } = parsed.data;
      const skip = (page - 1) * limit;

      const rows = await prisma.listeningHistory.findMany({
        where: { userId: request.user.id },
        orderBy: { playedAt: "desc" },
        skip,
        take: limit,
        include: { track: true },
      });

      const body: ApiSuccessBody<HistoryEntry[]> = {
        success: true,
        data: rows.map((row) => ({
          id: row.id,
          playedAt: row.playedAt.toISOString(),
          durationPlayedSec: row.listenedSec,
          completed: row.completed,
          source: row.source,
          track: toLibraryTrack(row.track),
        })),
      };
      return reply.send(body);
    },
  );

  app.post("/api/history", async (request, reply) => {
    const parsed = LogHistorySchema.safeParse(request.body);
    if (!parsed.success) {
      throw new BadRequestError("Invalid history payload", parsed.error.issues);
    }

    const track = await upsertCanonicalTrack(parsed.data.track);
    const created = await prisma.listeningHistory.create({
      data: {
        userId: request.user.id,
        trackId: track.id,
        source: parsed.data.source,
        listenedSec: parsed.data.durationPlayedSec,
        completed: parsed.data.completed,
      },
    });

    const body: ApiSuccessBody<HistoryEntry> = {
      success: true,
      data: {
        id: created.id,
        playedAt: created.playedAt.toISOString(),
        durationPlayedSec: created.listenedSec,
        completed: created.completed,
        source: created.source,
        track: toLibraryTrack(track),
      },
    };
    return reply.status(201).send(body);
  });
};
