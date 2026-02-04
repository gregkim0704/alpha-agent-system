import { z } from 'zod';
import {
  uuidSchema,
  probabilitySchema,
  positiveNumberSchema,
  nonEmptyStringSchema,
  dateSchema,
} from './common.schema';

/**
 * Simulation & Game Theory Validation Schemas
 * Validates payoff matrix and Nash equilibrium structures
 */

export const playerSchema = z.object({
  id: uuidSchema,
  name: nonEmptyStringSchema,
  type: z.enum(['self', 'competitor', 'market']),
});

export const strategySchema = z.object({
  id: uuidSchema,
  playerId: uuidSchema,
  name: nonEmptyStringSchema,
  description: nonEmptyStringSchema,
});

export const payoffCellSchema = z.object({
  rowStrategyId: uuidSchema,
  colStrategyId: uuidSchema,
  rowPlayerPayoff: z.number(),
  colPlayerPayoff: z.number(),
});

export const payoffMatrixMetadataSchema = z.object({
  isZeroSum: z.boolean(),
  isSymmetric: z.boolean(),
  dominantStrategies: z.object({
    rowPlayer: uuidSchema.nullable(),
    colPlayer: uuidSchema.nullable(),
  }),
});

export const payoffMatrixSchema = z.object({
  id: uuidSchema,
  players: z.tuple([playerSchema, playerSchema]),
  rowStrategies: z.array(strategySchema),
  colStrategies: z.array(strategySchema),
  cells: z.array(z.array(payoffCellSchema)),
  metadata: payoffMatrixMetadataSchema,
});

export const mixedStrategySchema = z.object({
  playerId: uuidSchema,
  strategyProbabilities: z.array(
    z.object({
      strategyId: uuidSchema,
      probability: probabilitySchema,
    })
  ),
});

export const pureStrategyEquilibriumSchema = z.object({
  type: z.literal('pure_strategy'),
  rowStrategyId: uuidSchema,
  colStrategyId: uuidSchema,
  rowPayoff: z.number(),
  colPayoff: z.number(),
});

export const mixedStrategyEquilibriumSchema = z.object({
  type: z.literal('mixed_strategy'),
  rowMixedStrategy: mixedStrategySchema,
  colMixedStrategy: mixedStrategySchema,
  expectedRowPayoff: z.number(),
  expectedColPayoff: z.number(),
});

export const equilibriumTypeSchema = z.enum([
  'pure_strategy',
  'mixed_strategy',
  'multiple_equilibria',
  'no_equilibrium',
]);

export const computationMethodSchema = z.enum([
  'support_enumeration',
  'lemke_howson',
  'iterative_elimination',
]);

export const nashEquilibriumSchema = z.object({
  id: uuidSchema,
  payoffMatrixId: uuidSchema,
  equilibriumType: equilibriumTypeSchema,
  pureEquilibria: z.array(pureStrategyEquilibriumSchema),
  mixedEquilibrium: mixedStrategyEquilibriumSchema.nullable(),
  paretoOptimal: z.boolean(),
  stabilityScore: probabilitySchema,
  computationDetails: z.object({
    method: computationMethodSchema,
    iterations: z.number().int().nonnegative(),
    convergenceError: z.number().nonnegative(),
  }),
});

// Simulation Request/Response Schemas
export const simulationRequestSchema = z.object({
  ceoContextId: uuidSchema,
  marketScenarioId: uuidSchema,
  strategyOptionIds: z.array(uuidSchema).min(2, 'At least 2 strategies required for simulation'),
  includesSensitivityAnalysis: z.boolean().default(true),
});

export const strategyRecommendationSchema = z.object({
  strategyOptionId: uuidSchema,
  strategyName: nonEmptyStringSchema,
  recommendationScore: z.number().min(0).max(100),
  rationale: nonEmptyStringSchema,
  expectedPayoff: z.number(),
  riskAdjustedReturn: z.number(),
});

export const sensitivityAnalysisSchema = z.object({
  parameter: nonEmptyStringSchema,
  baseValue: z.number(),
  variationRange: z.tuple([z.number(), z.number()]),
  impactOnOutcome: z.number(),
});

export const simulationMetadataSchema = z.object({
  algorithmVersion: nonEmptyStringSchema,
  computationTimeMs: positiveNumberSchema,
  convergenceIterations: z.number().int().nonnegative(),
  confidenceLevel: probabilitySchema,
});

export const simulationResultSchema = z.object({
  id: uuidSchema,
  ceoContextId: uuidSchema,
  marketScenarioId: uuidSchema,
  strategyOptionIds: z.array(uuidSchema),
  payoffMatrix: payoffMatrixSchema,
  nashEquilibrium: nashEquilibriumSchema,
  recommendations: z.array(strategyRecommendationSchema),
  sensitivityAnalysis: z.array(sensitivityAnalysisSchema),
  simulationMetadata: simulationMetadataSchema,
  summary: nonEmptyStringSchema,
  createdAt: dateSchema,
});

export type SimulationRequest = z.infer<typeof simulationRequestSchema>;
export type SimulationResult = z.infer<typeof simulationResultSchema>;
export type PayoffMatrix = z.infer<typeof payoffMatrixSchema>;
export type NashEquilibrium = z.infer<typeof nashEquilibriumSchema>;
