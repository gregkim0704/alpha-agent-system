/**
 * Strategy Option DTOs
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class ResourceRequirementDto {
  @ApiProperty() capitalInvestment!: number;
  @ApiProperty() humanCapital!: number;
  @ApiProperty() timeToImplement!: number;
  @ApiProperty({ type: [String] }) technologyRequirements!: string[];
}

class RiskProfileDto {
  @ApiProperty({ minimum: 0, maximum: 1 }) executionRisk!: number;
  @ApiProperty({ minimum: 0, maximum: 1 }) marketRisk!: number;
  @ApiProperty({ minimum: 0, maximum: 1 }) financialRisk!: number;
  @ApiProperty({ minimum: 0, maximum: 1 }) regulatoryRisk!: number;
}

class ExpectedOutcomeDto {
  @ApiProperty() bestCase!: number;
  @ApiProperty() expectedCase!: number;
  @ApiProperty() worstCase!: number;
  @ApiProperty({ enum: ['normal', 'skewed_positive', 'skewed_negative', 'bimodal'] })
  probabilityDistribution!: string;
}

export class CreateStrategyOptionDto {
  @ApiProperty({ format: 'uuid' }) ceoContextId!: string;
  @ApiProperty() name!: string;
  @ApiProperty() description!: string;
  @ApiProperty({ enum: ['market_entry', 'expansion', 'diversification', 'consolidation', 'innovation'] })
  strategyType!: string;
  @ApiProperty({ type: ResourceRequirementDto }) resourceRequirement!: ResourceRequirementDto;
  @ApiProperty({ type: RiskProfileDto }) riskProfile!: RiskProfileDto;
  @ApiProperty({ type: ExpectedOutcomeDto }) expectedOutcome!: ExpectedOutcomeDto;
  @ApiProperty({ type: [String] }) competitiveAdvantages!: string[];
  @ApiProperty({ type: [String] }) constraints!: string[];
}

export class UpdateStrategyOptionDto {
  @ApiPropertyOptional() name?: string;
  @ApiPropertyOptional() description?: string;
  @ApiPropertyOptional({ enum: ['market_entry', 'expansion', 'diversification', 'consolidation', 'innovation'] })
  strategyType?: string;
  @ApiPropertyOptional({ type: ResourceRequirementDto }) resourceRequirement?: Partial<ResourceRequirementDto>;
  @ApiPropertyOptional({ type: RiskProfileDto }) riskProfile?: Partial<RiskProfileDto>;
  @ApiPropertyOptional({ type: ExpectedOutcomeDto }) expectedOutcome?: ExpectedOutcomeDto;
  @ApiPropertyOptional({ type: [String] }) competitiveAdvantages?: string[];
  @ApiPropertyOptional({ type: [String] }) constraints?: string[];
  @ApiPropertyOptional() isActive?: boolean;
}
