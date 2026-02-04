/**
 * CEO Context Service
 * Business logic for CEO Context management
 * Follows Single Responsibility Principle
 */

import { Injectable, NotFoundException } from '@nestjs/common';
import { ceoContextRepository } from '@alpha-risk/db';
import { createCEOContextSchema, updateCEOContextSchema } from '@alpha-risk/validation';
import type { CreateCEOContextData, UpdateCEOContextData } from '@alpha-risk/db';

interface PaginationOptions {
  page: number;
  limit: number;
}

@Injectable()
export class CEOContextService {
  async create(data: unknown) {
    // Validate with Zod
    const validated = createCEOContextSchema.parse(data);

    // Transform to repository format
    const createData: CreateCEOContextData = {
      name: validated.name,
      organizationId: validated.organizationId,
      riskTolerance: validated.riskTolerance,
      availableAssets: validated.availableAssets,
      decisionHorizon: validated.decisionHorizon,
      industryExpertise: validated.industryExpertise,
      strategicPriorities: validated.strategicPriorities,
    };

    return ceoContextRepository.create(createData);
  }

  async findAll(options: PaginationOptions) {
    const { page, limit } = options;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      ceoContextRepository.findAll({ skip, take: limit }),
      ceoContextRepository.count(),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(id: string) {
    const context = await ceoContextRepository.findById(id);

    if (!context) {
      throw new NotFoundException(`CEO Context with ID ${id} not found`);
    }

    return context;
  }

  async findByIdWithRelations(id: string) {
    const context = await ceoContextRepository.findByIdWithRelations(id);

    if (!context) {
      throw new NotFoundException(`CEO Context with ID ${id} not found`);
    }

    return context;
  }

  async update(id: string, data: unknown) {
    // Validate with Zod
    const validated = updateCEOContextSchema.parse(data);

    // Check if exists
    await this.findById(id);

    // Transform to repository format
    const updateData: UpdateCEOContextData = {};

    if (validated.name !== undefined) updateData.name = validated.name;
    if (validated.riskTolerance !== undefined) updateData.riskTolerance = validated.riskTolerance;
    if (validated.availableAssets !== undefined) updateData.availableAssets = validated.availableAssets;
    if (validated.decisionHorizon !== undefined) updateData.decisionHorizon = validated.decisionHorizon;
    if (validated.industryExpertise !== undefined) updateData.industryExpertise = validated.industryExpertise;
    if (validated.strategicPriorities !== undefined) updateData.strategicPriorities = validated.strategicPriorities;

    return ceoContextRepository.update(id, updateData);
  }

  async delete(id: string) {
    // Check if exists
    await this.findById(id);

    await ceoContextRepository.delete(id);
  }
}
