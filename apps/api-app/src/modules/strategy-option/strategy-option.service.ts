/**
 * Strategy Option Service
 */

import { Injectable, NotFoundException } from '@nestjs/common';
import { strategyOptionRepository } from '@alpha-risk/db';
import { createStrategyOptionSchema, updateStrategyOptionSchema } from '@alpha-risk/validation';
import type { CreateStrategyOptionData, UpdateStrategyOptionData } from '@alpha-risk/db';
import type { StrategyType } from '@prisma/client';

interface FindAllOptions {
  page: number;
  limit: number;
  ceoContextId?: string;
}

@Injectable()
export class StrategyOptionService {
  async create(data: unknown) {
    const validated = createStrategyOptionSchema.parse(data);

    // Calculate overall risk score
    const riskProfile = validated.riskProfile;
    const overallRiskScore = (
      riskProfile.executionRisk * 0.3 +
      riskProfile.marketRisk * 0.3 +
      riskProfile.financialRisk * 0.25 +
      riskProfile.regulatoryRisk * 0.15
    );

    const createData: CreateStrategyOptionData = {
      ceoContextId: validated.ceoContextId,
      name: validated.name,
      description: validated.description,
      strategyType: validated.strategyType as StrategyType,
      resourceRequirement: validated.resourceRequirement,
      riskProfile: { ...validated.riskProfile, overallRiskScore },
      expectedOutcome: validated.expectedOutcome,
      competitiveAdvantages: validated.competitiveAdvantages,
      constraints: validated.constraints,
    };

    return strategyOptionRepository.create(createData);
  }

  async findAll(options: FindAllOptions) {
    const { page, limit, ceoContextId } = options;
    const skip = (page - 1) * limit;

    const where = ceoContextId ? { ceoContextId } : undefined;

    const [data, total] = await Promise.all([
      strategyOptionRepository.findAll({ skip, take: limit, where }),
      strategyOptionRepository.count(where),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findByCEOContext(ceoContextId: string) {
    return strategyOptionRepository.findActiveByCEOContext(ceoContextId);
  }

  async findById(id: string) {
    const strategy = await strategyOptionRepository.findById(id);
    if (!strategy) {
      throw new NotFoundException(`Strategy Option with ID ${id} not found`);
    }
    return strategy;
  }

  async findByIds(ids: string[]) {
    return strategyOptionRepository.findByIds(ids);
  }

  async update(id: string, data: unknown) {
    const validated = updateStrategyOptionSchema.parse(data);
    await this.findById(id);

    const updateData: UpdateStrategyOptionData = {};
    if (validated.name !== undefined) updateData.name = validated.name;
    if (validated.description !== undefined) updateData.description = validated.description;
    if (validated.strategyType !== undefined) updateData.strategyType = validated.strategyType as StrategyType;
    if (validated.resourceRequirement !== undefined) updateData.resourceRequirement = validated.resourceRequirement;
    if (validated.riskProfile !== undefined) updateData.riskProfile = validated.riskProfile;
    if (validated.expectedOutcome !== undefined) updateData.expectedOutcome = validated.expectedOutcome;
    if (validated.competitiveAdvantages !== undefined) updateData.competitiveAdvantages = validated.competitiveAdvantages;
    if (validated.constraints !== undefined) updateData.constraints = validated.constraints;
    if (validated.isActive !== undefined) updateData.isActive = validated.isActive;

    return strategyOptionRepository.update(id, updateData);
  }

  async delete(id: string) {
    await this.findById(id);
    await strategyOptionRepository.delete(id);
  }
}
