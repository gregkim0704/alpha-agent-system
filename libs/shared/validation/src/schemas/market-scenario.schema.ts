import { z } from 'zod';
import {
  uuidSchema,
  percentageSchema,
  probabilitySchema,
  nonEmptyStringSchema,
  metadataSchema,
  dateSchema,
} from './common.schema';

/**
 * Market Scenario Validation Schemas
 * Validates macroeconomic and competitive landscape data
 */

export const macroeconomicIndicatorsSchema = z.object({
  gdpGrowthRate: z.number(),
  inflationRate: z.number(),
  interestRate: z.number(),
  unemploymentRate: percentageSchema,
  consumerConfidenceIndex: z.number(),
});

export const competitorProfileSchema = z.object({
  id: uuidSchema,
  name: nonEmptyStringSchema,
  marketShare: percentageSchema,
  strengthScore: percentageSchema,
  predictedStrategy: nonEmptyStringSchema,
  financialHealth: z.enum(['weak', 'stable', 'strong']),
});

export const createCompetitorProfileSchema = competitorProfileSchema.omit({ id: true });

export const marketConditionsSchema = z.object({
  totalMarketSize: z.number().positive(),
  growthRate: z.number(),
  entryBarriers: z.enum(['low', 'medium', 'high']),
  regulatoryEnvironment: z.enum(['favorable', 'neutral', 'restrictive']),
  technologyDisruptionRisk: probabilitySchema,
});

export const marketScenarioSchema = z.object({
  id: uuidSchema,
  name: nonEmptyStringSchema,
  description: nonEmptyStringSchema,
  macroeconomicIndicators: macroeconomicIndicatorsSchema,
  competitors: z.array(competitorProfileSchema),
  marketConditions: marketConditionsSchema,
  probabilityWeight: probabilitySchema,
  timeframe: nonEmptyStringSchema,
  createdAt: dateSchema,
  updatedAt: dateSchema,
  metadata: metadataSchema,
});

export const createMarketScenarioSchema = z.object({
  name: nonEmptyStringSchema.max(200),
  description: nonEmptyStringSchema.max(2000),
  macroeconomicIndicators: macroeconomicIndicatorsSchema,
  competitors: z.array(createCompetitorProfileSchema),
  marketConditions: marketConditionsSchema,
  probabilityWeight: probabilitySchema,
  timeframe: nonEmptyStringSchema,
  metadata: metadataSchema,
});

export const updateMarketScenarioSchema = z.object({
  name: nonEmptyStringSchema.max(200).optional(),
  description: nonEmptyStringSchema.max(2000).optional(),
  macroeconomicIndicators: macroeconomicIndicatorsSchema.partial().optional(),
  competitors: z.array(competitorProfileSchema).optional(),
  marketConditions: marketConditionsSchema.partial().optional(),
  probabilityWeight: probabilitySchema.optional(),
  timeframe: nonEmptyStringSchema.optional(),
  metadata: metadataSchema,
});

export type MarketScenarioInput = z.infer<typeof createMarketScenarioSchema>;
export type MarketScenarioUpdateInput = z.infer<typeof updateMarketScenarioSchema>;
export type MarketScenario = z.infer<typeof marketScenarioSchema>;
