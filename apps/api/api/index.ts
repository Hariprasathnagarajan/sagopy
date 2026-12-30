import type { IncomingMessage, ServerResponse } from "node:http";
import { loadEnv } from "../dist/config/env.js";
import { buildApp, type BuiltApp } from "../dist/app.js";

let cachedAppPromise: Promise<BuiltApp> | null = null;

function getApp(): Promise<BuiltApp> {
  if (!cachedAppPromise) {
    cachedAppPromise = (async () => {
      const env = loadEnv();
      const built = await buildApp(env);
      await built.app.ready();
      return built;
    })().catch((err) => {
      cachedAppPromise = null;
      throw err;
    });
  }
  return cachedAppPromise;
}

/**
 * Vercel Serverless Function entrypoint for `@sagopy/api`.
 * Caches the Fastify instance across warm invocations.
 */
export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const { app } = await getApp();
  app.server.emit("request", req, res);
}
