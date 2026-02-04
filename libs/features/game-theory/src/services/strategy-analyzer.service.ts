/**
 * Strategy Analyzer Service
 * Generates recommendations and performs sensitivity analysis
 *
 * SOLID Principles:
 * - SRP: Single responsibility for strategy analysis
 * - OCP: Extensible recommendation algorithms
 * - DIP: Depends on interfaces
 */

import type { PayoffMatrix, NashEquilibrium } from '@alpha-risk/types';
import type {
  IStrategyAnalyzer,
  AnalysisContext,
  StrategyRecommendation,
  SensitivityResult,
} from '../interfaces/solver.interface';

/**
 * Strategy Analyzer implementation
 */
export class StrategyAnalyzer implements IStrategyAnalyzer {
  /**
   * Generates strategic recommendations based on equilibrium analysis
   */
  generateRecommendations(
    equilibrium: NashEquilibrium,
    matrix: PayoffMatrix,
    context: AnalysisContext
  ): StrategyRecommendation[] {
    const recommendations: StrategyRecommendation[] = [];

    // Analyze each row strategy
    for (let i = 0; i < matrix.rowStrategies.length; i++) {
      const strategy = matrix.rowStrategies[i];
      const recommendation = this.analyzeStrategy(
        i,
        strategy,
        matrix,
        equilibrium,
        context
      );
      recommendations.push(recommendation);
    }

    // Sort by recommendation score
    recommendations.sort((a, b) => b.recommendationScore - a.recommendationScore);

    return recommendations;
  }

  /**
   * Performs sensitivity analysis on key parameters
   */
  performSensitivityAnalysis(
    matrix: PayoffMatrix,
    equilibrium: NashEquilibrium,
    parameters: string[]
  ): SensitivityResult[] {
    const results: SensitivityResult[] = [];

    for (const parameter of parameters) {
      const result = this.analyzeSensitivity(parameter, matrix, equilibrium);
      if (result) {
        results.push(result);
      }
    }

    // Sort by impact
    results.sort((a, b) => Math.abs(b.impactOnOutcome) - Math.abs(a.impactOnOutcome));

    return results;
  }

  private analyzeStrategy(
    index: number,
    strategy: { id: string; name: string; description: string },
    matrix: PayoffMatrix,
    equilibrium: NashEquilibrium,
    context: AnalysisContext
  ): StrategyRecommendation {
    // Calculate expected payoff
    const { expectedPayoff, variance } = this.calculateStrategyPayoff(index, matrix, equilibrium);

    // Calculate risk-adjusted return based on context
    const riskAdjustedReturn = this.calculateRiskAdjustedReturn(
      expectedPayoff,
      variance,
      context.riskTolerance
    );

    // Calculate recommendation score
    const recommendationScore = this.calculateRecommendationScore(
      index,
      matrix,
      equilibrium,
      context,
      expectedPayoff,
      riskAdjustedReturn
    );

    // Generate rationale
    const rationale = this.generateRationale(
      strategy,
      index,
      matrix,
      equilibrium,
      expectedPayoff,
      recommendationScore
    );

    // Calculate confidence based on equilibrium stability
    const confidence = this.calculateConfidence(index, equilibrium);

    return {
      strategyId: strategy.id,
      strategyName: strategy.name,
      recommendationScore,
      rationale,
      expectedPayoff,
      riskAdjustedReturn,
      confidence,
    };
  }

  private calculateStrategyPayoff(
    rowIndex: number,
    matrix: PayoffMatrix,
    equilibrium: NashEquilibrium
  ): { expectedPayoff: number; variance: number } {
    const payoffs: number[] = [];

    // Calculate payoff against each column strategy
    for (let j = 0; j < matrix.colStrategies.length; j++) {
      payoffs.push(matrix.cells[rowIndex][j].rowPlayerPayoff);
    }

    // If mixed equilibrium exists, weight by probabilities
    let expectedPayoff: number;
    if (equilibrium.mixedEquilibrium) {
      expectedPayoff = 0;
      const colProbs = equilibrium.mixedEquilibrium.colMixedStrategy.strategyProbabilities;
      for (let j = 0; j < payoffs.length; j++) {
        const prob = colProbs.find(p => p.strategyId === matrix.colStrategies[j].id)?.probability || 0;
        expectedPayoff += payoffs[j] * prob;
      }
    } else {
      // Assume uniform opponent strategy
      expectedPayoff = payoffs.reduce((a, b) => a + b, 0) / payoffs.length;
    }

    // Calculate variance
    const variance = payoffs.reduce((sum, p) => sum + (p - expectedPayoff) ** 2, 0) / payoffs.length;

    return { expectedPayoff, variance };
  }

