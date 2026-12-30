import { z } from "zod";
import {
  AudioQualitySchema,
  MusicProviderSchema,
  PlaybackRateSchema,
} from "./music.schema.js";

export const RealtimeTransportSchema = z.literal("polling");
export type RealtimeTransport = z.infer<typeof RealtimeTransportSchema>;

export const DevicePlatformSchema = z.enum(["web", "android", "ios", "desktop"]);
export type DevicePlatform = z.infer<typeof DevicePlatformSchema>;

export const RepeatModeSchema = z.enum(["off", "all", "one"]);

export const ThemePreferenceSchema = z.enum(["dark", "midnight", "amoled"]);
export type ThemePreference = z.infer<typeof ThemePreferenceSchema>;

export const UiLanguageSchema = z.enum(["en", "ta", "ml", "hi"]);
export type UiLanguage = z.infer<typeof UiLanguageSchema>;

const HttpUrlSchema = z
  .string()
  .trim()
  .url()
  .refine(
    (value) => value.startsWith("https://") || value.startsWith("http://"),
    "Avatar URL must start with http:// or https://",
  );

export const UserProfileDTOSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  displayName: z.string().min(1).max(100).optional(),
  avatarUrl: z.string().nullable().optional(),
  bio: z.string().max(280).default(""),
  country: z.string().max(64).default("IN"),
  timezone: z.string().max(64).default("Asia/Kolkata"),
  uiLanguage: UiLanguageSchema.default("en"),
  preferredAudioLangs: z.array(z.string().min(2).max(32)).default(["tamil"]),
  preferredGenres: z.array(z.string().min(1).max(40)).default([]),
  audioQuality: AudioQualitySchema.default("320kbps"),
  autoplay: z.boolean().default(true),
  crossfadeSec: z.number().int().min(0).max(12).default(0),
  allowExplicit: z.boolean().default(true),
  theme: ThemePreferenceSchema.default("dark"),
  notificationsOn: z.boolean().default(true),
  showNowPlaying: z.boolean().default(true),
  onboardingCompleted: z.boolean().default(false),
  updatedAt: z.string(),
});
export type UserProfileDTO = z.infer<typeof UserProfileDTOSchema>;

export const UpdateUserProfileSchema = z
  .object({
    displayName: z.string().trim().min(1).max(100).optional(),
    avatarUrl: HttpUrlSchema.nullable().optional(),
    bio: z.string().trim().max(280).optional(),
    country: z.string().trim().max(64).optional(),
    timezone: z.string().trim().max(64).optional(),
    uiLanguage: UiLanguageSchema.optional(),
    preferredAudioLangs: z.array(z.string().min(2).max(32)).max(10).optional(),
    preferredGenres: z.array(z.string().min(1).max(40)).max(20).optional(),
    audioQuality: AudioQualitySchema.optional(),
    autoplay: z.boolean().optional(),
    crossfadeSec: z.number().int().min(0).max(12).optional(),
    allowExplicit: z.boolean().optional(),
    theme: ThemePreferenceSchema.optional(),
    notificationsOn: z.boolean().optional(),
    showNowPlaying: z.boolean().optional(),
    onboardingCompleted: z.boolean().optional(),
  })
  .strict();
export type UpdateUserProfileInput = z.infer<typeof UpdateUserProfileSchema>;

export const UserDeviceDTOSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  deviceKey: z.string().min(1).max(128),
  name: z.string().min(1).max(80),
  platform: DevicePlatformSchema,
  isOnline: z.boolean(),
  isActive: z.boolean(),
  lastSeenAtMs: z.number().int().nonnegative(),
  userAgent: z.string().nullable().default(null),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type UserDeviceDTO = z.infer<typeof UserDeviceDTOSchema>;

export const RegisterDeviceSchema = z.object({
  deviceKey: z.string().trim().min(4).max(128),
  name: z.string().trim().min(1).max(80),
  platform: DevicePlatformSchema,
  userAgent: z.string().max(255).optional().nullable(),
});
export type RegisterDeviceInput = z.infer<typeof RegisterDeviceSchema>;

export const UpdateDeviceSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    isOnline: z.boolean().optional(),
  })
  .strict();
export type UpdateDeviceInput = z.infer<typeof UpdateDeviceSchema>;

export const DeviceHeartbeatSchema = z.object({
  deviceId: z.string().uuid().optional(),
  deviceKey: z.string().trim().min(4).max(128).optional(),
});
export type DeviceHeartbeatInput = z.infer<typeof DeviceHeartbeatSchema>;

