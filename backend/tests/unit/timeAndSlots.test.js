const {
  parseTimeToMinutes,
  formatMinutesToHHMM,
  getDayOfWeek,
  intervalsOverlap,
  generateAvailableSlots,
} = require('../../src/utils/time');

describe('Time and slot generation utilities', () => {
  test('parseTimeToMinutes and formatMinutesToHHMM round-trip cleanly', () => {
    expect(parseTimeToMinutes('09:30:00')).toBe(570);
    expect(parseTimeToMinutes('17:00')).toBe(1020);
    expect(formatMinutesToHHMM(570)).toBe('09:30');
    expect(formatMinutesToHHMM(1020)).toBe('17:00');
  });

  test('getDayOfWeek returns expected UTC weekday', () => {
    // 2026-12-28 is a Monday (1)
    expect(getDayOfWeek('2026-12-28')).toBe(1);
    // 2026-12-27 is a Sunday (0)
    expect(getDayOfWeek('2026-12-27')).toBe(0);
  });

  test('intervalsOverlap detects overlapping and adjacent ranges', () => {
    expect(intervalsOverlap(10, 20, 15, 25)).toBe(true);
    expect(intervalsOverlap(10, 20, 20, 30)).toBe(false);
    expect(intervalsOverlap(10, 30, 15, 20)).toBe(true);
  });

  test('generateAvailableSlots respects blocked exceptions', () => {
    const slots = generateAvailableSlots({
      dateStr: '2026-12-28',
      timeZone: 'UTC',
      availabilityWindows: [{ start_time: '09:00:00', end_time: '12:00:00', is_active: true }],
      exception: { is_unavailable: true },
      existingBookings: [],
      durationMinutes: 30,
      bufferMinutes: 10,
      minNoticeMinutes: 0,
      now: new Date('2026-12-20T00:00:00Z'),
    });
    expect(slots).toEqual([]);
  });

  test('generateAvailableSlots excludes bookings and buffer windows', () => {
    const slots = generateAvailableSlots({
      dateStr: '2026-12-28',
      timeZone: 'UTC',
      availabilityWindows: [{ start_time: '09:00:00', end_time: '11:00:00', is_active: true }],
      existingBookings: [
        {
          start_time: '2026-12-28T09:30:00.000Z',
          end_time: '2026-12-28T10:00:00.000Z',
          status: 'confirmed',
        },
      ],
      durationMinutes: 30,
      bufferMinutes: 10,
      minNoticeMinutes: 0,
      stepMinutes: 15,
      now: new Date('2026-12-20T00:00:00Z'),
    });

    const labels = slots.map((s) => s.label);
    // 09:00..09:30 overlaps the 10-min pre-buffer (09:20..09:30), so it must be excluded
    expect(labels).not.toContain('09:00');
    expect(labels).not.toContain('09:30');
    expect(labels).not.toContain('10:00');
    // 10:15..10:45 starts after 10:00 + 10 min buffer = 10:10
    expect(labels).toContain('10:15');
    expect(labels).toContain('10:30');
  });

  test('generateAvailableSlots ignores bookings in the past', () => {
    const slots = generateAvailableSlots({
      dateStr: '2026-12-28',
      timeZone: 'UTC',
      availabilityWindows: [{ start_time: '09:00:00', end_time: '12:00:00', is_active: true }],
      existingBookings: [],
      durationMinutes: 30,
      bufferMinutes: 10,
      minNoticeMinutes: 30,
      stepMinutes: 30,
      now: new Date('2026-12-28T10:15:00Z'),
    });
    const labels = slots.map((s) => s.label);
    expect(labels).not.toContain('09:00');
    expect(labels).not.toContain('10:30');
    expect(labels).toContain('11:00');
  });
});
