import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <span className="text-lg font-bold tracking-tight">Slotly</span>
        <div className="flex items-center gap-4">
          <Link
            href="/sign-in"
            className="text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
          >
            Sign in
          </Link>
          <Link
            href="/sign-up"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800"
          >
            Start free trial
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pb-20 pt-16 sm:pt-24">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Booking pages that mean business
          </h1>
          <p className="mt-6 text-lg text-slate-500 sm:text-xl">
            Simple, clean booking for solo freelancers and consultants.
            Let clients book and pay in one step.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/sign-up"
              className="rounded-lg bg-slate-900 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-slate-800"
            >
              Start 14-day free trial
            </Link>
            <p className="text-sm text-slate-400">
              Then $7.99/month. No credit card required.
            </p>
          </div>
        </div>

        {/* Preview */}
        <div className="mx-auto mt-16 max-w-3xl">
          <div className="overflow-hidden rounded-xl border bg-slate-50 shadow-sm">
            <div className="border-b bg-white px-4 py-3">
              <div className="flex gap-1.5">
                <div className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                <div className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                <div className="h-2.5 w-2.5 rounded-full bg-slate-200" />
              </div>
            </div>
            <div className="p-8 sm:p-12">
              <div className="mx-auto max-w-sm space-y-6">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-brand-100" />
                  <div>
                    <div className="h-4 w-28 rounded bg-slate-200" />
                    <div className="mt-1.5 h-3 w-36 rounded bg-slate-100" />
                  </div>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div
                      key={i}
                      className={`h-10 rounded-lg ${
                        i === 3 ? "bg-brand-600" : "bg-slate-100"
                      }`}
                    />
                  ))}
                </div>
                <div className="space-y-3">
                  <div className="h-10 rounded-lg bg-slate-100" />
                  <div className="h-10 rounded-lg bg-slate-100" />
                  <div className="h-11 rounded-lg bg-brand-600" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t bg-slate-50 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">
            Everything you need. Nothing you don&apos;t.
          </h2>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "Branded booking page",
                desc: "Your name, photo, bio, and colors. No third-party branding.",
              },
              {
                title: "Google Calendar sync",
                desc: "Automatically block booked slots and create calendar events.",
              },
              {
                title: "Stripe payments",
                desc: "Collect payment at time of booking. No unpaid no-shows.",
              },
              {
                title: "Email confirmations",
                desc: "Automatic confirmation and reminder emails to you and your client.",
              },
              {
                title: "Cancellation policy",
                desc: "Full refund if cancelled 24+ hours before. Automatic enforcement.",
              },
              {
                title: "Buffer time",
                desc: "Configurable 15-30 min buffer between sessions. No back-to-back chaos.",
              },
            ].map((feature) => (
              <div key={feature.title} className="rounded-xl bg-white p-6">
                <h3 className="font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm text-slate-500">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto max-w-md text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              One plan. One price.
            </h2>
            <p className="mt-3 text-sm text-slate-500">
              No tiers, no feature gating, no surprises.
            </p>

            <div className="mt-8 rounded-xl border p-8">
              <div className="mb-6">
                <span className="text-4xl font-bold">$7.99</span>
                <span className="text-slate-500">/month</span>
              </div>

              <ul className="mb-8 space-y-3 text-left text-sm">
                {[
                  "Unlimited bookings",
                  "Branded booking page",
                  "Google Calendar sync",
                  "Stripe payment collection",
                  "Email confirmations",
                  "Cancellation policy",
                  "Buffer time settings",
                  "14-day free trial",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <svg
                      className="h-4 w-4 shrink-0 text-green-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    {item}
                  </li>
                ))}
              </ul>

              <Link
                href="/sign-up"
                className="block w-full rounded-lg bg-slate-900 px-4 py-3 text-center text-sm font-medium text-white transition-colors hover:bg-slate-800"
              >
                Start 14-day free trial
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-400">
              &copy; {new Date().getFullYear()} Slotly
            </span>
            <div className="flex gap-6 text-sm text-slate-400">
              <span>Terms</span>
              <span>Privacy</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
