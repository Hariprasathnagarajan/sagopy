/**
 * Resolves the Sagopy API base URL supporting both Vercel docs (`NEXT_PUBLIC_API_URL`)
 * and legacy configs (`NEXT_PUBLIC_API_BASE_URL`).
 */
export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://localhost:4000"
).replace(/\/+$/, "");
