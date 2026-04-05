import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import { users, bookings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { createCalendarEvent } from "@/lib/google-calendar";
import { getGoogleAccessToken } from "@/lib/clerk";
import { sendBookingConfirmation } from "@/lib/email-service";
import type Stripe from "stripe";

export async function POST(req: Request) {
  const body = await req.text();
  const headersList = headers();
  const signature = headersList.get("stripe-signature")!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("Stripe webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;

      if (session.mode === "subscription") {
        // Subscription checkout completed
        const userId = session.metadata?.user_id;
        if (userId) {
          await db
            .update(users)
            .set({
              stripeSubscriptionId: session.subscription as string,
              subscriptionStatus: "active",
              updatedAt: new Date(),
            })
            .where(eq(users.id, userId));
        }
      }

      if (session.mode === "payment") {
        // Per-booking payment completed
        const bookingId = session.metadata?.booking_id;
        const freelancerId = session.metadata?.freelancer_id;

        if (bookingId && freelancerId) {
          // Update booking status
          const [booking] = await db
            .update(bookings)
            .set({
              status: "confirmed",
              stripePaymentIntentId: session.payment_intent as string,
              amountPaid: session.amount_total || 0,
              updatedAt: new Date(),
            })
            .where(eq(bookings.id, bookingId))
            .returning();

          // Get freelancer
          const freelancer = await db.query.users.findFirst({
            where: eq(users.id, freelancerId),
          });

          if (booking && freelancer) {
            // Create Google Calendar event
            try {
              const accessToken = await getGoogleAccessToken(freelancer.clerkId);
              if (accessToken) {
                const eventId = await createCalendarEvent(accessToken, {
                  summary: `Booking: ${booking.clientName}`,
                  description: `Booking with ${booking.clientName} (${booking.clientEmail})${booking.clientNotes ? `\n\nNotes: ${booking.clientNotes}` : ""}`,
                  startTime: booking.startTime.toISOString(),
                  endTime: booking.endTime.toISOString(),
                  attendeeEmail: booking.clientEmail,
                  timezone: freelancer.timezone,
                });

                await db
                  .update(bookings)
                  .set({ googleEventId: eventId })
                  .where(eq(bookings.id, bookingId));
              }
            } catch (err) {
              console.error("Failed to create calendar event:", err);
            }

            // Send confirmation emails
            try {
              await sendBookingConfirmation(booking, freelancer);
            } catch (err) {
              console.error("Failed to send confirmation email:", err);
            }
          }
        }
      }
      break;
    }

    case "invoice.payment_succeeded": {
      const invoice = event.data.object as Stripe.Invoice;
      const succeededSubId = (invoice as any).subscription;
      if (succeededSubId) {
        const sub = await stripe.subscriptions.retrieve(
          succeededSubId as string
        );
        const userId = sub.metadata?.user_id;
        if (userId) {
          await db
            .update(users)
            .set({ subscriptionStatus: "active", updatedAt: new Date() })
            .where(eq(users.id, userId));
        }
      }
      break;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const failedSubId = (invoice as any).subscription;
      if (failedSubId) {
        const sub = await stripe.subscriptions.retrieve(
          failedSubId as string
        );
        const userId = sub.metadata?.user_id;
        if (userId) {
          await db
            .update(users)
            .set({ subscriptionStatus: "past_due", updatedAt: new Date() })
            .where(eq(users.id, userId));
        }
      }
      break;
    }

    case "customer.subscription.updated": {
      const subscription = event.data.object as Stripe.Subscription;
      const userId = subscription.metadata?.user_id;
      if (userId) {
        const statusMap: Record<string, string> = {
          trialing: "trialing",
          active: "active",
          past_due: "past_due",
          canceled: "canceled",
          unpaid: "expired",
        };
        const status = statusMap[subscription.status] || "expired";
        await db
          .update(users)
          .set({
            subscriptionStatus: status as any,
            updatedAt: new Date(),
          })
          .where(eq(users.id, userId));
      }
      break;
    }

    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      const userId = subscription.metadata?.user_id;
      if (userId) {
        await db
          .update(users)
          .set({ subscriptionStatus: "canceled", updatedAt: new Date() })
          .where(eq(users.id, userId));
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
