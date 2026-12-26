/**
 * Time and slot calculation utilities.
 * All timestamps stored in PostgreSQL are UTC TIMESTAMPTZ.
 * Host weekly availability is stored as HH:MM:SS local-to-host-timezone strings.
 */

function parseTimeToMinutes(timeStr) {
  const [h, m] = String(timeStr).split(':').map((n) => parseInt(n, 10));
  return h * 60 + (m || 0);
}

function formatMinutesToHHMM(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Convert a local wall-clock date ("YYYY-MM-DD") and time ("HH:MM") in an IANA timezone to a UTC Date.
 */
function zonedTimeToUtc(dateStr, timeStr, timeZone = 'UTC') {
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hour, minute] = timeStr.split(':').map(Number);

  // Start with a UTC guess matching the wall clock components
  const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute, 0, 0));

  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    const parts = formatter.formatToParts(utcGuess).reduce((acc, p) => {
      acc[p.type] = p.value;
      return acc;
    }, {});

    const tzHour = parts.hour === '24' ? 0 : Number(parts.hour);
    const asUtc = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      tzHour,
      Number(parts.minute),
      Number(parts.second)
    );

    const offsetMs = asUtc - utcGuess.getTime();
    return new Date(utcGuess.getTime() - offsetMs);
  } catch {
    return utcGuess;
  }
}

/**
 * Returns day of week (0 = Sunday .. 6 = Saturday) for YYYY-MM-DD in UTC.
 */
function getDayOfWeek(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/**
 * Check if two time intervals [aStart, aEnd) and [bStart, bEnd) overlap.
 */
function intervalsOverlap(aStartMs, aEndMs, bStartMs, bEndMs) {
  return aStartMs < bEndMs && aEndMs > bStartMs;
}

/**
 * Generate available booking slots for a given date.
 */
function generateAvailableSlots({
  dateStr,
  timeZone = 'UTC',
  availabilityWindows = [],
  exception = null,
  existingBookings = [],
  durationMinutes = 30,
  bufferMinutes = 10,
  minNoticeMinutes = 30,
  stepMinutes = 15,
  now = new Date(),
}) {
  if (exception && exception.is_unavailable) {
    return [];
  }

  let windows = availabilityWindows.filter((w) => w.is_active);
  if (exception && exception.start_time && exception.end_time) {
    windows = [{ start_time: exception.start_time, end_time: exception.end_time, is_active: true }];
  }

  if (windows.length === 0) return [];

  const earliestStartMs = now.getTime() + minNoticeMinutes * 60 * 1000;
  const bufferMs = bufferMinutes * 60 * 1000;
  const durationMs = durationMinutes * 60 * 1000;

  // Expand existing bookings by buffer on both ends so back-to-back buffer is respected
  const blocked = existingBookings
    .filter((b) => !['cancelled', 'no_show'].includes(b.status))
    .map((b) => ({
      startMs: new Date(b.start_time).getTime() - bufferMs,
      endMs: new Date(b.end_time).getTime() + bufferMs,
    }));

  const slots = [];
  const seen = new Set();

  for (const w of windows) {
    const startMin = parseTimeToMinutes(w.start_time);
    const endMin = parseTimeToMinutes(w.end_time);

    for (let m = startMin; m + durationMinutes <= endMin; m += stepMinutes) {
      const hhmm = formatMinutesToHHMM(m);
      const slotStart = zonedTimeToUtc(dateStr, hhmm, timeZone);
      const slotStartMs = slotStart.getTime();
      const slotEndMs = slotStartMs + durationMs;

      if (slotStartMs < earliestStartMs) continue;
      if (seen.has(slotStart.toISOString())) continue;

      const hasConflict = blocked.some((blk) =>
        intervalsOverlap(slotStartMs, slotEndMs, blk.startMs, blk.endMs)
      );

      if (!hasConflict) {
        seen.add(slotStart.toISOString());
        slots.push({
          start_time: slotStart.toISOString(),
          end_time: new Date(slotEndMs).toISOString(),
          label: hhmm,
          duration_minutes: durationMinutes,
          timezone: timeZone,
        });
      }
    }
  }

  return slots.sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
}

function isValidTimeZone(tz) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

module.exports = {
  parseTimeToMinutes,
  formatMinutesToHHMM,
  zonedTimeToUtc,
  getDayOfWeek,
  intervalsOverlap,
  generateAvailableSlots,
  isValidTimeZone,
};
