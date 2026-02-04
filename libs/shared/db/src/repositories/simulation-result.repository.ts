import { SimulationResult, Prisma, PrismaClient } from '@prisma/client';
import { BaseRepository, FindOptions } from './base.repository';

export interface CreateSimulationResultData {
  ceoContextId: string;
  marketScenarioId: string;
  strategyOptionIds: string[];
  payoffMatrix: Prisma.InputJsonValue;
  nashEquilibrium: Prisma.InputJsonValue;
  recommendations: Prisma.InputJsonValue;
  sensitivityAnalysis: Prisma.InputJsonValue;
  simulationMetadata: Prisma.InputJsonValue;
  summary: string;
}

/**
 * Simulation Result Repository
 * Follows Single Responsibility Principle
 * Note: Simulation results are immutable (no update method)
 *
 * Supports both singleton pattern (backward compatibility) and NestJS DI injection.
 * For DI usage, inject via constructor: constructor(prismaClient: PrismaClient)
 */
export class SimulationResultRepository extends BaseRepository<
  SimulationResult,
  CreateSimulationResultData,
  never
> {
  constructor(prismaClient?: PrismaClient) {
    super(prismaClient);
  }

  async findById(id: string): Promise<SimulationResult | null> {
    return this.prisma.simulationResult.findUnique({
      where: { id },
    });
  }

  async findByIdWithRelations(id: string): Promise<SimulationResult & {
    ceoContext: unknown;
    marketScenario: unknown;
    strategyOptions: unknown[];
  } | null> {
    return this.prisma.simulationResult.findUnique({
      where: { id },
      include: {
        ceoContext: true,
        marketScenario: true,
        strategyOptions: {
          include: {
            strategyOption: true,
          },
        },
      },
    });
  }

  async findByCEOContext(ceoContextId: string): Promise<SimulationResult[]> {
    return this.prisma.simulationResult.findMany({
      where: { ceoContextId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByMarketScenario(marketScenarioId: string): Promise<SimulationResult[]> {
    return this.prisma.simulationResult.findMany({
      where: { marketScenarioId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findRecent(limit: number = 10): Promise<SimulationResult[]> {
    return this.prisma.simulationResult.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        ceoContext: { select: { name: true } },
        marketScenario: { select: { name: true } },
      },
    });
  }

  async findAll(options?: FindOptions): Promise<SimulationResult[]> {
    return this.prisma.simulationResult.findMany({
      skip: options?.skip,
      take: options?.take,
      orderBy: options?.orderBy ?? { createdAt: 'desc' },
      where: options?.where as Prisma.SimulationResultWhereInput,
    });
  }

  async create(data: CreateSimulationResultData): Promise<SimulationResult> {
    const { strategyOptionIds, ...simulationData } = data;

    return this.withTransaction(async (tx) => {
      const result = await tx.simulationResult.create({
        data: simulationData,
      });

      // Create junction table entries
      await tx.simulationResultStrategyOption.createMany({
        data: strategyOptionIds.map((strategyOptionId) => ({
          simulationResultId: result.id,
          strategyOptionId,
        })),
      });

      return result;
    });
  }

  async update(_id: string, _data: never): Promise<SimulationResult> {
    throw new Error('Simulation results are immutable and cannot be updated');
  }

  async delete(id: string): Promise<void> {
    await this.prisma.simulationResult.delete({
      where: { id },
    });
  }

  async count(where?: Record<string, unknown>): Promise<number> {
    return this.prisma.simulationResult.count({
      where: where as Prisma.SimulationResultWhereInput,
    });
  }
}

export const simulationResultRepository = new SimulationResultRepository();
