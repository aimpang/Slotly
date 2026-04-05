import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { BookingWidget } from "@/components/booking/booking-widget";
import { StructuredData } from "@/components/shared/structured-data";
import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";

interface Props {
  params: { username: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = await db.query.users.findFirst({
    where: eq(users.username, params.username),
  });

  if (!user) return { title: "Not Found" };

  const title = `Book a session with ${user.fullName}`;
  const description =
    user.bio || `Schedule a meeting with ${user.fullName} on Slotly.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "profile",
      url: `${APP_URL}/${user.username}`,
      images: user.avatarUrl ? [{ url: user.avatarUrl, width: 400, height: 400 }] : [],
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
    alternates: {
      canonical: `${APP_URL}/${user.username}`,
    },
  };
}

export default async function BookingPage({ params }: Props) {
  const user = await db.query.users.findFirst({
    where: eq(users.username, params.username),
  });

  if (!user || !user.onboardingComplete) {
    notFound();
  }

  // Check subscription is active
  const isActive =
    user.subscriptionStatus === "active" ||
    (user.subscriptionStatus === "trialing" &&
      user.trialEndsAt &&
      new Date(user.trialEndsAt) > new Date());

  if (!isActive) {
    notFound();
  }

  return (
    <>
      <StructuredData user={user} />
      <main
        className="min-h-screen bg-white"
        style={{ "--brand-color": user.brandColor || "#4263eb" } as React.CSSProperties}
      >
        <div className="mx-auto max-w-xl px-4 py-12 sm:py-16">
          {/* Freelancer header */}
          <header className="mb-10 text-center">
            {user.avatarUrl && (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                width={80}
                height={80}
                className="mx-auto mb-4 h-20 w-20 rounded-full object-cover"
              />
            )}
            <h1 className="text-2xl font-bold tracking-tight">
              {user.fullName}
            </h1>
            {user.bio && (
              <p className="mt-2 text-sm text-slate-500">{user.bio}</p>
            )}
          </header>

          {/* Booking widget */}
          <BookingWidget
            username={user.username}
            fullName={user.fullName}
            bookingDuration={user.bookingDuration}
            bookingPrice={user.bookingPrice}
            currency={user.currency}
            timezone={user.timezone}
            brandColor={user.brandColor || "#4263eb"}
          />
        </div>
      </main>
    </>
  );
}
