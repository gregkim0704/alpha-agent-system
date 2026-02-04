/**
 * Simulation DTOs
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RunSimulationDto {
  @ApiProperty({
    format: 'uuid',
    description: 'CEO Context ID for the simulation',
  })
  ceoContextId!: string;

  @ApiProperty({
    format: 'uuid',
    description: 'Market Scenario ID to simulate against',
  })
  marketScenarioId!: string;

  @ApiProperty({
    type: [String],
    description: 'Strategy Option IDs to include in simulation (minimum 2)',
    minItems: 2,
  })
  strategyOptionIds!: string[];

  @ApiPropertyOptional({
    default: true,
    description: 'Include sensitivity analysis in results',
  })
  includesSensitivityAnalysis?: boolean;
}
