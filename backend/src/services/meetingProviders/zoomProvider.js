const env = require('../../config/env');

function isConfigured() {
  const z = env.meetings.zoom;
  return Boolean(z.accountId && z.clientId && z.clientSecret);
}

/**
 * Zoom adapter using Server-to-Server OAuth.
 * Requires ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, and ZOOM_CLIENT_SECRET.
 */
async function createMeeting({ booking, product, host }) {
  if (!isConfigured()) {
    throw new Error('Zoom credentials are not configured.');
  }

  const z = env.meetings.zoom;
  const basicAuth = Buffer.from(`${z.clientId}:${z.clientSecret}`).toString('base64');
  const tokenRes = await fetch(
    `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(z.accountId)}`,
    {
      method: 'POST',
      headers: { Authorization: `Basic ${basicAuth}` },
    }
  );

  if (!tokenRes.ok) {
    throw new Error(`Zoom OAuth token request failed (${tokenRes.status})`);
  }
  const tokenData = await tokenRes.json();

  const meetingRes = await fetch('https://api.zoom.us/v2/users/me/meetings', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      topic: `${product.name} Demo — ${booking.customer_name}`,
      type: 2,
      start_time: new Date(booking.start_time).toISOString(),
      duration: booking.duration_minutes,
      timezone: booking.timezone || 'UTC',
      agenda: `Hosted by ${host.full_name} (Ref: ${booking.reference_code})`,
      settings: {
        join_before_host: false,
        waiting_room: true,
      },
    }),
  });

  if (!meetingRes.ok) {
    throw new Error(`Zoom meeting creation failed (${meetingRes.status})`);
  }
  const meeting = await meetingRes.json();

  return {
    provider: 'zoom',
    external_meeting_id: String(meeting.id),
    join_url: meeting.join_url,
    host_url: meeting.start_url,
    passcode: meeting.password || null,
    is_mock: false,
    provider_status: 'ready',
    metadata: { topic: meeting.topic },
  };
}

module.exports = { name: 'zoom', isConfigured, createMeeting };
