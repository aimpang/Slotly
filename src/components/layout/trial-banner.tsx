"use client";

import Link from "next/link";

interface TrialBannerProps {
  daysLeft: number;
}

export function TrialBanner({ daysLeft }: TrialBannerProps) {
  return (
    <div className="flex items-center justify-between border-b bg-brand-50 px-6 py-2.5">
      <p className="text-sm text-brand-800">
        <span className="font-medium">
          {daysLeft} day{daysLeft !== 1 ? "s" : ""} left
        </span>{" "}
        in your free trial
      </p>
      <Link
        href="/billing"
        className="rounded-md bg-brand-600 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-brand-700"
      >
        Upgrade
      </Link>
    </div>
  );
}