  private calculateRiskAdjustedReturn(
    expectedPayoff: number,
    variance: number,
    riskTolerance: AnalysisContext['riskTolerance']
  ): number {
    const volatility = Math.sqrt(variance);

    // Risk adjustment factor based on tolerance
    const riskFactors = {
      conservative: 2.0,
      moderate: 1.0,
      aggressive: 0.5,
    };

    const riskFactor = riskFactors[riskTolerance];

    // Sharpe-like ratio (assuming risk-free rate of 0)
    if (volatility === 0) return expectedPayoff;
    return expectedPayoff - riskFactor * volatility;
  }

  private calculateRecommendationScore(
    rowIndex: number,
    matrix: PayoffMatrix,
    equilibrium: NashEquilibrium,
    context: AnalysisContext,
    expectedPayoff: number,
    riskAdjustedReturn: number
  ): number {
    let score = 50; // Base score

    // Bonus if this is an equilibrium strategy
    const isEquilibriumStrategy = equilibrium.pureEquilibria.some(
      pe => pe.rowStrategyId === matrix.rowStrategies[rowIndex].id
    );
    if (isEquilibriumStrategy) {
      score += 25;
    }

    // Adjust based on mixed strategy probability
    if (equilibrium.mixedEquilibrium) {
      const prob = equilibrium.mixedEquilibrium.rowMixedStrategy.strategyProbabilities.find(
        p => p.strategyId === matrix.rowStrategies[rowIndex].id
      )?.probability || 0;
      score += prob * 20;
    }

    // Normalize expected payoff to 0-20 range
    const maxPayoff = Math.max(...matrix.cells.flat().map(c => c.rowPlayerPayoff));
    const minPayoff = Math.min(...matrix.cells.flat().map(c => c.rowPlayerPayoff));
    const payoffRange = maxPayoff - minPayoff;
    if (payoffRange > 0) {
      score += ((expectedPayoff - minPayoff) / payoffRange) * 20;
    }

    // Adjust for risk preference
    if (context.riskTolerance === 'aggressive') {
      // Favor high-variance, high-return strategies
      score += riskAdjustedReturn * 0.1;
    } else if (context.riskTolerance === 'conservative') {
      // Favor low-variance strategies
      score -= riskAdjustedReturn < expectedPayoff ? 0 : 10;
    }

    // Clamp to 0-100
    return Math.max(0, Math.min(100, score));
  }

  private generateRationale(
    strategy: { name: string },
    rowIndex: number,
    matrix: PayoffMatrix,
    equilibrium: NashEquilibrium,
    expectedPayoff: number,
    score: number
  ): string {
    const parts: string[] = [];

    // Equilibrium status
    const isEquilibrium = equilibrium.pureEquilibria.some(
      pe => pe.rowStrategyId === matrix.rowStrategies[rowIndex].id
    );
    if (isEquilibrium) {
      parts.push(`"${strategy.name}" is a Nash equilibrium strategy, providing stable outcomes`);
    }

    // Payoff comparison
    const allPayoffs = matrix.cells.map(row => row.map(c => c.rowPlayerPayoff)).flat();
    const avgPayoff = allPayoffs.reduce((a, b) => a + b, 0) / allPayoffs.length;

    if (expectedPayoff > avgPayoff * 1.2) {
      parts.push('offers above-average expected returns');
    } else if (expectedPayoff < avgPayoff * 0.8) {
      parts.push('has below-average expected returns');
    }

    // Mixed strategy probability
    if (equilibrium.mixedEquilibrium) {
      const prob = equilibrium.mixedEquilibrium.rowMixedStrategy.strategyProbabilities.find(
        p => p.strategyId === matrix.rowStrategies[rowIndex].id
      )?.probability || 0;
      if (prob > 0.3) {
        parts.push(`optimal mixed strategy assigns ${(prob * 100).toFixed(0)}% probability`);
      }
    }

    // Score-based assessment
    if (score >= 80) {
      parts.push('highly recommended based on comprehensive analysis');
    } else if (score >= 60) {
      parts.push('a solid choice for most scenarios');
    } else if (score >= 40) {
      parts.push('may be suitable under specific conditions');
    } else {
      parts.push('consider alternative strategies unless specific factors apply');
    }

    return parts.join('; ') + '.';
  }

