const env = require('../../config/env');
const mockProvider = require('./mockProvider');
const googleMeetProvider = require('./googleMeetProvider');
const zoomProvider = require('./zoomProvider');
const teamsProvider = require('./teamsProvider');

const providers = {
  mock: mockProvider,
  google_meet: googleMeetProvider,
  zoom: zoomProvider,
  teams: teamsProvider,
};

function getProviderStatuses() {
  return Object.entries(providers).map(([key, p]) => ({
    provider: key,
    configured: p.isConfigured(),
    is_mock: key === 'mock',
  }));
}

async function createMeetingWithFallback(requestedProvider, context) {
  const targetKey = requestedProvider || env.meetings.defaultProvider || 'mock';
  const target = providers[targetKey];

  if (target && targetKey !== 'mock' && target.isConfigured()) {
    try {
      return await target.createMeeting(context);
    } catch (err) {
      console.warn(
        `[MeetingProvider] ${targetKey} failed (${err.message}). Falling back to clearly marked mock provider.`
      );
      const mockResult = await mockProvider.createMeeting(context);
      return {
        ...mockResult,
        metadata: {
          ...mockResult.metadata,
          fallback_from: targetKey,
          fallback_reason: err.message,
        },
      };
    }
  }

  const mockResult = await mockProvider.createMeeting(context);
  if (targetKey !== 'mock') {
    mockResult.metadata.fallback_from = targetKey;
    mockResult.metadata.fallback_reason = `${targetKey} credentials are not configured`;
  }
  return mockResult;
}

module.exports = {
  providers,
  getProviderStatuses,
  createMeetingWithFallback,
};
