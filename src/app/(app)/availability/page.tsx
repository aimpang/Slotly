"use client";

import { useEffect, useState } from "react";
import { BUFFER_OPTIONS, DURATION_OPTIONS } from "@/lib/constants";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

interface Rule {
  dayOfWeek: number;
  isEnabled: boolean;
  startTime: string;
  endTime: string;
}

export default function AvailabilityPage() {
  const [rules, setRules] = useState<Rule[]>(
    DAY_NAMES.map((_, i) => ({
      dayOfWeek: i,
      isEnabled: i >= 1 && i <= 5,
      startTime: "09:00",
      endTime: "17:00",
    }))
  );
  const [bufferMinutes, setBufferMinutes] = useState(15);
  const [bookingDuration, setBookingDuration] = useState(30);
  const [bookingPrice, setBookingPrice] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/availability")
      .then((res) => res.json())
      .then((data) => {
        if (data.rules?.length) {
          setRules(
            data.rules.map((r: any) => ({
              dayOfWeek: r.dayOfWeek,
              isEnabled: r.isEnabled,
              startTime: r.startTime.slice(0, 5),
              endTime: r.endTime.slice(0, 5),
            }))
          );
        }
        if (data.bufferMinutes) setBufferMinutes(data.bufferMinutes);
        if (data.bookingDuration) setBookingDuration(data.bookingDuration);
        if (data.bookingPrice !== undefined) setBookingPrice(data.bookingPrice);
        setLoading(false);
      });
  }, []);

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    await fetch("/api/availability", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rules, bufferMinutes, bookingDuration, bookingPrice }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function updateRule(index: number, updates: Partial<Rule>) {
    setRules((prev) =>
      prev.map((r, i) => (i === index ? { ...r, ...updates } : r))
    );
  }

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-48 rounded bg-slate-100" />
        <div className="h-4 w-64 rounded bg-slate-100" />
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="h-14 rounded-lg bg-slate-50" />
        ))}
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Availability</h1>
      <p className="mt-1 text-sm text-slate-500">
        Set your available hours for bookings.
      </p>

      <div className="mt-8 space-y-3">
        {rules.map((rule, index) => (
          <div
            key={rule.dayOfWeek}
            className="flex items-center gap-4 rounded-lg border bg-white px-4 py-3"
          >
            {/* Toggle */}
            <button
              type="button"
              onClick={() => updateRule(index, { isEnabled: !rule.isEnabled })}
              className={`relative h-5 w-9 rounded-full transition-colors ${
                rule.isEnabled ? "bg-brand-600" : "bg-slate-200"
              }`}
            >
              <span
                className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${
                  rule.isEnabled ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </button>

            {/* Day name */}
            <span
              className={`w-24 text-sm font-medium ${
                rule.isEnabled ? "text-slate-900" : "text-slate-400"
              }`}
            >
              {DAY_NAMES[rule.dayOfWeek]}
            </span>

            {/* Time inputs */}
            {rule.isEnabled && (
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={rule.startTime}
                  onChange={(e) =>
                    updateRule(index, { startTime: e.target.value })
                  }
                  className="rounded-md border px-2 py-1 text-sm"
                />
                <span className="text-xs text-slate-400">to</span>
                <input
                  type="time"
                  value={rule.endTime}
                  onChange={(e) =>
                    updateRule(index, { endTime: e.target.value })
                  }
                  className="rounded-md border px-2 py-1 text-sm"
                />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Settings */}
      <div className="mt-8 grid gap-6 sm:grid-cols-3">
        {/* Buffer time */}
        <div>
          <label className="mb-2 block text-sm font-medium">Buffer Time</label>
          <div className="flex gap-2">
            {BUFFER_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setBufferMinutes(opt)}
                className={`rounded-lg border px-4 py-2 text-sm ${
                  bufferMinutes === opt
                    ? "border-brand-600 bg-brand-50 text-brand-700"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {opt} min
              </button>
            ))}
          </div>
        </div>

        {/* Duration */}
        <div>
          <label className="mb-2 block text-sm font-medium">
            Session Duration
          </label>
          <select
            value={bookingDuration}
            onChange={(e) => setBookingDuration(Number(e.target.value))}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          >
            {DURATION_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt} minutes
              </option>
            ))}
          </select>
        </div>

        {/* Price */}
        <div>
          <label className="mb-2 block text-sm font-medium">
            Booking Price
          </label>
          <div className="flex items-center rounded-lg border focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
            <span className="pl-3 text-sm text-slate-400">$</span>
            <input
              type="number"
              min={0}
              step={1}
              value={bookingPrice / 100}
              onChange={(e) =>
                setBookingPrice(Math.round(Number(e.target.value) * 100))
              }
              className="flex-1 rounded-r-lg px-2 py-2 text-sm outline-none"
              placeholder="0"
            />
          </div>
        </div>
      </div>

      {/* Save */}
      <div className="mt-8 flex items-center gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-lg bg-slate-900 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
        {saved && (
          <span className="text-sm text-green-600">Changes saved</span>
        )}
      </div>
    </div>
  );
}
