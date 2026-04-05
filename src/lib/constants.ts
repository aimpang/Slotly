export const APP_NAME = "Slotly";
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
export const SUBSCRIPTION_PRICE = 799; // $7.99 in cents
export const TRIAL_DAYS = 14;

export const RESERVED_USERNAMES = new Set([
  "dashboard",
  "settings",
  "billing",
  "onboarding",
  "availability",
  "sign-in",
  "sign-up",
  "api",
  "booking",
  "admin",
  "app",
  "www",
  "help",
  "support",
  "about",
  "terms",
  "privacy",
  "blog",
  "sitemap",
  "robots",
  "favicon",
  "_next",
  "static",
  "public",
  "assets",
  "images",
  "fonts",
  "slotly",
]);

export const BUFFER_OPTIONS = [15, 30] as const;
export const DURATION_OPTIONS = [15, 30, 45, 60] as const;
