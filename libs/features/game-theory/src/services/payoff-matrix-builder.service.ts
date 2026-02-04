/**
 * Payoff Matrix Builder Service
 * Constructs payoff matrices from strategy profiles and market conditions
 *
 * SOLID Principles:
 * - SRP: Single responsibility for matrix construction
 * - OCP: Extensible via custom payoff calculators
 * - DIP: Depends on interfaces, not concrete types
 */

import { v4 as uuid } from 'uuid';
import type { PayoffMatrix, PayoffCell, Player, Strategy } from '@alpha-risk/types';
import type {
  IPayoffMatrixBuilder,
  PayoffMatrixBuildInput,
  StrategyPayoffProfile,
  MarketConditionFactors,
  MatrixProperties,
} from '../interfaces/solver.interface';

/**
 * Default payoff calculator implementation
 */
export type PayoffCalculator = (
  selfStrategy: StrategyPayoffProfile,
  competitorStrategy: StrategyPayoffProfile,
  marketFactors: MarketConditionFactors
) => [number, number];

const defaultPayoffCalculator: PayoffCalculator = (
  selfStrategy,
  competitorStrategy,
  marketFactors
) => {
  // Self payoff calculation
  const selfBasePayoff = selfStrategy.basePayoff;
  const selfRiskAdjustment = 1 - selfStrategy.riskFactor * (1 - marketFactors.growthMultiplier);
  const competitionPenalty = competitorStrategy.basePayoff * marketFactors.competitionIntensity * 0.5;
  const marketAdjustment = selfStrategy.marketSensitivity * marketFactors.growthMultiplier;
  const regulatoryAdjustment = 1 - marketFactors.regulatoryImpact * 0.2;
  const disruptionRisk = 1 - marketFactors.disruptionRisk * selfStrategy.riskFactor;

  const selfPayoff = (selfBasePayoff * selfRiskAdjustment - competitionPenalty + marketAdjustment) *
                     regulatoryAdjustment * disruptionRisk;

  // Competitor payoff calculation (symmetric with adjustments)
  const compBasePayoff = competitorStrategy.basePayoff;
  const compRiskAdjustment = 1 - competitorStrategy.riskFactor * (1 - marketFactors.growthMultiplier);
  const selfCompetitionPenalty = selfStrategy.basePayoff * marketFactors.competitionIntensity * 0.5;
  const compMarketAdjustment = competitorStrategy.marketSensitivity * marketFactors.growthMultiplier;

  const compPayoff = (compBasePayoff * compRiskAdjustment - selfCompetitionPenalty + compMarketAdjustment) *
                     regulatoryAdjustment * disruptionRisk;

  return [selfPayoff, compPayoff];
};

/**
 * Payoff Matrix Builder implementation
 */
export class PayoffMatrixBuilder implements IPayoffMatrixBuilder {
  private readonly payoffCalculator: PayoffCalculator;

  constructor(customCalculator?: PayoffCalculator) {
    this.payoffCalculator = customCalculator ?? defaultPayoffCalculator;
  }

  /**
   * Builds a complete payoff matrix from input
   */
  build(input: PayoffMatrixBuildInput): PayoffMatrix {
    const { selfStrategies, competitorStrategies, marketConditions } = input;

    // Validate input
    if (selfStrategies.length === 0 || competitorStrategies.length === 0) {
      throw new Error('At least one strategy required for each player');
    }

    // Create players
    const players: [Player, Player] = [
      { id: uuid(), name: 'Self (Company)', type: 'self' },
      { id: uuid(), name: 'Competitor', type: 'competitor' },
    ];

    // Create strategy objects
    const rowStrategies: Strategy[] = selfStrategies.map(s => ({
      id: s.id || uuid(),
      playerId: players[0].id,
      name: s.name,
      description: s.description,
    }));

    const colStrategies: Strategy[] = competitorStrategies.map(s => ({
      id: s.id || uuid(),
      playerId: players[1].id,
      name: s.name,
      description: s.description,
    }));

    // Build payoff cells
    const cells: PayoffCell[][] = [];
    for (let i = 0; i < selfStrategies.length; i++) {
      const row: PayoffCell[] = [];
      for (let j = 0; j < competitorStrategies.length; j++) {
        const [rowPayoff, colPayoff] = this.calculatePayoff(
          selfStrategies[i],
          competitorStrategies[j],
          marketConditions
        );
        row.push({
          rowStrategyId: rowStrategies[i].id,
          colStrategyId: colStrategies[j].id,
          rowPlayerPayoff: rowPayoff,
          colPlayerPayoff: colPayoff,
        });
      }
      cells.push(row);
    }

    // Analyze matrix properties
    const properties = this.analyzeMatrixPropertiesFromCells(cells, rowStrategies, colStrategies);

    return {
      id: uuid(),
      players,
      rowStrategies,
      colStrategies,
      cells,
      metadata: {
        isZeroSum: properties.isZeroSum,
        isSymmetric: properties.isSymmetric,
        dominantStrategies: {
          rowPlayer: properties.dominantStrategies.rowPlayer !== null
            ? rowStrategies[properties.dominantStrategies.rowPlayer].id
            : null,
          colPlayer: properties.dominantStrategies.colPlayer !== null
            ? colStrategies[properties.dominantStrategies.colPlayer].id
            : null,
        },
      },
    };
  }

