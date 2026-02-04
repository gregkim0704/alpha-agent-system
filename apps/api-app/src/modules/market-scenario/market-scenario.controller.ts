/**
 * Market Scenario Controller
 */

import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { MarketScenarioService } from './market-scenario.service';
import { CreateMarketScenarioDto, UpdateMarketScenarioDto } from './dto/market-scenario.dto';

@ApiTags('market-scenario')
@Controller('market-scenario')
export class MarketScenarioController {
  constructor(private readonly marketScenarioService: MarketScenarioService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new Market Scenario' })
  @ApiResponse({ status: 201, description: 'Market Scenario created' })
  async create(@Body() createDto: CreateMarketScenarioDto) {
    return this.marketScenarioService.create(createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all Market Scenarios' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    return this.marketScenarioService.findAll({ page, limit });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get Market Scenario by ID' })
  @ApiParam({ name: 'id', description: 'Market Scenario UUID' })
  async findById(@Param('id') id: string) {
    return this.marketScenarioService.findById(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update Market Scenario' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateMarketScenarioDto,
  ) {
    return this.marketScenarioService.update(id, updateDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete Market Scenario' })
  async delete(@Param('id') id: string) {
    return this.marketScenarioService.delete(id);
  }
}
