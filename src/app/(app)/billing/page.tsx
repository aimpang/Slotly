"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";

export default function BillingPage() {
  const searchParams = useSearchParams();
  const success = searchParams.get("success");
  const canceled = searchParams.get("canceled");
  const [loading, setLoading] = useState(false);

  async function handleSubscribe() {
    setLoading(true);
    try {
      const res = await fetch("/api/subscription", { method: "POST" });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Billing</h1>
      <p className="mt-1 text-sm text-slate-500">
        Manage your subscription and payment.
      </p>

      {success && (
        <div className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          Your subscription is now active. Welcome to Slotly!
        </div>
      )}

      {canceled && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Subscription checkout was cancelled. No charges were made.
        </div>
      )}

      <div className="mt-8 max-w-md rounded-xl border bg-white p-6">
        <div className="mb-4">
          <span className="text-3xl font-bold">$7.99</span>
          <span className="text-sm text-slate-500">/month</span>
        </div>

        <ul className="mb-6 space-y-2.5 text-sm text-slate-600">
          <li className="flex items-center gap-2">
            <CheckIcon />
            Unlimited bookings
          </li>
          <li className="flex items-center gap-2">
            <CheckIcon />
            Google Calendar sync
          </li>
          <li className="flex items-center gap-2">
            <CheckIcon />
            Branded booking page
          </li>
          <li className="flex items-center gap-2">
            <CheckIcon />
            Payment collection via Stripe
          </li>
          <li className="flex items-center gap-2">
            <CheckIcon />
            Email confirmations
          </li>
          <li className="flex items-center gap-2">
            <CheckIcon />
            14-day free trial
          </li>
        </ul>

        <button
          onClick={handleSubscribe}
          disabled={loading}
          className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? "Redirecting..." : "Subscribe — $7.99/month"}
        </button>

        <p className="mt-3 text-center text-xs text-slate-400">
          Cancel anytime. No questions asked.
        </p>
      </div>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg
      className="h-4 w-4 text-green-600"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  );
}
