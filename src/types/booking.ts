export type BookingStatus = "pending" | "confirmed" | "cancelled" | "completed";

export type SubscriptionStatus =
  | "trialing"
  | "active"
  | "past_due"
  | "canceled"
  | "expired";

export interface TimeSlot {
  start: string; // ISO 8601
  end: string;
}

export interface BookingFormData {
  clientName: string;
  clientEmail: string;
  clientNotes?: string;
  startTime: string;
  endTime: string;
  timezone: string;
}
