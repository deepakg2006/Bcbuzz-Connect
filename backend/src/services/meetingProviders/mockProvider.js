const crypto = require('crypto');

/**
 * Clearly labeled mock meeting provider for local development.
 * Never presented as a real third-party meeting link.
 */
async function createMeeting({ booking, product, host }) {
  const code = crypto.randomBytes(4).toString('hex');
  const passcode = String(Math.floor(100000 + Math.random() * 900000));
  return {
    provider: 'mock',
    external_meeting_id: `mock-${booking.reference_code}-${code}`,
    join_url: `http://localhost:3000/mock-meeting/${booking.reference_code}?room=${code}`,
    host_url: `http://localhost:3000/mock-meeting/${booking.reference_code}?room=${code}&role=host`,
    passcode,
    is_mock: true,
    provider_status: 'ready',
    metadata: {
      note: 'Development mock meeting room. Configure Google Meet, Zoom, or Microsoft Teams credentials for real video meetings.',
      topic: `${product.name} Demo with ${host.full_name}`,
      duration_minutes: booking.duration_minutes,
    },
  };
}

module.exports = { name: 'mock', isConfigured: () => true, createMeeting };
