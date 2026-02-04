/**
 * Strategy_Option Entity
 * Represents a selectable business strategy
 * Relations:
 *   - CEO_Context *defines* Strategy_Option
 *   - Strategy_Option *undergoes* Simulation
 */

export interface ResourceRequirement {
  capitalInvestment: number;
  humanCapital: number;
  timeToImplement: number; // months
  technologyRequirements: string[];
}

export interface RiskProfile {
  executionRisk: number; // 0-1
  marketRisk: number; // 0-1
  financialRisk: number; // 0-1
  regulatoryRisk: number; // 0-1
  overallRiskScore: number; // computed weighted average
}

export interface ExpectedOutcome {
  bestCase: number;
  expectedCase: number;
  worstCase: number;
  probabilityDistribution: 'normal' | 'skewed_positive' | 'skewed_negative' | 'bimodal';
}

export interface StrategyOption {
  id: string;
  ceoContextId: string;
  name: string;
  description: string;
  strategyType: 'market_entry' | 'expansion' | 'diversification' | 'consolidation' | 'innovation';
  resourceRequirement: ResourceRequirement;
  riskProfile: RiskProfile;
  expectedOutcome: ExpectedOutcome;
  competitiveAdvantages: string[];
  constraints: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateStrategyOptionInput {
  ceoContextId: string;
  name: string;
  description: string;
  strategyType: StrategyOption['strategyType'];
  resourceRequirement: ResourceRequirement;
  riskProfile: Omit<RiskProfile, 'overallRiskScore'>;
  expectedOutcome: ExpectedOutcome;
  competitiveAdvantages: string[];
  constraints: string[];
}

export interface UpdateStrategyOptionInput {
  name?: string;
  description?: string;
  strategyType?: StrategyOption['strategyType'];
  resourceRequirement?: Partial<ResourceRequirement>;
  riskProfile?: Partial<Omit<RiskProfile, 'overallRiskScore'>>;
  expectedOutcome?: Partial<ExpectedOutcome>;
  competitiveAdvantages?: string[];
  constraints?: string[];
  isActive?: boolean;
}
