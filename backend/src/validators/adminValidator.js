const { z } = require('zod');

const createHostSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(255).transform((v) => v.toLowerCase()),
  password: z.string().min(8).max(128),
  phone: z.string().trim().max(40).optional().nullable(),
  job_title: z.string().trim().max(120).optional().nullable(),
  timezone: z.string().trim().max(80).default('UTC'),
  bio: z.string().trim().max(1000).optional().nullable(),
  product_ids: z.array(z.string().uuid()).default([]),
});

const assignHostProductsSchema = z.object({
  product_ids: z.array(z.string().uuid()),
});

const updateUserStatusSchema = z.object({
  is_active: z.boolean(),
});

const updateSettingsSchema = z.object({
  settings: z.record(z.string(), z.any()),
});

module.exports = {
  createHostSchema,
  assignHostProductsSchema,
  updateUserStatusSchema,
  updateSettingsSchema,
};
