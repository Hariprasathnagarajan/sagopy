import {
  pickAmbientColor,
  type ArtistSummary,
  type ImageVariant,
  type SearchResult,
  type StreamUrl,
  type Track,
  type TrendingFeed,
  type TrendingPlaylist,
} from "@sagopy/shared";
import type { AppEnv } from "../config/env.js";
import {
  NotFoundError,
  UpstreamError,
  UpstreamTimeoutError,
} from "../lib/errors.js";
import {
  decodeHtmlEntities,
  safeInt,
  safeUrl,
} from "../lib/html-entities.js";
import { expandStreamQualities } from "./crypto.service.js";

const DEFAULT_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9",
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

function buildImageVariants(rawUrl: string | null): ImageVariant[] {
  if (!rawUrl) return [];
  const sizes: Array<ImageVariant["quality"]> = ["50x50", "150x150", "500x500"];
  if (/-(50x50|150x150|500x500)\.(jpg|jpeg|png|webp)$/i.test(rawUrl)) {
    return sizes.map((quality) => ({
      quality,
      url: rawUrl.replace(
        /-(50x50|150x150|500x500)\.(jpg|jpeg|png|webp)$/i,
        `-${quality}.$2`,
      ),
    }));
  }
  return [{ quality: "original", url: rawUrl }];
}

function normalizeSaavnDevImages(input: unknown): ImageVariant[] {
  if (typeof input === "string") {
    return buildImageVariants(safeUrl(input));
  }
  const items = asArray(input);
  const variants: ImageVariant[] = [];
  for (const item of items) {
    const rec = asRecord(item);
    const url = safeUrl(rec.url ?? rec.link);
    if (!url) continue;
    const rawQuality = String(rec.quality ?? "original");
    const quality: ImageVariant["quality"] =
      rawQuality === "50x50" ||
      rawQuality === "150x150" ||
      rawQuality === "500x500"
        ? rawQuality
        : "original";
    variants.push({ quality, url });
  }
  return variants;
}

function pickImageUrl(
  variants: ImageVariant[],
  preferred: ImageVariant["quality"],
): string | null {
  return (
    variants.find((v) => v.quality === preferred)?.url ??
    variants[variants.length - 1]?.url ??
    null
  );
}

function normalizeDirectArtists(moreInfo: JsonRecord): ArtistSummary[] {
  const artistMap = asRecord(moreInfo.artistMap);
  const primary = asArray(artistMap.primary_artists);
  const featured = asArray(artistMap.featured_artists);
  const source = primary.length > 0 ? [...primary, ...featured] : asArray(artistMap.artists);

  const artists: ArtistSummary[] = [];
  const seen = new Set<string>();

  for (const entry of source) {
    const rec = asRecord(entry);
    const id = String(rec.id ?? "").trim();
    const name = decodeHtmlEntities(String(rec.name ?? ""));
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);
    artists.push({
      id,
      name,
      role: typeof rec.role === "string" ? rec.role : undefined,
      imageUrl: safeUrl(rec.image),
      url: safeUrl(rec.perma_url),
    });
  }
  return artists;
}

