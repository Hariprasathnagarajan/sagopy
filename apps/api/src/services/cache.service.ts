import { Redis } from "ioredis";

export interface CacheResult<T> {
  value: T;
  source: "memory" | "redis";
}

export interface CacheStats {
  backend: "memory" | "redis";
  redisConnected: boolean;
  memoryEntries: number;
  hits: number;
  misses: number;
  hitRate: number;
}

interface MemoryEntry {
  serialized: string;
  expiresAt: number;
}

/**
 * Dual-tier cache: in-memory LRU with TTL out of the box,
 * automatically upgrading to Redis when `REDIS_URL` is provided.
 * Redis failures degrade silently to memory so playback never stalls.
 */
export class CacheService {
  private readonly memory = new Map<string, MemoryEntry>();
  private readonly maxEntries: number;
  private readonly defaultTtlSec: number;
  private redis: Redis | null = null;
  private redisConnected = false;
  private hits = 0;
  private misses = 0;

  constructor(options: {
    redisUrl?: string;
    defaultTtlSec: number;
    maxEntries: number;
  }) {
    this.defaultTtlSec = options.defaultTtlSec;
    this.maxEntries = options.maxEntries;

    const redisUrl = options.redisUrl?.trim();
    if (redisUrl) {
      const isTls = redisUrl.startsWith("rediss://");
      this.redis = new Redis(redisUrl, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
        connectTimeout: 2500,
        retryStrategy: (times) =>
          times <= 2 ? Math.min(times * 250, 1000) : null,
        ...(isTls ? { tls: {} } : {}),
      });

      this.redis.on("ready", () => {
        this.redisConnected = true;
      });
      this.redis.on("close", () => {
        this.redisConnected = false;
      });
      this.redis.on("error", () => {
        this.redisConnected = false;
      });

      void this.redis.connect().catch(() => {
        this.redisConnected = false;
      });
    }
  }

  async get<T>(key: string): Promise<CacheResult<T> | null> {
    if (this.redis && this.redisConnected) {
      try {
        const raw = await this.redis.get(key);
        if (raw !== null) {
          this.hits += 1;
          return { value: JSON.parse(raw) as T, source: "redis" };
        }
      } catch {
        this.redisConnected = false;
      }
    }

    const entry = this.memory.get(key);
    if (!entry) {
      this.misses += 1;
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.memory.delete(key);
      this.misses += 1;
      return null;
    }

    // Refresh insertion order for LRU eviction.
    this.memory.delete(key);
    this.memory.set(key, entry);
    this.hits += 1;
    return { value: JSON.parse(entry.serialized) as T, source: "memory" };
  }

  async set<T>(
    key: string,
    value: T,
    ttlSec = this.defaultTtlSec,
  ): Promise<void> {
    const serialized = JSON.stringify(value);
    const expiresAt = Date.now() + ttlSec * 1000;

    if (this.memory.has(key)) {
      this.memory.delete(key);
    } else if (this.memory.size >= this.maxEntries) {
      const oldestKey = this.memory.keys().next().value;
      if (oldestKey !== undefined) {
        this.memory.delete(oldestKey);
      }
    }
    this.memory.set(key, { serialized, expiresAt });

    if (this.redis && this.redisConnected) {
      try {
        await this.redis.set(key, serialized, "EX", ttlSec);
      } catch {
        this.redisConnected = false;
      }
    }
  }

  getStats(): CacheStats {
    const total = this.hits + this.misses;
    return {
      backend: this.redis && this.redisConnected ? "redis" : "memory",
      redisConnected: this.redisConnected,
      memoryEntries: this.memory.size,
      hits: this.hits,
      misses: this.misses,
      hitRate: total === 0 ? 0 : Number((this.hits / total).toFixed(3)),
    };
  }

  async close(): Promise<void> {
    if (this.redis) {
      try {
        await this.redis.quit();
      } catch {
        this.redis.disconnect();
      }
      this.redis = null;
      this.redisConnected = false;
    }
    this.memory.clear();
  }
}
