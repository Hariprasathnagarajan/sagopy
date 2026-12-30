import {
  pickAmbientColor,
  type AudioQuality,
  type RemotePlaylistDetail,
  type SearchPlaylist,
  type StreamResolution,
  type StreamUrl,
  type Track,
} from "@sagopy/shared";
import type { AppEnv } from "../config/env.js";
import { NotFoundError, UpstreamError } from "../lib/errors.js";
import { decodeHtmlEntities, safeInt, safeUrl } from "../lib/html-entities.js";

const REQUEST_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
};

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function extractVideoId(input: unknown): string | null {
  if (typeof input !== "string" || !input.trim()) return null;
  const trimmed = input.trim();
  const match = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{6,32})/);
  if (match?.[1]) return match[1];
  if (/^[a-zA-Z0-9_-]{6,32}$/.test(trimmed)) return trimmed;
  return null;
}

function extractPlaylistId(input: unknown): string | null {
  if (typeof input !== "string" || !input.trim()) return null;
  const trimmed = input.trim();
  const match = trimmed.match(/[?&]list=([a-zA-Z0-9_-]{6,128})/);
  if (match?.[1]) return match[1];
  if (/^[a-zA-Z0-9_-]{6,128}$/.test(trimmed)) return trimmed;
  return null;
}

function normalizePipedTrack(raw: unknown): Track | null {
  const rec = asRecord(raw);
  const type = String(rec.type ?? "stream").toLowerCase();
  if (type && type !== "stream" && type !== "song" && type !== "video") {
    return null;
  }

  const videoId = extractVideoId(rec.url ?? rec.id);
  const title = decodeHtmlEntities(String(rec.title ?? "").trim());
  if (!videoId || !title) return null;

  const artistName =
    decodeHtmlEntities(String(rec.uploaderName ?? "").trim()) || "YouTube Music";
  const thumb = safeUrl(rec.thumbnail);

  return {
    id: videoId,
    provider: "ytmusic",
    title,
    subtitle: "YouTube Music",
    artistName,
    artists: artistName
      ? [
          {
            id: extractVideoId(rec.uploaderUrl) ?? artistName.toLowerCase().replace(/\s+/g, "-").slice(0, 32),
            name: artistName,
            imageUrl: safeUrl(rec.uploaderAvatar),
            url: null,
          },
        ]
      : [],
    album: {
      id: null,
      name: "YouTube Music",
      url: null,
    },
    durationSec: Math.max(0, safeInt(rec.duration) ?? 0),
    language: "global",
    releaseYear: null,
    playCount: safeInt(rec.views),
    explicit: false,
    hasLyrics: false,
    images: thumb ? [{ quality: "500x500", url: thumb }] : [],
    imageUrl: thumb,
    imageThumbUrl: thumb,
    streamUrls: [],
    permalinkUrl: `https://music.youtube.com/watch?v=${videoId}`,
    accentColor: pickAmbientColor(`yt:${videoId}`),
  };
}

function normalizeInvidiousTrack(raw: unknown): Track | null {
  const rec = asRecord(raw);
  const type = String(rec.type ?? "video").toLowerCase();
  if (type && type !== "video") return null;

  const videoId = extractVideoId(rec.videoId ?? rec.id);
  const title = decodeHtmlEntities(String(rec.title ?? "").trim());
  if (!videoId || !title) return null;

  const artistName =
    decodeHtmlEntities(String(rec.author ?? "").trim()) || "YouTube Music";
  const thumbs = asArray(rec.videoThumbnails).map(asRecord);
  const preferredThumb =
    thumbs.find((t) => String(t.quality ?? "") === "high")?.url ??
    thumbs.find((t) => String(t.quality ?? "") === "medium")?.url ??
    thumbs[0]?.url;
  const thumb = safeUrl(preferredThumb);

  return {
    id: videoId,
    provider: "ytmusic",
    title,
    subtitle: "YouTube Music",
    artistName,
    artists: [
      {
        id: String(rec.authorId ?? artistName.toLowerCase().replace(/\s+/g, "-").slice(0, 32)),
        name: artistName,
        imageUrl: null,
        url: null,
      },
    ],
    album: {
      id: null,
      name: "YouTube Music",
      url: null,
    },
    durationSec: Math.max(0, safeInt(rec.lengthSeconds) ?? 0),
    language: "global",
    releaseYear: null,
    playCount: safeInt(rec.viewCount),
    explicit: false,
    hasLyrics: false,
    images: thumb ? [{ quality: "500x500", url: thumb }] : [],
    imageUrl: thumb,
    imageThumbUrl: thumb,
    streamUrls: [],
    permalinkUrl: `https://music.youtube.com/watch?v=${videoId}`,
    accentColor: pickAmbientColor(`yt:${videoId}`),
  };
}