function normalizeDirectTrack(raw: unknown): Track | null {
  const rec = asRecord(raw);
  const moreInfo = asRecord(rec.more_info);
  const id = String(rec.id ?? "").trim();
  const title = decodeHtmlEntities(
    String(rec.title ?? rec.song ?? "").trim(),
  );
  if (!id || !title) return null;

  const artists = normalizeDirectArtists(moreInfo);
  const fallbackArtist = decodeHtmlEntities(
    String(rec.subtitle ?? moreInfo.music ?? rec.primary_artists ?? ""),
  );
  const artistName =
    artists.map((a) => a.name).join(", ") ||
    fallbackArtist.split(" - ")[0]?.trim() ||
    "Unknown Artist";

  const images = buildImageVariants(safeUrl(rec.image));
  const encryptedMediaUrl = String(
    moreInfo.encrypted_media_url ?? rec.encrypted_media_url ?? "",
  );
  const streamUrls: StreamUrl[] = encryptedMediaUrl
    ? expandStreamQualities(encryptedMediaUrl)
    : [];

  return {
    id,
    title,
    subtitle: decodeHtmlEntities(String(rec.subtitle ?? "")),
    artistName,
    artists,
    album: {
      id: moreInfo.album_id ? String(moreInfo.album_id) : rec.albumid ? String(rec.albumid) : null,
      name: decodeHtmlEntities(
        String(moreInfo.album ?? rec.album ?? title),
      ),
      url: safeUrl(moreInfo.album_url ?? rec.album_url),
    },
    durationSec: safeInt(moreInfo.duration ?? rec.duration) ?? 0,
    language: String(rec.language ?? "hindi").toLowerCase(),
    releaseYear: safeInt(rec.year),
    playCount: safeInt(rec.play_count),
    explicit:
      rec.explicit_content === "1" ||
      rec.explicit_content === 1 ||
      rec.explicit_content === true,
    hasLyrics:
      moreInfo.has_lyrics === "true" ||
      moreInfo.has_lyrics === true ||
      rec.has_lyrics === "true",
    images,
    imageUrl: pickImageUrl(images, "500x500"),
    imageThumbUrl: pickImageUrl(images, "150x150"),
    streamUrls,
    permalinkUrl: safeUrl(rec.perma_url),
    accentColor: pickAmbientColor(id),
  };
}

function normalizeSaavnDevTrack(raw: unknown): Track | null {
  const rec = asRecord(raw);
  const id = String(rec.id ?? "").trim();
  const title = decodeHtmlEntities(String(rec.name ?? rec.title ?? ""));
  if (!id || !title) return null;

  const artistsObj = asRecord(rec.artists);
  const rawArtists = [
    ...asArray(artistsObj.primary),
    ...asArray(artistsObj.featured),
  ];

  const artists: ArtistSummary[] = [];
  const seen = new Set<string>();
  for (const entry of rawArtists) {
    const artistRec = asRecord(entry);
    const artistId = String(artistRec.id ?? "").trim();
    const artistName = decodeHtmlEntities(String(artistRec.name ?? ""));
    if (!artistId || !artistName || seen.has(artistId)) continue;
    seen.add(artistId);
    const artistImages = normalizeSaavnDevImages(artistRec.image);
    artists.push({
      id: artistId,
      name: artistName,
      role: typeof artistRec.role === "string" ? artistRec.role : undefined,
      imageUrl: pickImageUrl(artistImages, "150x150"),
      url: safeUrl(artistRec.url),
    });
  }

  const artistName =
    artists.map((a) => a.name).join(", ") ||
    decodeHtmlEntities(String(rec.primaryArtists ?? "")) ||
    "Unknown Artist";

  const images = normalizeSaavnDevImages(rec.image);
  const albumRec = asRecord(rec.album);
  const streamUrls: StreamUrl[] = [];
  for (const entry of asArray(rec.downloadUrl)) {
    const dl = asRecord(entry);
    const url = safeUrl(dl.url ?? dl.link);
    const quality = String(dl.quality ?? "");
    if (
      url &&
      (quality === "96kbps" || quality === "160kbps" || quality === "320kbps")
    ) {
      streamUrls.push({ quality, url });
    }
  }

  return {
    id,
    title,
    subtitle: decodeHtmlEntities(String(rec.label ?? rec.description ?? "")),
    artistName,
    artists,
    album: {
      id: albumRec.id ? String(albumRec.id) : null,
      name: decodeHtmlEntities(
        String(
          typeof rec.album === "string" ? rec.album : (albumRec.name ?? title),
        ),
      ),
      url: safeUrl(albumRec.url),
    },
    durationSec: safeInt(rec.duration) ?? 0,
    language: String(rec.language ?? "hindi").toLowerCase(),
    releaseYear: safeInt(rec.year),
    playCount: safeInt(rec.playCount),
    explicit: Boolean(rec.explicitContent),
    hasLyrics: Boolean(rec.hasLyrics),
    images,
    imageUrl: pickImageUrl(images, "500x500"),
    imageThumbUrl: pickImageUrl(images, "150x150"),
    streamUrls,
    permalinkUrl: safeUrl(rec.url),
    accentColor: pickAmbientColor(id),
  };
}

