import { CEOContext, Prisma, PrismaClient } from '@prisma/client';
import { BaseRepository, FindOptions } from './base.repository';

export interface CreateCEOContextData {
  name: string;
  organizationId: string;
  riskTolerance: Prisma.InputJsonValue;
  availableAssets: Prisma.InputJsonValue;
  decisionHorizon: 'short' | 'medium' | 'long';
  industryExpertise: string[];
  strategicPriorities: string[];
}

export interface UpdateCEOContextData {
  name?: string;
  riskTolerance?: Prisma.InputJsonValue;
  availableAssets?: Prisma.InputJsonValue;
  decisionHorizon?: 'short' | 'medium' | 'long';
  industryExpertise?: string[];
  strategicPriorities?: string[];
}

/**
 * CEO Context Repository
 * Follows Single Responsibility Principle - handles only CEO Context data access
 *
 * Supports both singleton pattern (backward compatibility) and NestJS DI injection.
 * For DI usage, inject via constructor: constructor(prismaClient: PrismaClient)
 */
export class CEOContextRepository extends BaseRepository<
  CEOContext,
  CreateCEOContextData,
  UpdateCEOContextData
> {
  constructor(prismaClient?: PrismaClient) {
    super(prismaClient);
  }

  async findById(id: string): Promise<CEOContext | null> {
    return this.prisma.cEOContext.findUnique({
      where: { id },
    });
  }

  async findByIdWithRelations(id: string): Promise<CEOContext & {
    strategyOptions: unknown[];
    simulationResults: unknown[];
  } | null> {
    return this.prisma.cEOContext.findUnique({
      where: { id },
      include: {
        strategyOptions: true,
        simulationResults: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });
  }

  async findByOrganization(organizationId: string): Promise<CEOContext[]> {
    return this.prisma.cEOContext.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findAll(options?: FindOptions): Promise<CEOContext[]> {
    return this.prisma.cEOContext.findMany({
      skip: options?.skip,
      take: options?.take,
      orderBy: options?.orderBy ?? { createdAt: 'desc' },
      where: options?.where as Prisma.CEOContextWhereInput,
    });
  }

  async create(data: CreateCEOContextData): Promise<CEOContext> {
    return this.prisma.cEOContext.create({
      data: {
        ...data,
        decisionHorizon: data.decisionHorizon,
      },
    });
  }

  async update(id: string, data: UpdateCEOContextData): Promise<CEOContext> {
    return this.prisma.cEOContext.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.cEOContext.delete({
      where: { id },
    });
  }

  async count(where?: Record<string, unknown>): Promise<number> {
    return this.prisma.cEOContext.count({
      where: where as Prisma.CEOContextWhereInput,
    });
  }
}

export const ceoContextRepository = new CEOContextRepository();
