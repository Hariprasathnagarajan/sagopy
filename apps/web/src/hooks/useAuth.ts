"use client";

import { useCallback, useEffect, useState } from "react";
import {
  useAuthStore,
  type AuthResponse,
  type AuthStorageAdapter,
  type AuthUser,
  type LoginInput,
  type RegisterInput,
} from "@sagopy/shared";
import { apiRequest } from "@/lib/api-client";

const webStorageAdapter: AuthStorageAdapter = {
  getItem: (key) => (typeof window === "undefined" ? null : window.localStorage.getItem(key)),
  setItem: (key, value) => {
    if (typeof window !== "undefined") window.localStorage.setItem(key, value);
  },
  removeItem: (key) => {
    if (typeof window !== "undefined") window.localStorage.removeItem(key);
  },
};

let storageConfigured = false;

export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const configureStorage = useAuthStore((s) => s.configureStorage);
  const hydrate = useAuthStore((s) => s.hydrate);
  const setSession = useAuthStore((s) => s.setSession);
  const clearSession = useAuthStore((s) => s.clearSession);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!storageConfigured) {
      storageConfigured = true;
      configureStorage(webStorageAdapter);
      void hydrate();
    }
  }, [configureStorage, hydrate]);

  const login = useCallback(
    async (input: LoginInput): Promise<AuthUser> => {
      setIsSubmitting(true);
      setError(null);
      try {
        const res = await apiRequest<AuthResponse>("/api/auth/login", {
          method: "POST",
          body: JSON.stringify(input),
        });
        await setSession(res.user, res.token);
        return res.user;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Sign in failed";
        setError(msg);
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [setSession],
  );

  const register = useCallback(
    async (input: RegisterInput): Promise<AuthUser> => {
      setIsSubmitting(true);
      setError(null);
      try {
        const res = await apiRequest<AuthResponse>("/api/auth/register", {
          method: "POST",
          body: JSON.stringify(input),
        });
        await setSession(res.user, res.token);
        return res.user;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Account creation failed";
        setError(msg);
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [setSession],
  );

  const refreshMe = useCallback(async () => {
    if (!useAuthStore.getState().token) return null;
    try {
      const profile = await apiRequest<AuthUser>("/api/auth/me");
      const currentToken = useAuthStore.getState().token;
      if (currentToken) {
        await setSession(profile, currentToken);
      }
      return profile;
    } catch {
      return null;
    }
  }, [setSession]);

  const logout = useCallback(async () => {
    setError(null);
    await clearSession();
  }, [clearSession]);

  return {
    user,
    token,
    isAuthenticated,
    isHydrated,
    isSubmitting,
    error,
    clearError: () => setError(null),
    login,
    register,
    refreshMe,
    logout,
  };
}
