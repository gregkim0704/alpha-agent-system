/**
 * Market_Scenario Entity
 * Represents macroeconomic and competitive landscape data
 * Relations: Market_Scenario *impacts* Simulation_Result
 */

export interface MacroeconomicIndicators {
  gdpGrowthRate: number;
  inflationRate: number;
  interestRate: number;
  unemploymentRate: number;
  consumerConfidenceIndex: number;
}

export interface CompetitorProfile {
  id: string;
  name: string;
  marketShare: number;
  strengthScore: number; // 0-100
  predictedStrategy: string;
  financialHealth: 'weak' | 'stable' | 'strong';
}

export interface MarketConditions {
  totalMarketSize: number;
  growthRate: number;
  entryBarriers: 'low' | 'medium' | 'high';
  regulatoryEnvironment: 'favorable' | 'neutral' | 'restrictive';
  technologyDisruptionRisk: number; // 0-1
}

export interface MarketScenario {
  id: string;
  name: string;
  description: string;
  macroeconomicIndicators: MacroeconomicIndicators;
  competitors: CompetitorProfile[];
  marketConditions: MarketConditions;
  probabilityWeight: number; // Scenario likelihood (0-1)
  timeframe: string;
  createdAt: Date;
  updatedAt: Date;
  metadata: Record<string, unknown>; // JSONB for ontology extension
}

export interface CreateMarketScenarioInput {
  name: string;
  description: string;
  macroeconomicIndicators: MacroeconomicIndicators;
  competitors: Omit<CompetitorProfile, 'id'>[];
  marketConditions: MarketConditions;
  probabilityWeight: number;
  timeframe: string;
  metadata?: Record<string, unknown>;
}

export interface UpdateMarketScenarioInput {
  name?: string;
  description?: string;
  macroeconomicIndicators?: Partial<MacroeconomicIndicators>;
  competitors?: CompetitorProfile[];
  marketConditions?: Partial<MarketConditions>;
  probabilityWeight?: number;
  timeframe?: string;
  metadata?: Record<string, unknown>;
}