/**
 * Unified JioSaavn proxy service supporting two upstream modes:
 * - `direct`: calls `https://www.jiosaavn.com/api.php` directly and decrypts media URLs
 * - `saavn_dev`: calls a self-hosted or public `sumitkolhe/jiosaavn-api` compatible host
 */
export class JioSaavnService {
  private readonly mode: AppEnv["JIOSAAVN_MODE"];
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor(env: AppEnv) {
    this.mode = env.JIOSAAVN_MODE;
    this.baseUrl = env.JIOSAAVN_API_BASE_URL.replace(/\/+$/, "");
    this.timeoutMs = env.JIOSAAVN_TIMEOUT_MS;
  }

  get providerName(): "jiosaavn-direct" | "saavn-dev" {
    return this.mode === "direct" ? "jiosaavn-direct" : "saavn-dev";
  }

  private async fetchJson(
    url: URL,
    language = "hindi",
  ): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          ...DEFAULT_HEADERS,
          Cookie: `L=${encodeURIComponent(language)}; gdpr_acceptance=true; DL=english`,
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new UpstreamError(
          `JioSaavn upstream returned HTTP ${response.status}`,
          { status: response.status },
        );
      }

      const text = await response.text();
      if (!text.trim()) {
        throw new UpstreamError("JioSaavn upstream returned an empty response");
      }

      return JSON.parse(text) as unknown;
    } catch (err) {
      if (err instanceof UpstreamError) throw err;
      if (err instanceof Error && err.name === "AbortError") {
        throw new UpstreamTimeoutError(
          `JioSaavn request timed out after ${this.timeoutMs}ms`,
        );
      }
      throw new UpstreamError("Failed to communicate with JioSaavn API", {
        reason: err instanceof Error ? err.message : String(err),
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private buildDirectUrl(params: Record<string, string | number>): URL {
    const url = new URL(this.baseUrl);
    url.searchParams.set("_format", "json");
    url.searchParams.set("_marker", "0");
    url.searchParams.set("api_version", "4");
    url.searchParams.set("ctx", "web6dot0");
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, String(value));
    }
    return url;
  }

  async search(params: {
    q: string;
    page: number;
    limit: number;
    type: "songs" | "all";
  }): Promise<SearchResult> {
    if (this.mode === "saavn_dev") {
      return this.searchSaavnDev(params);
    }
    return this.searchDirect(params);
  }

  private async searchDirect(params: {
    q: string;
    page: number;
    limit: number;
    type: "songs" | "all";
  }): Promise<SearchResult> {
    const songUrl = this.buildDirectUrl({
      __call: "search.getResults",
      q: params.q,
      p: params.page,
      n: params.limit,
    });

    const songsPayload = asRecord(await this.fetchJson(songUrl));
    const tracks = asArray(songsPayload.results)
      .map(normalizeDirectTrack)
      .filter((t): t is Track => t !== null);

    let albums: SearchResult["albums"] = [];
    let artists: SearchResult["artists"] = [];
    let playlists: SearchResult["playlists"] = [];

    if (params.type === "all") {
      const autoUrl = this.buildDirectUrl({
        __call: "autocomplete.get",
        query: params.q,
      });
      const autoPayload = asRecord(await this.fetchJson(autoUrl));

      albums = asArray(asRecord(autoPayload.albums).data).map((item) => {
        const rec = asRecord(item);
        const more = asRecord(rec.more_info);
        return {
          id: String(rec.id ?? ""),
          title: decodeHtmlEntities(String(rec.title ?? "")),
          artistName: decodeHtmlEntities(
            String(more.music ?? rec.description ?? ""),
          ),
          imageUrl: pickImageUrl(buildImageVariants(safeUrl(rec.image)), "500x500"),
          year: safeInt(more.year),
          language: more.language ? String(more.language) : null,
          url: safeUrl(rec.url),
        };
      });

      artists = asArray(asRecord(autoPayload.artists).data).map((item) => {
        const rec = asRecord(item);
        return {
          id: String(rec.id ?? ""),
          name: decodeHtmlEntities(String(rec.title ?? "")),
          imageUrl: pickImageUrl(buildImageVariants(safeUrl(rec.image)), "150x150"),
          url: safeUrl(rec.url),
        };
      });

      playlists = asArray(asRecord(autoPayload.playlists).data).map((item) => {
        const rec = asRecord(item);
        const more = asRecord(rec.more_info);
        return {
          id: String(rec.id ?? ""),
          title: decodeHtmlEntities(String(rec.title ?? "")),
          description: rec.description
            ? decodeHtmlEntities(String(rec.description))
            : null,
          imageUrl: pickImageUrl(buildImageVariants(safeUrl(rec.image)), "500x500"),
          language: more.language ? String(more.language) : null,
          url: safeUrl(rec.url),
        };
      });
    }

    return {
      query: params.q,
      page: params.page,
      limit: params.limit,
      total: safeInt(songsPayload.total) ?? tracks.length,
      tracks,
      albums,
      artists,
      playlists,
    };
  }

  private async searchSaavnDev(params: {
    q: string;
    page: number;
    limit: number;
    type: "songs" | "all";
  }): Promise<SearchResult> {
    const songUrl = new URL(`${this.baseUrl}/search/songs`);
    songUrl.searchParams.set("query", params.q);
    songUrl.searchParams.set("page", String(Math.max(0, params.page - 1)));
    songUrl.searchParams.set("limit", String(params.limit));

    const payload = asRecord(await this.fetchJson(songUrl));
    const data = asRecord(payload.data);
    const tracks = asArray(data.results)
      .map(normalizeSaavnDevTrack)
      .filter((t): t is Track => t !== null);

    let albums: SearchResult["albums"] = [];
    let artists: SearchResult["artists"] = [];
    let playlists: SearchResult["playlists"] = [];

    if (params.type === "all") {
      const globalUrl = new URL(`${this.baseUrl}/search`);
      globalUrl.searchParams.set("query", params.q);
      const globalData = asRecord(asRecord(await this.fetchJson(globalUrl)).data);

      albums = asArray(asRecord(globalData.albums).results).map((item) => {
        const rec = asRecord(item);
        const imgs = normalizeSaavnDevImages(rec.image);
        return {
          id: String(rec.id ?? ""),
          title: decodeHtmlEntities(String(rec.title ?? "")),
          artistName: decodeHtmlEntities(String(rec.artist ?? "")),
          imageUrl: pickImageUrl(imgs, "500x500"),
          year: safeInt(rec.year),
          language: rec.language ? String(rec.language) : null,
          url: safeUrl(rec.url),
        };
      });

      artists = asArray(asRecord(globalData.artists).results).map((item) => {
        const rec = asRecord(item);
        const imgs = normalizeSaavnDevImages(rec.image);
        return {
          id: String(rec.id ?? ""),
          name: decodeHtmlEntities(String(rec.title ?? "")),
          imageUrl: pickImageUrl(imgs, "150x150"),
          url: safeUrl(rec.url),
        };
      });

      playlists = asArray(asRecord(globalData.playlists).results).map((item) => {
        const rec = asRecord(item);
        const imgs = normalizeSaavnDevImages(rec.image);
        return {
          id: String(rec.id ?? ""),
          title: decodeHtmlEntities(String(rec.title ?? "")),
          description: rec.description
            ? decodeHtmlEntities(String(rec.description))
            : null,
          imageUrl: pickImageUrl(imgs, "500x500"),
          language: rec.language ? String(rec.language) : null,
          url: safeUrl(rec.url),
        };
      });
    }

    return {
      query: params.q,
      page: params.page,
      limit: params.limit,
      total: safeInt(data.total) ?? tracks.length,
      tracks,
      albums,
      artists,
      playlists,
    };
  }

  async getSongById(id: string): Promise<Track> {
    const cleanId = id.trim();
    if (!cleanId) {
      throw new NotFoundError("Song ID cannot be empty");
    }

    if (this.mode === "saavn_dev") {
      const url = new URL(`${this.baseUrl}/songs/${encodeURIComponent(cleanId)}`);
      const payload = asRecord(await this.fetchJson(url));
      const first = asArray(payload.data)[0];
      const track = normalizeSaavnDevTrack(first);
      if (!track) {
        throw new NotFoundError(`Song "${cleanId}" was not found`);
      }
      return track;
    }

    const url = this.buildDirectUrl({
      __call: "song.getDetails",
      pids: cleanId,
      cc: "in",
    });
    const payload = asRecord(await this.fetchJson(url));
    const rawSong =
      asArray(payload.songs)[0] ?? payload[cleanId] ?? Object.values(payload)[0];
    const track = normalizeDirectTrack(rawSong);
    if (!track) {
      throw new NotFoundError(`Song "${cleanId}" was not found`);
    }
    return track;
  }

  async getTrending(language: string, limit: number): Promise<TrendingFeed> {
    if (this.mode === "saavn_dev") {
      const searchResult = await this.searchSaavnDev({
        q: `top ${language} songs`,
        page: 1,
        limit,
        type: "all",
      });

      const featuredPlaylists: TrendingPlaylist[] = searchResult.playlists
        .slice(0, 10)
        .map((pl) => ({
          id: pl.id,
          title: pl.title,
          subtitle: pl.description ?? "",
          imageUrl: pl.imageUrl,
          url: pl.url,
          language: pl.language,
        }));

      return {
        language,
        tracks: searchResult.tracks.slice(0, limit),
        featuredPlaylists,
        updatedAt: new Date().toISOString(),
      };
    }

    const launchUrl = this.buildDirectUrl({
      __call: "webapi.getLaunchData",
      cc: "in",
    });
    const payload = asRecord(await this.fetchJson(launchUrl, language));

    const tracks = asArray(payload.new_trending)
      .filter((item) => asRecord(item).type === "song")
      .map(normalizeDirectTrack)
      .filter((t): t is Track => t !== null);

    // Some launch payloads return mostly albums/playlists in `new_trending`;
    // fall back to a language trending song query to ensure playable tracks.
    const finalTracks =
      tracks.length > 0
        ? tracks.slice(0, limit)
        : (
            await this.searchDirect({
              q: `trending ${language}`,
              page: 1,
              limit,
              type: "songs",
            })
          ).tracks;

    const featuredPlaylists: TrendingPlaylist[] = [
      ...asArray(payload.top_playlists),
      ...asArray(payload.charts),
    ]
      .slice(0, 12)
      .map((item) => {
        const rec = asRecord(item);
        return {
          id: String(rec.id ?? ""),
          title: decodeHtmlEntities(String(rec.title ?? "")),
          subtitle: decodeHtmlEntities(String(rec.subtitle ?? "")),
          imageUrl: pickImageUrl(
            buildImageVariants(safeUrl(rec.image)),
            "500x500",
          ),
          url: safeUrl(rec.perma_url),
          language: rec.language ? String(rec.language) : language,
        };
      })
      .filter((pl) => pl.id && pl.title);

    return {
      language,
      tracks: finalTracks,
      featuredPlaylists,
      updatedAt: new Date().toISOString(),
    };
  }
}
