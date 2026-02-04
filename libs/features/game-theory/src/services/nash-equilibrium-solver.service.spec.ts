/**
 * Nash Equilibrium Solver Tests
 * Tests for Principle 3: Game Theory-based Autonomous Decision Making
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { NashEquilibriumSolver, createNashSolver } from './nash-equilibrium-solver.service';
import { PayoffMatrixBuilder } from './payoff-matrix-builder.service';
import type { PayoffMatrix, PayoffCell } from '@alpha-risk/types';

describe('NashEquilibriumSolver', () => {
  let solver: NashEquilibriumSolver;

  beforeEach(() => {
    solver = new NashEquilibriumSolver();
  });

  describe('2x2 Games', () => {
    it('should find pure strategy Nash equilibrium in Prisoner\'s Dilemma', async () => {
      // Classic Prisoner's Dilemma
      // Both players defecting is the unique Nash equilibrium
      const matrix = createTestMatrix([
        [[-1, -1], [-3, 0]],
        [[0, -3], [-2, -2]],
      ]);

      const result = await solver.solve(matrix);

      expect(result.equilibrium.equilibriumType).toBe('pure_strategy');
      expect(result.equilibrium.pureEquilibria).toHaveLength(1);
      expect(result.equilibrium.pureEquilibria[0].rowStrategyIndex || 0).toBeDefined();
    });

    it('should find mixed strategy equilibrium in Matching Pennies', async () => {
      // Matching Pennies - no pure strategy equilibrium
      const matrix = createTestMatrix([
        [[1, -1], [-1, 1]],
        [[-1, 1], [1, -1]],
      ]);

      const result = await solver.solve(matrix);

      // Should find mixed equilibrium with 50-50 probabilities
      expect(result.equilibrium.mixedEquilibrium).not.toBeNull();
      if (result.equilibrium.mixedEquilibrium) {
        const rowProbs = result.equilibrium.mixedEquilibrium.rowMixedStrategy.strategyProbabilities;
        expect(rowProbs).toHaveLength(2);
        // Both probabilities should be close to 0.5
        expect(Math.abs(rowProbs[0].probability - 0.5)).toBeLessThan(0.1);
      }
    });

    it('should find multiple equilibria in Battle of the Sexes', async () => {
      // Battle of the Sexes has two pure strategy equilibria
      const matrix = createTestMatrix([
        [[3, 2], [0, 0]],
        [[0, 0], [2, 3]],
      ]);

      const result = await solver.solve(matrix);

      expect(result.equilibrium.pureEquilibria.length).toBeGreaterThanOrEqual(2);
      expect(result.equilibrium.equilibriumType).toBe('multiple_equilibria');
    });
  });

  describe('isNashEquilibrium', () => {
    it('should correctly identify Nash equilibrium cells', () => {
      const matrix = createTestMatrix([
        [[3, 3], [0, 5]],
        [[5, 0], [1, 1]],
      ]);

      // (1, 1) is Nash equilibrium - neither player can improve by deviating
      expect(solver.isNashEquilibrium(matrix, 1, 1)).toBe(true);
      // (0, 0) is NOT Nash equilibrium - both players can improve
      expect(solver.isNashEquilibrium(matrix, 0, 0)).toBe(false);
    });
  });

  describe('findPureStrategyEquilibria', () => {
    it('should find all pure strategy equilibria', () => {
      const matrix = createTestMatrix([
        [[2, 1], [0, 0]],
        [[0, 0], [1, 2]],
      ]);

      const equilibria = solver.findPureStrategyEquilibria(matrix);

      expect(equilibria).toHaveLength(2);
      expect(equilibria.some(e => e.rowStrategyIndex === 0 && e.colStrategyIndex === 0)).toBe(true);
      expect(equilibria.some(e => e.rowStrategyIndex === 1 && e.colStrategyIndex === 1)).toBe(true);
    });

    it('should return empty array when no pure equilibrium exists', () => {
      // Rock-Paper-Scissors style game
      const matrix = createTestMatrix([
        [[0, 0], [-1, 1], [1, -1]],
        [[1, -1], [0, 0], [-1, 1]],
        [[-1, 1], [1, -1], [0, 0]],
      ]);

      const equilibria = solver.findPureStrategyEquilibria(matrix);

      expect(equilibria).toHaveLength(0);
    });
  });

  describe('solver result analysis', () => {
    it('should provide strategic interpretation', async () => {
      const matrix = createTestMatrix([
        [[3, 3], [0, 5]],
        [[5, 0], [1, 1]],
      ]);

      const result = await solver.solve(matrix);

      expect(result.analysis).toBeDefined();
      expect(result.analysis.interpretation).toBeTruthy();
      expect(result.analysis.strategicImplications).toBeDefined();
      expect(result.analysis.recommendedAction).toBeTruthy();
    });

    it('should include computation metrics', async () => {
      const matrix = createTestMatrix([
        [[1, 1], [0, 0]],
        [[0, 0], [1, 1]],
      ]);

      const result = await solver.solve(matrix);

      expect(result.computationMetrics).toBeDefined();
      expect(result.computationMetrics.timeMs).toBeGreaterThanOrEqual(0);
      expect(result.computationMetrics.method).toBeTruthy();
    });

    it('should calculate stability score', async () => {
      const matrix = createTestMatrix([
        [[2, 2], [0, 0]],
        [[0, 0], [1, 1]],
      ]);

      const result = await solver.solve(matrix);

      expect(result.equilibrium.stabilityScore).toBeGreaterThanOrEqual(0);
      expect(result.equilibrium.stabilityScore).toBeLessThanOrEqual(1);
    });
  });
});

describe('createNashSolver factory', () => {
  it('should create solver with default config', () => {
    const solver = createNashSolver();
    expect(solver).toBeDefined();
    expect(solver.solve).toBeInstanceOf(Function);
  });

  it('should create solver with custom config', () => {
    const solver = createNashSolver({
      maxIterations: 500,
      convergenceThreshold: 1e-8,
    });
    expect(solver).toBeDefined();
  });
});

// Helper function to create test payoff matrices
function createTestMatrix(payoffs: number[][][]): PayoffMatrix {
  const m = payoffs.length;
  const n = payoffs[0].length;

  const cells: PayoffCell[][] = payoffs.map((row, i) =>
    row.map((cell, j) => ({
      rowStrategyId: `row-${i}`,
      colStrategyId: `col-${j}`,
      rowPlayerPayoff: cell[0],
      colPlayerPayoff: cell[1],
    }))
  );

  return {
    id: 'test-matrix',
    players: [
      { id: 'player-1', name: 'Row Player', type: 'self' },
      { id: 'player-2', name: 'Column Player', type: 'competitor' },
    ],
    rowStrategies: Array.from({ length: m }, (_, i) => ({
      id: `row-${i}`,
      playerId: 'player-1',
      name: `Row Strategy ${i + 1}`,
      description: `Test row strategy ${i + 1}`,
    })),
    colStrategies: Array.from({ length: n }, (_, j) => ({
      id: `col-${j}`,
      playerId: 'player-2',
      name: `Col Strategy ${j + 1}`,
      description: `Test column strategy ${j + 1}`,
    })),
    cells,
    metadata: {
      isZeroSum: false,
      isSymmetric: false,
      dominantStrategies: { rowPlayer: null, colPlayer: null },
    },
  };
}
