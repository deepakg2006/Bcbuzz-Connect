const env = require('../../config/env');

function isConfigured() {
  const t = env.meetings.teams;
  return Boolean(t.tenantId && t.clientId && t.clientSecret && t.organizerUserId);
}

/**
 * Microsoft Teams adapter via Microsoft Graph API.
 * Requires TEAMS_TENANT_ID, TEAMS_CLIENT_ID, TEAMS_CLIENT_SECRET, and TEAMS_ORGANIZER_USER_ID.
 */
async function createMeeting({ booking, product, host }) {
  if (!isConfigured()) {
    throw new Error('Microsoft Teams credentials are not configured.');
  }

  const t = env.meetings.teams;
  const tokenRes = await fetch(
    `https://login.microsoftonline.com/${encodeURIComponent(t.tenantId)}/oauth2/v2.0/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: t.clientId,
        client_secret: t.clientSecret,
        scope: 'https://graph.microsoft.com/.default',
        grant_type: 'client_credentials',
      }),
    }
  );

  if (!tokenRes.ok) {
    throw new Error(`Microsoft OAuth token request failed (${tokenRes.status})`);
  }
  const tokenData = await tokenRes.json();

  const meetingRes = await fetch(
    `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(t.organizerUserId)}/onlineMeetings`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        startDateTime: new Date(booking.start_time).toISOString(),
        endDateTime: new Date(booking.end_time).toISOString(),
        subject: `${product.name} Demo — ${booking.customer_name} (${host.full_name})`,
      }),
    }
  );

  if (!meetingRes.ok) {
    throw new Error(`Microsoft Teams meeting creation failed (${meetingRes.status})`);
  }
  const meeting = await meetingRes.json();

  return {
    provider: 'teams',
    external_meeting_id: meeting.id,
    join_url: meeting.joinWebUrl,
    host_url: meeting.joinWebUrl,
    passcode: meeting.joinMeetingIdSettings?.passcode || null,
    is_mock: false,
    provider_status: 'ready',
    metadata: { subject: meeting.subject },
  };
}

module.exports = { name: 'teams', isConfigured, createMeeting };
