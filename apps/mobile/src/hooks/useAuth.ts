import { useCallback, useState } from "react";
import {
  useAuthStore,
  type AuthResponse,
  type AuthUser,
  type LoginInput,
  type RegisterInput,
} from "@sagopy/shared";
import { apiRequest } from "@/lib/api-client";

export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const setSession = useAuthStore((s) => s.setSession);
  const clearSession = useAuthStore((s) => s.clearSession);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        const msg = err instanceof Error ? err.message : "Registration failed";
        setError(msg);
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [setSession],
  );

  const refreshMe = useCallback(async () => {
    const activeToken = useAuthStore.getState().token;
    if (!activeToken) return null;
    try {
      const me = await apiRequest<AuthUser>("/api/auth/me");
      await setSession(me, activeToken);
      return me;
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
