import { useAuthStore, type ApiResponse } from "@sagopy/shared";
import { API_BASE_URL } from "./api-config";

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const { token, clearSession } = useAuthStore.getState();
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && token) {
    await clearSession();
  }

  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload || !payload.success) {
    const code =
      payload && !payload.success ? payload.error.code : `HTTP_${response.status}`;
    const message =
      payload && !payload.success
        ? payload.error.message
        : `Request failed with status ${response.status}`;
    throw new ApiClientError(response.status, code, message);
  }

  return payload.data;
}
