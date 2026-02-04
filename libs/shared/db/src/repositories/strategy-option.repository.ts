import { StrategyOption, StrategyType, Prisma, PrismaClient } from '@prisma/client';
import { BaseRepository, FindOptions } from './base.repository';

export interface CreateStrategyOptionData {
  ceoContextId: string;
  name: string;
  description: string;
  strategyType: StrategyType;
  resourceRequirement: Prisma.InputJsonValue;
  riskProfile: Prisma.InputJsonValue;
  expectedOutcome: Prisma.InputJsonValue;
  competitiveAdvantages: string[];
  constraints: string[];
}

export interface UpdateStrategyOptionData {
  name?: string;
  description?: string;
  strategyType?: StrategyType;
  resourceRequirement?: Prisma.InputJsonValue;
  riskProfile?: Prisma.InputJsonValue;
  expectedOutcome?: Prisma.InputJsonValue;
  competitiveAdvantages?: string[];
  constraints?: string[];
  isActive?: boolean;
}

/**
 * Strategy Option Repository
 * Follows Single Responsibility Principle
 *
 * Supports both singleton pattern (backward compatibility) and NestJS DI injection.
 * For DI usage, inject via constructor: constructor(prismaClient: PrismaClient)
 */
export class StrategyOptionRepository extends BaseRepository<
  StrategyOption,
  CreateStrategyOptionData,
  UpdateStrategyOptionData
> {
  constructor(prismaClient?: PrismaClient) {
    super(prismaClient);
  }

  async findById(id: string): Promise<StrategyOption | null> {
    return this.prisma.strategyOption.findUnique({
      where: { id },
    });
  }

  async findByIds(ids: string[]): Promise<StrategyOption[]> {
    return this.prisma.strategyOption.findMany({
      where: {
        id: { in: ids },
      },
    });
  }

  async findByCEOContext(ceoContextId: string): Promise<StrategyOption[]> {
    return this.prisma.strategyOption.findMany({
      where: { ceoContextId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findActiveByCEOContext(ceoContextId: string): Promise<StrategyOption[]> {
    return this.prisma.strategyOption.findMany({
      where: {
        ceoContextId,
        isActive: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByType(strategyType: StrategyType): Promise<StrategyOption[]> {
    return this.prisma.strategyOption.findMany({
      where: { strategyType },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findAll(options?: FindOptions): Promise<StrategyOption[]> {
    return this.prisma.strategyOption.findMany({
      skip: options?.skip,
      take: options?.take,
      orderBy: options?.orderBy ?? { createdAt: 'desc' },
      where: options?.where as Prisma.StrategyOptionWhereInput,
    });
  }

  async create(data: CreateStrategyOptionData): Promise<StrategyOption> {
    return this.prisma.strategyOption.create({ data });
  }

  async update(id: string, data: UpdateStrategyOptionData): Promise<StrategyOption> {
    return this.prisma.strategyOption.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.strategyOption.delete({
      where: { id },
    });
  }

  async softDelete(id: string): Promise<StrategyOption> {
    return this.prisma.strategyOption.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async count(where?: Record<string, unknown>): Promise<number> {
    return this.prisma.strategyOption.count({
      where: where as Prisma.StrategyOptionWhereInput,
    });
  }
}

export const strategyOptionRepository = new StrategyOptionRepository();
