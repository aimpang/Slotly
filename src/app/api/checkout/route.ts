import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { users, bookings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { stripe } from "@/lib/stripe";
import { APP_URL } from "@/lib/constants";
import { z } from "zod";

const checkoutSchema = z.object({
  bookingId: z.string().uuid(),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { bookingId } = parsed.data;

  // Get booking
  const booking = await db.query.bookings.findFirst({
    where: eq(bookings.id, bookingId),
  });
  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  // Get freelancer
  const freelancer = await db.query.users.findFirst({
    where: eq(users.id, booking.userId),
  });
  if (!freelancer) {
    return NextResponse.json({ error: "Freelancer not found" }, { status: 404 });
  }

  // Create Stripe checkout session
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: freelancer.currency,
          unit_amount: freelancer.bookingPrice,
          product_data: {
            name: `${freelancer.bookingDuration}-min session with ${freelancer.fullName}`,
          },
        },
        quantity: 1,
      },
    ],
    success_url: `${APP_URL}/booking/success?session_id={CHECKOUT_SESSION_ID}&booking_id=${booking.id}`,
    cancel_url: `${APP_URL}/${freelancer.username}?canceled=true`,
    customer_email: booking.clientEmail,
    metadata: {
      booking_id: booking.id,
      freelancer_id: freelancer.id,
    },
  });

  return NextResponse.json({ url: session.url });
}
