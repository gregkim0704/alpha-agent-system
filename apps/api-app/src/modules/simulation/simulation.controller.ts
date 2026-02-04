/**
 * Simulation Controller
 * Exposes Game Theory simulation endpoints
 */

import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { SimulationService } from './simulation.service';
import { RunSimulationDto } from './dto/simulation.dto';

@ApiTags('simulation')
@Controller('simulation')
export class SimulationController {
  constructor(private readonly simulationService: SimulationService) {}

  @Post('run')
  @ApiOperation({
    summary: 'Run Game Theory Simulation',
    description: 'Executes Nash Equilibrium analysis on the provided strategies and market scenario',
  })
  @ApiResponse({ status: 201, description: 'Simulation completed successfully' })
  @ApiResponse({ status: 400, description: 'Invalid simulation parameters' })
  async runSimulation(@Body() dto: RunSimulationDto) {
    return this.simulationService.runSimulation(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all simulation results' })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    return this.simulationService.findAll({ page, limit });
  }

  @Get('recent')
  @ApiOperation({ summary: 'Get recent simulation results' })
  async findRecent(@Query('limit') limit: number = 10) {
    return this.simulationService.findRecent(limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get simulation result by ID' })
  @ApiParam({ name: 'id', description: 'Simulation Result UUID' })
  async findById(@Param('id') id: string) {
    return this.simulationService.findById(id);
  }

  @Get(':id/report')
  @ApiOperation({ summary: 'Get full simulation report with visualizations' })
  @ApiParam({ name: 'id', description: 'Simulation Result UUID' })
  async getReport(@Param('id') id: string) {
    return this.simulationService.generateReport(id);
  }

  @Get('ceo/:ceoContextId')
  @ApiOperation({ summary: 'Get simulation results by CEO Context' })
  async findByCEOContext(@Param('ceoContextId') ceoContextId: string) {
    return this.simulationService.findByCEOContext(ceoContextId);
  }
}
