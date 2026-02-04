/**
 * Payoff Matrix Types for Game Theory Engine
 * Core data structure for Nash Equilibrium computation
 */

export interface Player {
  id: string;
  name: string;
  type: 'self' | 'competitor' | 'market';
}

export interface Strategy {
  id: string;
  playerId: string;
  name: string;
  description: string;
}

export interface PayoffCell {
  rowStrategyId: string;
  colStrategyId: string;
  rowPlayerPayoff: number;
  colPlayerPayoff: number;
}

export interface PayoffMatrix {
  id: string;
  players: [Player, Player]; // 2-player game
  rowStrategies: Strategy[]; // Player 1's strategies
  colStrategies: Strategy[]; // Player 2's strategies
  cells: PayoffCell[][];
  metadata: {
    isZeroSum: boolean;
    isSymmetric: boolean;
    dominantStrategies: {
      rowPlayer: string | null;
      colPlayer: string | null;
    };
  };
}

export interface PayoffMatrixInput {
  players: [Omit<Player, 'id'>, Omit<Player, 'id'>];
  rowStrategies: Omit<Strategy, 'id' | 'playerId'>[];
  colStrategies: Omit<Strategy, 'id' | 'playerId'>[];
  payoffs: number[][][]; // [row][col][playerPayoff]
}

/**
 * Utility type for matrix operations
 */
export type NumericMatrix = number[][];

/**
 * Mixed strategy probability distribution
 */
export interface MixedStrategy {
  playerId: string;
  strategyProbabilities: {
    strategyId: string;
    probability: number;
  }[];
}
