const { z } = require('zod');

const createBookingSchema = z.object({
  product_id: z.string().uuid('Invalid product ID'),
  host_id: z.string().uuid('Invalid host ID'),
  start_time: z.string().datetime({ offset: true }).or(z.string().datetime()),
  duration_minutes: z.number().int().min(15).max(240).optional(),
  timezone: z.string().trim().max(80).default('UTC'),
  customer_name: z.string().trim().min(2).max(120).optional(),
  customer_email: z.string().trim().email().max(255).optional(),
  customer_company: z.string().trim().max(150).optional().nullable(),
  customer_phone: z.string().trim().max(40).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
  provider: z.enum(['mock', 'google_meet', 'zoom', 'teams']).optional(),
});

const rescheduleBookingSchema = z.object({
  start_time: z.string().datetime({ offset: true }).or(z.string().datetime()),
  duration_minutes: z.number().int().min(15).max(240).optional(),
  reason: z.string().trim().max(500).optional().nullable(),
});

const cancelBookingSchema = z.object({
  reason: z.string().trim().max(500).optional().nullable(),
});

const extendMeetingSchema = z.object({
  additional_minutes: z.number().int().min(5, 'Minimum extension is 5 minutes').max(180, 'Maximum extension is 180 minutes'),
  reason: z.string().trim().max(500).optional().nullable(),
});

const reduceMeetingSchema = z.object({
  new_duration_minutes: z.number().int().min(5, 'Minimum duration is 5 minutes').max(300),
  reason: z.string().trim().max(500).optional().nullable(),
});

module.exports = {
  createBookingSchema,
  rescheduleBookingSchema,
  cancelBookingSchema,
  extendMeetingSchema,
  reduceMeetingSchema,
};
