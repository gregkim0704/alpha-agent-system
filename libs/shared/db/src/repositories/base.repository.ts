import { PrismaClient } from '@prisma/client';
import { prisma } from '../prisma.service';

/**
 * Base Repository Interface
 * Follows Interface Segregation Principle (ISP)
 */
export interface IRepository<T, CreateInput, UpdateInput> {
  findById(id: string): Promise<T | null>;
  findAll(options?: FindOptions): Promise<T[]>;
  create(data: CreateInput): Promise<T>;
  update(id: string, data: UpdateInput): Promise<T>;
  delete(id: string): Promise<void>;
  count(where?: Record<string, unknown>): Promise<number>;
}

export interface FindOptions {
  skip?: number;
  take?: number;
  orderBy?: Record<string, 'asc' | 'desc'>;
  where?: Record<string, unknown>;
}

/**
 * Repository injection tokens for NestJS DI
 */
export const REPOSITORY_TOKENS = {
  CEO_CONTEXT: 'CEO_CONTEXT_REPOSITORY',
  MARKET_SCENARIO: 'MARKET_SCENARIO_REPOSITORY',
  STRATEGY_OPTION: 'STRATEGY_OPTION_REPOSITORY',
  SIMULATION_RESULT: 'SIMULATION_RESULT_REPOSITORY',
  HEALTH: 'HEALTH_REPOSITORY',
} as const;

/**
 * Abstract Base Repository
 * Follows Open/Closed Principle (OCP) - open for extension, closed for modification
 * Follows Dependency Inversion Principle (DIP) - depends on abstractions
 *
 * Supports both singleton pattern (backward compatibility) and NestJS DI injection.
 * For DI, inject PrismaClient via constructor. For singleton, uses default prisma instance.
 */
export abstract class BaseRepository<T, CreateInput, UpdateInput>
  implements IRepository<T, CreateInput, UpdateInput> {

  protected readonly prisma: PrismaClient;

  constructor(prismaClient?: PrismaClient) {
    this.prisma = prismaClient ?? prisma;
  }

  abstract findById(id: string): Promise<T | null>;
  abstract findAll(options?: FindOptions): Promise<T[]>;
  abstract create(data: CreateInput): Promise<T>;
  abstract update(id: string, data: UpdateInput): Promise<T>;
  abstract delete(id: string): Promise<void>;
  abstract count(where?: Record<string, unknown>): Promise<number>;

  /**
   * Transaction wrapper for complex operations
   */
  protected async withTransaction<R>(
    operation: (tx: Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>) => Promise<R>
  ): Promise<R> {
    return this.prisma.$transaction(operation);
  }
}
