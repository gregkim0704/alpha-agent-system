import { z } from 'zod';
import {
  uuidSchema,
  probabilitySchema,
  positiveNumberSchema,
  nonEmptyStringSchema,
  dateSchema,
} from './common.schema';

/**
 * Strategy Option Validation Schemas
 * Validates business strategy configuration
 */

export const strategyTypeSchema = z.enum([
  'market_entry',
  'expansion',
  'diversification',
  'consolidation',
  'innovation',
]);

export const resourceRequirementSchema = z.object({
  capitalInvestment: positiveNumberSchema,
  humanCapital: z.number().int().positive(),
  timeToImplement: z.number().int().positive(), // months
  technologyRequirements: z.array(nonEmptyStringSchema),
});

export const riskProfileSchema = z.object({
  executionRisk: probabilitySchema,
  marketRisk: probabilitySchema,
  financialRisk: probabilitySchema,
  regulatoryRisk: probabilitySchema,
  overallRiskScore: probabilitySchema,
});

export const riskProfileInputSchema = riskProfileSchema.omit({ overallRiskScore: true });

export const probabilityDistributionSchema = z.enum([
  'normal',
  'skewed_positive',
  'skewed_negative',
  'bimodal',
]);

export const expectedOutcomeSchema = z.object({
  bestCase: z.number(),
  expectedCase: z.number(),
  worstCase: z.number(),
  probabilityDistribution: probabilityDistributionSchema,
}).refine(
  (data) => data.worstCase <= data.expectedCase && data.expectedCase <= data.bestCase,
  { message: 'Outcome values must be: worstCase <= expectedCase <= bestCase' }
);

export const strategyOptionSchema = z.object({
  id: uuidSchema,
  ceoContextId: uuidSchema,
  name: nonEmptyStringSchema,
  description: nonEmptyStringSchema,
  strategyType: strategyTypeSchema,
  resourceRequirement: resourceRequirementSchema,
  riskProfile: riskProfileSchema,
  expectedOutcome: expectedOutcomeSchema,
  competitiveAdvantages: z.array(nonEmptyStringSchema),
  constraints: z.array(nonEmptyStringSchema),
  isActive: z.boolean(),
  createdAt: dateSchema,
  updatedAt: dateSchema,
});

export const createStrategyOptionSchema = z.object({
  ceoContextId: uuidSchema,
  name: nonEmptyStringSchema.max(200),
  description: nonEmptyStringSchema.max(2000),
  strategyType: strategyTypeSchema,
  resourceRequirement: resourceRequirementSchema,
  riskProfile: riskProfileInputSchema,
  expectedOutcome: expectedOutcomeSchema,
  competitiveAdvantages: z.array(nonEmptyStringSchema),
  constraints: z.array(nonEmptyStringSchema),
});

export const updateStrategyOptionSchema = z.object({
  name: nonEmptyStringSchema.max(200).optional(),
  description: nonEmptyStringSchema.max(2000).optional(),
  strategyType: strategyTypeSchema.optional(),
  resourceRequirement: resourceRequirementSchema.partial().optional(),
  riskProfile: riskProfileInputSchema.partial().optional(),
  expectedOutcome: expectedOutcomeSchema.optional(),
  competitiveAdvantages: z.array(nonEmptyStringSchema).optional(),
  constraints: z.array(nonEmptyStringSchema).optional(),
  isActive: z.boolean().optional(),
});

export type StrategyOptionInput = z.infer<typeof createStrategyOptionSchema>;
export type StrategyOptionUpdateInput = z.infer<typeof updateStrategyOptionSchema>;
export type StrategyOption = z.infer<typeof strategyOptionSchema>;
