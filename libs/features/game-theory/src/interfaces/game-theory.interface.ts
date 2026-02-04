/**
 * Game Theory Core Interfaces
 * Follows Interface Segregation Principle (ISP)
 */

import type {
  PayoffMatrix,
  NashEquilibrium,
  EquilibriumAnalysis,
  MixedStrategy,
} from '@alpha-risk/types';

/**
 * Input for building a payoff matrix from strategy options
 */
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

/**
 * Result of Nash Equilibrium computation
 */
export interface NashSolverResult {
  equilibrium: NashEquilibrium;
  analysis: EquilibriumAnalysis;
  computationMetrics: ComputationMetrics;
}

export interface ComputationMetrics {
  method: string;
  iterations: number;
  convergenceError: number;
  timeMs: number;
  isOptimal: boolean;
}

/**
 * Configuration for the solver
 */
export interface SolverConfig {
  maxIterations: number;
  convergenceThreshold: number;
  preferredMethod: 'support_enumeration' | 'lemke_howson' | 'iterative_elimination';
  enableParallelComputation: boolean;
  timeoutMs: number;
}

export const DEFAULT_SOLVER_CONFIG: SolverConfig = {
  maxIterations: 1000,
  convergenceThreshold: 1e-10,
  preferredMethod: 'support_enumeration',
  enableParallelComputation: false,
  timeoutMs: 30000,
};
