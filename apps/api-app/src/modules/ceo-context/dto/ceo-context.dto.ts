/**
 * CEO Context DTOs
 * Data Transfer Objects for API validation
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class RiskToleranceDto {
  @ApiProperty({ enum: ['conservative', 'moderate', 'aggressive'] })
  level!: 'conservative' | 'moderate' | 'aggressive';

  @ApiProperty({ minimum: 0, maximum: 100 })
  maxLossThreshold!: number;

  @ApiProperty({ minimum: 0, maximum: 1 })
  volatilityAcceptance!: number;
}

class AvailableAssetsDto {
  @ApiProperty()
  liquidCapital!: number;

  @ApiProperty()
  creditLine!: number;

  @ApiProperty()
  humanResources!: number;

  @ApiProperty({ type: [String] })
  technologyStack!: string[];
}

export class CreateCEOContextDto {
  @ApiProperty({ maxLength: 100 })
  name!: string;

  @ApiProperty({ format: 'uuid' })
  organizationId!: string;

  @ApiProperty({ type: RiskToleranceDto })
  riskTolerance!: RiskToleranceDto;

  @ApiProperty({ type: AvailableAssetsDto })
  availableAssets!: AvailableAssetsDto;

  @ApiProperty({ enum: ['short', 'medium', 'long'] })
  decisionHorizon!: 'short' | 'medium' | 'long';

  @ApiProperty({ type: [String] })
  industryExpertise!: string[];

  @ApiProperty({ type: [String] })
  strategicPriorities!: string[];
}

export class UpdateCEOContextDto {
  @ApiPropertyOptional({ maxLength: 100 })
  name?: string;

  @ApiPropertyOptional({ type: RiskToleranceDto })
  riskTolerance?: Partial<RiskToleranceDto>;

  @ApiPropertyOptional({ type: AvailableAssetsDto })
  availableAssets?: Partial<AvailableAssetsDto>;

  @ApiPropertyOptional({ enum: ['short', 'medium', 'long'] })
  decisionHorizon?: 'short' | 'medium' | 'long';

  @ApiPropertyOptional({ type: [String] })
  industryExpertise?: string[];

  @ApiPropertyOptional({ type: [String] })
  strategicPriorities?: string[];
}
