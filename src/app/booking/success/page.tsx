"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function BookingSuccessPage() {
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("booking_id");
  const [redirecting, setRedirecting] = useState(true);

  useEffect(() => {
    if (bookingId) {
      window.location.href = `/booking/${bookingId}`;
    } else {
      setRedirecting(false);
    }
  }, [bookingId]);

  if (redirecting) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-slate-500">Confirming your booking...</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
          <svg className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold">Payment Successful</h1>
        <p className="mt-2 text-sm text-slate-500">
          Your booking is being confirmed. Check your email for details.
        </p>
      </div>
    </main>
  );
}
