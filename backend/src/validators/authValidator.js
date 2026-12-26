const { z } = require('zod');

const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(255).transform((v) => v.toLowerCase()),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  company: z.string().trim().max(150).optional().or(z.literal('')),
  job_title: z.string().trim().max(120).optional().or(z.literal('')),
  timezone: z.string().trim().max(80).default('UTC'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').transform((v) => v.toLowerCase()),
  password: z.string().min(1, 'Password is required'),
});

const updateProfileSchema = z.object({
  full_name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(40).optional().nullable(),
  company: z.string().trim().max(150).optional().nullable(),
  job_title: z.string().trim().max(120).optional().nullable(),
  timezone: z.string().trim().max(80).optional(),
  bio: z.string().trim().max(1000).optional().nullable(),
});

module.exports = { registerSchema, loginSchema, updateProfileSchema };
