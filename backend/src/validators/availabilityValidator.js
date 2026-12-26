const { z } = require('zod');

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

const weeklyWindowSchema = z.object({
  day_of_week: z.number().int().min(0).max(6),
  start_time: z.string().regex(timeRegex, 'Use HH:MM or HH:MM:SS format'),
  end_time: z.string().regex(timeRegex, 'Use HH:MM or HH:MM:SS format'),
  is_active: z.boolean().default(true),
});

const updateAvailabilitySchema = z.object({
  windows: z.array(weeklyWindowSchema).max(28),
});

const createExceptionSchema = z.object({
  exception_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format'),
  is_unavailable: z.boolean().default(true),
  start_time: z.string().regex(timeRegex).optional().nullable(),
  end_time: z.string().regex(timeRegex).optional().nullable(),
  reason: z.string().trim().max(255).optional().nullable(),
});

module.exports = { updateAvailabilitySchema, createExceptionSchema };
