import { z } from "zod";
import { PlaySourceSchema } from "./music.schema.js";

/**
 * Canonical track metadata sent to library endpoints (like, playlist add, history).
 * Ephemeral CDN stream URLs are intentionally excluded from persistence.
 */
export const LibraryTrackInputSchema = z.object({
  jiosaavnId: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(255),
  artistName: z.string().trim().min(1).max(255),
  albumId: z.string().max(64).nullable().optional(),
  albumName: z.string().max(255).nullable().optional(),
  language: z.string().trim().min(1).max(32).default("hindi"),
  durationSec: z.number().int().nonnegative().default(0),
  releaseYear: z.number().int().nullable().optional(),
  explicit: z.boolean().default(false),
  hasLyrics: z.boolean().default(false),
  imageUrl: z.string().url().nullable().optional(),
  imageThumbUrl: z.string().url().nullable().optional(),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullable()
    .optional(),
  permalinkUrl: z.string().url().nullable().optional(),
});
export type LibraryTrackInput = z.infer<typeof LibraryTrackInputSchema>;

export const LibraryTrackSchema = LibraryTrackInputSchema.extend({
  id: z.string().uuid(),
  lastSyncedAt: z.string(),
});
export type LibraryTrack = z.infer<typeof LibraryTrackSchema>;

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;

export const CreatePlaylistSchema = z.object({
  name: z.string().trim().min(1, "Playlist name is required").max(120),
  description: z.string().trim().max(500).nullable().optional(),
  isPublic: z.boolean().default(false),
});
export type CreatePlaylistInput = z.infer<typeof CreatePlaylistSchema>;

export const UpdatePlaylistSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(500).nullable().optional(),
    coverUrl: z.string().url().nullable().optional(),
    isPublic: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });
export type UpdatePlaylistInput = z.infer<typeof UpdatePlaylistSchema>;

export const PlaylistSummarySchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(120),
  description: z.string().max(500).nullable().default(null),
  coverUrl: z.string().url().nullable().default(null),
  isPublic: z.boolean().default(false),
  trackCount: z.number().int().nonnegative().default(0),
  updatedAt: z.string(),
});
export type PlaylistSummary = z.infer<typeof PlaylistSummarySchema>;

export const PlaylistTrackEntrySchema = z.object({
  position: z.number().int().nonnegative(),
  addedAt: z.string(),
  track: LibraryTrackSchema,
});
export type PlaylistTrackEntry = z.infer<typeof PlaylistTrackEntrySchema>;

export const PlaylistDetailSchema = PlaylistSummarySchema.extend({
  tracks: z.array(PlaylistTrackEntrySchema),
});
export type PlaylistDetail = z.infer<typeof PlaylistDetailSchema>;

export const AddPlaylistTrackSchema = z.object({
  track: LibraryTrackInputSchema,
});
export type AddPlaylistTrackInput = z.infer<typeof AddPlaylistTrackSchema>;

export const ReorderPlaylistTracksSchema = z.object({
  trackIds: z.array(z.string().uuid()).min(1),
});
export type ReorderPlaylistTracksInput = z.infer<typeof ReorderPlaylistTracksSchema>;

export const ToggleLikeSchema = z.object({
  track: LibraryTrackInputSchema,
});
export type ToggleLikeInput = z.infer<typeof ToggleLikeSchema>;

export const ToggleLikeResponseSchema = z.object({
  liked: z.boolean(),
  jiosaavnId: z.string(),
  trackId: z.string().uuid(),
});
export type ToggleLikeResponse = z.infer<typeof ToggleLikeResponseSchema>;

export const LikedSongEntrySchema = z.object({
  likedAt: z.string(),
  track: LibraryTrackSchema,
});
export type LikedSongEntry = z.infer<typeof LikedSongEntrySchema>;

export const PaginatedLikesSchema = z.object({
  items: z.array(LikedSongEntrySchema),
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().nonnegative(),
});
export type PaginatedLikes = z.infer<typeof PaginatedLikesSchema>;

export const LogHistorySchema = z.object({
  track: LibraryTrackInputSchema,
  source: PlaySourceSchema.default("SEARCH"),
  durationPlayedSec: z.number().int().nonnegative().default(0),
  completed: z.boolean().default(false),
});
export type LogHistoryInput = z.infer<typeof LogHistorySchema>;

export const HistoryEntrySchema = z.object({
  id: z.string().uuid(),
  playedAt: z.string(),
  durationPlayedSec: z.number().int().nonnegative(),
  completed: z.boolean(),
  source: PlaySourceSchema,
  track: LibraryTrackSchema,
});
export type HistoryEntry = z.infer<typeof HistoryEntrySchema>;
