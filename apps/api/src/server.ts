import { loadEnv } from "./config/env.js";
import { buildApp } from "./app.js";

async function start(): Promise<void> {
  const env = loadEnv();
  const { app } = await buildApp(env);

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, "Shutting down gracefully...");
    await app.close();
    process.exit(0);
  };

  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));

  await app.listen({ host: env.HOST, port: env.PORT });
  app.log.info(
    `Sagopy API listening on http://${env.HOST}:${env.PORT} (mode: ${env.JIOSAAVN_MODE})`,
  );
}

start().catch((err) => {
  console.error("Failed to start Sagopy API:", err);
  process.exit(1);
});
