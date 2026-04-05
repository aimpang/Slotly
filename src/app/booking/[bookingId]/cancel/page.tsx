"use client";

import { useState, useEffect } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { differenceInHours, format } from "date-fns";

interface BookingInfo {
  id: string;
  clientName: string;
  startTime: string;
  freelancerName: string;
  amountPaid: number;
  status: string;
}

export default function CancelBookingPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const bookingId = params.bookingId as string;

  const [booking, setBooking] = useState<BookingInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [refundIssued, setRefundIssued] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/bookings/${bookingId}`)
      .then((res) => res.json())
      .then((data) => {
        setBooking(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [bookingId]);

  const hoursUntil = booking
    ? differenceInHours(new Date(booking.startTime), new Date())
    : 0;
  const eligibleForRefund = hoursUntil >= 24;

  async function handleCancel() {
    setCancelling(true);
    setError("");

    try {
      const res = await fetch(`/api/bookings/${bookingId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to cancel booking");
        setCancelling(false);
        return;
      }

      const data = await res.json();
      setRefundIssued(data.refundIssued);
      setCancelled(true);
    } catch {
      setError("Something went wrong. Please try again.");
      setCancelling(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-slate-500">Loading booking details...</p>
      </main>
    );
  }

  if (!booking || booking.status === "cancelled") {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-xl font-bold">Booking Not Found</h1>
          <p className="mt-2 text-sm text-slate-500">
            This booking may have already been cancelled.
          </p>
        </div>
      </main>
    );
  }

  if (cancelled) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-md text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
            <svg className="h-8 w-8 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold">Booking Cancelled</h1>
          <p className="mt-2 text-sm text-slate-500">
            {refundIssued
              ? "A full refund has been issued. It may take 5-10 business days to appear."
              : "No refund was issued for this cancellation."}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md">
        <h1 className="text-2xl font-bold tracking-tight">Cancel Booking</h1>
        <p className="mt-2 text-sm text-slate-500">
          Are you sure you want to cancel your session with{" "}
          {booking.freelancerName}?
        </p>

        <div className="mt-6 rounded-lg border bg-slate-50 px-4 py-3 text-sm">
          <p className="font-medium">
            {format(new Date(booking.startTime), "EEEE, MMMM d 'at' h:mm a")}
          </p>
        </div>

        {/* Refund eligibility */}
        <div
          className={`mt-4 rounded-lg border px-4 py-3 text-sm ${
            eligibleForRefund
              ? "border-green-200 bg-green-50 text-green-800"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          {eligibleForRefund
            ? "You're eligible for a full refund (more than 24 hours before the session)."
            : "No refund available — this booking is within 24 hours."}
        </div>

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

        <div className="mt-6 flex gap-3">
          <button
            onClick={() => window.history.back()}
            className="flex-1 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-slate-50"
          >
            Keep Booking
          </button>
          <button
            onClick={handleCancel}
            disabled={cancelling}
            className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
          >
            {cancelling ? "Cancelling..." : "Cancel Booking"}
          </button>
        </div>
      </div>
    </main>
  );
}
