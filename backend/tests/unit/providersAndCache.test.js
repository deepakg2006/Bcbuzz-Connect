const { createMeetingWithFallback, getProviderStatuses } = require('../../src/services/meetingProviders');
const cacheService = require('../../src/services/cacheService');

describe('Meeting providers and Valkey cache fallback', () => {
  test('provider statuses expose mock, google_meet, zoom, and teams', () => {
    const statuses = getProviderStatuses();
    const names = statuses.map((s) => s.provider);
    expect(names).toEqual(expect.arrayContaining(['mock', 'google_meet', 'zoom', 'teams']));
    const mock = statuses.find((s) => s.provider === 'mock');
    expect(mock.configured).toBe(true);
    expect(mock.is_mock).toBe(true);
  });

  test('createMeetingWithFallback clearly marks mock meeting links', async () => {
    const result = await createMeetingWithFallback('zoom', {
      booking: { reference_code: 'BCB-TEST01', duration_minutes: 30 },
      product: { name: 'PulseCRM Pro' },
      host: { full_name: 'Arjun Nair' },
    });

    expect(result.provider).toBe('mock');
    expect(result.is_mock).toBe(true);
    expect(result.join_url).toContain('mock-meeting/BCB-TEST01');
    expect(result.metadata.fallback_from).toBe('zoom');
  });

  test('cacheService degrades gracefully when Valkey is not connected', async () => {
    expect(await cacheService.get('products:active')).toBeNull();
    expect(await cacheService.set('products:active', [{ id: '1' }])).toBe(false);
    expect(await cacheService.del('products:active')).toBe(false);
    expect(await cacheService.delByPattern('availability:*')).toBe(0);
  });
});
