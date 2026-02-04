/**
 * Simulation_Result Entity
 * Represents the outcome of game theory simulation
 * Relations: Market_Scenario *impacts* Simulation_Result
 */

import type { NashEquilibrium } from '../game-theory/nash-equilibrium';
import type { PayoffMatrix } from '../game-theory/payoff-matrix';

export interface StrategyRecommendation {
  strategyOptionId: string;
  strategyName: string;
  recommendationScore: number; // 0-100
  rationale: string;
  expectedPayoff: number;
  riskAdjustedReturn: number;
}

export interface SensitivityAnalysis {
  parameter: string;
  baseValue: number;
  variationRange: [number, number];
  impactOnOutcome: number; // elasticity coefficient
}

export interface SimulationMetadata {
  algorithmVersion: string;
  computationTimeMs: number;
  convergenceIterations: number;
  confidenceLevel: number; // 0-1
}

export interface SimulationResult {
  id: string;
  ceoContextId: string;
  marketScenarioId: string;
  strategyOptionIds: string[];
  payoffMatrix: PayoffMatrix;
  nashEquilibrium: NashEquilibrium;
  recommendations: StrategyRecommendation[];
  sensitivityAnalysis: SensitivityAnalysis[];
  simulationMetadata: SimulationMetadata;
  summary: string;
  createdAt: Date;
}

export interface SimulationRequest {
  ceoContextId: string;
  marketScenarioId: string;
  strategyOptionIds: string[];
  includesSensitivityAnalysis: boolean;
}

export interface SimulationReport {
  result: SimulationResult;
  executiveSummary: string;
  keyInsights: string[];
  actionItems: string[];
  visualizationData: {
    payoffMatrixHeatmap: number[][];
    equilibriumPath: { x: number; y: number; label: string }[];
    riskReturnScatter: { strategy: string; risk: number; return: number }[];
  };
}
