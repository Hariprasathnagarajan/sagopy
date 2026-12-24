import { z } from "zod";

export const AudioQualitySchema = z.enum(["96kbps", "160kbps", "320kbps"]);
export type AudioQuality = z.infer<typeof AudioQualitySchema>;

export const MediaSourceSchema = z.enum(["online", "local"]);
export type MediaSource = z.infer<typeof MediaSourceSchema>;

export const MediaTypeSchema = z.enum(["audio", "video"]);
export type MediaType = z.infer<typeof MediaTypeSchema>;

export const PlaybackRateSchema = z.union([
  z.literal(0.5),
  z.literal(0.75),
  z.literal(1),
  z.literal(1.25),
  z.literal(1.5),
  z.literal(2),
]);
export type PlaybackRate = z.infer<typeof PlaybackRateSchema>;

export const VideoAspectRatioSchema = z.enum(["contain", "cover", "fill"]);
export type VideoAspectRatio = z.infer<typeof VideoAspectRatioSchema>;

export const ImageVariantSchema = z.object({
  quality: z.enum(["50x50", "150x150", "500x500", "original"]),
  url: z.string().url(),
});
export type ImageVariant = z.infer<typeof ImageVariantSchema>;

export const StreamUrlSchema = z.object({
  quality: AudioQualitySchema,
  url: z.string().url(),
});
export type StreamUrl = z.infer<typeof StreamUrlSchema>;

export const ArtistSummarySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.string().optional(),
  imageUrl: z.string().url().nullable().default(null),
  url: z.string().url().nullable().default(null),
});
export type ArtistSummary = z.infer<typeof ArtistSummarySchema>;

export const AlbumSummarySchema = z.object({
  id: z.string().nullable().default(null),
  name: z.string().min(1),
  url: z.string().url().nullable().default(null),
});
export type AlbumSummary = z.infer<typeof AlbumSummarySchema>;

export const TrackSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().default(""),
  artistName: z.string().min(1),
  artists: z.array(ArtistSummarySchema).default([]),
  album: AlbumSummarySchema,
  durationSec: z.number().int().nonnegative(),
  language: z.string().default("hindi"),
  releaseYear: z.number().int().nullable().default(null),
  playCount: z.number().int().nonnegative().nullable().default(null),
  explicit: z.boolean().default(false),
  hasLyrics: z.boolean().default(false),
  images: z.array(ImageVariantSchema).default([]),
  imageUrl: z.string().url().nullable().default(null),
  imageThumbUrl: z.string().url().nullable().default(null),
  streamUrls: z.array(StreamUrlSchema).default([]),
  permalinkUrl: z.string().url().nullable().default(null),
  /** Optional dominant artwork hex color (e.g. "#14b8a6") for dynamic ambient glow. */
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#14b8a6"),
});
export type Track = z.infer<typeof TrackSchema>;

/**
 * Unified Sagopy media contract shared across:
 * - Online JioSaavn streams (`source: "online", type: "audio"`)
 * - Local device/browser audio (`source: "local", type: "audio"`)
 * - Local device/browser video (`source: "local", type: "video"`)
 */
export const MediaItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  artist: z.string().min(1),
  source: MediaSourceSchema,
  type: MediaTypeSchema,
  /** Accepts HTTPS stream URLs, blob: URLs (Web), file:// or content:// URIs (Mobile). */
  uri: z.string().min(1),
  coverUrl: z.string().nullable().default(null),
  /** Duration in seconds. */
  duration: z.number().nonnegative(),
  mimeType: z.string().optional(),
  /** File size in bytes (populated for local files). */
  size: z.number().int().nonnegative().optional(),
  albumName: z.string().optional(),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#14b8a6"),
  streamUrls: z.array(StreamUrlSchema).optional(),
  /** Preserved when originated from JioSaavn Track for backward compatibility. */
  trackMeta: TrackSchema.optional(),
});
export type MediaItem = z.infer<typeof MediaItemSchema>;

export const SearchQuerySchema = z.object({
  q: z.string().trim().min(1, "Search query is required").max(120),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  type: z.enum(["songs", "all"]).default("songs"),
});
export type SearchQuery = z.infer<typeof SearchQuerySchema>;

export const SearchResultSchema = z.object({
  query: z.string(),
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().nonnegative(),
  tracks: z.array(TrackSchema),
  albums: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        artistName: z.string(),
        imageUrl: z.string().url().nullable(),
        year: z.number().int().nullable(),
        language: z.string().nullable(),
        url: z.string().url().nullable(),
      }),
    )
    .default([]),
  artists: z.array(ArtistSummarySchema).default([]),
  playlists: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        description: z.string().nullable(),
        imageUrl: z.string().url().nullable(),
        language: z.string().nullable(),
        url: z.string().url().nullable(),
      }),
    )
    .default([]),
});
export type SearchResult = z.infer<typeof SearchResultSchema>;

export const TrendingQuerySchema = z.object({
  language: z
    .enum([
      "hindi",
      "english",
      "punjabi",
      "tamil",
      "telugu",
      "malayalam",
      "kannada",
      "bengali",
      "marathi",
      "gujarati",
    ])
    .default("hindi"),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type TrendingQuery = z.infer<typeof TrendingQuerySchema>;

export const TrendingPlaylistSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string().default(""),
  imageUrl: z.string().url().nullable(),
  url: z.string().url().nullable(),
  language: z.string().nullable(),
});
export type TrendingPlaylist = z.infer<typeof TrendingPlaylistSchema>;

export const TrendingFeedSchema = z.object({
  language: z.string(),
  tracks: z.array(TrackSchema),
  featuredPlaylists: z.array(TrendingPlaylistSchema).default([]),
  updatedAt: z.string(),
});
export type TrendingFeed = z.infer<typeof TrendingFeedSchema>;

export const PlaySourceSchema = z.enum([
  "SEARCH",
  "TRENDING",
  "PLAYLIST",
  "LIKED",
  "QUEUE",
  "RADIO",
]);
export type PlaySource = z.infer<typeof PlaySourceSchema>;
