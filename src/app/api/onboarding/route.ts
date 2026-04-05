import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { users, availabilityRules } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { RESERVED_USERNAMES, TRIAL_DAYS } from "@/lib/constants";
import { z } from "zod";

const onboardingSchema = z.object({
  fullName: z.string().min(1).max(100),
  username: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-z0-9_-]+$/),
  timezone: z.string().min(1),
});

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { fullName, username, timezone } = parsed.data;

  // Check reserved usernames
  if (RESERVED_USERNAMES.has(username)) {
    return NextResponse.json(
      { error: "This username is not available" },
      { status: 400 }
    );
  }

  // Check username uniqueness
  const existing = await db.query.users.findFirst({
    where: eq(users.username, username),
  });
  if (existing) {
    return NextResponse.json(
      { error: "This username is already taken" },
      { status: 400 }
    );
  }

  // Get Clerk user info
  const clerkUser = await currentUser();
  const email = clerkUser?.emailAddresses?.[0]?.emailAddress || "";
  const avatarUrl = clerkUser?.imageUrl || null;

  // Calculate trial end date
  const trialEndsAt = new Date();
  trialEndsAt.setDate(trialEndsAt.getDate() + TRIAL_DAYS);

  // Create user record
  const [newUser] = await db
    .insert(users)
    .values({
      clerkId: userId,
      email,
      username,
      fullName,
      avatarUrl,
      timezone,
      onboardingComplete: true,
      subscriptionStatus: "trialing",
      trialEndsAt,
    })
    .returning();

  // Initialize availability rules (all days disabled)
  const rules = Array.from({ length: 7 }, (_, i) => ({
    userId: newUser.id,
    dayOfWeek: i,
    isEnabled: i >= 1 && i <= 5, // Mon-Fri enabled by default
    startTime: "09:00",
    endTime: "17:00",
  }));

  await db.insert(availabilityRules).values(rules);

  return NextResponse.json({ success: true });
}
