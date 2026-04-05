import { google } from "googleapis";

function getAuthClient(accessToken: string) {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  return auth;
}

export async function createCalendarEvent(
  accessToken: string,
  params: {
    summary: string;
    description: string;
    startTime: string;
    endTime: string;
    attendeeEmail: string;
    timezone: string;
  }
): Promise<string> {
  const calendar = google.calendar({
    version: "v3",
    auth: getAuthClient(accessToken),
  });

  const event = await calendar.events.insert({
    calendarId: "primary",
    requestBody: {
      summary: params.summary,
      description: params.description,
      start: { dateTime: params.startTime, timeZone: params.timezone },
      end: { dateTime: params.endTime, timeZone: params.timezone },
      attendees: [{ email: params.attendeeEmail }],
      reminders: { useDefault: true },
    },
  });

  return event.data.id!;
}

export async function deleteCalendarEvent(
  accessToken: string,
  eventId: string
): Promise<void> {
  const calendar = google.calendar({
    version: "v3",
    auth: getAuthClient(accessToken),
  });

  await calendar.events.delete({
    calendarId: "primary",
    eventId,
  });
}

export async function getGoogleBusyTimes(
  accessToken: string,
  timeMin: string,
  timeMax: string,
  timezone: string
): Promise<Array<{ start: string; end: string }>> {
  const calendar = google.calendar({
    version: "v3",
    auth: getAuthClient(accessToken),
  });

  const response = await calendar.freebusy.query({
    requestBody: {
      timeMin,
      timeMax,
      timeZone: timezone,
      items: [{ id: "primary" }],
    },
  });

  return (response.data.calendars?.primary?.busy || []) as Array<{
    start: string;
    end: string;
  }>;
}
