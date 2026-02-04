/**
 * Nash Equilibrium Types
 * Represents the solution of game theory simulation
 */

import type { MixedStrategy } from './payoff-matrix';

export type EquilibriumType =
  | 'pure_strategy'
  | 'mixed_strategy'
  | 'multiple_equilibria'
  | 'no_equilibrium';

export interface PureStrategyEquilibrium {
  type: 'pure_strategy';
  rowStrategyId: string;
  colStrategyId: string;
  rowPayoff: number;
  colPayoff: number;
}

export interface MixedStrategyEquilibrium {
  type: 'mixed_strategy';
  rowMixedStrategy: MixedStrategy;
  colMixedStrategy: MixedStrategy;
  expectedRowPayoff: number;
  expectedColPayoff: number;
}

export interface NashEquilibrium {
  id: string;
  payoffMatrixId: string;
  equilibriumType: EquilibriumType;
  pureEquilibria: PureStrategyEquilibrium[];
  mixedEquilibrium: MixedStrategyEquilibrium | null;
  paretoOptimal: boolean;
  stabilityScore: number; // 0-1, how stable is this equilibrium
  computationDetails: {
    method: 'support_enumeration' | 'lemke_howson' | 'iterative_elimination';
    iterations: number;
    convergenceError: number;
  };
}

export interface EquilibriumAnalysis {
  equilibrium: NashEquilibrium;
  interpretation: string;
  strategicImplications: {
    forSelf: string[];
    forCompetitor: string[];
  };
  recommendedAction: string;
  confidenceScore: number;
}
