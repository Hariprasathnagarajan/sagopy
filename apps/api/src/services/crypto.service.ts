import forge from "node-forge";
import type { StreamUrl } from "@sagopy/shared";

const JIOSAAVN_DES_KEY = "38346591";

/**
 * Decrypts JioSaavn `encrypted_media_url` values using pure-JS DES-ECB
 * (via node-forge) so it works on Node 20/22/24 without OpenSSL legacy flags.
 */
export function decryptMediaUrl(encryptedBase64: string): string | null {
  if (!encryptedBase64 || typeof encryptedBase64 !== "string") return null;
  try {
    const decodedBytes = forge.util.decode64(encryptedBase64);
    const decipher = forge.cipher.createDecipher("DES-ECB", JIOSAAVN_DES_KEY);
    decipher.start({ iv: "" });
    decipher.update(forge.util.createBuffer(decodedBytes, "raw"));
    const ok = decipher.finish();
    if (!ok) return null;

    const decrypted = decipher.output.toString().trim();
    if (!decrypted.startsWith("http")) return null;
    return decrypted.replace(/^http:\/\//i, "https://");
  } catch {
    return null;
  }
}

export function expandStreamQualities(encryptedBase64: string): StreamUrl[] {
  const baseUrl = decryptMediaUrl(encryptedBase64);
  if (!baseUrl) return [];

  const qualities: Array<{ suffix: string; quality: StreamUrl["quality"] }> = [
    { suffix: "_96", quality: "96kbps" },
    { suffix: "_160", quality: "160kbps" },
    { suffix: "_320", quality: "320kbps" },
  ];

  const hasKnownSuffix = /_(12|48|96|160|320)(\.[a-z0-9]+)$/i.test(baseUrl);
  if (!hasKnownSuffix) {
    return [{ quality: "160kbps", url: baseUrl }];
  }

  return qualities.map(({ suffix, quality }) => ({
    quality,
    url: baseUrl.replace(/_(12|48|96|160|320)(\.[a-z0-9]+)$/i, `${suffix}$2`),
  }));
}
