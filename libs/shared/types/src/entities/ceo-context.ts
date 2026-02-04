/**
 * CEO_Context Entity
 * Represents the decision-maker's profile, preferences, and available assets
 * Relations: CEO_Context *defines* Strategy_Option
 */

export interface RiskTolerance {
  level: 'conservative' | 'moderate' | 'aggressive';
  maxLossThreshold: number; // percentage (0-100)
  volatilityAcceptance: number; // 0-1 scale
}

export interface AvailableAssets {
  liquidCapital: number;
  creditLine: number;
  humanResources: number;
  technologyStack: string[];
}

export interface CEOContext {
  id: string;
  name: string;
  organizationId: string;
  riskTolerance: RiskTolerance;
  availableAssets: AvailableAssets;
  decisionHorizon: 'short' | 'medium' | 'long'; // 1yr, 3yr, 5yr+
  industryExpertise: string[];
  strategicPriorities: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateCEOContextInput {
  name: string;
  organizationId: string;
  riskTolerance: RiskTolerance;
  availableAssets: AvailableAssets;
  decisionHorizon: 'short' | 'medium' | 'long';
  industryExpertise: string[];
  strategicPriorities: string[];
}

export interface UpdateCEOContextInput {
  name?: string;
  riskTolerance?: Partial<RiskTolerance>;
  availableAssets?: Partial<AvailableAssets>;
  decisionHorizon?: 'short' | 'medium' | 'long';
  industryExpertise?: string[];
  strategicPriorities?: string[];
}
