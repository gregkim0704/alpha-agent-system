/**
 * Strategy Option Controller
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
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { StrategyOptionService } from './strategy-option.service';
import { CreateStrategyOptionDto, UpdateStrategyOptionDto } from './dto/strategy-option.dto';

@ApiTags('strategy')
@Controller('strategy-option')
export class StrategyOptionController {
  constructor(private readonly strategyService: StrategyOptionService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new Strategy Option' })
  @ApiResponse({ status: 201, description: 'Strategy Option created' })
  async create(@Body() createDto: CreateStrategyOptionDto) {
    return this.strategyService.create(createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all Strategy Options' })
  @ApiQuery({ name: 'ceoContextId', required: false })
  @ApiQuery({ name: 'strategyType', required: false })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
    @Query('ceoContextId') ceoContextId?: string,
  ) {
    return this.strategyService.findAll({ page, limit, ceoContextId });
  }

  @Get('ceo/:ceoContextId')
  @ApiOperation({ summary: 'Get Strategy Options by CEO Context' })
  @ApiParam({ name: 'ceoContextId' })
  async findByCEOContext(@Param('ceoContextId') ceoContextId: string) {
    return this.strategyService.findByCEOContext(ceoContextId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get Strategy Option by ID' })
  async findById(@Param('id') id: string) {
    return this.strategyService.findById(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update Strategy Option' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateStrategyOptionDto,
  ) {
    return this.strategyService.update(id, updateDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete Strategy Option' })
  async delete(@Param('id') id: string) {
    return this.strategyService.delete(id);
  }
}