interface CandidateAudioStream {
  url: string;
  mimeType: string;
  bitrate: number;
}

function selectBestAudioStreams(
  candidates: CandidateAudioStream[],
): { best: CandidateAudioStream; streamUrls: StreamUrl[] } | null {
  const valid = candidates.filter(
    (entry) =>
      entry.url &&
      /^https:\/\//i.test(entry.url) &&
      (entry.mimeType.includes("audio/mp4") ||
        entry.mimeType.includes("audio/webm") ||
        entry.mimeType.startsWith("audio/")),
  );
  if (valid.length === 0) return null;

  // Prefer audio/mp4 (widest Safari/iOS/Android/Chrome support), then highest bitrate.
  const sorted = [...valid].sort((a, b) => {
    const aMp4 = a.mimeType.includes("audio/mp4") ? 1 : 0;
    const bMp4 = b.mimeType.includes("audio/mp4") ? 1 : 0;
    if (aMp4 !== bMp4) return bMp4 - aMp4;
    return b.bitrate - a.bitrate;
  });

  const best = sorted[0]!;
  const qualities: AudioQuality[] = ["320kbps", "160kbps", "96kbps"];
  const uniqueUrls = Array.from(new Set(sorted.map((s) => s.url))).slice(0, 3);
  const streamUrls: StreamUrl[] = uniqueUrls.map((url, idx) => ({
    quality: qualities[idx] ?? "96kbps",
    url,
  }));

  return { best, streamUrls };
}

/**
 * YouTube Music provider backed by public Piped and Invidious API instances
 * with automatic failover and strict per-instance timeout (default 5s).
 */
export class YTMusicService {
  private readonly pipedInstances: string[];
  private readonly invidiousInstances: string[];
  private readonly timeoutMs: number;
  private preferredPipedIdx = 0;
  private preferredInvidiousIdx = 0;

  constructor(env: AppEnv) {
    this.pipedInstances = env.pipedInstanceList;
    this.invidiousInstances = env.invidiousInstanceList;
    this.timeoutMs = env.YTMUSIC_TIMEOUT_MS;
  }

  private getOrderedInstances(list: string[], preferredIdx: number): string[] {
    if (list.length <= 1) return list;
    const safeIdx = preferredIdx % list.length;
    return [...list.slice(safeIdx), ...list.slice(0, safeIdx)];
  }