  private calculateConfidence(
    rowIndex: number,
    equilibrium: NashEquilibrium
  ): number {
    // Base confidence from stability score
    let confidence = equilibrium.stabilityScore;

    // Boost if pure equilibrium
    if (equilibrium.equilibriumType === 'pure_strategy') {
      confidence += 0.2;
    }

    // Reduce if multiple equilibria
    if (equilibrium.equilibriumType === 'multiple_equilibria') {
      confidence -= 0.1;
    }

    // Adjust based on computation quality
    const { convergenceError } = equilibrium.computationDetails;
    if (convergenceError < 1e-10) {
      confidence += 0.1;
    } else if (convergenceError > 1e-3) {
      confidence -= 0.2;
    }

    return Math.max(0, Math.min(1, confidence));
  }

  private analyzeSensitivity(
    parameter: string,
    matrix: PayoffMatrix,
    equilibrium: NashEquilibrium
  ): SensitivityResult | null {
    // Extract base value and compute impact
    // This is a simplified sensitivity analysis

    // Find cells that might be affected by the parameter
    const basePayoffs = matrix.cells.flat().map(c => c.rowPlayerPayoff);
    const baseValue = basePayoffs.reduce((a, b) => a + b, 0) / basePayoffs.length;

    // Simulate perturbation
    const perturbation = 0.1; // 10% variation
    const lowValue = baseValue * (1 - perturbation);
    const highValue = baseValue * (1 + perturbation);

    // Estimate impact (simplified linear approximation)
    const impact = this.estimatePayoffSensitivity(matrix, equilibrium, perturbation);

    // Find critical threshold (if any)
    const criticalThreshold = this.findCriticalThreshold(matrix, equilibrium);

    return {
      parameter,
      baseValue,
      variationRange: [lowValue, highValue],
      impactOnOutcome: impact,
      criticalThreshold,
    };
  }

  private estimatePayoffSensitivity(
    matrix: PayoffMatrix,
    equilibrium: NashEquilibrium,
    perturbation: number
  ): number {
    // Simplified: estimate how much equilibrium payoff changes with perturbation
    if (equilibrium.pureEquilibria.length > 0) {
      const pe = equilibrium.pureEquilibria[0];
      return pe.rowPayoff * perturbation; // Linear approximation
    }
    if (equilibrium.mixedEquilibrium) {
      return equilibrium.mixedEquilibrium.expectedRowPayoff * perturbation;
    }
    return 0;
  }

  private findCriticalThreshold(
    matrix: PayoffMatrix,
    equilibrium: NashEquilibrium
  ): number | null {
    // Find if there's a value where equilibrium might change
    // This is a simplified analysis

    if (equilibrium.pureEquilibria.length < 2) {
      return null;
    }

    // If multiple equilibria, the threshold is around where payoffs are equal
    const pe1 = equilibrium.pureEquilibria[0];
    const pe2 = equilibrium.pureEquilibria[1];

    if (Math.abs(pe1.rowPayoff - pe2.rowPayoff) < 0.01) {
      return pe1.rowPayoff; // Critical point where strategies become indifferent
    }

    return null;
  }
}

// Factory function
export function createStrategyAnalyzer(): IStrategyAnalyzer {
  return new StrategyAnalyzer();
}
