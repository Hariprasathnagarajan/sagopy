import { create } from "zustand";
import type { AuthUser } from "../schemas/auth.schema.js";

export interface AuthStorageAdapter {
  getItem: (key: string) => Promise<string | null> | string | null;
  setItem: (key: string, value: string) => Promise<void> | void;
  removeItem: (key: string) => Promise<void> | void;
}

const SESSION_STORAGE_KEY = "sagopy.auth.session";

interface PersistedSession {
  user: AuthUser;
  token: string;
}

export interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  storage: AuthStorageAdapter | null;

  configureStorage: (adapter: AuthStorageAdapter) => void;
  hydrate: () => Promise<void>;
  setSession: (user: AuthUser, token: string) => Promise<void>;
  clearSession: () => Promise<void>;
}

/**
 * Platform-agnostic auth store.
 * Web injects a `localStorage` adapter; Mobile injects an `expo-secure-store` adapter.
 */
export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isHydrated: false,
  storage: null,

  configureStorage: (adapter) => {
    set({ storage: adapter });
  },

  hydrate: async () => {
    const storage = get().storage;
    if (!storage) {
      set({ isHydrated: true });
      return;
    }

    try {
      const raw = await storage.getItem(SESSION_STORAGE_KEY);
      if (!raw) {
        set({ user: null, token: null, isAuthenticated: false, isHydrated: true });
        return;
      }
      const parsed = JSON.parse(raw) as Partial<PersistedSession>;
      if (parsed.token && parsed.user?.id && parsed.user?.email) {
        set({
          user: parsed.user,
          token: parsed.token,
          isAuthenticated: true,
          isHydrated: true,
        });
        return;
      }
      await storage.removeItem(SESSION_STORAGE_KEY);
      set({ user: null, token: null, isAuthenticated: false, isHydrated: true });
    } catch {
      set({ user: null, token: null, isAuthenticated: false, isHydrated: true });
    }
  },

  setSession: async (user, token) => {
    set({ user, token, isAuthenticated: true, isHydrated: true });
    const storage = get().storage;
    if (storage) {
      try {
        await storage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify({ user, token } satisfies PersistedSession),
        );
      } catch {
        // Keep in-memory session active even if storage write fails.
      }
    }
  },

  clearSession: async () => {
    set({ user: null, token: null, isAuthenticated: false, isHydrated: true });
    const storage = get().storage;
    if (storage) {
      try {
        await storage.removeItem(SESSION_STORAGE_KEY);
      } catch {
        // Ignore storage removal errors during sign-out.
      }
    }
  },
}));
