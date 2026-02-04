/**
 * Simulation Schema Validation Tests
 */

import { describe, it, expect } from 'vitest';
import {
  simulationRequestSchema,
  payoffMatrixSchema,
  nashEquilibriumSchema,
} from './simulation.schema';

describe('simulationRequestSchema', () => {
  it('should validate valid simulation request', () => {
    const validRequest = {
      ceoContextId: '123e4567-e89b-12d3-a456-426614174000',
      marketScenarioId: '123e4567-e89b-12d3-a456-426614174001',
      strategyOptionIds: [
        '123e4567-e89b-12d3-a456-426614174002',
        '123e4567-e89b-12d3-a456-426614174003',
      ],
      includesSensitivityAnalysis: true,
    };

    const result = simulationRequestSchema.safeParse(validRequest);
    expect(result.success).toBe(true);
  });

  it('should reject request with less than 2 strategies', () => {
    const invalidRequest = {
      ceoContextId: '123e4567-e89b-12d3-a456-426614174000',
      marketScenarioId: '123e4567-e89b-12d3-a456-426614174001',
      strategyOptionIds: ['123e4567-e89b-12d3-a456-426614174002'],
    };

    const result = simulationRequestSchema.safeParse(invalidRequest);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('2 strategies');
    }
  });

  it('should reject invalid UUIDs', () => {
    const invalidRequest = {
      ceoContextId: 'not-a-uuid',
      marketScenarioId: '123e4567-e89b-12d3-a456-426614174001',
      strategyOptionIds: ['id1', 'id2'],
    };

    const result = simulationRequestSchema.safeParse(invalidRequest);
    expect(result.success).toBe(false);
  });

  it('should default includesSensitivityAnalysis to true', () => {
    const request = {
      ceoContextId: '123e4567-e89b-12d3-a456-426614174000',
      marketScenarioId: '123e4567-e89b-12d3-a456-426614174001',
      strategyOptionIds: [
        '123e4567-e89b-12d3-a456-426614174002',
        '123e4567-e89b-12d3-a456-426614174003',
      ],
    };

    const result = simulationRequestSchema.parse(request);
    expect(result.includesSensitivityAnalysis).toBe(true);
  });
});

describe('payoffMatrixSchema', () => {
  it('should validate a complete payoff matrix', () => {
    const validMatrix = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      players: [
        { id: '123e4567-e89b-12d3-a456-426614174001', name: 'Player 1', type: 'self' },
        { id: '123e4567-e89b-12d3-a456-426614174002', name: 'Player 2', type: 'competitor' },
      ],
      rowStrategies: [
        { id: '123e4567-e89b-12d3-a456-426614174003', playerId: '123e4567-e89b-12d3-a456-426614174001', name: 'Strategy A', description: 'Desc A' },
      ],
      colStrategies: [
        { id: '123e4567-e89b-12d3-a456-426614174004', playerId: '123e4567-e89b-12d3-a456-426614174002', name: 'Strategy B', description: 'Desc B' },
      ],
      cells: [[{
        rowStrategyId: '123e4567-e89b-12d3-a456-426614174003',
        colStrategyId: '123e4567-e89b-12d3-a456-426614174004',
        rowPlayerPayoff: 10,
        colPlayerPayoff: 5,
      }]],
      metadata: {
        isZeroSum: false,
        isSymmetric: false,
        dominantStrategies: { rowPlayer: null, colPlayer: null },
      },
    };

    const result = payoffMatrixSchema.safeParse(validMatrix);
    expect(result.success).toBe(true);
  });
});

describe('nashEquilibriumSchema', () => {
  it('should validate pure strategy equilibrium', () => {
    const validEquilibrium = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      payoffMatrixId: '123e4567-e89b-12d3-a456-426614174001',
      equilibriumType: 'pure_strategy',
      pureEquilibria: [{
        type: 'pure_strategy',
        rowStrategyId: '123e4567-e89b-12d3-a456-426614174002',
        colStrategyId: '123e4567-e89b-12d3-a456-426614174003',
        rowPayoff: 10,
        colPayoff: 8,
      }],
      mixedEquilibrium: null,
      paretoOptimal: true,
      stabilityScore: 0.9,
      computationDetails: {
        method: 'support_enumeration',
        iterations: 1,
        convergenceError: 0,
      },
    };

    const result = nashEquilibriumSchema.safeParse(validEquilibrium);
    expect(result.success).toBe(true);
  });

  it('should validate stability score range', () => {
    const invalidEquilibrium = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      payoffMatrixId: '123e4567-e89b-12d3-a456-426614174001',
      equilibriumType: 'pure_strategy',
      pureEquilibria: [],
      mixedEquilibrium: null,
      paretoOptimal: true,
      stabilityScore: 1.5, // Invalid - should be 0-1
      computationDetails: {
        method: 'support_enumeration',
        iterations: 1,
        convergenceError: 0,
      },
    };

    const result = nashEquilibriumSchema.safeParse(invalidEquilibrium);
    expect(result.success).toBe(false);
  });
});
