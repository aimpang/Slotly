import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { users, bookings } from "@/lib/db/schema";
import { eq, and, ne, gte, lte } from "drizzle-orm";
import { z } from "zod";
import { nanoid } from "nanoid";
import { parseISO } from "date-fns";

const bookingSchema = z.object({
  username: z.string().min(1),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  clientName: z.string().min(1).max(100),
  clientEmail: z.string().email(),
  clientNotes: z.string().max(500).optional(),
  timezone: z.string().min(1),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = bookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { username, startTime, endTime, clientName, clientEmail, clientNotes, timezone } =
    parsed.data;

  // Find freelancer
  const user = await db.query.users.findFirst({
    where: eq(users.username, username),
  });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  // Verify slot is still available (prevent double-booking)
  const start = parseISO(startTime);
  const end = parseISO(endTime);

  const conflicting = await db.query.bookings.findFirst({
    where: and(
      eq(bookings.userId, user.id),
      ne(bookings.status, "cancelled"),
      lte(bookings.startTime, end),
      gte(bookings.endTime, start)
    ),
  });

  if (conflicting) {
    return NextResponse.json(
      { error: "This time slot is no longer available" },
      { status: 409 }
    );
  }

  // Create booking
  const cancelToken = nanoid(32);
  const [booking] = await db
    .insert(bookings)
    .values({
      userId: user.id,
      clientName,
      clientEmail,
      clientNotes: clientNotes || null,
      startTime: start,
      endTime: end,
      timezone,
      status: user.bookingPrice > 0 ? "pending" : "confirmed",
      cancelToken,
    })
    .returning();

  return NextResponse.json({ bookingId: booking.id });
}
