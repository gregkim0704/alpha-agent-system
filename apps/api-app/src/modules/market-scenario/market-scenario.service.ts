/**
 * Market Scenario Service
 */

import { Injectable, NotFoundException } from '@nestjs/common';
import { marketScenarioRepository } from '@alpha-risk/db';
import { createMarketScenarioSchema, updateMarketScenarioSchema } from '@alpha-risk/validation';
import type { CreateMarketScenarioData, UpdateMarketScenarioData } from '@alpha-risk/db';
import { v4 as uuid } from 'uuid';

interface PaginationOptions {
  page: number;
  limit: number;
}

@Injectable()
export class MarketScenarioService {
  async create(data: unknown) {
    const validated = createMarketScenarioSchema.parse(data);

    // Add UUIDs to competitors
    const competitorsWithIds = validated.competitors.map(c => ({
      ...c,
      id: uuid(),
    }));

    const createData: CreateMarketScenarioData = {
      name: validated.name,
      description: validated.description,
      macroeconomicIndicators: validated.macroeconomicIndicators,
      competitors: competitorsWithIds,
      marketConditions: validated.marketConditions,
      probabilityWeight: validated.probabilityWeight,
      timeframe: validated.timeframe,
      metadata: validated.metadata,
    };

    return marketScenarioRepository.create(createData);
  }

  async findAll(options: PaginationOptions) {
    const { page, limit } = options;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      marketScenarioRepository.findAll({ skip, take: limit }),
      marketScenarioRepository.count(),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findById(id: string) {
    const scenario = await marketScenarioRepository.findById(id);
    if (!scenario) {
      throw new NotFoundException(`Market Scenario with ID ${id} not found`);
    }
    return scenario;
  }

  async update(id: string, data: unknown) {
    const validated = updateMarketScenarioSchema.parse(data);
    await this.findById(id);

    const updateData: UpdateMarketScenarioData = {};
    if (validated.name !== undefined) updateData.name = validated.name;
    if (validated.description !== undefined) updateData.description = validated.description;
    if (validated.macroeconomicIndicators !== undefined) {
      updateData.macroeconomicIndicators = validated.macroeconomicIndicators;
    }
    if (validated.competitors !== undefined) updateData.competitors = validated.competitors;
    if (validated.marketConditions !== undefined) updateData.marketConditions = validated.marketConditions;
    if (validated.probabilityWeight !== undefined) updateData.probabilityWeight = validated.probabilityWeight;
    if (validated.timeframe !== undefined) updateData.timeframe = validated.timeframe;
    if (validated.metadata !== undefined) updateData.metadata = validated.metadata;

    return marketScenarioRepository.update(id, updateData);
  }

  async delete(id: string) {
    await this.findById(id);
    await marketScenarioRepository.delete(id);
  }
}
