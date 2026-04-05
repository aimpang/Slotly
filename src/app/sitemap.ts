import { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { APP_URL } from "@/lib/constants";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Get all onboarded users with active subscriptions
  const allUsers = await db.query.users.findMany({
    where: eq(users.onboardingComplete, true),
    columns: { username: true, updatedAt: true },
  });

  const userPages = allUsers.map((user) => ({
    url: `${APP_URL}/${user.username}`,
    lastModified: user.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [
    {
      url: APP_URL,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
    ...userPages,
  ];
}
