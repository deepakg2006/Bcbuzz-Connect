const env = require('../../config/env');

function isConfigured() {
  const g = env.meetings.google;
  return Boolean(g.clientId && g.clientSecret && g.refreshToken);
}

/**
 * Google Meet adapter via Google Calendar API conferenceData.
 * Requires GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN.
 */
async function createMeeting({ booking, product, host }) {
  if (!isConfigured()) {
    throw new Error('Google Meet credentials are not configured.');
  }

  const g = env.meetings.google;
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: g.clientId,
      client_secret: g.clientSecret,
      refresh_token: g.refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  if (!tokenRes.ok) {
    throw new Error(`Google OAuth token exchange failed (${tokenRes.status})`);
  }
  const tokenData = await tokenRes.json();

  const eventRes = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary: `${product.name} Demo — ${booking.customer_name}`,
        description: `Product demo hosted by ${host.full_name}.\nReference: ${booking.reference_code}`,
        start: { dateTime: new Date(booking.start_time).toISOString() },
        end: { dateTime: new Date(booking.end_time).toISOString() },
        attendees: [{ email: booking.customer_email }, { email: host.email }],
        conferenceData: {
          createRequest: {
            requestId: booking.reference_code,
            conferenceSolutionKey: { type: 'hangoutsMeet' },
          },
        },
      }),
    }
  );

  if (!eventRes.ok) {
    throw new Error(`Google Calendar event creation failed (${eventRes.status})`);
  }
  const event = await eventRes.json();
  const meetUrl =
    event.hangoutLink ||
    event.conferenceData?.entryPoints?.find((e) => e.entryPointType === 'video')?.uri;

  if (!meetUrl) {
    throw new Error('Google Calendar event created without a Meet URL.');
  }

  return {
    provider: 'google_meet',
    external_meeting_id: event.id,
    join_url: meetUrl,
    host_url: meetUrl,
    passcode: null,
    is_mock: false,
    provider_status: 'ready',
    metadata: { event_html_link: event.htmlLink },
  };
}

module.exports = { name: 'google_meet', isConfigured, createMeeting };
