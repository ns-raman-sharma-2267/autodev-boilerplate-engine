import { z } from 'zod';

export const boilerplateStatusSchema = z.enum(['draft', 'active', 'archived']);

export const boilerplatePayloadSchema = z.object({
  name: z.string().min(3).max(80),
  description: z.string().min(10).max(500),
  stack: z.array(z.string().min(2).max(40)).min(1),
  status: boilerplateStatusSchema,
});

export const createBoilerplateSchema = boilerplatePayloadSchema;

export const updateBoilerplateSchema = boilerplatePayloadSchema.partial();
