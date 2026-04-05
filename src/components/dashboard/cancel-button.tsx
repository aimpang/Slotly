"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface CancelButtonProps {
  bookingId: string;
}

export function CancelButton({ bookingId }: CancelButtonProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  async function handleCancel() {
    setCancelling(true);
    await fetch(`/api/bookings/${bookingId}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    setCancelling(false);
    setConfirming(false);
    router.refresh();
  }

  if (confirming) {
    return (
      <div className="flex gap-2">
        <button
          onClick={() => setConfirming(false)}
          className="rounded-md border px-3 py-1.5 text-xs font-medium"
        >
          Keep
        </button>
        <button
          onClick={handleCancel}
          disabled={cancelling}
          className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
        >
          {cancelling ? "..." : "Confirm Cancel"}
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setConfirming(true)}
      className="rounded-md border px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:border-red-200 hover:text-red-600"
    >
      Cancel
    </button>
  );
}
