import type { FastifyPluginAsync } from "fastify";
import { prisma, Prisma } from "@sagopy/db";
import {
  PlaybackCommandPayloadSchema,
  TransferPlaybackSchema,
  type ApiSuccessBody,
  type PlaybackRate,
  type PlaybackStateDTO,
  type RepeatMode,
  type TrackSnapshot,
} from "@sagopy/shared";
import { requireAuth } from "../lib/auth.js";
import {
  AppError,
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../lib/errors.js";
import { getRealtimeTransport } from "../lib/realtime.js";

class VersionConflictError extends AppError {
  constructor(message: string, details?: unknown) {
    super(message, 409, "VERSION_CONFLICT", details);
  }
}

function normalizeRate(rate: number): PlaybackRate {
  const allowed: PlaybackRate[] = [0.5, 0.75, 1, 1.25, 1.5, 2];
  return allowed.includes(rate as PlaybackRate) ? (rate as PlaybackRate) : 1;
}

function normalizeRepeat(mode: string): RepeatMode {
  return mode === "all" || mode === "one" ? mode : "off";
}

function toPlaybackStateDTO(row: {
  userId: string;
  activeDeviceId: string | null;
  trackSnapshot: Prisma.JsonValue | null;
  queueJson: Prisma.JsonValue;
  isPlaying: boolean;
  positionMs: bigint;
  updatedAtMs: bigint;
  volume: number;
  isMuted: boolean;
  isShuffled: boolean;
  repeatMode: string;
  playbackRate: number;
  version: number;
}): PlaybackStateDTO {
  const queue = Array.isArray(row.queueJson)
    ? (row.queueJson as unknown as TrackSnapshot[])
    : [];
  const trackSnapshot =
    row.trackSnapshot && typeof row.trackSnapshot === "object" && !Array.isArray(row.trackSnapshot)
      ? (row.trackSnapshot as unknown as TrackSnapshot)
      : null;

  return {
    userId: row.userId,
    activeDeviceId: row.activeDeviceId,
    trackSnapshot,
    queue,
    isPlaying: row.isPlaying,
    positionMs: Number(row.positionMs),
    updatedAtMs: Number(row.updatedAtMs),
    volume: row.volume,
    isMuted: row.isMuted,
    isShuffled: row.isShuffled,
    repeatMode: normalizeRepeat(row.repeatMode),
    playbackRate: normalizeRate(row.playbackRate),
    version: row.version,
    serverNowMs: Date.now(),
    realtimeTransport: getRealtimeTransport(),
  };
}

export const playbackRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("preHandler", requireAuth);

  app.get("/api/playback/state", async (request, reply) => {
    const nowMs = BigInt(Date.now());
    const state = await prisma.playbackState.upsert({
      where: { userId: request.user.id },
      create: {
        userId: request.user.id,
        updatedAtMs: nowMs,
      },
      update: {},
    });

    const body: ApiSuccessBody<PlaybackStateDTO> = {
      success: true,
      data: toPlaybackStateDTO(state),
    };
    return reply.send(body);
  });

  app.post("/api/playback/command", async (request, reply) => {
    const parsed = PlaybackCommandPayloadSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new BadRequestError("Invalid playback command payload", parsed.error.issues);
    }

    const cmd = parsed.data;
    const nowMs = BigInt(Date.now());

    const updated = await prisma.$transaction(async (tx) => {
      const current = await tx.playbackState.upsert({
        where: { userId: request.user.id },
        create: {
          userId: request.user.id,
          updatedAtMs: nowMs,
        },
        update: {},
      });

      if (current.lastCommandId === cmd.commandId) {
        return current;
      }

      if (
        cmd.expectedVersion !== undefined &&
        cmd.expectedVersion !== current.version
      ) {
        throw new VersionConflictError(
          `Playback state version conflict (expected ${cmd.expectedVersion}, actual ${current.version})`,
          { currentVersion: current.version },
        );
      }

      const data: Prisma.PlaybackStateUpdateInput = {
        version: { increment: 1 },
        lastCommandId: cmd.commandId,
        updatedAtMs: nowMs,
      };

      if (cmd.deviceId) {
        data.activeDeviceId = cmd.deviceId;
      }

      switch (cmd.type) {
        case "PLAY":
          data.isPlaying = cmd.isPlaying ?? true;
          if (cmd.trackSnapshot !== undefined) {
            data.trackSnapshot =
              cmd.trackSnapshot === null
                ? Prisma.JsonNull
                : (cmd.trackSnapshot as unknown as Prisma.InputJsonValue);
          }
          if (cmd.queue !== undefined) {
            data.queueJson = cmd.queue as unknown as Prisma.InputJsonValue;
          }
          data.positionMs =
            cmd.positionMs !== undefined
              ? BigInt(Math.round(cmd.positionMs))
              : BigInt(0);
          break;
        case "PAUSE":
          data.isPlaying = false;
          if (cmd.positionMs !== undefined) {
            data.positionMs = BigInt(Math.round(cmd.positionMs));
          }
          break;
        case "RESUME":
          data.isPlaying = true;
          if (cmd.positionMs !== undefined) {
            data.positionMs = BigInt(Math.round(cmd.positionMs));
          }
          break;
        case "SEEK":
        case "SYNC_POSITION":
          if (cmd.positionMs !== undefined) {
            data.positionMs = BigInt(Math.round(cmd.positionMs));
          }
          if (cmd.isPlaying !== undefined) {
            data.isPlaying = cmd.isPlaying;
          }
          if (cmd.trackSnapshot !== undefined) {
            data.trackSnapshot =
              cmd.trackSnapshot === null
                ? Prisma.JsonNull
                : (cmd.trackSnapshot as unknown as Prisma.InputJsonValue);
          }
          break;
        case "SET_QUEUE":
          if (cmd.queue !== undefined) {
            data.queueJson = cmd.queue as unknown as Prisma.InputJsonValue;
          }
          break;
        case "SET_VOLUME":
          if (cmd.volume !== undefined) data.volume = cmd.volume;
          if (cmd.isMuted !== undefined) data.isMuted = cmd.isMuted;
          break;
        case "SET_MUTE":
          if (cmd.isMuted !== undefined) data.isMuted = cmd.isMuted;
          break;
        case "SET_SHUFFLE":
          if (cmd.isShuffled !== undefined) data.isShuffled = cmd.isShuffled;
          break;
        case "SET_REPEAT":
          if (cmd.repeatMode !== undefined) data.repeatMode = cmd.repeatMode;
          break;
        case "SET_RATE":
          if (cmd.playbackRate !== undefined) data.playbackRate = cmd.playbackRate;
          break;
      }

      if (cmd.deviceId) {
        await tx.userDevice.updateMany({
          where: { userId: request.user.id },
          data: { isActive: false },
        });
        await tx.userDevice.updateMany({
          where: { userId: request.user.id, id: cmd.deviceId },
          data: { isActive: true, isOnline: true, lastSeenAt: new Date() },
        });
      }

      return tx.playbackState.update({
        where: { userId: request.user.id },
        data,
      });
    });

    const body: ApiSuccessBody<PlaybackStateDTO> = {
      success: true,
      data: toPlaybackStateDTO(updated),
    };
    return reply.send(body);
  });

  app.post("/api/playback/transfer", async (request, reply) => {
    const parsed = TransferPlaybackSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new BadRequestError("Invalid playback transfer payload", parsed.error.issues);
    }

    const input = parsed.data;
    const now = new Date();
    const nowMs = BigInt(now.getTime());

    const updatedState = await prisma.$transaction(async (tx) => {
      const targetDevice = await tx.userDevice.findUnique({
        where: { id: input.targetDeviceId },
      });
      if (!targetDevice) {
        throw new NotFoundError("Target device not found");
      }
      if (targetDevice.userId !== request.user.id) {
        throw new ForbiddenError("You do not own the target device");
      }

      const current = await tx.playbackState.upsert({
        where: { userId: request.user.id },
        create: {
          userId: request.user.id,
          updatedAtMs: nowMs,
        },
        update: {},
      });

      if (
        input.expectedVersion !== undefined &&
        input.expectedVersion !== current.version
      ) {
        throw new VersionConflictError(
          `Playback state version conflict (expected ${input.expectedVersion}, actual ${current.version})`,
          { currentVersion: current.version },
        );
      }

      await tx.userDevice.updateMany({
        where: { userId: request.user.id },
        data: { isActive: false },
      });
      await tx.userDevice.update({
        where: { id: targetDevice.id },
        data: { isActive: true, isOnline: true, lastSeenAt: now },
      });

      return tx.playbackState.update({
        where: { userId: request.user.id },
        data: {
          activeDeviceId: targetDevice.id,
          positionMs:
            input.positionMs !== undefined
              ? BigInt(Math.round(input.positionMs))
              : current.positionMs,
          isPlaying: input.play ?? current.isPlaying,
          updatedAtMs: nowMs,
          version: { increment: 1 },
          lastCommandId: input.commandId ?? `transfer_${now.getTime()}`,
        },
      });
    });

    const body: ApiSuccessBody<PlaybackStateDTO> = {
      success: true,
      data: toPlaybackStateDTO(updatedState),
    };
    return reply.send(body);
  });
};
