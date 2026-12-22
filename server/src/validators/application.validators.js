import { z } from 'zod';
import { STATUSES } from '../models/Application.js';

const emptyOrUrl = z.union([z.literal(''), z.string().trim().url('Job link must be a valid URL').max(500)]);

export const createApplicationSchema = z.object({
  company: z.string().trim().min(1, 'Company is required').max(120),
  role: z.string().trim().min(1, 'Role is required').max(120),
  location: z.string().trim().max(120).optional().default(''),
  jobUrl: emptyOrUrl.optional().default(''),
  salary: z.string().trim().max(60).optional().default(''),
  status: z.enum(STATUSES).optional().default('Applied'),
  appliedDate: z.coerce.date().optional(),
  notes: z.string().trim().max(2000, 'Notes must be 2000 characters or fewer').optional().default(''),
});

export const updateApplicationSchema = createApplicationSchema.partial();
