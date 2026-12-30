import type { FastifyPluginAsync } from "fastify";
import { prisma, type AudioQuality as DbAudioQuality } from "@sagopy/db";
import {
  UpdateUserProfileSchema,
  normalizeUiLanguage,
  type ApiSuccessBody,
  type AudioQuality,
  type ThemePreference,
  type UserProfileDTO,
} from "@sagopy/shared";
import { requireAuth } from "../lib/auth.js";
import { BadRequestError } from "../lib/errors.js";

function toProfileDTO(
  row: {
    id: string;
    userId: string;
    bio: string;
    country: string;
    timezone: string;
    uiLanguage: string;
    preferredAudioLangs: string[];
    preferredGenres: string[];
    audioQuality: string;
    autoplay: boolean;
    crossfadeSec: number;
    allowExplicit: boolean;
    theme: string;
    notificationsOn: boolean;
    showNowPlaying: boolean;
    onboardingCompleted: boolean;
    updatedAt: Date;
  },
  userSummary?: { displayName: string; avatarUrl: string | null },
): UserProfileDTO {
  const quality: AudioQuality =
    row.audioQuality === "96kbps" ||
    row.audioQuality === "160kbps" ||
    row.audioQuality === "320kbps"
      ? row.audioQuality
      : "320kbps";
  const theme: ThemePreference =
    row.theme === "midnight" || row.theme === "amoled" ? row.theme : "dark";

  return {
    id: row.id,
    userId: row.userId,
    displayName: userSummary?.displayName,
    avatarUrl: userSummary?.avatarUrl ?? null,
    bio: row.bio,
    country: row.country,
    timezone: row.timezone,
    uiLanguage: normalizeUiLanguage(row.uiLanguage),
    preferredAudioLangs: row.preferredAudioLangs,
    preferredGenres: row.preferredGenres,
    audioQuality: quality,
    autoplay: row.autoplay,
    crossfadeSec: row.crossfadeSec,
    allowExplicit: row.allowExplicit,
    theme,
    notificationsOn: row.notificationsOn,
    showNowPlaying: row.showNowPlaying,
    onboardingCompleted: row.onboardingCompleted,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toDbAudioQuality(q: AudioQuality): DbAudioQuality {
  if (q === "96kbps") return "LOW_96";
  if (q === "160kbps") return "MEDIUM_160";
  return "HIGH_320";
}

export const profileRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("preHandler", requireAuth);

  app.get("/api/profile", async (request, reply) => {
    const [profile, user] = await Promise.all([
      prisma.userProfile.upsert({
        where: { userId: request.user.id },
        create: { userId: request.user.id },
        update: {},
      }),
      prisma.user.findUnique({
        where: { id: request.user.id },
        select: { displayName: true, avatarUrl: true },
      }),
    ]);

    const body: ApiSuccessBody<UserProfileDTO> = {
      success: true,
      data: toProfileDTO(profile, user ?? undefined),
    };
    return reply.send(body);
  });

  app.patch("/api/profile", async (request, reply) => {
    const parsed = UpdateUserProfileSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new BadRequestError("Invalid profile update payload", parsed.error.issues);
    }

    const input = parsed.data;
    const profile = await prisma.userProfile.upsert({
      where: { userId: request.user.id },
      create: {
        userId: request.user.id,
        ...(input.bio !== undefined ? { bio: input.bio } : {}),
        ...(input.country !== undefined ? { country: input.country } : {}),
        ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
        ...(input.uiLanguage !== undefined ? { uiLanguage: input.uiLanguage } : {}),
        ...(input.preferredAudioLangs !== undefined
          ? { preferredAudioLangs: input.preferredAudioLangs }
          : {}),
        ...(input.preferredGenres !== undefined
          ? { preferredGenres: input.preferredGenres }
          : {}),
        ...(input.audioQuality !== undefined
          ? { audioQuality: input.audioQuality }
          : {}),
        ...(input.autoplay !== undefined ? { autoplay: input.autoplay } : {}),
        ...(input.crossfadeSec !== undefined
          ? { crossfadeSec: input.crossfadeSec }
          : {}),
        ...(input.allowExplicit !== undefined
          ? { allowExplicit: input.allowExplicit }
          : {}),
        ...(input.theme !== undefined ? { theme: input.theme } : {}),
        ...(input.notificationsOn !== undefined
          ? { notificationsOn: input.notificationsOn }
          : {}),
        ...(input.showNowPlaying !== undefined
          ? { showNowPlaying: input.showNowPlaying }
          : {}),
        ...(input.onboardingCompleted !== undefined
          ? { onboardingCompleted: input.onboardingCompleted }
          : {}),
      },
      update: {
        ...(input.bio !== undefined ? { bio: input.bio } : {}),
        ...(input.country !== undefined ? { country: input.country } : {}),
        ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
        ...(input.uiLanguage !== undefined ? { uiLanguage: input.uiLanguage } : {}),
        ...(input.preferredAudioLangs !== undefined
          ? { preferredAudioLangs: input.preferredAudioLangs }
          : {}),
        ...(input.preferredGenres !== undefined
          ? { preferredGenres: input.preferredGenres }
          : {}),
        ...(input.audioQuality !== undefined
          ? { audioQuality: input.audioQuality }
          : {}),
        ...(input.autoplay !== undefined ? { autoplay: input.autoplay } : {}),
        ...(input.crossfadeSec !== undefined
          ? { crossfadeSec: input.crossfadeSec }
          : {}),
        ...(input.allowExplicit !== undefined
          ? { allowExplicit: input.allowExplicit }
          : {}),
        ...(input.theme !== undefined ? { theme: input.theme } : {}),
        ...(input.notificationsOn !== undefined
          ? { notificationsOn: input.notificationsOn }
          : {}),
        ...(input.showNowPlaying !== undefined
          ? { showNowPlaying: input.showNowPlaying }
          : {}),
        ...(input.onboardingCompleted !== undefined
          ? { onboardingCompleted: input.onboardingCompleted }
          : {}),
      },
    });

    const userUpdateData = {
      ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
      ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
      ...(input.audioQuality
        ? { preferredQuality: toDbAudioQuality(input.audioQuality) }
        : {}),
      ...(input.preferredAudioLangs?.[0]
        ? { preferredLanguage: input.preferredAudioLangs[0] }
        : {}),
    };

    const user =
      Object.keys(userUpdateData).length > 0
        ? await prisma.user.update({
            where: { id: request.user.id },
            data: userUpdateData,
            select: { displayName: true, avatarUrl: true },
          })
        : await prisma.user.findUnique({
            where: { id: request.user.id },
            select: { displayName: true, avatarUrl: true },
          });

    const body: ApiSuccessBody<UserProfileDTO> = {
      success: true,
      data: toProfileDTO(profile, user ?? undefined),
    };
    return reply.send(body);
  });
};
