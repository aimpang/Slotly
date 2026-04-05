"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { APP_URL } from "@/lib/constants";

interface Profile {
  fullName: string;
  bio: string;
  brandColor: string;
  username: string;
  avatarUrl: string | null;
}

export default function SettingsPage() {
  const { user: clerkUser } = useUser();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/profile")
      .then((res) => res.json())
      .then((data) => {
        setProfile(data);
        setLoading(false);
      });
  }, []);

  async function handleSave() {
    if (!profile) return;
    setSaving(true);
    setSaved(false);
    await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: profile.fullName,
        bio: profile.bio,
        brandColor: profile.brandColor,
      }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  if (loading || !profile) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-48 rounded bg-slate-100" />
        <div className="h-64 rounded-xl bg-slate-50" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
      <p className="mt-1 text-sm text-slate-500">
        Manage your profile and booking page.
      </p>

      <div className="mt-8 max-w-lg space-y-6">
        {/* Booking link */}
        <div className="rounded-lg border bg-slate-50 px-4 py-3">
          <p className="text-xs font-medium text-slate-500">
            Your booking link
          </p>
          <p className="mt-1 text-sm font-medium">
            {APP_URL}/{profile.username}
          </p>
        </div>

        {/* Name */}
        <div>
          <label className="mb-1.5 block text-sm font-medium">
            Display Name
          </label>
          <input
            type="text"
            value={profile.fullName}
            onChange={(e) =>
              setProfile({ ...profile, fullName: e.target.value })
            }
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-brand-500"
          />
        </div>

        {/* Bio */}
        <div>
          <label className="mb-1.5 block text-sm font-medium">Bio</label>
          <textarea
            rows={3}
            value={profile.bio}
            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-brand-500"
            placeholder="UX Designer, Coach, Consultant..."
          />
        </div>

        {/* Brand color */}
        <div>
          <label className="mb-1.5 block text-sm font-medium">
            Brand Color
          </label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={profile.brandColor}
              onChange={(e) =>
                setProfile({ ...profile, brandColor: e.target.value })
              }
              className="h-10 w-10 cursor-pointer rounded-lg border p-0.5"
            />
            <input
              type="text"
              value={profile.brandColor}
              onChange={(e) =>
                setProfile({ ...profile, brandColor: e.target.value })
              }
              className="w-28 rounded-lg border px-3 py-2 text-sm"
              placeholder="#4263eb"
            />
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Used on your public booking page for buttons and accents.
          </p>
        </div>

        {/* Save */}
        <div className="flex items-center gap-3">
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
    </div>
  );
}
