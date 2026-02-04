/**
 * Market Scenario DTOs
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class MacroeconomicIndicatorsDto {
  @ApiProperty() gdpGrowthRate!: number;
  @ApiProperty() inflationRate!: number;
  @ApiProperty() interestRate!: number;
  @ApiProperty() unemploymentRate!: number;
  @ApiProperty() consumerConfidenceIndex!: number;
}

class CompetitorProfileDto {
  @ApiProperty() name!: string;
  @ApiProperty() marketShare!: number;
  @ApiProperty() strengthScore!: number;
  @ApiProperty() predictedStrategy!: string;
  @ApiProperty({ enum: ['weak', 'stable', 'strong'] })
  financialHealth!: 'weak' | 'stable' | 'strong';
}

class MarketConditionsDto {
  @ApiProperty() totalMarketSize!: number;
  @ApiProperty() growthRate!: number;
  @ApiProperty({ enum: ['low', 'medium', 'high'] })
  entryBarriers!: 'low' | 'medium' | 'high';
  @ApiProperty({ enum: ['favorable', 'neutral', 'restrictive'] })
  regulatoryEnvironment!: 'favorable' | 'neutral' | 'restrictive';
  @ApiProperty() technologyDisruptionRisk!: number;
}

export class CreateMarketScenarioDto {
  @ApiProperty() name!: string;
  @ApiProperty() description!: string;
  @ApiProperty({ type: MacroeconomicIndicatorsDto })
  macroeconomicIndicators!: MacroeconomicIndicatorsDto;
  @ApiProperty({ type: [CompetitorProfileDto] })
  competitors!: CompetitorProfileDto[];
  @ApiProperty({ type: MarketConditionsDto })
  marketConditions!: MarketConditionsDto;
  @ApiProperty({ minimum: 0, maximum: 1 })
  probabilityWeight!: number;
  @ApiProperty() timeframe!: string;
  @ApiPropertyOptional({ type: Object })
  metadata?: Record<string, unknown>;
}

export class UpdateMarketScenarioDto {
  @ApiPropertyOptional() name?: string;
  @ApiPropertyOptional() description?: string;
  @ApiPropertyOptional({ type: MacroeconomicIndicatorsDto })
  macroeconomicIndicators?: Partial<MacroeconomicIndicatorsDto>;
  @ApiPropertyOptional({ type: [CompetitorProfileDto] })
  competitors?: CompetitorProfileDto[];
  @ApiPropertyOptional({ type: MarketConditionsDto })
  marketConditions?: Partial<MarketConditionsDto>;
  @ApiPropertyOptional() probabilityWeight?: number;
  @ApiPropertyOptional() timeframe?: string;
  @ApiPropertyOptional({ type: Object })
  metadata?: Record<string, unknown>;
}
