import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@sagopy/db";
import {
  AddPlaylistTrackSchema,
  CreatePlaylistSchema,
  ReorderPlaylistTracksSchema,
  UpdatePlaylistSchema,
  type ApiSuccessBody,
  type PlaylistDetail,
  type PlaylistSummary,
} from "@sagopy/shared";
import { requireAuth } from "../lib/auth.js";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../lib/errors.js";
import {
  toLibraryTrack,
  upsertCanonicalTrack,
} from "../services/track-sync.service.js";

const UuidSchema = z.string().uuid("Invalid identifier format");

async function assertPlaylistOwner(playlistId: string, userId: string) {
  const validId = UuidSchema.safeParse(playlistId);
  if (!validId.success) {
    throw new BadRequestError("Invalid playlist ID format");
  }
  const playlist = await prisma.playlist.findUnique({
    where: { id: validId.data },
  });
  if (!playlist) {
    throw new NotFoundError("Playlist not found");
  }
  if (playlist.userId !== userId) {
    throw new ForbiddenError("You do not own this playlist");
  }
  return playlist;
}

export const playlistsRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("preHandler", requireAuth);

  app.get("/api/playlists", async (request, reply) => {
    const rows = await prisma.playlist.findMany({
      where: { userId: request.user.id },
      orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
      include: { _count: { select: { tracks: true } } },
    });

    const data: PlaylistSummary[] = rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      coverUrl: row.coverUrl,
      isPublic: row.isPublic,
      trackCount: row._count.tracks,
      updatedAt: row.updatedAt.toISOString(),
    }));

    const body: ApiSuccessBody<PlaylistSummary[]> = { success: true, data };
    return reply.send(body);
  });

  app.post("/api/playlists", async (request, reply) => {
    const parsed = CreatePlaylistSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new BadRequestError("Invalid playlist payload", parsed.error.issues);
    }

    const created = await prisma.playlist.create({
      data: {
        userId: request.user.id,
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        isPublic: parsed.data.isPublic,
      },
      include: { _count: { select: { tracks: true } } },
    });

    const body: ApiSuccessBody<PlaylistSummary> = {
      success: true,
      data: {
        id: created.id,
        name: created.name,
        description: created.description,
        coverUrl: created.coverUrl,
        isPublic: created.isPublic,
        trackCount: created._count.tracks,
        updatedAt: created.updatedAt.toISOString(),
      },
    };
    return reply.status(201).send(body);
  });

  app.get<{ Params: { id: string } }>("/api/playlists/:id", async (request, reply) => {
    const playlist = await assertPlaylistOwner(request.params.id, request.user.id);
    const items = await prisma.playlistTrack.findMany({
      where: { playlistId: playlist.id },
      orderBy: [{ position: "asc" }, { addedAt: "asc" }],
      include: { track: true },
    });

    const body: ApiSuccessBody<PlaylistDetail> = {
      success: true,
      data: {
        id: playlist.id,
        name: playlist.name,
        description: playlist.description,
        coverUrl: playlist.coverUrl,
        isPublic: playlist.isPublic,
        trackCount: items.length,
        updatedAt: playlist.updatedAt.toISOString(),
        tracks: items.map((item) => ({
          position: item.position,
          addedAt: item.addedAt.toISOString(),
          track: toLibraryTrack(item.track),
        })),
      },
    };
    return reply.send(body);
  });

  app.patch<{ Params: { id: string } }>("/api/playlists/:id", async (request, reply) => {
    const playlist = await assertPlaylistOwner(request.params.id, request.user.id);
    const parsed = UpdatePlaylistSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new BadRequestError("Invalid playlist update payload", parsed.error.issues);
    }

    const updated = await prisma.playlist.update({
      where: { id: playlist.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description }
          : {}),
        ...(parsed.data.coverUrl !== undefined
          ? { coverUrl: parsed.data.coverUrl }
          : {}),
        ...(parsed.data.isPublic !== undefined
          ? { isPublic: parsed.data.isPublic }
          : {}),
      },
      include: { _count: { select: { tracks: true } } },
    });

    const body: ApiSuccessBody<PlaylistSummary> = {
      success: true,
      data: {
        id: updated.id,
        name: updated.name,
        description: updated.description,
        coverUrl: updated.coverUrl,
        isPublic: updated.isPublic,
        trackCount: updated._count.tracks,
        updatedAt: updated.updatedAt.toISOString(),
      },
    };
    return reply.send(body);
  });

  app.delete<{ Params: { id: string } }>("/api/playlists/:id", async (request, reply) => {
    const playlist = await assertPlaylistOwner(request.params.id, request.user.id);
    await prisma.playlist.delete({ where: { id: playlist.id } });
    return reply.send({ success: true, data: { deleted: true, id: playlist.id } });
  });

  app.post<{ Params: { id: string } }>(
    "/api/playlists/:id/tracks",
    async (request, reply) => {
      const playlist = await assertPlaylistOwner(request.params.id, request.user.id);
      const parsed = AddPlaylistTrackSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new BadRequestError("Invalid track payload", parsed.error.issues);
      }

      const track = await upsertCanonicalTrack(parsed.data.track);
      const existing = await prisma.playlistTrack.findUnique({
        where: {
          playlistId_trackId: {
            playlistId: playlist.id,
            trackId: track.id,
          },
        },
      });

      if (existing) {
        return reply.send({
          success: true,
          data: {
            added: false,
            position: existing.position,
            track: toLibraryTrack(track),
          },
        });
      }

      const last = await prisma.playlistTrack.findFirst({
        where: { playlistId: playlist.id },
        orderBy: { position: "desc" },
        select: { position: true },
      });
      const nextPosition = (last?.position ?? -1) + 1;

      await prisma.$transaction([
        prisma.playlistTrack.create({
          data: {
            playlistId: playlist.id,
            trackId: track.id,
            position: nextPosition,
          },
        }),
        prisma.playlist.update({
          where: { id: playlist.id },
          data: {
            coverUrl: playlist.coverUrl ?? track.imageUrl ?? null,
          },
        }),
      ]);

      return reply.status(201).send({
        success: true,
        data: {
          added: true,
          position: nextPosition,
          track: toLibraryTrack(track),
        },
      });
    },
  );

  app.delete<{ Params: { id: string; trackId: string } }>(
    "/api/playlists/:id/tracks/:trackId",
    async (request, reply) => {
      const playlist = await assertPlaylistOwner(request.params.id, request.user.id);
      const rawTrackId = request.params.trackId.trim();
      const isUuid = UuidSchema.safeParse(rawTrackId).success;

      let targetTrackId = rawTrackId;
      if (!isUuid) {
        const trackRow = await prisma.track.findUnique({
          where: { jiosaavnId: rawTrackId },
          select: { id: true },
        });
        if (!trackRow) {
          throw new NotFoundError("Track not found in playlist");
        }
        targetTrackId = trackRow.id;
      }

      const deleted = await prisma.playlistTrack.deleteMany({
        where: {
          playlistId: playlist.id,
          trackId: targetTrackId,
        },
      });
      if (deleted.count === 0) {
        throw new NotFoundError("Track not found in playlist");
      }

      return reply.send({
        success: true,
        data: { removed: true, trackId: targetTrackId },
      });
    },
  );

  app.patch<{ Params: { id: string } }>(
    "/api/playlists/:id/reorder",
    async (request, reply) => {
      const playlist = await assertPlaylistOwner(request.params.id, request.user.id);
      const parsed = ReorderPlaylistTracksSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new BadRequestError("Invalid reorder payload", parsed.error.issues);
      }

      const uniqueIds = Array.from(new Set(parsed.data.trackIds));
      await prisma.$transaction(
        uniqueIds.map((trackId, index) =>
          prisma.playlistTrack.updateMany({
            where: { playlistId: playlist.id, trackId },
            data: { position: index },
          }),
        ),
      );

      return reply.send({
        success: true,
        data: { reordered: true, count: uniqueIds.length },
      });
    },
  );
};
