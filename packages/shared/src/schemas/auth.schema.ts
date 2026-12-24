import { z } from "zod";

export const RegisterSchema = z.object({
  email: z.string().trim().email("Valid email is required").max(255).transform((v) => v.toLowerCase()),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
  displayName: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters")
    .max(100),
  username: z
    .string()
    .trim()
    .min(3)
    .max(50)
    .regex(/^[a-zA-Z0-9._-]+$/, "Username may only contain letters, numbers, ., _, and -")
    .transform((v) => v.toLowerCase())
    .optional(),
});
export type RegisterInput = z.infer<typeof RegisterSchema>;

export const LoginSchema = z.object({
  email: z.string().trim().email("Valid email is required").max(255).transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Password is required").max(128),
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const AuthUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  username: z.string(),
  displayName: z.string(),
  avatarUrl: z.string().url().nullable().default(null),
  preferredQuality: z.enum(["LOW_96", "MEDIUM_160", "HIGH_320"]).default("HIGH_320"),
  preferredLanguage: z.string().default("hindi"),
  createdAt: z.string(),
});
export type AuthUser = z.infer<typeof AuthUserSchema>;

export const AuthResponseSchema = z.object({
  user: AuthUserSchema,
  token: z.string().min(1),
});
export type AuthResponse = z.infer<typeof AuthResponseSchema>;
