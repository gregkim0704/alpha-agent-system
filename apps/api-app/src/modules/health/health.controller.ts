/**
 * Health Controller
 * Exposes system health and self-healing status
 */

import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { HealthService } from './health.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Basic health check' })
  @ApiResponse({ status: 200, description: 'Service is healthy' })
  @ApiResponse({ status: 503, description: 'Service is unhealthy' })
  async check() {
    return this.healthService.check();
  }

  @Get('detailed')
  @ApiOperation({ summary: 'Detailed health report with all components' })
  @ApiResponse({ status: 200, description: 'Detailed health report' })
  async detailedCheck() {
    return this.healthService.detailedCheck();
  }

  @Get('self-healing')
  @ApiOperation({ summary: 'Self-healing system status' })
  @ApiResponse({ status: 200, description: 'Self-healing status report' })
  async selfHealingStatus() {
    return this.healthService.getSelfHealingStatus();
  }
}
