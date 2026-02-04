/**
 * Solver Interfaces
 * Follows Dependency Inversion Principle (DIP)
 * High-level modules depend on abstractions, not concrete implementations
 */

import type { PayoffMatrix, NashEquilibrium, MixedStrategy } from '@alpha-risk/types';
import type { NashSolverResult, SolverConfig, ComputationMetrics } from './game-theory.interface';

/**
 * Abstract interface for Nash Equilibrium solvers
 * Allows multiple solver implementations (Strategy Pattern)
 */
export interface INashEquilibriumSolver {
  /**
   * Solves for Nash Equilibrium given a payoff matrix
   */
  solve(matrix: PayoffMatrix, config?: Partial<SolverConfig>): Promise<NashSolverResult>;

  /**
   * Finds all pure strategy Nash equilibria
   */
  findPureStrategyEquilibria(matrix: PayoffMatrix): PureStrategyEquilibrium[];

  /**
   * Computes mixed strategy Nash equilibrium
   */
  computeMixedStrategyEquilibrium(matrix: PayoffMatrix): Promise<MixedStrategyEquilibrium | null>;

  /**
   * Validates if a strategy profile is a Nash equilibrium
   */
  isNashEquilibrium(
    matrix: PayoffMatrix,
    rowStrategy: number,
    colStrategy: number
  ): boolean;
}

export interface PureStrategyEquilibrium {
  rowStrategyIndex: number;
  colStrategyIndex: number;
  rowPayoff: number;
  colPayoff: number;
}

export interface MixedStrategyEquilibrium {
  rowProbabilities: number[];
  colProbabilities: number[];
  expectedRowPayoff: number;
  expectedColPayoff: number;
}

/**
 * Interface for payoff matrix construction
 */
export interface IPayoffMatrixBuilder {
  /**
   * Builds a payoff matrix from strategy profiles
   */
  build(input: PayoffMatrixBuildInput): PayoffMatrix;

  /**
   * Calculates payoff for a specific strategy combination
   */
  calculatePayoff(
    selfStrategy: StrategyPayoffProfile,
    competitorStrategy: StrategyPayoffProfile,
    marketFactors: MarketConditionFactors
  ): [number, number];

  /**
   * Analyzes the matrix properties
   */
  analyzeMatrixProperties(matrix: PayoffMatrix): MatrixProperties;
}

export interface PayoffMatrixBuildInput {
  selfStrategies: StrategyPayoffProfile[];
  competitorStrategies: StrategyPayoffProfile[];
  marketConditions: MarketConditionFactors;
}

export interface StrategyPayoffProfile {
  id: string;
  name: string;
  description: string;
  basePayoff: number;
  riskFactor: number;
  marketSensitivity: number;
}

export interface MarketConditionFactors {
  growthMultiplier: number;
  competitionIntensity: number;
  regulatoryImpact: number;
  disruptionRisk: number;
}

export interface MatrixProperties {
  isZeroSum: boolean;
  isSymmetric: boolean;
  hasDominantStrategy: boolean;
  dominantStrategies: {
    rowPlayer: number | null;
    colPlayer: number | null;
  };
  paretoOptimalCells: [number, number][];
}

/**
 * Interface for strategy analysis
 */
export interface IStrategyAnalyzer {
  /**
   * Generates strategic recommendations based on equilibrium
   */
  generateRecommendations(
    equilibrium: NashEquilibrium,
    matrix: PayoffMatrix,
    context: AnalysisContext
  ): StrategyRecommendation[];

  /**
   * Performs sensitivity analysis
   */
  performSensitivityAnalysis(
    matrix: PayoffMatrix,
    equilibrium: NashEquilibrium,
    parameters: string[]
  ): SensitivityResult[];
}

export interface AnalysisContext {
  riskTolerance: 'conservative' | 'moderate' | 'aggressive';
  decisionHorizon: 'short' | 'medium' | 'long';
  priorityFactors: string[];
}

export interface StrategyRecommendation {
  strategyId: string;
  strategyName: string;
  recommendationScore: number;
  rationale: string;
  expectedPayoff: number;
  riskAdjustedReturn: number;
  confidence: number;
}

export interface SensitivityResult {
  parameter: string;
  baseValue: number;
  variationRange: [number, number];
  impactOnOutcome: number;
  criticalThreshold: number | null;
}
