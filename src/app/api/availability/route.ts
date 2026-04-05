import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { users, availabilityRules } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, userId),
  });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const rules = await db.query.availabilityRules.findMany({
    where: eq(availabilityRules.userId, user.id),
    orderBy: (rules, { asc }) => [asc(rules.dayOfWeek)],
  });

  return NextResponse.json({
    rules,
    bufferMinutes: user.bufferMinutes,
    bookingDuration: user.bookingDuration,
    bookingPrice: user.bookingPrice,
  });
}

const ruleSchema = z.object({
  dayOfWeek: z.number().min(0).max(6),
  isEnabled: z.boolean(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
});

const updateSchema = z.object({
  rules: z.array(ruleSchema).length(7),
  bufferMinutes: z.number().refine((n) => n === 15 || n === 30),
  bookingDuration: z.number().refine((n) => [15, 30, 45, 60].includes(n)),
  bookingPrice: z.number().min(0),
});

export async function PUT(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, userId),
  });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { rules, bufferMinutes, bookingDuration, bookingPrice } = parsed.data;

  // Update user settings
  await db
    .update(users)
    .set({ bufferMinutes, bookingDuration, bookingPrice, updatedAt: new Date() })
    .where(eq(users.id, user.id));

  // Upsert availability rules
  for (const rule of rules) {
    const existing = await db.query.availabilityRules.findFirst({
      where: and(
        eq(availabilityRules.userId, user.id),
        eq(availabilityRules.dayOfWeek, rule.dayOfWeek)
      ),
    });

    if (existing) {
      await db
        .update(availabilityRules)
        .set({
          isEnabled: rule.isEnabled,
          startTime: rule.startTime,
          endTime: rule.endTime,
          updatedAt: new Date(),
        })
        .where(eq(availabilityRules.id, existing.id));
    } else {
      await db.insert(availabilityRules).values({
        userId: user.id,
        dayOfWeek: rule.dayOfWeek,
        isEnabled: rule.isEnabled,
        startTime: rule.startTime,
        endTime: rule.endTime,
      });
    }
  }

  return NextResponse.json({ success: true });
}
