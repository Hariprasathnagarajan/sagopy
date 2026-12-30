import type { RealtimeTokenResponse, RealtimeTransport } from "@sagopy/shared";

/**
 * Sagopy Connect uses PostgreSQL as the single source of truth with adaptive
 * foreground polling across Web and Mobile (no external realtime vendor).
 */
export function getRealtimeTransport(): RealtimeTransport {
  return "polling";
}

export function issueRealtimeToken(): RealtimeTokenResponse {
  return {
    transport: "polling",
    serverNowMs: Date.now(),
  };
}
