import { z } from 'zod';
import {
  uuidSchema,
  percentageSchema,
  probabilitySchema,
  positiveNumberSchema,
  nonEmptyStringSchema,
  dateSchema,
} from './common.schema';

/**
 * CEO Context Validation Schemas
 * Validates decision-maker profile data
 */

export const riskToleranceSchema = z.object({
  level: z.enum(['conservative', 'moderate', 'aggressive']),
  maxLossThreshold: percentageSchema,
  volatilityAcceptance: probabilitySchema,
});

export const availableAssetsSchema = z.object({
  liquidCapital: positiveNumberSchema,
  creditLine: positiveNumberSchema,
  humanResources: z.number().int().positive(),
  technologyStack: z.array(nonEmptyStringSchema),
});

export const decisionHorizonSchema = z.enum(['short', 'medium', 'long']);

export const ceoContextSchema = z.object({
  id: uuidSchema,
  name: nonEmptyStringSchema,
  organizationId: uuidSchema,
  riskTolerance: riskToleranceSchema,
  availableAssets: availableAssetsSchema,
  decisionHorizon: decisionHorizonSchema,
  industryExpertise: z.array(nonEmptyStringSchema),
  strategicPriorities: z.array(nonEmptyStringSchema),
  createdAt: dateSchema,
  updatedAt: dateSchema,
});

export const createCEOContextSchema = z.object({
  name: nonEmptyStringSchema.max(100),
  organizationId: uuidSchema,
  riskTolerance: riskToleranceSchema,
  availableAssets: availableAssetsSchema,
  decisionHorizon: decisionHorizonSchema,
  industryExpertise: z.array(nonEmptyStringSchema).min(1),
  strategicPriorities: z.array(nonEmptyStringSchema).min(1),
});

export const updateCEOContextSchema = z.object({
  name: nonEmptyStringSchema.max(100).optional(),
  riskTolerance: riskToleranceSchema.partial().optional(),
  availableAssets: availableAssetsSchema.partial().optional(),
  decisionHorizon: decisionHorizonSchema.optional(),
  industryExpertise: z.array(nonEmptyStringSchema).optional(),
  strategicPriorities: z.array(nonEmptyStringSchema).optional(),
});

export type CEOContextInput = z.infer<typeof createCEOContextSchema>;
export type CEOContextUpdateInput = z.infer<typeof updateCEOContextSchema>;
export type CEOContext = z.infer<typeof ceoContextSchema>;
