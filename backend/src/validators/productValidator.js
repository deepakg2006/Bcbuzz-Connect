const { z } = require('zod');

const createProductSchema = z.object({
  slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers, and hyphens'),
  name: z.string().trim().min(2).max(150),
  tagline: z.string().trim().max(255).optional().nullable(),
  description: z.string().trim().min(10).max(5000),
  features: z.array(z.string().trim().min(1)).default([]),
  default_duration_minutes: z.number().int().min(15).max(240).default(30),
  buffer_minutes: z.number().int().min(0).max(120).default(10),
  is_active: z.boolean().default(true),
  display_order: z.number().int().min(0).default(0),
});

const updateProductSchema = createProductSchema.partial();

module.exports = { createProductSchema, updateProductSchema };
