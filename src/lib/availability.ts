import { db } from "@/lib/db";
import { users, availabilityRules, bookings, blockedDates } from "@/lib/db/schema";
import { eq, and, gte, lte, ne } from "drizzle-orm";
import { addMinutes, parseISO, format, startOfDay, endOfDay, isBefore, isAfter, areIntervalsOverlapping } from "date-fns";
import { toZonedTime, fromZonedTime } from "date-fns-tz";
import { getGoogleAccessToken } from "@/lib/clerk";
import { getGoogleBusyTimes } from "@/lib/google-calendar";
import type { TimeSlot } from "@/types/booking";

export async function getAvailableSlots(
  username: string,
  dateStr: string // YYYY-MM-DD
): Promise<TimeSlot[]> {
  // 1. Look up user
  const user = await db.query.users.findFirst({
    where: eq(users.username, username),
  });
  if (!user) return [];

  const { timezone, bookingDuration, bufferMinutes, clerkId } = user;

  // 2. Parse date in user's timezone
  const targetDate = new Date(`${dateStr}T00:00:00`);
  const dayOfWeek = targetDate.getDay();

  // 3. Get availability rule for this day
  const rule = await db.query.availabilityRules.findFirst({
    where: and(
      eq(availabilityRules.userId, user.id),
      eq(availabilityRules.dayOfWeek, dayOfWeek)
    ),
  });
  if (!rule || !rule.isEnabled) return [];

  // 4. Parse start/end times in user's timezone
  const [startH, startM] = rule.startTime.split(":").map(Number);
  const [endH, endM] = rule.endTime.split(":").map(Number);

  const dayStart = fromZonedTime(
    new Date(`${dateStr}T${String(startH).padStart(2, "0")}:${String(startM).padStart(2, "0")}:00`),
    timezone
  );
  const dayEnd = fromZonedTime(
    new Date(`${dateStr}T${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}:00`),
    timezone
  );

  // 5. Generate all possible slots
  const slots: TimeSlot[] = [];
  let current = dayStart;
  while (addMinutes(current, bookingDuration) <= dayEnd) {
    slots.push({
      start: current.toISOString(),
      end: addMinutes(current, bookingDuration).toISOString(),
    });
    current = addMinutes(current, bookingDuration);
  }

  if (slots.length === 0) return [];

  // 6. Fetch existing confirmed bookings for this date range
  const rangeStart = dayStart;
  const rangeEnd = dayEnd;

  const existingBookings = await db.query.bookings.findMany({
    where: and(
      eq(bookings.userId, user.id),
      ne(bookings.status, "cancelled"),
      gte(bookings.startTime, rangeStart),
      lte(bookings.startTime, rangeEnd)
    ),
  });

  // Build blocked intervals from bookings (including buffer)
  const blockedIntervals: Array<{ start: Date; end: Date }> = existingBookings.map(
    (b) => ({
      start: b.startTime,
      end: addMinutes(b.endTime, bufferMinutes),
    })
  );

  // 7. Fetch Google Calendar busy times
  try {
    const accessToken = await getGoogleAccessToken(clerkId);
    if (accessToken) {
      const busyTimes = await getGoogleBusyTimes(
        accessToken,
        rangeStart.toISOString(),
        rangeEnd.toISOString(),
        timezone
      );
      for (const busy of busyTimes) {
        blockedIntervals.push({
          start: parseISO(busy.start),
          end: parseISO(busy.end),
        });
      }
    }
  } catch {
    // If Google Calendar is unavailable, proceed without it
  }

  // 8. Check blocked dates
  const blocked = await db.query.blockedDates.findFirst({
    where: and(
      eq(blockedDates.userId, user.id),
      eq(blockedDates.date, dateStr)
    ),
  });
  if (blocked) return [];

  // 9. Filter out overlapping slots
  const now = new Date();
  return slots.filter((slot) => {
    const slotStart = parseISO(slot.start);
    const slotEnd = parseISO(slot.end);

    // Don't show past slots
    if (isBefore(slotStart, now)) return false;

    // Check against all blocked intervals
    return !blockedIntervals.some((interval) =>
      areIntervalsOverlapping(
        { start: slotStart, end: slotEnd },
        { start: interval.start, end: interval.end }
      )
    );
  });
}
