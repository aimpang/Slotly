import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api/webhooks(.*)",
  "/api/availability/slots",
  "/api/bookings",
  "/api/checkout",
  "/booking(.*)",
]);

// Match /[username] — single path segment, lowercase alphanumeric + hyphens + underscores
const isUsernameRoute = (pathname: string) => {
  return (
    /^\/[a-z0-9_-]+$/.test(pathname) &&
    !pathname.startsWith("/api") &&
    !pathname.startsWith("/_next") &&
    !pathname.startsWith("/sign-")
  );
};

export default clerkMiddleware(async (auth, req) => {
  const pathname = new URL(req.url).pathname;

  if (isPublicRoute(req) || isUsernameRoute(pathname)) {
    return;
  }

  const session = await auth();
  if (!session.userId) {
    return session.redirectToSignIn();
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