  private async fetchJson(url: string): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await fetch(url, {
        method: "GET",
        headers: REQUEST_HEADERS,
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new UpstreamError(`Upstream returned HTTP ${response.status}`);
      }
      const text = await response.text();
      if (!text.trim()) {
        throw new UpstreamError("Upstream returned an empty response");
      }
      return JSON.parse(text) as unknown;
    } finally {
      clearTimeout(timer);
    }
  }

  async search(params: {
    q: string;
    limit: number;
  }): Promise<{ tracks: Track[]; playlists: SearchPlaylist[] }> {
    const q = params.q.trim();
    if (!q) return { tracks: [], playlists: [] };

    // 1. Try Piped instances first
    for (const instance of this.getOrderedInstances(
      this.pipedInstances,
      this.preferredPipedIdx,
    )) {
      try {
        const musicUrl = `${instance}/search?q=${encodeURIComponent(q)}&filter=music_songs`;
        const payload = asRecord(await this.fetchJson(musicUrl));
        let items = asArray(payload.items);
        let tracks = items
          .map(normalizePipedTrack)
          .filter((t): t is Track => t !== null);

        if (tracks.length === 0) {
          const videoUrl = `${instance}/search?q=${encodeURIComponent(q)}&filter=videos`;
          const fallbackPayload = asRecord(await this.fetchJson(videoUrl));
          items = asArray(fallbackPayload.items);
          tracks = items
            .map(normalizePipedTrack)
            .filter((t): t is Track => t !== null);
        }

        const playlists: SearchPlaylist[] = items
          .filter((entry) => String(asRecord(entry).type ?? "").toLowerCase() === "playlist")
          .map((entry) => {
            const rec = asRecord(entry);
            const id = extractPlaylistId(rec.url ?? rec.id);
            const title = decodeHtmlEntities(String(rec.name ?? rec.title ?? "").trim());
            if (!id || !title) return null;
            return {
              id,
              provider: "ytmusic" as const,
              title,
              description: rec.uploaderName ? String(rec.uploaderName) : null,
              imageUrl: safeUrl(rec.thumbnail),
              language: "global",
              url: `https://music.youtube.com/playlist?list=${id}`,
            };
          })
          .filter((pl): pl is NonNullable<typeof pl> => pl !== null);

        if (tracks.length > 0 || playlists.length > 0) {
          this.preferredPipedIdx = Math.max(0, this.pipedInstances.indexOf(instance));
          return {
            tracks: tracks.slice(0, params.limit),
            playlists,
          };
        }
      } catch {
        // Fail over to next Piped instance.
      }
    }

    // 2. Fail over to Invidious instances
    for (const instance of this.getOrderedInstances(
      this.invidiousInstances,
      this.preferredInvidiousIdx,
    )) {
      try {
        const url = `${instance}/api/v1/search?q=${encodeURIComponent(q)}&type=video&page=1`;
        const rows = asArray(await this.fetchJson(url));
        const tracks = rows
          .map(normalizeInvidiousTrack)
          .filter((t): t is Track => t !== null);

        if (tracks.length > 0) {
          this.preferredInvidiousIdx = Math.max(
            0,
            this.invidiousInstances.indexOf(instance),
          );
          return {
            tracks: tracks.slice(0, params.limit),
            playlists: [],
          };
        }
      } catch {
        // Fail over to next Invidious instance.
      }
    }

    throw new UpstreamError(
      "All YouTube Music search instances are temporarily unavailable",
    );
  }

  async getStreamUrl(videoId: string): Promise<StreamResolution> {
    const cleanId = extractVideoId(videoId);
    if (!cleanId) {
      throw new NotFoundError("Invalid YouTube Music track ID");
    }

    // 1. Try Piped instances
    for (const instance of this.getOrderedInstances(
      this.pipedInstances,
      this.preferredPipedIdx,
    )) {
      try {
        const payload = asRecord(
          await this.fetchJson(`${instance}/streams/${encodeURIComponent(cleanId)}`),
        );
        const candidates: CandidateAudioStream[] = asArray(payload.audioStreams).map(
          (entry) => {
            const rec = asRecord(entry);
            return {
              url: safeUrl(rec.url) ?? "",
              mimeType: String(rec.mimeType ?? "").toLowerCase(),
              bitrate: safeInt(rec.bitrate) ?? 0,
            };
          },
        );

        const picked = selectBestAudioStreams(candidates);
        if (picked) {
          this.preferredPipedIdx = Math.max(0, this.pipedInstances.indexOf(instance));
          return {
            provider: "ytmusic",
            id: cleanId,
            uri: picked.best.url,
            streamUrls: picked.streamUrls,
            mimeType: picked.best.mimeType || null,
            expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
          };
        }
      } catch {
        // Fail over to next Piped instance.
      }
    }

    // 2. Fail over to Invidious instances
    for (const instance of this.getOrderedInstances(
      this.invidiousInstances,
      this.preferredInvidiousIdx,
    )) {
      try {
        const payload = asRecord(
          await this.fetchJson(
            `${instance}/api/v1/videos/${encodeURIComponent(cleanId)}`,
          ),
        );
        const candidates: CandidateAudioStream[] = asArray(
          payload.adaptiveFormats,
        ).map((entry) => {
          const rec = asRecord(entry);
          return {
            url: safeUrl(rec.url) ?? "",
            mimeType: String(rec.type ?? "").toLowerCase(),
            bitrate: safeInt(rec.bitrate) ?? 0,
          };
        });

        const picked = selectBestAudioStreams(candidates);
        if (picked) {
          this.preferredInvidiousIdx = Math.max(
            0,
            this.invidiousInstances.indexOf(instance),
          );
          return {
            provider: "ytmusic",
            id: cleanId,
            uri: picked.best.url,
            streamUrls: picked.streamUrls,
            mimeType: picked.best.mimeType || null,
            expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
          };
        }
      } catch {
        // Fail over to next Invidious instance.
      }
    }

    throw new UpstreamError(
      `Could not resolve audio stream for YouTube Music track "${cleanId}"`,
    );
  }

  async getTrackById(videoId: string): Promise<Track> {
    const cleanId = extractVideoId(videoId);
    if (!cleanId) {
      throw new NotFoundError("Invalid YouTube Music track ID");
    }

    for (const instance of this.getOrderedInstances(
      this.pipedInstances,
      this.preferredPipedIdx,
    )) {
      try {
        const payload = asRecord(
          await this.fetchJson(`${instance}/streams/${encodeURIComponent(cleanId)}`),
        );
        const title = decodeHtmlEntities(String(payload.title ?? "").trim());
        if (!title) continue;

        const candidates: CandidateAudioStream[] = asArray(payload.audioStreams).map(
          (entry) => {
            const rec = asRecord(entry);
            return {
              url: safeUrl(rec.url) ?? "",
              mimeType: String(rec.mimeType ?? "").toLowerCase(),
              bitrate: safeInt(rec.bitrate) ?? 0,
            };
          },
        );
        const picked = selectBestAudioStreams(candidates);
        const thumb = safeUrl(payload.thumbnailUrl);
        const artistName =
          decodeHtmlEntities(String(payload.uploader ?? "").trim()) ||
          "YouTube Music";

        this.preferredPipedIdx = Math.max(0, this.pipedInstances.indexOf(instance));
        return {
          id: cleanId,
          provider: "ytmusic",
          title,
          subtitle: "YouTube Music",
          artistName,
          artists: [
            {
              id: artistName.toLowerCase().replace(/\s+/g, "-").slice(0, 32),
              name: artistName,
              imageUrl: safeUrl(payload.uploaderAvatar),
              url: null,
            },
          ],
          album: { id: null, name: "YouTube Music", url: null },
          durationSec: Math.max(0, safeInt(payload.duration) ?? 0),
          language: "global",
          releaseYear: null,
          playCount: safeInt(payload.views),
          explicit: false,
          hasLyrics: false,
          images: thumb ? [{ quality: "500x500", url: thumb }] : [],
          imageUrl: thumb,
          imageThumbUrl: thumb,
          streamUrls: picked?.streamUrls ?? [],
          permalinkUrl: `https://music.youtube.com/watch?v=${cleanId}`,
          accentColor: pickAmbientColor(`yt:${cleanId}`),
        };
      } catch {
        // Fail over.
      }
    }

    // Fallback: resolve stream directly from Invidious and build minimal track metadata.
    const stream = await this.getStreamUrl(cleanId);
    return {
      id: cleanId,
      provider: "ytmusic",
      title: "YouTube Music Track",
      subtitle: "YouTube Music",
      artistName: "YouTube Music",
      artists: [],
      album: { id: null, name: "YouTube Music", url: null },
      durationSec: 0,
      language: "global",
      releaseYear: null,
      playCount: null,
      explicit: false,
      hasLyrics: false,
      images: [],
      imageUrl: null,
      imageThumbUrl: null,
      streamUrls: stream.streamUrls,
      permalinkUrl: `https://music.youtube.com/watch?v=${cleanId}`,
      accentColor: pickAmbientColor(`yt:${cleanId}`),
    };
  }

  async getPlaylistById(playlistId: string): Promise<RemotePlaylistDetail> {
    const cleanId = extractPlaylistId(playlistId);
    if (!cleanId) {
      throw new NotFoundError("Invalid YouTube Music playlist ID");
    }

    for (const instance of this.getOrderedInstances(
      this.pipedInstances,
      this.preferredPipedIdx,
    )) {
      try {
        const payload = asRecord(
          await this.fetchJson(
            `${instance}/playlists/${encodeURIComponent(cleanId)}`,
          ),
        );
        const tracks = asArray(payload.relatedStreams)
          .map(normalizePipedTrack)
          .filter((t): t is Track => t !== null);
        const title = decodeHtmlEntities(String(payload.name ?? "").trim());
        if (title || tracks.length > 0) {
          this.preferredPipedIdx = Math.max(0, this.pipedInstances.indexOf(instance));
          return {
            id: cleanId,
            provider: "ytmusic",
            title: title || "Playlist",
            subtitle: decodeHtmlEntities(String(payload.uploader ?? "")),
            description: payload.uploader ? String(payload.uploader) : null,
            imageUrl: safeUrl(payload.thumbnailUrl),
            url: `https://music.youtube.com/playlist?list=${cleanId}`,
            language: "global",
            trackCount: tracks.length,
            tracks,
          };
        }
      } catch {
        // Fail over.
      }
    }

    for (const instance of this.getOrderedInstances(
      this.invidiousInstances,
      this.preferredInvidiousIdx,
    )) {
      try {
        const payload = asRecord(
          await this.fetchJson(
            `${instance}/api/v1/playlists/${encodeURIComponent(cleanId)}`,
          ),
        );
        const tracks = asArray(payload.videos)
          .map(normalizeInvidiousTrack)
          .filter((t): t is Track => t !== null);
        const title = decodeHtmlEntities(String(payload.title ?? "").trim());
        if (title || tracks.length > 0) {
          this.preferredInvidiousIdx = Math.max(
            0,
            this.invidiousInstances.indexOf(instance),
          );
          return {
            id: cleanId,
            provider: "ytmusic",
            title: title || "Playlist",
            subtitle: decodeHtmlEntities(String(payload.author ?? "")),
            description: payload.description
              ? decodeHtmlEntities(String(payload.description))
              : null,
            imageUrl: safeUrl(payload.playlistThumbnail),
            url: `https://music.youtube.com/playlist?list=${cleanId}`,
            language: "global",
            trackCount: tracks.length,
            tracks,
          };
        }
      } catch {
        // Fail over.
      }
    }

    throw new NotFoundError(`YouTube Music playlist "${cleanId}" was not found`);
  }
}
