import type { FastifyReply, FastifyRequest } from "fastify";
import { UnauthorizedError } from "./errors.js";

export interface JwtUserPayload {
  id: string;
  email: string;
}

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: JwtUserPayload;
    user: JwtUserPayload;
  }
}

/**
 * Reusable Fastify `preHandler` enforcing a valid Bearer JWT.
 * Populates `request.user` (`{ id, email }`) or throws 401 UNAUTHORIZED.
 */
export async function requireAuth(
  request: FastifyRequest,
  _reply: FastifyReply,
): Promise<void> {
  const authHeader = request.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new UnauthorizedError("Missing or malformed Authorization header");
  }

  try {
    await request.jwtVerify();
    if (!request.user?.id || !request.user?.email) {
      throw new UnauthorizedError("Invalid authentication token payload");
    }
  } catch (err) {
    if (err instanceof UnauthorizedError) throw err;
    throw new UnauthorizedError("Invalid or expired authentication token");
  }
}