  /**
   * Calculates payoff for a specific strategy combination
   */
  calculatePayoff(
    selfStrategy: StrategyPayoffProfile,
    competitorStrategy: StrategyPayoffProfile,
    marketFactors: MarketConditionFactors
  ): [number, number] {
    return this.payoffCalculator(selfStrategy, competitorStrategy, marketFactors);
  }

  /**
   * Analyzes matrix properties
   */
  analyzeMatrixProperties(matrix: PayoffMatrix): MatrixProperties {
    return this.analyzeMatrixPropertiesFromCells(
      matrix.cells,
      matrix.rowStrategies,
      matrix.colStrategies
    );
  }

  private analyzeMatrixPropertiesFromCells(
    cells: PayoffCell[][],
    rowStrategies: Strategy[],
    colStrategies: Strategy[]
  ): MatrixProperties {
    const m = cells.length;
    const n = cells[0].length;

    // Check zero-sum
    let isZeroSum = true;
    const tolerance = 1e-10;
    for (let i = 0; i < m && isZeroSum; i++) {
      for (let j = 0; j < n && isZeroSum; j++) {
        if (Math.abs(cells[i][j].rowPlayerPayoff + cells[i][j].colPlayerPayoff) > tolerance) {
          isZeroSum = false;
        }
      }
    }

    // Check symmetry (only for square matrices)
    let isSymmetric = m === n;
    if (isSymmetric) {
      for (let i = 0; i < m && isSymmetric; i++) {
        for (let j = 0; j < n && isSymmetric; j++) {
          if (Math.abs(cells[i][j].rowPlayerPayoff - cells[j][i].colPlayerPayoff) > tolerance) {
            isSymmetric = false;
          }
        }
      }
    }

    // Find dominant strategies
    const dominantRow = this.findDominantStrategy(cells, 'row');
    const dominantCol = this.findDominantStrategy(cells, 'col');

    // Find Pareto optimal cells
    const paretoOptimalCells = this.findParetoOptimalCells(cells);

    return {
      isZeroSum,
      isSymmetric,
      hasDominantStrategy: dominantRow !== null || dominantCol !== null,
      dominantStrategies: {
        rowPlayer: dominantRow,
        colPlayer: dominantCol,
      },
      paretoOptimalCells,
    };
  }

  private findDominantStrategy(cells: PayoffCell[][], player: 'row' | 'col'): number | null {
    const m = cells.length;
    const n = cells[0].length;

    if (player === 'row') {
      // Check each row strategy for dominance
      for (let i = 0; i < m; i++) {
        let isDominant = true;
        for (let k = 0; k < m && isDominant; k++) {
          if (k === i) continue;
          for (let j = 0; j < n && isDominant; j++) {
            if (cells[i][j].rowPlayerPayoff <= cells[k][j].rowPlayerPayoff) {
              isDominant = false;
            }
          }
        }
        if (isDominant) return i;
      }
    } else {
      // Check each column strategy for dominance
      for (let j = 0; j < n; j++) {
        let isDominant = true;
        for (let l = 0; l < n && isDominant; l++) {
          if (l === j) continue;
          for (let i = 0; i < m && isDominant; i++) {
            if (cells[i][j].colPlayerPayoff <= cells[i][l].colPlayerPayoff) {
              isDominant = false;
            }
          }
        }
        if (isDominant) return j;
      }
    }

    return null;
  }

  private findParetoOptimalCells(cells: PayoffCell[][]): [number, number][] {
    const paretoOptimal: [number, number][] = [];
    const m = cells.length;
    const n = cells[0].length;

    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        let isPareto = true;
        const rowP = cells[i][j].rowPlayerPayoff;
        const colP = cells[i][j].colPlayerPayoff;

        for (let k = 0; k < m && isPareto; k++) {
          for (let l = 0; l < n && isPareto; l++) {
            if (k === i && l === j) continue;
            const otherRowP = cells[k][l].rowPlayerPayoff;
            const otherColP = cells[k][l].colPlayerPayoff;

            // Check if (k,l) dominates (i,j)
            if (otherRowP >= rowP && otherColP >= colP &&
                (otherRowP > rowP || otherColP > colP)) {
              isPareto = false;
            }
          }
        }

        if (isPareto) {
          paretoOptimal.push([i, j]);
        }
      }
    }

    return paretoOptimal;
  }
}

// Factory function
export function createPayoffMatrixBuilder(
  customCalculator?: PayoffCalculator
): IPayoffMatrixBuilder {
  return new PayoffMatrixBuilder(customCalculator);
}
