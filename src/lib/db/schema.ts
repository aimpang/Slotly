import {
  pgTable,
  pgEnum,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  time,
  date,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Enums
export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "trialing",
  "active",
  "past_due",
  "canceled",
  "expired",
]);

export const bookingStatusEnum = pgEnum("booking_status", [
  "pending",
  "confirmed",
  "cancelled",
  "completed",
]);

// Users table
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  clerkId: text("clerk_id").unique().notNull(),
  email: text("email").notNull(),
  username: text("username").unique().notNull(),
  fullName: text("full_name").notNull(),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  timezone: text("timezone").notNull().default("America/New_York"),
  brandColor: text("brand_color").default("#0F172A"),
  bufferMinutes: integer("buffer_minutes").notNull().default(15),
  bookingPrice: integer("booking_price").notNull().default(0),
  bookingDuration: integer("booking_duration").notNull().default(30),
  currency: text("currency").notNull().default("usd"),
  onboardingComplete: boolean("onboarding_complete").notNull().default(false),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  subscriptionStatus: subscriptionStatusEnum("subscription_status")
    .notNull()
    .default("trialing"),
  trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// Availability rules table
export const availabilityRules = pgTable(
  "availability_rules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dayOfWeek: integer("day_of_week").notNull(), // 0=Sunday .. 6=Saturday
    isEnabled: boolean("is_enabled").notNull().default(false),
    startTime: time("start_time").notNull().default("09:00"),
    endTime: time("end_time").notNull().default("17:00"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("availability_user_day_idx").on(
      table.userId,
      table.dayOfWeek
    ),
  ]
);

// Bookings table
export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    clientName: text("client_name").notNull(),
    clientEmail: text("client_email").notNull(),
    clientNotes: text("client_notes"),
    startTime: timestamp("start_time", { withTimezone: true }).notNull(),
    endTime: timestamp("end_time", { withTimezone: true }).notNull(),
    timezone: text("timezone").notNull(),
    status: bookingStatusEnum("status").notNull().default("pending"),
    cancellationReason: text("cancellation_reason"),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    stripePaymentIntentId: text("stripe_payment_intent_id"),
    stripeRefundId: text("stripe_refund_id"),
    amountPaid: integer("amount_paid").notNull().default(0),
    googleEventId: text("google_event_id"),
    cancelToken: text("cancel_token"),
    confirmationSent: boolean("confirmation_sent").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("bookings_user_start_idx").on(table.userId, table.startTime),
    index("bookings_user_status_idx").on(table.userId, table.status),
    index("bookings_client_email_idx").on(table.clientEmail),
    uniqueIndex("bookings_cancel_token_idx").on(table.cancelToken),
  ]
);

// Blocked dates table
export const blockedDates = pgTable(
  "blocked_dates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    reason: text("reason"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("blocked_dates_user_date_idx").on(table.userId, table.date),
  ]
);

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  availabilityRules: many(availabilityRules),
  bookings: many(bookings),
  blockedDates: many(blockedDates),
}));

export const availabilityRulesRelations = relations(
  availabilityRules,
  ({ one }) => ({
    user: one(users, {
      fields: [availabilityRules.userId],
      references: [users.id],
    }),
  })
);

export const bookingsRelations = relations(bookings, ({ one }) => ({
  user: one(users, {
    fields: [bookings.userId],
    references: [users.id],
  }),
}));

export const blockedDatesRelations = relations(blockedDates, ({ one }) => ({
  user: one(users, {
    fields: [blockedDates.userId],
    references: [users.id],
  }),
}));
