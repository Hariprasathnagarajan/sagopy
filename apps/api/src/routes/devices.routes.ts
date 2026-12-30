import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@sagopy/db";
import {
  DEVICE_ONLINE_THRESHOLD_MS,
  DeviceHeartbeatSchema,
  RegisterDeviceSchema,
  UpdateDeviceSchema,
  type ApiSuccessBody,
  type DevicePlatform,
  type UserDeviceDTO,
} from "@sagopy/shared";
import { requireAuth } from "../lib/auth.js";
import { BadRequestError, ForbiddenError, NotFoundError } from "../lib/errors.js";

const UuidSchema = z.string().uuid("Invalid device ID format");

function toDeviceDTO(
  row: {
    id: string;
    userId: string;
    deviceKey: string;
    name: string;
    platform: string;
    isOnline: boolean;
    isActive: boolean;
    lastSeenAt: Date;
    userAgent: string | null;
    createdAt: Date;
    updatedAt: Date;
  },
  nowMs: number,
): UserDeviceDTO {
  const lastSeenAtMs = row.lastSeenAt.getTime();
  const isOnline =
    row.isOnline && nowMs - lastSeenAtMs <= DEVICE_ONLINE_THRESHOLD_MS;
  const platform: DevicePlatform =
    row.platform === "android" ||
    row.platform === "ios" ||
    row.platform === "desktop"
      ? row.platform
      : "web";

  return {
    id: row.id,
    userId: row.userId,
    deviceKey: row.deviceKey,
    name: row.name,
    platform,
    isOnline,
    isActive: row.isActive,
    lastSeenAtMs,
    userAgent: row.userAgent,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export const devicesRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("preHandler", requireAuth);

  app.post("/api/devices/register", async (request, reply) => {
    const parsed = RegisterDeviceSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new BadRequestError("Invalid device registration payload", parsed.error.issues);
    }

    const now = new Date();
    const userAgentHeader =
      typeof request.headers["user-agent"] === "string"
        ? request.headers["user-agent"].slice(0, 255)
        : null;

    const device = await prisma.userDevice.upsert({
      where: {
        userId_deviceKey: {
          userId: request.user.id,
          deviceKey: parsed.data.deviceKey,
        },
      },
      create: {
        userId: request.user.id,
        deviceKey: parsed.data.deviceKey,
        name: parsed.data.name,
        platform: parsed.data.platform,
        isOnline: true,
        isActive: false,
        lastSeenAt: now,
        userAgent: parsed.data.userAgent ?? userAgentHeader,
      },
      update: {
        name: parsed.data.name,
        platform: parsed.data.platform,
        isOnline: true,
        lastSeenAt: now,
        userAgent: parsed.data.userAgent ?? userAgentHeader ?? undefined,
      },
    });

    const body: ApiSuccessBody<UserDeviceDTO> = {
      success: true,
      data: toDeviceDTO(device, now.getTime()),
    };
    return reply.send(body);
  });

  app.get("/api/devices", async (request, reply) => {
    const nowMs = Date.now();
    const rows = await prisma.userDevice.findMany({
      where: { userId: request.user.id },
      orderBy: [{ isActive: "desc" }, { lastSeenAt: "desc" }],
    });

    const body: ApiSuccessBody<UserDeviceDTO[]> = {
      success: true,
      data: rows.map((row) => toDeviceDTO(row, nowMs)),
    };
    return reply.send(body);
  });

  app.post("/api/devices/heartbeat", async (request, reply) => {
    const parsed = DeviceHeartbeatSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      throw new BadRequestError("Invalid heartbeat payload", parsed.error.issues);
    }

    const { deviceId, deviceKey } = parsed.data;
    if (!deviceId && !deviceKey) {
      throw new BadRequestError("Either deviceId or deviceKey is required");
    }

    const now = new Date();
    const result = await prisma.userDevice.updateMany({
      where: {
        userId: request.user.id,
        ...(deviceId ? { id: deviceId } : { deviceKey }),
      },
      data: {
        isOnline: true,
        lastSeenAt: now,
      },
    });

    if (result.count === 0) {
      throw new NotFoundError("Device not found");
    }

    return reply.send({
      success: true,
      data: {
        ok: true,
        serverNowMs: now.getTime(),
      },
    });
  });

  app.patch<{ Params: { deviceId: string } }>(
    "/api/devices/:deviceId",
    async (request, reply) => {
      const idCheck = UuidSchema.safeParse(request.params.deviceId);
      if (!idCheck.success) {
        throw new BadRequestError("Invalid device ID format");
      }
      const parsed = UpdateDeviceSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new BadRequestError("Invalid device update payload", parsed.error.issues);
      }

      const existing = await prisma.userDevice.findUnique({
        where: { id: idCheck.data },
      });
      if (!existing) throw new NotFoundError("Device not found");
      if (existing.userId !== request.user.id) {
        throw new ForbiddenError("You do not own this device");
      }

      const now = new Date();
      const updated = await prisma.userDevice.update({
        where: { id: existing.id },
        data: {
          ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
          ...(parsed.data.isOnline !== undefined
            ? { isOnline: parsed.data.isOnline }
            : {}),
          lastSeenAt: now,
        },
      });

      const body: ApiSuccessBody<UserDeviceDTO> = {
        success: true,
        data: toDeviceDTO(updated, now.getTime()),
      };
      return reply.send(body);
    },
  );

  app.delete<{ Params: { deviceId: string } }>(
    "/api/devices/:deviceId",
    async (request, reply) => {
      const idCheck = UuidSchema.safeParse(request.params.deviceId);
      if (!idCheck.success) {
        throw new BadRequestError("Invalid device ID format");
      }

      const existing = await prisma.userDevice.findUnique({
        where: { id: idCheck.data },
      });
      if (!existing) throw new NotFoundError("Device not found");
      if (existing.userId !== request.user.id) {
        throw new ForbiddenError("You do not own this device");
      }

      await prisma.$transaction([
        prisma.userDevice.delete({ where: { id: existing.id } }),
        prisma.playbackState.updateMany({
          where: { userId: request.user.id, activeDeviceId: existing.id },
          data: { activeDeviceId: null, isPlaying: false },
        }),
      ]);

      return reply.send({
        success: true,
        data: { deleted: true, id: existing.id },
      });
    },
  );
};
