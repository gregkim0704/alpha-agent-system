/**
 * Nash Equilibrium Solver Service
 * Core implementation of game theory-based autonomous decision making
 *
 * SOLID Principles Applied:
 * - SRP: Single responsibility for solving Nash equilibrium
 * - OCP: Open for extension via solver strategies
 * - LSP: Implements INashEquilibriumSolver interface
 * - ISP: Interface segregated for different solver capabilities
 * - DIP: Depends on abstractions (interfaces)
 */

import { v4 as uuid } from 'uuid';
import type { PayoffMatrix, NashEquilibrium, MixedStrategy } from '@alpha-risk/types';
import type {
  INashEquilibriumSolver,
  PureStrategyEquilibrium,
  MixedStrategyEquilibrium,
} from '../interfaces/solver.interface';
import type {
  NashSolverResult,
  SolverConfig,
  ComputationMetrics,
} from '../interfaces/game-theory.interface';
import { DEFAULT_SOLVER_CONFIG } from '../interfaces/game-theory.interface';
import {
  Matrix,
  Vector,
  computeExpectedPayoff,
  normalizeProbabilities,
  isValidProbabilityDistribution,
  eliminateDominatedStrategies,
} from '../utils/matrix-operations';

/**
 * Main Nash Equilibrium Solver
 * Implements support enumeration and iterative methods
 */
export class NashEquilibriumSolver implements INashEquilibriumSolver {
  private readonly config: SolverConfig;

  constructor(config: Partial<SolverConfig> = {}) {
    this.config = { ...DEFAULT_SOLVER_CONFIG, ...config };
  }

  /**
   * Main solver method - finds Nash equilibrium for a payoff matrix
   */
  async solve(
    matrix: PayoffMatrix,
    configOverride?: Partial<SolverConfig>
  ): Promise<NashSolverResult> {
    const startTime = performance.now();
    const config = { ...this.config, ...configOverride };

    // Extract numeric payoff matrices
    const { rowPayoffs, colPayoffs } = this.extractPayoffMatrices(matrix);

    // Step 1: Find pure strategy equilibria
    const pureEquilibria = this.findPureStrategyEquilibria(matrix);

    // Step 2: Compute mixed strategy equilibrium if needed
    let mixedEquilibrium: MixedStrategyEquilibrium | null = null;
    let iterations = 0;
    let convergenceError = 0;

    if (pureEquilibria.length === 0 || config.preferredMethod === 'support_enumeration') {
      const mixedResult = await this.computeMixedStrategyEquilibrium(matrix);
      if (mixedResult) {
        mixedEquilibrium = mixedResult;
        iterations = this.lastIterationCount;
        convergenceError = this.lastConvergenceError;
      }
    }

    // Determine equilibrium type
    const equilibriumType = this.determineEquilibriumType(pureEquilibria, mixedEquilibrium);

    // Build Nash Equilibrium result
    const equilibrium: NashEquilibrium = {
      id: uuid(),
      payoffMatrixId: matrix.id,
      equilibriumType,
      pureEquilibria: pureEquilibria.map(pe => ({
        type: 'pure_strategy' as const,
        rowStrategyId: matrix.rowStrategies[pe.rowStrategyIndex].id,
        colStrategyId: matrix.colStrategies[pe.colStrategyIndex].id,
        rowPayoff: pe.rowPayoff,
        colPayoff: pe.colPayoff,
      })),
      mixedEquilibrium: mixedEquilibrium ? {
        type: 'mixed_strategy' as const,
        rowMixedStrategy: this.buildMixedStrategy(
          matrix.players[0].id,
          matrix.rowStrategies,
          mixedEquilibrium.rowProbabilities
        ),
        colMixedStrategy: this.buildMixedStrategy(
          matrix.players[1].id,
          matrix.colStrategies,
          mixedEquilibrium.colProbabilities
        ),
        expectedRowPayoff: mixedEquilibrium.expectedRowPayoff,
        expectedColPayoff: mixedEquilibrium.expectedColPayoff,
      } : null,
      paretoOptimal: this.checkParetoOptimality(rowPayoffs, colPayoffs, pureEquilibria),
      stabilityScore: this.calculateStabilityScore(pureEquilibria, mixedEquilibrium),
      computationDetails: {
        method: config.preferredMethod,
        iterations,
        convergenceError,
      },
    };

    const endTime = performance.now();

    const computationMetrics: ComputationMetrics = {
      method: config.preferredMethod,
      iterations,
      convergenceError,
      timeMs: endTime - startTime,
      isOptimal: convergenceError < config.convergenceThreshold,
    };

    return {
      equilibrium,
      analysis: {
        equilibrium,
        interpretation: this.generateInterpretation(equilibrium, matrix),
        strategicImplications: this.analyzeStrategicImplications(equilibrium, matrix),
        recommendedAction: this.determineRecommendedAction(equilibrium, matrix),
        confidenceScore: this.calculateConfidenceScore(computationMetrics),
      },
      computationMetrics,
    };
  }

