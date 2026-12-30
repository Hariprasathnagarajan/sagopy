import type {
  ApiResponse,
  AudioQuality,
  MusicProvider,
  RemotePlaylistDetail,
  StreamResolution,
} from "@sagopy/shared";
import { API_BASE_URL } from "./api-config";

/**
 * Dynamically resolves a fresh playable stream URL from `/api/stream/:provider/:id`
 * so expired signed CDN links never break playback.
 */
export async function resolveOnlineStream(params: {
  provider: MusicProvider;
  id: string;
  quality: AudioQuality;
}): Promise<{ uri: string; streamUrls?: StreamResolution["streamUrls"] } | null> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/stream/${encodeURIComponent(params.provider)}/${encodeURIComponent(params.id)}`,
    );
    const payload = (await response.json()) as ApiResponse<StreamResolution>;
    if (!response.ok || !payload.success) {
      return null;
    }
    return {
      uri: payload.data.uri,
      streamUrls: payload.data.streamUrls,
    };
  } catch {
    return null;
  }
}

/**
 * Fetches full tracklist for a remote JioSaavn or YouTube Music playlist.
 */
export async function fetchRemotePlaylist(
  id: string,
  provider: MusicProvider = "jiosaavn",
): Promise<RemotePlaylistDetail> {
  const url = new URL(`${API_BASE_URL}/api/playlist/${encodeURIComponent(id)}`);
  url.searchParams.set("provider", provider);
  const response = await fetch(url);
  const payload = (await response.json()) as ApiResponse<RemotePlaylistDetail>;
  if (!response.ok || !payload.success) {
    throw new Error(
      payload.success ? `HTTP ${response.status}` : payload.error.message,
    );
  }
  return payload.data;
}
