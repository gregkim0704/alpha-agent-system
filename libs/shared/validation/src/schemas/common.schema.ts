import { z } from 'zod';

/**
 * Common validation schemas used across the application
 */

export const uuidSchema = z.string().uuid();

export const dateSchema = z.coerce.date();

export const percentageSchema = z.number().min(0).max(100);

export const probabilitySchema = z.number().min(0).max(1);

export const positiveNumberSchema = z.number().positive();

export const nonNegativeNumberSchema = z.number().nonnegative();

export const nonEmptyStringSchema = z.string().min(1);

export const metadataSchema = z.record(z.string(), z.unknown()).optional();

export const paginationSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(20),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export type Pagination = z.infer<typeof paginationSchema>;

export const apiResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    success: z.boolean(),
    data: dataSchema,
    error: z.string().nullable(),
    timestamp: dateSchema,
  });
