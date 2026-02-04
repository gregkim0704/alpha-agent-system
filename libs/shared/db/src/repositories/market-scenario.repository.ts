import { MarketScenario, Prisma, PrismaClient } from '@prisma/client';
import { BaseRepository, FindOptions } from './base.repository';

export interface CreateMarketScenarioData {
  name: string;
  description: string;
  macroeconomicIndicators: Prisma.InputJsonValue;
  competitors: Prisma.InputJsonValue;
  marketConditions: Prisma.InputJsonValue;
  probabilityWeight: number;
  timeframe: string;
  metadata?: Prisma.InputJsonValue;
}

export interface UpdateMarketScenarioData {
  name?: string;
  description?: string;
  macroeconomicIndicators?: Prisma.InputJsonValue;
  competitors?: Prisma.InputJsonValue;
  marketConditions?: Prisma.InputJsonValue;
  probabilityWeight?: number;
  timeframe?: string;
  metadata?: Prisma.InputJsonValue;
}

/**
 * Market Scenario Repository
 * Follows Single Responsibility Principle
 *
 * Supports both singleton pattern (backward compatibility) and NestJS DI injection.
 * For DI usage, inject via constructor: constructor(prismaClient: PrismaClient)
 */
export class MarketScenarioRepository extends BaseRepository<
  MarketScenario,
  CreateMarketScenarioData,
  UpdateMarketScenarioData
> {
  constructor(prismaClient?: PrismaClient) {
    super(prismaClient);
  }

  async findById(id: string): Promise<MarketScenario | null> {
    return this.prisma.marketScenario.findUnique({
      where: { id },
    });
  }

  async findByIdWithSimulations(id: string): Promise<MarketScenario & {
    simulationResults: unknown[];
  } | null> {
    return this.prisma.marketScenario.findUnique({
      where: { id },
      include: {
        simulationResults: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });
  }

  async findAll(options?: FindOptions): Promise<MarketScenario[]> {
    return this.prisma.marketScenario.findMany({
      skip: options?.skip,
      take: options?.take,
      orderBy: options?.orderBy ?? { createdAt: 'desc' },
      where: options?.where as Prisma.MarketScenarioWhereInput,
    });
  }

  async findByProbabilityRange(min: number, max: number): Promise<MarketScenario[]> {
    return this.prisma.marketScenario.findMany({
      where: {
        probabilityWeight: {
          gte: min,
          lte: max,
        },
      },
      orderBy: { probabilityWeight: 'desc' },
    });
  }

  async create(data: CreateMarketScenarioData): Promise<MarketScenario> {
    return this.prisma.marketScenario.create({ data });
  }

  async update(id: string, data: UpdateMarketScenarioData): Promise<MarketScenario> {
    return this.prisma.marketScenario.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.marketScenario.delete({
      where: { id },
    });
  }

  async count(where?: Record<string, unknown>): Promise<number> {
    return this.prisma.marketScenario.count({
      where: where as Prisma.MarketScenarioWhereInput,
    });
  }
}

export const marketScenarioRepository = new MarketScenarioRepository();
