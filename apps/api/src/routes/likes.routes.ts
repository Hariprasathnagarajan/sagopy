import type { FastifyPluginAsync } from "fastify";
import { prisma } from "@sagopy/db";
import {
  PaginationQuerySchema,
  ToggleLikeSchema,
  type ApiSuccessBody,
  type PaginatedLikes,
  type ToggleLikeResponse,
} from "@sagopy/shared";
import { requireAuth } from "../lib/auth.js";
import { BadRequestError } from "../lib/errors.js";
import {
  toLibraryTrack,
  upsertCanonicalTrack,
} from "../services/track-sync.service.js";

export const likesRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("preHandler", requireAuth);

  app.get<{ Querystring: Record<string, string | undefined> }>(
    "/api/likes",
    async (request, reply) => {
      const parsed = PaginationQuerySchema.safeParse(request.query);
      if (!parsed.success) {
        throw new BadRequestError("Invalid pagination parameters", parsed.error.issues);
      }

      const { page, limit } = parsed.data;
      const skip = (page - 1) * limit;

      const [rows, total] = await Promise.all([
        prisma.likedSong.findMany({
          where: { userId: request.user.id },
          orderBy: { likedAt: "desc" },
          skip,
          take: limit,
          include: { track: true },
        }),
        prisma.likedSong.count({ where: { userId: request.user.id } }),
      ]);

      const body: ApiSuccessBody<PaginatedLikes> = {
        success: true,
        data: {
          items: rows.map((row) => ({
            likedAt: row.likedAt.toISOString(),
            track: toLibraryTrack(row.track),
          })),
          page,
          limit,
          total,
        },
      };
      return reply.send(body);
    },
  );

  app.post("/api/likes/toggle", async (request, reply) => {
    const parsed = ToggleLikeSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new BadRequestError("Invalid like payload", parsed.error.issues);
    }

    const track = await upsertCanonicalTrack(parsed.data.track);
    const key = { userId: request.user.id, trackId: track.id };
    const existing = await prisma.likedSong.findUnique({
      where: { userId_trackId: key },
    });

    let liked: boolean;
    if (existing) {
      await prisma.likedSong.delete({ where: { userId_trackId: key } });
      liked = false;
    } else {
      await prisma.likedSong.create({ data: key });
      liked = true;
    }

    const body: ApiSuccessBody<ToggleLikeResponse> = {
      success: true,
      data: {
        liked,
        jiosaavnId: track.jiosaavnId,
        trackId: track.id,
      },
    };
    return reply.send(body);
  });
};
