import "dotenv/config";
import { z } from "zod";

const DEV_JWT_FALLBACK = "sagopy-dev-only-jwt-secret-change-in-production-32chars";

const EnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:3000,http://localhost:8081"),
  DATABASE_URL: z.string().optional().default(""),
  REDIS_URL: z.string().optional().default(""),
  JWT_SECRET: z.string().optional(),
  JWT_EXPIRES_IN: z.string().min(1).default("7d"),
  RATE_LIMIT_MAX: z.coerce.number().int().min(10).default(120),
  RATE_LIMIT_WINDOW: z.string().default("1 minute"),
  JIOSAAVN_MODE: z.enum(["direct", "saavn_dev"]).default("direct"),
  JIOSAAVN_API_BASE_URL: z
    .string()
    .url()
    .default("https://www.jiosaavn.com/api.php"),
  JIOSAAVN_FALLBACK_URL: z
    .string()
    .url()
    .default("https://saavn.sumit.co/api"),
  JIOSAAVN_TIMEOUT_MS: z.coerce.number().int().min(1000).max(30000).default(8000),
  PIPED_API_INSTANCES: z
    .string()
    .default(
      "https://pipedapi.kavin.rocks,https://api.piped.private.coffee,https://pipedapi.adminforge.de,https://pipedapi.in.projectsegfau.lt",
    ),
  INVIDIOUS_API_INSTANCES: z
    .string()
    .default(
      "https://inv.nadeko.net,https://invidious.nerdvpn.de,https://invidious.jing.rocks",
    ),
  YTMUSIC_TIMEOUT_MS: z.coerce.number().int().min(1000).max(15000).default(5000),
  CACHE_DEFAULT_TTL_SEC: z.coerce.number().int().min(10).default(300),
  CACHE_MAX_ENTRIES: z.coerce.number().int().min(50).default(1000),
});

export type AppEnv = Omit<z.infer<typeof EnvSchema>, "JWT_SECRET"> & {
  JWT_SECRET: string;
  corsOriginList: string[];
  pipedInstanceList: string[];
  invidiousInstanceList: string[];
};

function parseCsvUrls(raw: string): string[] {
  return raw
    .split(",")
    .map((entry) => entry.trim().replace(/\/+$/, ""))
    .filter((entry) => /^https?:\/\//i.test(entry));
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = EnvSchema.safeParse(source);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }

  const rawSecret = parsed.data.JWT_SECRET?.trim();
  let jwtSecret: string;

  if (parsed.data.NODE_ENV === "production") {
    if (!rawSecret || rawSecret.length < 32) {
      throw new Error(
        "Invalid environment configuration: JWT_SECRET must be at least 32 characters in production.",
      );
    }
    jwtSecret = rawSecret;
  } else {
    if (rawSecret && rawSecret.length < 32) {
      throw new Error(
        "Invalid environment configuration: JWT_SECRET must be at least 32 characters.",
      );
    }
    jwtSecret = rawSecret || DEV_JWT_FALLBACK;
  }

  const corsOriginList = parsed.data.CORS_ORIGINS.split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  return {
    ...parsed.data,
    JWT_SECRET: jwtSecret,
    corsOriginList,
    pipedInstanceList: parseCsvUrls(parsed.data.PIPED_API_INSTANCES),
    invidiousInstanceList: parseCsvUrls(parsed.data.INVIDIOUS_API_INSTANCES),
  };
}
