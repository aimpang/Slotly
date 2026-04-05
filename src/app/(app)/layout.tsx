import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { TrialBanner } from "@/components/layout/trial-banner";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, userId),
  });

  // New user — hasn't completed onboarding yet
  if (!user || !user.onboardingComplete) {
    // Allow onboarding page through
    return <>{children}</>;
  }

  // Check subscription status
  const isTrialing =
    user.subscriptionStatus === "trialing" &&
    user.trialEndsAt &&
    new Date(user.trialEndsAt) > new Date();
  const isActive = user.subscriptionStatus === "active";

  if (!isTrialing && !isActive) {
    redirect("/billing");
  }

  const trialDaysLeft = isTrialing
    ? Math.ceil(
        (new Date(user.trialEndsAt).getTime() - Date.now()) /
          (1000 * 60 * 60 * 24)
      )
    : null;

  return (
    <div className="flex min-h-screen">
      <AppSidebar user={user} />
      <main className="flex-1 overflow-y-auto">
        {isTrialing && trialDaysLeft !== null && (
          <TrialBanner daysLeft={trialDaysLeft} />
        )}
        <div className="mx-auto max-w-5xl px-6 py-8">{children}</div>
      </main>
    </div>
  );
}
