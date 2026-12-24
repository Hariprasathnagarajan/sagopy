import type { FastifyPluginAsync } from "fastify";
import { prisma, type User } from "@sagopy/db";
import {
  LoginSchema,
  RegisterSchema,
  type ApiSuccessBody,
  type AuthResponse,
  type AuthUser,
} from "@sagopy/shared";
import { requireAuth } from "../lib/auth.js";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from "../lib/errors.js";
import { hashPassword, verifyPassword } from "../lib/password.js";

function toAuthUser(user: User): AuthUser {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    preferredQuality: user.preferredQuality,
    preferredLanguage: user.preferredLanguage,
    createdAt: user.createdAt.toISOString(),
  };
}

function buildUsernameSeed(email: string): string {
  const local = email.split("@")[0] ?? "listener";
  const cleaned = local.replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 36);
  const base = cleaned.length >= 3 ? cleaned.toLowerCase() : "listener";
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base}_${suffix}`;
}

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.post("/api/auth/register", async (request, reply) => {
    const parsed = RegisterSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new BadRequestError("Invalid registration payload", parsed.error.issues);
    }

    const { email, password, displayName, username } = parsed.data;
    const existingEmail = await prisma.user.findUnique({ where: { email } });
    if (existingEmail) {
      throw new ConflictError("An account with this email already exists");
    }

    let resolvedUsername = username ?? buildUsernameSeed(email);
    if (username) {
      const existingUsername = await prisma.user.findUnique({
        where: { username },
      });
      if (existingUsername) {
        throw new ConflictError("Username is already taken");
      }
    }

    const passwordHash = await hashPassword(password);
    const created = await prisma.user.create({
      data: {
        email,
        username: resolvedUsername,
        displayName,
        passwordHash,
      },
    });

    const token = app.jwt.sign({ id: created.id, email: created.email });
    const body: ApiSuccessBody<AuthResponse> = {
      success: true,
      data: { user: toAuthUser(created), token },
    };
    return reply.status(201).send(body);
  });

  app.post("/api/auth/login", async (request, reply) => {
    const parsed = LoginSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new BadRequestError("Invalid login credentials", parsed.error.issues);
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const token = app.jwt.sign({ id: user.id, email: user.email });
    const body: ApiSuccessBody<AuthResponse> = {
      success: true,
      data: { user: toAuthUser(user), token },
    };
    return reply.send(body);
  });

  app.get("/api/auth/me", { preHandler: [requireAuth] }, async (request, reply) => {
    const user = await prisma.user.findUnique({
      where: { id: request.user.id },
    });
    if (!user) {
      throw new NotFoundError("Account not found");
    }

    const body: ApiSuccessBody<AuthUser> = {
      success: true,
      data: toAuthUser(user),
    };
    return reply.send(body);
  });
};
