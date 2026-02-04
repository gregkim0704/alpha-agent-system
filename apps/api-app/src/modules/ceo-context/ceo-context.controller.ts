/**
 * CEO Context Controller
 * REST API endpoints for CEO Context management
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
import { CEOContextService } from './ceo-context.service';
import { CreateCEOContextDto, UpdateCEOContextDto } from './dto/ceo-context.dto';

@ApiTags('ceo-context')
@Controller('ceo-context')
export class CEOContextController {
  constructor(private readonly ceoContextService: CEOContextService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new CEO Context' })
  @ApiResponse({ status: 201, description: 'CEO Context created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  async create(@Body() createDto: CreateCEOContextDto) {
    return this.ceoContextService.create(createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all CEO Contexts with pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'List of CEO Contexts' })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    return this.ceoContextService.findAll({ page, limit });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get CEO Context by ID' })
  @ApiParam({ name: 'id', description: 'CEO Context UUID' })
  @ApiResponse({ status: 200, description: 'CEO Context found' })
  @ApiResponse({ status: 404, description: 'CEO Context not found' })
  async findById(@Param('id') id: string) {
    return this.ceoContextService.findById(id);
  }

  @Get(':id/with-relations')
  @ApiOperation({ summary: 'Get CEO Context with related strategies and simulations' })
  @ApiParam({ name: 'id', description: 'CEO Context UUID' })
  @ApiResponse({ status: 200, description: 'CEO Context with relations' })
  async findByIdWithRelations(@Param('id') id: string) {
    return this.ceoContextService.findByIdWithRelations(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update CEO Context' })
  @ApiParam({ name: 'id', description: 'CEO Context UUID' })
  @ApiResponse({ status: 200, description: 'CEO Context updated' })
  @ApiResponse({ status: 404, description: 'CEO Context not found' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateCEOContextDto,
  ) {
    return this.ceoContextService.update(id, updateDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete CEO Context' })
  @ApiParam({ name: 'id', description: 'CEO Context UUID' })
  @ApiResponse({ status: 204, description: 'CEO Context deleted' })
  @ApiResponse({ status: 404, description: 'CEO Context not found' })
  async delete(@Param('id') id: string) {
    return this.ceoContextService.delete(id);
  }
}
