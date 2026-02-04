/**
 * Simulation Service
 * Core business logic for Game Theory simulation
 * Integrates NashEquilibriumSolver for strategic analysis
 *
 * Implements Principle 3: Game Theory-based Autonomous Decision Making
 */

import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { simulationResultRepository, ceoContextRepository, marketScenarioRepository, strategyOptionRepository } from '@alpha-risk/db';
import { simulationRequestSchema } from '@alpha-risk/validation';
import { Resilient } from '@alpha-risk/self-healing';
import {
  createNashSolver,
  createPayoffMatrixBuilder,
  createStrategyAnalyzer,
} from '@alpha-risk/game-theory';
import type { StrategyPayoffProfile, MarketConditionFactors } from '@alpha-risk/game-theory';
import type { SimulationReport } from '@alpha-risk/types';
import type { CreateSimulationResultData } from '@alpha-risk/db';

interface PaginationOptions {
  page: number;
  limit: number;
}

@Injectable()
export class SimulationService {
  private readonly nashSolver = createNashSolver();
  private readonly matrixBuilder = createPayoffMatrixBuilder();
  private readonly strategyAnalyzer = createStrategyAnalyzer();

  /**
   * Run Game Theory simulation
   * Core implementation of strategic decision support
   *
   * Protected by @Resilient decorator for automatic circuit breaking and retry logic
   */
  @Resilient({
    circuitId: 'simulation-run',
    maxRetries: 3,
    retryDelay: 1000,
    timeout: 60000,
    circuitThreshold: 5,
    circuitResetMs: 30000,
    shouldRetry: (error: Error) => {
      // Don't retry validation or not-found errors
      return !(error.name === 'ZodError' ||
               error.name === 'NotFoundException' ||
               error.name === 'BadRequestException');
    },
  })
  async runSimulation(data: unknown) {
    // Validate input
    const validated = simulationRequestSchema.parse(data);

    // Fetch required entities
    const [ceoContext, marketScenario, strategies] = await Promise.all([
      ceoContextRepository.findById(validated.ceoContextId),
      marketScenarioRepository.findById(validated.marketScenarioId),
      strategyOptionRepository.findByIds(validated.strategyOptionIds),
    ]);

    if (!ceoContext) {
      throw new NotFoundException(`CEO Context ${validated.ceoContextId} not found`);
    }
    if (!marketScenario) {
      throw new NotFoundException(`Market Scenario ${validated.marketScenarioId} not found`);
    }
    if (strategies.length < 2) {
      throw new BadRequestException('At least 2 strategies are required for simulation');
    }

    // Transform strategies to payoff profiles
    const selfStrategies = this.transformToPayoffProfiles(strategies);

    // Create competitor strategies based on market scenario
    const competitorStrategies = this.generateCompetitorStrategies(marketScenario);

    // Extract market conditions
    const marketConditions = this.extractMarketConditions(marketScenario);

    // Build payoff matrix
    const payoffMatrix = this.matrixBuilder.build({
      selfStrategies,
      competitorStrategies,
      marketConditions,
    });

    // Solve for Nash Equilibrium
    const solverResult = await this.nashSolver.solve(payoffMatrix);

    // Generate recommendations
    const recommendations = this.strategyAnalyzer.generateRecommendations(
      solverResult.equilibrium,
      payoffMatrix,
      {
        riskTolerance: (ceoContext.riskTolerance as { level: 'conservative' | 'moderate' | 'aggressive' }).level,
        decisionHorizon: ceoContext.decisionHorizon,
        priorityFactors: ceoContext.strategicPriorities,
      },
    );

    // Perform sensitivity analysis if requested
    const sensitivityAnalysis = validated.includesSensitivityAnalysis
      ? this.strategyAnalyzer.performSensitivityAnalysis(
          payoffMatrix,
          solverResult.equilibrium,
          ['marketGrowth', 'competitorStrength', 'regulatoryImpact'],
        )
      : [];

    // Generate summary
    const summary = this.generateSummary(solverResult, recommendations);

    // Save result to database
    const resultData: CreateSimulationResultData = {
      ceoContextId: validated.ceoContextId,
      marketScenarioId: validated.marketScenarioId,
      strategyOptionIds: validated.strategyOptionIds,
      payoffMatrix,
      nashEquilibrium: solverResult.equilibrium,
      recommendations: recommendations.map(r => ({
        strategyOptionId: r.strategyId,
        strategyName: r.strategyName,
        recommendationScore: r.recommendationScore,
        rationale: r.rationale,
        expectedPayoff: r.expectedPayoff,
        riskAdjustedReturn: r.riskAdjustedReturn,
      })),
      sensitivityAnalysis: sensitivityAnalysis.map(s => ({
        parameter: s.parameter,
        baseValue: s.baseValue,
        variationRange: s.variationRange,
        impactOnOutcome: s.impactOnOutcome,
      })),
      simulationMetadata: {
        algorithmVersion: '1.0.0',
        computationTimeMs: solverResult.computationMetrics.timeMs,
        convergenceIterations: solverResult.computationMetrics.iterations,
        confidenceLevel: solverResult.analysis.confidenceScore,
      },
      summary,
    };

    const savedResult = await simulationResultRepository.create(resultData);

    return {
      id: savedResult.id,
      equilibrium: solverResult.equilibrium,
      recommendations,
      sensitivityAnalysis,
      summary,
      metadata: resultData.simulationMetadata,
    };
  }

