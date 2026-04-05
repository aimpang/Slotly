import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { bookings, users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

interface Props {
  params: { bookingId: string };
}

export async function GET(req: Request, { params }: Props) {
  const booking = await db.query.bookings.findFirst({
    where: eq(bookings.id, params.bookingId),
  });

  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  const freelancer = await db.query.users.findFirst({
    where: eq(users.id, booking.userId),
  });

  // Check if authenticated freelancer
  const { userId } = await auth();
  const isOwner = userId && freelancer?.clerkId === userId;

  // Return appropriate level of detail
  return NextResponse.json({
    id: booking.id,
    clientName: booking.clientName,
    clientEmail: isOwner ? booking.clientEmail : undefined,
    clientNotes: isOwner ? booking.clientNotes : undefined,
    startTime: booking.startTime.toISOString(),
    endTime: booking.endTime.toISOString(),
    timezone: booking.timezone,
    status: booking.status,
    amountPaid: booking.amountPaid,
    freelancerName: freelancer?.fullName || "",
  });
}