  // Track iteration metrics
  private lastIterationCount = 0;
  private lastConvergenceError = 0;

  /**
   * Finds all pure strategy Nash equilibria
   * A cell (i,j) is a pure strategy NE if:
   * - Row player's payoff at (i,j) >= payoff at (k,j) for all k
   * - Col player's payoff at (i,j) >= payoff at (i,l) for all l
   */
  findPureStrategyEquilibria(matrix: PayoffMatrix): PureStrategyEquilibrium[] {
    const { rowPayoffs, colPayoffs } = this.extractPayoffMatrices(matrix);
    const equilibria: PureStrategyEquilibrium[] = [];

    const m = rowPayoffs.length;
    const n = rowPayoffs[0].length;

    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        if (this.isNashEquilibrium(matrix, i, j)) {
          equilibria.push({
            rowStrategyIndex: i,
            colStrategyIndex: j,
            rowPayoff: rowPayoffs[i][j],
            colPayoff: colPayoffs[i][j],
          });
        }
      }
    }

    return equilibria;
  }

  /**
   * Checks if a strategy profile is a Nash equilibrium
   */
  isNashEquilibrium(
    matrix: PayoffMatrix,
    rowStrategy: number,
    colStrategy: number
  ): boolean {
    const { rowPayoffs, colPayoffs } = this.extractPayoffMatrices(matrix);

    // Check if row player can improve by deviating
    const rowPayoff = rowPayoffs[rowStrategy][colStrategy];
    for (let i = 0; i < rowPayoffs.length; i++) {
      if (rowPayoffs[i][colStrategy] > rowPayoff) {
        return false;
      }
    }

    // Check if column player can improve by deviating
    const colPayoff = colPayoffs[rowStrategy][colStrategy];
    for (let j = 0; j < colPayoffs[0].length; j++) {
      if (colPayoffs[rowStrategy][j] > colPayoff) {
        return false;
      }
    }

    return true;
  }

  /**
   * Computes mixed strategy Nash equilibrium using support enumeration
   */
  async computeMixedStrategyEquilibrium(
    matrix: PayoffMatrix
  ): Promise<MixedStrategyEquilibrium | null> {
    const { rowPayoffs, colPayoffs } = this.extractPayoffMatrices(matrix);

    // For 2x2 games, use analytical solution
    if (rowPayoffs.length === 2 && rowPayoffs[0].length === 2) {
      return this.solve2x2MixedEquilibrium(rowPayoffs, colPayoffs);
    }

    // For larger games, use iterative best response
    return this.solveIterativeBestResponse(rowPayoffs, colPayoffs);
  }

  /**
   * Analytical solution for 2x2 games
   */
  private solve2x2MixedEquilibrium(
    rowPayoffs: Matrix,
    colPayoffs: Matrix
  ): MixedStrategyEquilibrium | null {
    // Row player's mixed strategy makes column player indifferent
    // p * colPayoffs[0][0] + (1-p) * colPayoffs[1][0] = p * colPayoffs[0][1] + (1-p) * colPayoffs[1][1]

    const a = colPayoffs[0][0] - colPayoffs[1][0] - colPayoffs[0][1] + colPayoffs[1][1];
    const b = colPayoffs[1][1] - colPayoffs[1][0];

    const c = rowPayoffs[0][0] - rowPayoffs[0][1] - rowPayoffs[1][0] + rowPayoffs[1][1];
    const d = rowPayoffs[1][1] - rowPayoffs[0][1];

    // Check for division by zero (pure strategy equilibrium exists)
    if (Math.abs(a) < 1e-10 || Math.abs(c) < 1e-10) {
      return null;
    }

    const p = b / a; // Row player's probability of playing strategy 0
    const q = d / c; // Column player's probability of playing strategy 0

    // Check if probabilities are valid
    if (p < 0 || p > 1 || q < 0 || q > 1) {
      return null;
    }

    const rowProbabilities = [p, 1 - p];
    const colProbabilities = [q, 1 - q];

    const expectedRowPayoff = computeExpectedPayoff(rowPayoffs, rowProbabilities, colProbabilities);
    const expectedColPayoff = computeExpectedPayoff(colPayoffs, rowProbabilities, colProbabilities);

    this.lastIterationCount = 1;
    this.lastConvergenceError = 0;

    return {
      rowProbabilities,
      colProbabilities,
      expectedRowPayoff,
      expectedColPayoff,
    };
  }

  /**
   * Iterative best response for larger games
   */
  private async solveIterativeBestResponse(
    rowPayoffs: Matrix,
    colPayoffs: Matrix
  ): Promise<MixedStrategyEquilibrium | null> {
    const m = rowPayoffs.length;
    const n = rowPayoffs[0].length;

    // Initialize with uniform distribution
    let rowProbs = Array(m).fill(1 / m);
    let colProbs = Array(n).fill(1 / n);

    let iteration = 0;
    let error = Infinity;

    while (iteration < this.config.maxIterations && error > this.config.convergenceThreshold) {
      // Best response for column player given row player's strategy
      const colPayoffsGivenRow = this.computeExpectedPayoffsForColumn(colPayoffs, rowProbs);
      const newColProbs = this.softmaxBestResponse(colPayoffsGivenRow);

      // Best response for row player given column player's strategy
      const rowPayoffsGivenCol = this.computeExpectedPayoffsForRow(rowPayoffs, colProbs);
      const newRowProbs = this.softmaxBestResponse(rowPayoffsGivenCol);

      // Compute convergence error
      error = Math.max(
        this.vectorDistance(rowProbs, newRowProbs),
        this.vectorDistance(colProbs, newColProbs)
      );

      // Smooth update (avoid oscillation)
      const alpha = 0.5;
      rowProbs = rowProbs.map((p, i) => alpha * newRowProbs[i] + (1 - alpha) * p);
      colProbs = colProbs.map((p, i) => alpha * newColProbs[i] + (1 - alpha) * p);

      // Normalize
      rowProbs = normalizeProbabilities(rowProbs);
      colProbs = normalizeProbabilities(colProbs);

      iteration++;
    }

    this.lastIterationCount = iteration;
    this.lastConvergenceError = error;

    if (!isValidProbabilityDistribution(rowProbs) || !isValidProbabilityDistribution(colProbs)) {
      return null;
    }

    return {
      rowProbabilities: rowProbs,
      colProbabilities: colProbs,
      expectedRowPayoff: computeExpectedPayoff(rowPayoffs, rowProbs, colProbs),
      expectedColPayoff: computeExpectedPayoff(colPayoffs, rowProbs, colProbs),
    };
  }

  /**
   * Computes expected payoffs for column player given row probabilities
   */
  private computeExpectedPayoffsForColumn(colPayoffs: Matrix, rowProbs: Vector): Vector {
    const n = colPayoffs[0].length;
    const expected: Vector = Array(n).fill(0);

    for (let j = 0; j < n; j++) {
      for (let i = 0; i < rowProbs.length; i++) {
        expected[j] += rowProbs[i] * colPayoffs[i][j];
      }
    }

    return expected;
  }

  /**
   * Computes expected payoffs for row player given column probabilities
   */
  private computeExpectedPayoffsForRow(rowPayoffs: Matrix, colProbs: Vector): Vector {
    const m = rowPayoffs.length;
    const expected: Vector = Array(m).fill(0);

    for (let i = 0; i < m; i++) {
      for (let j = 0; j < colProbs.length; j++) {
        expected[i] += colProbs[j] * rowPayoffs[i][j];
      }
    }

    return expected;
  }

  /**
   * Softmax best response (smoothed best response)
   */
  private softmaxBestResponse(payoffs: Vector, temperature: number = 1.0): Vector {
    const maxPayoff = Math.max(...payoffs);
    const expPayoffs = payoffs.map(p => Math.exp((p - maxPayoff) / temperature));
    return normalizeProbabilities(expPayoffs);
  }

  /**
   * L2 distance between vectors
   */
  private vectorDistance(a: Vector, b: Vector): number {
    let sum = 0;
    for (let i = 0; i < a.length; i++) {
      sum += (a[i] - b[i]) ** 2;
    }
    return Math.sqrt(sum);
  }

  /**
   * Extracts numeric payoff matrices from PayoffMatrix type
   */
  private extractPayoffMatrices(matrix: PayoffMatrix): {
    rowPayoffs: Matrix;
    colPayoffs: Matrix;
  } {
    const m = matrix.rowStrategies.length;
    const n = matrix.colStrategies.length;

    const rowPayoffs: Matrix = Array.from({ length: m }, () => Array(n).fill(0));
    const colPayoffs: Matrix = Array.from({ length: m }, () => Array(n).fill(0));

    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        rowPayoffs[i][j] = matrix.cells[i][j].rowPlayerPayoff;
        colPayoffs[i][j] = matrix.cells[i][j].colPlayerPayoff;
      }
    }

    return { rowPayoffs, colPayoffs };
  }

  /**
   * Builds MixedStrategy type from probabilities
   */
  private buildMixedStrategy(
    playerId: string,
    strategies: { id: string }[],
    probabilities: number[]
  ): MixedStrategy {
    return {
      playerId,
      strategyProbabilities: strategies.map((s, i) => ({
        strategyId: s.id,
        probability: probabilities[i],
      })),
    };
  }

  /**
   * Determines the equilibrium type based on findings
   */
  private determineEquilibriumType(
    pureEquilibria: PureStrategyEquilibrium[],
    mixedEquilibrium: MixedStrategyEquilibrium | null
  ): 'pure_strategy' | 'mixed_strategy' | 'multiple_equilibria' | 'no_equilibrium' {
    if (pureEquilibria.length === 0 && !mixedEquilibrium) {
      return 'no_equilibrium';
    }
    if (pureEquilibria.length > 1) {
      return 'multiple_equilibria';
    }
    if (pureEquilibria.length === 1) {
      return 'pure_strategy';
    }
    return 'mixed_strategy';
  }

  /**
   * Checks Pareto optimality of equilibria
   */
  private checkParetoOptimality(
    rowPayoffs: Matrix,
    colPayoffs: Matrix,
    equilibria: PureStrategyEquilibrium[]
  ): boolean {
    if (equilibria.length === 0) return false;

    // Check if any equilibrium is Pareto optimal
    for (const eq of equilibria) {
      const eqRowPayoff = eq.rowPayoff;
      const eqColPayoff = eq.colPayoff;

      let isParetoOptimal = true;

      // Check if any other cell dominates
      for (let i = 0; i < rowPayoffs.length; i++) {
        for (let j = 0; j < rowPayoffs[0].length; j++) {
          const rowP = rowPayoffs[i][j];
          const colP = colPayoffs[i][j];

          // Check if (i,j) Pareto dominates equilibrium
          if (rowP >= eqRowPayoff && colP >= eqColPayoff &&
              (rowP > eqRowPayoff || colP > eqColPayoff)) {
            isParetoOptimal = false;
            break;
          }
        }
        if (!isParetoOptimal) break;
      }

      if (isParetoOptimal) return true;
    }

    return false;
  }

  /**
   * Calculates stability score for the equilibrium
   */
  private calculateStabilityScore(
    pureEquilibria: PureStrategyEquilibrium[],
    mixedEquilibrium: MixedStrategyEquilibrium | null
  ): number {
    if (pureEquilibria.length === 1) {
      return 1.0; // Pure strategy equilibrium is highly stable
    }
    if (pureEquilibria.length > 1) {
      return 0.7; // Multiple equilibria - less stable
    }
    if (mixedEquilibrium) {
      // Stability based on how spread the probabilities are
      const entropy = this.calculateEntropy(mixedEquilibrium.rowProbabilities);
      const maxEntropy = Math.log(mixedEquilibrium.rowProbabilities.length);
      return 0.5 * (1 - entropy / maxEntropy); // Higher entropy = less stable
    }
    return 0;
  }

  /**
   * Calculates Shannon entropy
   */
  private calculateEntropy(probabilities: number[]): number {
    return -probabilities.reduce((sum, p) => {
      if (p > 0) {
        return sum + p * Math.log(p);
      }
      return sum;
    }, 0);
  }

  /**
   * Generates human-readable interpretation
   */
  private generateInterpretation(equilibrium: NashEquilibrium, matrix: PayoffMatrix): string {
    switch (equilibrium.equilibriumType) {
      case 'pure_strategy':
        const pe = equilibrium.pureEquilibria[0];
        const rowStrategy = matrix.rowStrategies.find(s => s.id === pe.rowStrategyId);
        const colStrategy = matrix.colStrategies.find(s => s.id === pe.colStrategyId);
        return `A stable pure strategy equilibrium exists: "${rowStrategy?.name}" vs "${colStrategy?.name}". ` +
               `Expected payoffs are ${pe.rowPayoff.toFixed(2)} and ${pe.colPayoff.toFixed(2)} respectively.`;

      case 'mixed_strategy':
        return `No pure strategy equilibrium exists. Players should randomize their strategies ` +
               `according to the computed probability distribution for optimal expected outcomes.`;

      case 'multiple_equilibria':
        return `Multiple Nash equilibria exist (${equilibrium.pureEquilibria.length} found). ` +
               `Coordination on a specific equilibrium may require additional communication or conventions.`;

      case 'no_equilibrium':
        return `No Nash equilibrium was found. This may indicate a highly competitive or unstable market situation.`;
    }
  }

  /**
   * Analyzes strategic implications
   */
  private analyzeStrategicImplications(
    equilibrium: NashEquilibrium,
    matrix: PayoffMatrix
  ): { forSelf: string[]; forCompetitor: string[] } {
    const forSelf: string[] = [];
    const forCompetitor: string[] = [];

    if (equilibrium.pureEquilibria.length > 0) {
      const pe = equilibrium.pureEquilibria[0];
      forSelf.push(`Commit to strategy with ID ${pe.rowStrategyId} for optimal outcome`);
      forSelf.push(`Expected return: ${pe.rowPayoff.toFixed(2)}`);
      forCompetitor.push(`Competitor likely to choose strategy ${pe.colStrategyId}`);
    }

    if (equilibrium.mixedEquilibrium) {
      const me = equilibrium.mixedEquilibrium;
      forSelf.push('Randomize strategy selection based on computed probabilities');
      forSelf.push(`Expected return under mixed strategy: ${me.expectedRowPayoff.toFixed(2)}`);
      forCompetitor.push('Competitor may also adopt mixed strategy');
    }

    if (!equilibrium.paretoOptimal) {
      forSelf.push('Consider negotiation - mutual improvement may be possible');
      forCompetitor.push('Cooperative strategies could benefit both parties');
    }

    return { forSelf, forCompetitor };
  }

  /**
   * Determines recommended action
   */
  private determineRecommendedAction(equilibrium: NashEquilibrium, matrix: PayoffMatrix): string {
    if (equilibrium.pureEquilibria.length === 1) {
      const pe = equilibrium.pureEquilibria[0];
      const strategy = matrix.rowStrategies.find(s => s.id === pe.rowStrategyId);
      return `Execute strategy "${strategy?.name}" with confidence. This is the Nash equilibrium choice.`;
    }

    if (equilibrium.pureEquilibria.length > 1) {
      return 'Coordinate with stakeholders to select among multiple equilibria. Consider risk-return tradeoffs.';
    }

    if (equilibrium.mixedEquilibrium) {
      return 'Implement probabilistic strategy selection. Monitor competitor behavior and adjust.';
    }

    return 'Market conditions are volatile. Consider waiting for more information or hedging strategies.';
  }

  /**
   * Calculates confidence score
   */
  private calculateConfidenceScore(metrics: ComputationMetrics): number {
    let score = 1.0;

    // Penalize for high convergence error
    if (metrics.convergenceError > 1e-6) {
      score -= 0.2;
    }
    if (metrics.convergenceError > 1e-3) {
      score -= 0.3;
    }

    // Penalize for hitting iteration limit
    if (metrics.iterations >= this.config.maxIterations) {
      score -= 0.2;
    }

    return Math.max(0, score);
  }
}

// Factory function for creating solver instances
export function createNashSolver(config?: Partial<SolverConfig>): INashEquilibriumSolver {
  return new NashEquilibriumSolver(config);
}
