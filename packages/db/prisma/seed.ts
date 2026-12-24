import "dotenv/config";
import { prisma, disconnectDb } from "../src/index.js";

async function seed(): Promise<void> {
  const demoUser = await prisma.user.upsert({
    where: { email: "listener@sagopy.local" },
    update: {},
    create: {
      email: "listener@sagopy.local",
      username: "listener",
      displayName: "Sagopy Listener",
      preferredLanguage: "hindi",
      preferredQuality: "HIGH_320",
    },
  });

  const existingPlaylist = await prisma.playlist.findFirst({
    where: {
      userId: demoUser.id,
      name: "Late Night Glass",
    },
  });

  if (!existingPlaylist) {
    await prisma.playlist.create({
      data: {
        userId: demoUser.id,
        name: "Late Night Glass",
        description: "Ambient favorites synced from JioSaavn search.",
        isPublic: true,
        sortOrder: 0,
      },
    });
  }

  console.info("Seed completed for user:", demoUser.email);
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDb();
  });