export const TrackSnapshotSchema = z.object({
  id: z.string().min(1),
  provider: MusicProviderSchema.default("jiosaavn"),
  title: z.string().min(1),
  artist: z.string().min(1),
  albumName: z.string().nullable().default(null),
  coverUrl: z.string().nullable().default(null),
  durationSec: z.number().nonnegative().default(0),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#14b8a6"),
});
export type TrackSnapshot = z.infer<typeof TrackSnapshotSchema>;

export const PlaybackStateDTOSchema = z.object({
  userId: z.string().uuid(),
  activeDeviceId: z.string().uuid().nullable(),
  trackSnapshot: TrackSnapshotSchema.nullable(),
  queue: z.array(TrackSnapshotSchema).default([]),
  isPlaying: z.boolean(),
  positionMs: z.number().nonnegative(),
  updatedAtMs: z.number().nonnegative(),
  volume: z.number().min(0).max(1).default(0.85),
  isMuted: z.boolean().default(false),
  isShuffled: z.boolean().default(false),
  repeatMode: RepeatModeSchema.default("off"),
  playbackRate: PlaybackRateSchema.default(1),
  version: z.number().int().nonnegative(),
  serverNowMs: z.number().nonnegative(),
  realtimeTransport: RealtimeTransportSchema,
});
export type PlaybackStateDTO = z.infer<typeof PlaybackStateDTOSchema>;

export const PlaybackCommandTypeSchema = z.enum([
  "PLAY",
  "PAUSE",
  "RESUME",
  "SEEK",
  "SET_QUEUE",
  "SET_VOLUME",
  "SET_MUTE",
  "SET_SHUFFLE",
  "SET_REPEAT",
  "SET_RATE",
  "SYNC_POSITION",
]);
export type PlaybackCommandType = z.infer<typeof PlaybackCommandTypeSchema>;

export const PlaybackCommandPayloadSchema = z.object({
  commandId: z.string().trim().min(1).max(128),
  deviceId: z.string().uuid().optional().nullable(),
  expectedVersion: z.number().int().nonnegative().optional(),
  type: PlaybackCommandTypeSchema,
  positionMs: z.number().nonnegative().optional(),
  isPlaying: z.boolean().optional(),
  trackSnapshot: TrackSnapshotSchema.nullable().optional(),
  queue: z.array(TrackSnapshotSchema).max(200).optional(),
  volume: z.number().min(0).max(1).optional(),
  isMuted: z.boolean().optional(),
  isShuffled: z.boolean().optional(),
  repeatMode: RepeatModeSchema.optional(),
  playbackRate: PlaybackRateSchema.optional(),
  clientSentAtMs: z.number().nonnegative().optional(),
});
export type PlaybackCommandPayload = z.infer<typeof PlaybackCommandPayloadSchema>;

export const TransferPlaybackSchema = z.object({
  targetDeviceId: z.string().uuid(),
  positionMs: z.number().nonnegative().optional(),
  play: z.boolean().optional(),
  commandId: z.string().trim().min(1).max(128).optional(),
  expectedVersion: z.number().int().nonnegative().optional(),
});
export type TransferPlaybackInput = z.infer<typeof TransferPlaybackSchema>;

export const RealtimeTokenResponseSchema = z.object({
  transport: RealtimeTransportSchema,
  channel: z.string().optional(),
  tokenRequest: z.unknown().optional(),
  serverNowMs: z.number().nonnegative(),
});
export type RealtimeTokenResponse = z.infer<typeof RealtimeTokenResponseSchema>;

export const DEVICE_ONLINE_THRESHOLD_MS = 90_000;

export function getUserRealtimeChannel(userId: string): string {
  return `private:user:${userId}`;
}

/**
 * Computes the current interpolated playback position (ms) using server clock offset.
 */
export function computeLivePositionMs(
  state: Pick<
    PlaybackStateDTO,
    "positionMs" | "updatedAtMs" | "isPlaying" | "trackSnapshot"
  >,
  clockOffsetMs = 0,
): number {
  const base = Math.max(0, state.positionMs || 0);
  if (!state.isPlaying) return base;
  const serverNowMs = Date.now() + clockOffsetMs;
  const elapsedMs = Math.max(0, serverNowMs - (state.updatedAtMs || serverNowMs));
  const maxDurationMs =
    state.trackSnapshot && state.trackSnapshot.durationSec > 0
      ? state.trackSnapshot.durationSec * 1000
      : Number.POSITIVE_INFINITY;
  return Math.min(base + elapsedMs, maxDurationMs);
}
