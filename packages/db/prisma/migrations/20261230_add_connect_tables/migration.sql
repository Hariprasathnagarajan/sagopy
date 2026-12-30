-- Sagopy Connect: UserProfile, UserDevice, and PlaybackState tables
-- Safe to run with `prisma migrate deploy` or directly in Neon SQL Editor.

CREATE TABLE IF NOT EXISTS "user_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "bio" VARCHAR(280) NOT NULL DEFAULT '',
    "country" VARCHAR(64) NOT NULL DEFAULT 'IN',
    "timezone" VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
    "ui_language" VARCHAR(16) NOT NULL DEFAULT 'en',
    "preferred_audio_langs" TEXT[] DEFAULT ARRAY['tamil']::TEXT[],
    "preferred_genres" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "audio_quality" VARCHAR(16) NOT NULL DEFAULT '320kbps',
    "autoplay" BOOLEAN NOT NULL DEFAULT true,
    "crossfade_sec" INTEGER NOT NULL DEFAULT 0,
    "allow_explicit" BOOLEAN NOT NULL DEFAULT true,
    "theme" VARCHAR(24) NOT NULL DEFAULT 'dark',
    "notifications_on" BOOLEAN NOT NULL DEFAULT true,
    "show_now_playing" BOOLEAN NOT NULL DEFAULT true,
    "onboarding_completed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "user_profiles" ADD COLUMN IF NOT EXISTS "bio" VARCHAR(280) NOT NULL DEFAULT '';
ALTER TABLE "user_profiles" ADD COLUMN IF NOT EXISTS "country" VARCHAR(64) NOT NULL DEFAULT 'IN';
ALTER TABLE "user_profiles" ADD COLUMN IF NOT EXISTS "timezone" VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata';

CREATE UNIQUE INDEX IF NOT EXISTS "user_profiles_user_id_key" ON "user_profiles"("user_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'user_profiles_user_id_fkey'
  ) THEN
    ALTER TABLE "user_profiles"
      ADD CONSTRAINT "user_profiles_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "user_devices" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "device_key" VARCHAR(128) NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "platform" VARCHAR(24) NOT NULL,
    "is_online" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "user_agent" VARCHAR(255),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "user_devices_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "user_devices_user_id_device_key_key" ON "user_devices"("user_id", "device_key");
CREATE INDEX IF NOT EXISTS "user_devices_user_id_is_online_last_seen_at_idx" ON "user_devices"("user_id", "is_online", "last_seen_at" DESC);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'user_devices_user_id_fkey'
  ) THEN
    ALTER TABLE "user_devices"
      ADD CONSTRAINT "user_devices_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "playback_states" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "active_device_id" UUID,
    "track_snapshot" JSONB,
    "queue_json" JSONB NOT NULL DEFAULT '[]',
    "is_playing" BOOLEAN NOT NULL DEFAULT false,
    "position_ms" BIGINT NOT NULL DEFAULT 0,
    "updated_at_ms" BIGINT NOT NULL DEFAULT 0,
    "volume" DOUBLE PRECISION NOT NULL DEFAULT 0.85,
    "is_muted" BOOLEAN NOT NULL DEFAULT false,
    "is_shuffled" BOOLEAN NOT NULL DEFAULT false,
    "repeat_mode" VARCHAR(8) NOT NULL DEFAULT 'off',
    "playback_rate" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "version" INTEGER NOT NULL DEFAULT 0,
    "last_command_id" VARCHAR(128),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "playback_states_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "playback_states_user_id_key" ON "playback_states"("user_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'playback_states_user_id_fkey'
  ) THEN
    ALTER TABLE "playback_states"
      ADD CONSTRAINT "playback_states_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
