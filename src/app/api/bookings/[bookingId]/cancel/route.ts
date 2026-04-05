import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { bookings, users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { stripe } from "@/lib/stripe";
import { differenceInHours } from "date-fns";
import { deleteCalendarEvent } from "@/lib/google-calendar";
import { getGoogleAccessToken } from "@/lib/clerk";
import { sendBookingCancellation } from "@/lib/email-service";
import { z } from "zod";

interface Props {
  params: { bookingId: string };
}

const cancelSchema = z.object({
  token: z.string().optional(),
  reason: z.string().max(500).optional(),
});

export async function POST(req: Request, { params }: Props) {
  const body = await req.json();
  const parsed = cancelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { token, reason } = parsed.data;

  // Find booking
  const booking = await db.query.bookings.findFirst({
    where: eq(bookings.id, params.bookingId),
  });

  if (!booking || booking.status === "cancelled") {
    return NextResponse.json(
      { error: "Booking not found or already cancelled" },
      { status: 404 }
    );
  }

  // Authorize: either freelancer (via Clerk auth) or client (via cancel token)
  const { userId } = await auth();
  const freelancer = await db.query.users.findFirst({
    where: eq(users.id, booking.userId),
  });

  const isFreelancer = userId && freelancer?.clerkId === userId;
  const isClient = token && booking.cancelToken === token;

  if (!isFreelancer && !isClient) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Check refund eligibility (24hr policy)
  const hoursUntil = differenceInHours(booking.startTime, new Date());
  const eligibleForRefund = hoursUntil >= 24;
  let refundIssued = false;

  // Process Stripe refund if eligible and payment was made
  if (eligibleForRefund && booking.stripePaymentIntentId) {
    try {
      const refund = await stripe.refunds.create({
        payment_intent: booking.stripePaymentIntentId,
      });
      await db
        .update(bookings)
        .set({ stripeRefundId: refund.id })
        .where(eq(bookings.id, booking.id));
      refundIssued = true;
    } catch (err) {
      console.error("Failed to process refund:", err);
    }
  }

  // Update booking status
  await db
    .update(bookings)
    .set({
      status: "cancelled",
      cancellationReason: reason || null,
      cancelledAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(bookings.id, booking.id));

  // Delete Google Calendar event
  if (booking.googleEventId && freelancer) {
    try {
      const accessToken = await getGoogleAccessToken(freelancer.clerkId);
      if (accessToken) {
        await deleteCalendarEvent(accessToken, booking.googleEventId);
      }
    } catch (err) {
      console.error("Failed to delete calendar event:", err);
    }
  }

  // Send cancellation emails
  if (freelancer) {
    try {
      await sendBookingCancellation(booking, freelancer, refundIssued);
    } catch (err) {
      console.error("Failed to send cancellation email:", err);
    }
  }

  return NextResponse.json({ success: true, refundIssued });
}
