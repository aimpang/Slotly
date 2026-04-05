import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { bookings, users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { format } from "date-fns";
import { toZonedTime } from "date-fns-tz";
import { formatCurrency } from "@/lib/utils";
import { APP_URL } from "@/lib/constants";
import Link from "next/link";

interface Props {
  params: { bookingId: string };
}

export default async function BookingConfirmationPage({ params }: Props) {
  const booking = await db.query.bookings.findFirst({
    where: eq(bookings.id, params.bookingId),
  });

  if (!booking) notFound();

  const freelancer = await db.query.users.findFirst({
    where: eq(users.id, booking.userId),
  });

  if (!freelancer) notFound();

  const clientTime = toZonedTime(booking.startTime, booking.timezone);
  const isConfirmed = booking.status === "confirmed";

  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-4">
      <div className="w-full max-w-md text-center">
        {/* Status icon */}
        <div
          className={`mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full ${
            isConfirmed ? "bg-green-50" : "bg-amber-50"
          }`}
        >
          {isConfirmed ? (
            <svg className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="h-8 w-8 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )}
        </div>

        <h1 className="text-2xl font-bold tracking-tight">
          {isConfirmed ? "Booking Confirmed" : "Booking Pending"}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {isConfirmed
            ? `Your session with ${freelancer.fullName} is confirmed.`
            : "Awaiting payment confirmation."}
        </p>

        {/* Details */}
        <div className="mt-6 rounded-lg border bg-slate-50 px-5 py-4 text-left">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Date</span>
              <span className="font-medium">
                {format(clientTime, "EEEE, MMMM d, yyyy")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Time</span>
              <span className="font-medium">
                {format(clientTime, "h:mm a")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Duration</span>
              <span className="font-medium">{freelancer.bookingDuration} min</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">With</span>
              <span className="font-medium">{freelancer.fullName}</span>
            </div>
            {booking.amountPaid > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-500">Paid</span>
                <span className="font-medium">
                  {formatCurrency(booking.amountPaid, freelancer.currency)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 space-y-3">
          {booking.cancelToken && (
            <Link
              href={`/booking/${booking.id}/cancel?token=${booking.cancelToken}`}
              className="block text-sm text-slate-500 hover:text-slate-700"
            >
              Need to cancel?
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
