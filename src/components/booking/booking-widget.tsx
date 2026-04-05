"use client";

import { useState, useEffect } from "react";
import { format, addDays, startOfDay, isSameDay } from "date-fns";
import { formatCurrency } from "@/lib/utils";
import type { TimeSlot } from "@/types/booking";

interface BookingWidgetProps {
  username: string;
  fullName: string;
  bookingDuration: number;
  bookingPrice: number;
  currency: string;
  timezone: string;
  brandColor: string;
}

export function BookingWidget({
  username,
  fullName,
  bookingDuration,
  bookingPrice,
  currency,
  timezone,
  brandColor,
}: BookingWidgetProps) {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [step, setStep] = useState<"date" | "time" | "form">("date");

  const [formData, setFormData] = useState({
    clientName: "",
    clientEmail: "",
    clientNotes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Generate next 30 days
  const today = startOfDay(new Date());
  const dates = Array.from({ length: 30 }, (_, i) => addDays(today, i));

  // Fetch slots when date changes
  useEffect(() => {
    if (!selectedDate) return;
    setLoadingSlots(true);
    setSelectedSlot(null);

    const dateStr = format(selectedDate, "yyyy-MM-dd");
    fetch(`/api/availability/slots?username=${username}&date=${dateStr}`)
      .then((res) => res.json())
      .then((data) => {
        setSlots(data.slots || []);
        setLoadingSlots(false);
      })
      .catch(() => setLoadingSlots(false));
  }, [selectedDate, username]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSlot) return;
    setSubmitting(true);
    setError("");

    try {
      // Create booking
      const bookingRes = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          startTime: selectedSlot.start,
          endTime: selectedSlot.end,
          clientName: formData.clientName,
          clientEmail: formData.clientEmail,
          clientNotes: formData.clientNotes || undefined,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      });

      if (!bookingRes.ok) {
        const data = await bookingRes.json();
        setError(data.error || "Failed to create booking");
        setSubmitting(false);
        return;
      }

      const { bookingId } = await bookingRes.json();

      // If there's a price, redirect to Stripe checkout
      if (bookingPrice > 0) {
        const checkoutRes = await fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookingId }),
        });
        const { url } = await checkoutRes.json();
        if (url) {
          window.location.href = url;
          return;
        }
      }

      // No price — redirect to confirmation
      window.location.href = `/booking/${bookingId}`;
    } catch {
      setError("Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div>
      {/* Date selection */}
      {(step === "date" || step === "time") && (
        <div>
          <h2 className="mb-4 text-sm font-medium text-slate-900">
            Select a date
          </h2>

          <div className="flex gap-2 overflow-x-auto pb-2">
            {dates.map((date) => {
              const isSelected = selectedDate && isSameDay(date, selectedDate);
              return (
                <button
                  key={date.toISOString()}
                  onClick={() => {
                    setSelectedDate(date);
                    setStep("time");
                  }}
                  className={`flex min-w-[4.5rem] flex-col items-center rounded-lg border px-3 py-2.5 text-center transition-colors ${
                    isSelected
                      ? "border-transparent text-white"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                  style={isSelected ? { backgroundColor: brandColor } : undefined}
                >
                  <span className="text-xs font-medium">
                    {format(date, "EEE")}
                  </span>
                  <span className="text-lg font-semibold">
                    {format(date, "d")}
                  </span>
                  <span className="text-xs">{format(date, "MMM")}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Time slots */}
      {step === "time" && selectedDate && (
        <div className="mt-8">
          <h2 className="mb-4 text-sm font-medium text-slate-900">
            Available times for {format(selectedDate, "EEEE, MMMM d")}
          </h2>

          {loadingSlots ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : slots.length === 0 ? (
            <p className="text-sm text-slate-500">
              No available slots for this date. Try another day.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((slot) => {
                const isSelected =
                  selectedSlot?.start === slot.start;
                const time = new Date(slot.start);
                return (
                  <button
                    key={slot.start}
                    onClick={() => {
                      setSelectedSlot(slot);
                      setStep("form");
                    }}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                      isSelected
                        ? "border-transparent text-white"
                        : "border-slate-200 text-slate-700 hover:border-slate-300"
                    }`}
                    style={
                      isSelected ? { backgroundColor: brandColor } : undefined
                    }
                  >
                    {format(time, "h:mm a")}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Booking form */}
      {step === "form" && selectedSlot && (
        <div className="mt-8">
          <button
            onClick={() => setStep("time")}
            className="mb-4 text-sm text-slate-500 hover:text-slate-700"
          >
            &larr; Back to times
          </button>

          <div className="mb-6 rounded-lg border bg-slate-50 px-4 py-3">
            <p className="text-sm font-medium">
              {format(new Date(selectedSlot.start), "EEEE, MMMM d")} at{" "}
              {format(new Date(selectedSlot.start), "h:mm a")}
            </p>
            <p className="text-xs text-slate-500">
              {bookingDuration} min session with {fullName}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="clientName" className="mb-1.5 block text-sm font-medium">
                Your name
              </label>
              <input
                id="clientName"
                type="text"
                required
                value={formData.clientName}
                onChange={(e) =>
                  setFormData({ ...formData, clientName: e.target.value })
                }
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-slate-400"
                placeholder="Jane Smith"
              />
            </div>

            <div>
              <label htmlFor="clientEmail" className="mb-1.5 block text-sm font-medium">
                Email address
              </label>
              <input
                id="clientEmail"
                type="email"
                required
                value={formData.clientEmail}
                onChange={(e) =>
                  setFormData({ ...formData, clientEmail: e.target.value })
                }
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-slate-400"
                placeholder="jane@example.com"
              />
            </div>

            <div>
              <label htmlFor="clientNotes" className="mb-1.5 block text-sm font-medium">
                Notes <span className="text-slate-400">(optional)</span>
              </label>
              <textarea
                id="clientNotes"
                rows={3}
                value={formData.clientNotes}
                onChange={(e) =>
                  setFormData({ ...formData, clientNotes: e.target.value })
                }
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-slate-400"
                placeholder="Anything you'd like to discuss?"
              />
            </div>

            {error && (
              <p className="text-sm text-red-600">{error}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg px-4 py-3 text-sm font-medium text-white transition-opacity disabled:opacity-50"
              style={{ backgroundColor: brandColor }}
            >
              {submitting
                ? "Processing..."
                : bookingPrice > 0
                ? `Book & Pay ${formatCurrency(bookingPrice, currency)}`
                : "Confirm Booking"}
            </button>

            {bookingPrice > 0 && (
              <p className="text-center text-xs text-slate-400">
                Full refund if cancelled 24+ hours before the session.
              </p>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
