import { resend } from "@/lib/resend";
import { APP_URL } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import { toZonedTime } from "date-fns-tz";

interface BookingData {
  id: string;
  clientName: string;
  clientEmail: string;
  clientNotes: string | null;
  startTime: Date;
  endTime: Date;
  timezone: string;
  amountPaid: number;
  cancelToken: string | null;
}

interface FreelancerData {
  fullName: string;
  email: string;
  timezone: string;
  currency: string;
}

const fromDomain = process.env.RESEND_FROM_DOMAIN || "slotly.app";

export async function sendBookingConfirmation(
  booking: BookingData,
  freelancer: FreelancerData
) {
  const clientTime = toZonedTime(booking.startTime, booking.timezone);
  const freelancerTime = toZonedTime(booking.startTime, freelancer.timezone);

  const clientDateStr = format(clientTime, "EEEE, MMMM d, yyyy 'at' h:mm a");
  const freelancerDateStr = format(freelancerTime, "EEEE, MMMM d, yyyy 'at' h:mm a");

  const cancelUrl = booking.cancelToken
    ? `${APP_URL}/booking/${booking.id}/cancel?token=${booking.cancelToken}`
    : null;

  // Email to client
  await resend.emails.send({
    from: `${freelancer.fullName} via Slotly <bookings@${fromDomain}>`,
    to: booking.clientEmail,
    subject: `Booking Confirmed with ${freelancer.fullName}`,
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="font-size: 20px; font-weight: 600;">Booking Confirmed</h2>
        <p style="color: #64748b; font-size: 14px;">Your session with ${freelancer.fullName} is confirmed.</p>
        <div style="background: #f8fafc; border-radius: 8px; padding: 16px; margin: 16px 0;">
          <p style="margin: 0 0 8px; font-size: 14px;"><strong>When:</strong> ${clientDateStr}</p>
          <p style="margin: 0 0 8px; font-size: 14px;"><strong>With:</strong> ${freelancer.fullName}</p>
          ${booking.amountPaid > 0 ? `<p style="margin: 0; font-size: 14px;"><strong>Paid:</strong> ${formatCurrency(booking.amountPaid, freelancer.currency)}</p>` : ""}
        </div>
        ${cancelUrl ? `<p style="font-size: 13px; color: #64748b;">Need to cancel? <a href="${cancelUrl}" style="color: #4263eb;">Cancel this booking</a>. Full refund if cancelled 24+ hours before the session.</p>` : ""}
      </div>
    `,
  });

  // Email to freelancer
  await resend.emails.send({
    from: `Slotly <notifications@${fromDomain}>`,
    to: freelancer.email,
    subject: `New Booking: ${booking.clientName}`,
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="font-size: 20px; font-weight: 600;">New Booking</h2>
        <p style="color: #64748b; font-size: 14px;">You have a new confirmed booking.</p>
        <div style="background: #f8fafc; border-radius: 8px; padding: 16px; margin: 16px 0;">
          <p style="margin: 0 0 8px; font-size: 14px;"><strong>Client:</strong> ${booking.clientName}</p>
          <p style="margin: 0 0 8px; font-size: 14px;"><strong>Email:</strong> ${booking.clientEmail}</p>
          <p style="margin: 0 0 8px; font-size: 14px;"><strong>When:</strong> ${freelancerDateStr}</p>
          ${booking.clientNotes ? `<p style="margin: 0; font-size: 14px;"><strong>Notes:</strong> ${booking.clientNotes}</p>` : ""}
        </div>
        <a href="${APP_URL}/dashboard" style="display: inline-block; background: #0f172a; color: white; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-size: 14px; font-weight: 500;">View Dashboard</a>
      </div>
    `,
  });
}

export async function sendBookingCancellation(
  booking: BookingData,
  freelancer: FreelancerData,
  refundIssued: boolean
) {
  const clientTime = toZonedTime(booking.startTime, booking.timezone);
  const clientDateStr = format(clientTime, "EEEE, MMMM d, yyyy 'at' h:mm a");

  // Email to client
  await resend.emails.send({
    from: `${freelancer.fullName} via Slotly <bookings@${fromDomain}>`,
    to: booking.clientEmail,
    subject: `Booking Cancelled with ${freelancer.fullName}`,
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="font-size: 20px; font-weight: 600;">Booking Cancelled</h2>
        <p style="color: #64748b; font-size: 14px;">Your session on ${clientDateStr} has been cancelled.</p>
        ${refundIssued ? '<p style="color: #16a34a; font-size: 14px; font-weight: 500;">A full refund has been processed. It may take 5-10 business days to appear.</p>' : '<p style="color: #64748b; font-size: 14px;">No refund is available for cancellations within 24 hours of the session.</p>'}
      </div>
    `,
  });

  // Email to freelancer
  await resend.emails.send({
    from: `Slotly <notifications@${fromDomain}>`,
    to: freelancer.email,
    subject: `Booking Cancelled: ${booking.clientName}`,
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="font-size: 20px; font-weight: 600;">Booking Cancelled</h2>
        <p style="color: #64748b; font-size: 14px;">The booking with ${booking.clientName} on ${clientDateStr} has been cancelled.</p>
        ${refundIssued ? '<p style="font-size: 13px; color: #64748b;">A refund was issued to the client.</p>' : ""}
      </div>
    `,
  });
}
