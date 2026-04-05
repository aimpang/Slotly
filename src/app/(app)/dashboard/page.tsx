import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { users, bookings } from "@/lib/db/schema";
import { eq, and, gte, desc } from "drizzle-orm";
import { format } from "date-fns";
import { toZonedTime } from "date-fns-tz";
import { formatCurrency } from "@/lib/utils";
import { CancelButton } from "@/components/dashboard/cancel-button";
import { APP_URL } from "@/lib/constants";

export default async function DashboardPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, userId),
  });
  if (!user) redirect("/onboarding");

  // Get upcoming confirmed bookings
  const upcomingBookings = await db.query.bookings.findMany({
    where: and(
      eq(bookings.userId, user.id),
      eq(bookings.status, "confirmed"),
      gte(bookings.startTime, new Date())
    ),
    orderBy: [desc(bookings.startTime)],
    limit: 20,
  });

  // Quick stats
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  weekStart.setHours(0, 0, 0, 0);

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const allBookings = await db.query.bookings.findMany({
    where: and(
      eq(bookings.userId, user.id),
      eq(bookings.status, "confirmed"),
      gte(bookings.startTime, monthStart)
    ),
  });

  const weekBookings = allBookings.filter(
    (b) => b.startTime >= weekStart
  ).length;
  const monthRevenue = allBookings.reduce((sum, b) => sum + b.amountPaid, 0);

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Your upcoming bookings and activity.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border bg-slate-50 px-3 py-2">
          <span className="text-xs text-slate-500">Your booking link:</span>
          <code className="text-xs font-medium">
            {APP_URL}/{user.username}
          </code>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-white px-5 py-4">
          <p className="text-sm text-slate-500">This Week</p>
          <p className="mt-1 text-2xl font-bold">
            {weekBookings}{" "}
            <span className="text-sm font-normal text-slate-400">
              booking{weekBookings !== 1 ? "s" : ""}
            </span>
          </p>
        </div>
        <div className="rounded-xl border bg-white px-5 py-4">
          <p className="text-sm text-slate-500">This Month</p>
          <p className="mt-1 text-2xl font-bold">
            {formatCurrency(monthRevenue, user.currency)}{" "}
            <span className="text-sm font-normal text-slate-400">earned</span>
          </p>
        </div>
      </div>

      {/* Upcoming bookings */}
      <div className="mt-8">
        <h2 className="text-lg font-semibold">Upcoming Bookings</h2>

        {upcomingBookings.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed bg-white px-6 py-12 text-center">
            <p className="text-sm text-slate-500">No upcoming bookings yet.</p>
            <p className="mt-1 text-xs text-slate-400">
              Share your booking link to get started.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {upcomingBookings.map((booking) => {
              const zonedTime = toZonedTime(booking.startTime, user.timezone);
              return (
                <div
                  key={booking.id}
                  className="flex items-center justify-between rounded-xl border bg-white px-5 py-4"
                >
                  <div>
                    <p className="font-medium">{booking.clientName}</p>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {format(zonedTime, "EEE, MMM d 'at' h:mm a")} &middot;{" "}
                      {booking.clientEmail}
                    </p>
                    {booking.amountPaid > 0 && (
                      <p className="mt-0.5 text-xs text-slate-400">
                        {formatCurrency(booking.amountPaid, user.currency)}
                      </p>
                    )}
                  </div>
                  <CancelButton bookingId={booking.id} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