  async findAll(options: PaginationOptions) {
    const { page, limit } = options;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      simulationResultRepository.findAll({ skip, take: limit }),
      simulationResultRepository.count(),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findRecent(limit: number) {
    return simulationResultRepository.findRecent(limit);
  }

  async findById(id: string) {
    const result = await simulationResultRepository.findByIdWithRelations(id);
    if (!result) {
      throw new NotFoundException(`Simulation Result ${id} not found`);
    }
    return result;
  }

  async findByCEOContext(ceoContextId: string) {
    return simulationResultRepository.findByCEOContext(ceoContextId);
  }

  /**
   * Generate comprehensive simulation report
   * Protected by @Resilient decorator for automatic retry on transient failures
   */
  @Resilient({
    circuitId: 'simulation-report',
    maxRetries: 2,
    retryDelay: 500,
    timeout: 30000,
    useCircuitBreaker: false,
  })
  async generateReport(id: string): Promise<SimulationReport> {
    const result = await this.findById(id);

    const payoffMatrix = result.payoffMatrix as unknown as { cells: { rowPlayerPayoff: number }[][] };
    const recommendations = result.recommendations as unknown as { strategy: string; risk: number; expectedPayoff: number }[];

    return {
      result: result as unknown as SimulationReport['result'],
      executiveSummary: this.generateExecutiveSummary(result),
      keyInsights: this.extractKeyInsights(result),
      actionItems: this.generateActionItems(result),
      visualizationData: {
        payoffMatrixHeatmap: this.generateHeatmapData(payoffMatrix),
        equilibriumPath: this.generateEquilibriumPath(result),
        riskReturnScatter: this.generateRiskReturnScatter(recommendations),
      },
    };
  }

  // Private helper methods

  private transformToPayoffProfiles(strategies: { id: string; name: string; description: string; expectedOutcome: unknown; riskProfile: unknown }[]): StrategyPayoffProfile[] {
    return strategies.map(s => {
      const outcome = s.expectedOutcome as { expectedCase: number };
      const risk = s.riskProfile as { overallRiskScore: number };

      return {
        id: s.id,
        name: s.name,
        description: s.description,
        basePayoff: outcome.expectedCase,
        riskFactor: risk.overallRiskScore,
        marketSensitivity: 0.5, // Default sensitivity
      };
    });
  }

  private generateCompetitorStrategies(marketScenario: { competitors: unknown }): StrategyPayoffProfile[] {
    const competitors = marketScenario.competitors as { id: string; name: string; predictedStrategy: string; strengthScore: number; marketShare: number }[];

    return competitors.map(c => ({
      id: c.id,
      name: `${c.name} - ${c.predictedStrategy}`,
      description: `Competitor strategy: ${c.predictedStrategy}`,
      basePayoff: c.strengthScore,
      riskFactor: 1 - (c.marketShare / 100),
      marketSensitivity: 0.6,
    }));
  }

  private extractMarketConditions(marketScenario: { marketConditions: unknown; macroeconomicIndicators: unknown }): MarketConditionFactors {
    const conditions = marketScenario.marketConditions as {
      growthRate: number;
      entryBarriers: string;
      regulatoryEnvironment: string;
      technologyDisruptionRisk: number;
    };
    const macro = marketScenario.macroeconomicIndicators as { gdpGrowthRate: number };

    return {
      growthMultiplier: 1 + (conditions.growthRate + macro.gdpGrowthRate) / 100,
      competitionIntensity: conditions.entryBarriers === 'low' ? 0.8 : conditions.entryBarriers === 'medium' ? 0.5 : 0.3,
      regulatoryImpact: conditions.regulatoryEnvironment === 'restrictive' ? 0.3 : conditions.regulatoryEnvironment === 'neutral' ? 0.1 : 0,
      disruptionRisk: conditions.technologyDisruptionRisk,
    };
  }

  private generateSummary(solverResult: { equilibrium: { equilibriumType: string }; analysis: { recommendedAction: string } }, recommendations: { strategyName: string; recommendationScore: number }[]): string {
    const topStrategy = recommendations[0];
    const equilibriumType = solverResult.equilibrium.equilibriumType;

    return `Game theory analysis identified a ${equilibriumType} equilibrium. ` +
           `Top recommended strategy: "${topStrategy.strategyName}" with score ${topStrategy.recommendationScore.toFixed(1)}. ` +
           `${solverResult.analysis.recommendedAction}`;
  }

  private generateExecutiveSummary(result: unknown): string {
    const r = result as { summary: string };
    return `Strategic Analysis Report\n\n${r.summary}\n\nThis analysis was performed using Nash Equilibrium computation to identify optimal strategic positions.`;
  }

  private extractKeyInsights(result: unknown): string[] {
    const r = result as {
      nashEquilibrium: { equilibriumType: string; paretoOptimal: boolean };
      recommendations: { strategyName: string; recommendationScore: number }[];
    };

    return [
      `Equilibrium type: ${r.nashEquilibrium.equilibriumType}`,
      `Pareto optimal: ${r.nashEquilibrium.paretoOptimal ? 'Yes' : 'No'}`,
      `Top strategy: ${r.recommendations[0]?.strategyName || 'N/A'}`,
      `Recommendation confidence: ${r.recommendations[0]?.recommendationScore?.toFixed(1) || 'N/A'}%`,
    ];
  }

  private generateActionItems(result: unknown): string[] {
    const r = result as { recommendations: { strategyName: string }[] };

    return [
      `Review and validate "${r.recommendations[0]?.strategyName}" strategy`,
      'Present findings to executive team',
      'Develop implementation timeline',
      'Identify resource requirements',
      'Set up monitoring metrics',
    ];
  }

  private generateHeatmapData(payoffMatrix: { cells: { rowPlayerPayoff: number }[][] }): number[][] {
    return payoffMatrix.cells.map(row =>
      row.map(cell => cell.rowPlayerPayoff)
    );
  }

  private generateEquilibriumPath(result: unknown): { x: number; y: number; label: string }[] {
    const r = result as {
      nashEquilibrium: {
        pureEquilibria: { rowPayoff: number; colPayoff: number }[];
        mixedEquilibrium: { expectedRowPayoff: number; expectedColPayoff: number } | null;
      };
    };

    const path: { x: number; y: number; label: string }[] = [];

    r.nashEquilibrium.pureEquilibria.forEach((pe, i) => {
      path.push({
        x: pe.rowPayoff,
        y: pe.colPayoff,
        label: `Pure Equilibrium ${i + 1}`,
      });
    });

    if (r.nashEquilibrium.mixedEquilibrium) {
      path.push({
        x: r.nashEquilibrium.mixedEquilibrium.expectedRowPayoff,
        y: r.nashEquilibrium.mixedEquilibrium.expectedColPayoff,
        label: 'Mixed Equilibrium',
      });
    }

    return path;
  }

  private generateRiskReturnScatter(recommendations: { strategy: string; risk: number; expectedPayoff: number }[]): { strategy: string; risk: number; return: number }[] {
    return recommendations.map(r => ({
      strategy: r.strategy,
      risk: r.risk,
      return: r.expectedPayoff,
    }));
  }
}
