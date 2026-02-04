import {
  HealthCheck,
  RecoveryAction,
  CircuitBreakerState,
  HealthState,
  ComponentType,
  ActionType,
  CircuitState,
  Prisma,
  PrismaClient
} from '@prisma/client';
import { prisma } from '../prisma.service';

/**
 * Health Repository
 * Manages self-healing infrastructure data
 * Follows Single Responsibility Principle
 *
 * Supports both singleton pattern (backward compatibility) and NestJS DI injection.
 * For DI usage, inject via constructor: constructor(prismaClient: PrismaClient)
 */
export class HealthRepository {
  private readonly prismaClient: PrismaClient;

  constructor(prismaClient?: PrismaClient) {
    this.prismaClient = prismaClient ?? prisma;
  }

  // HealthCheck operations
  async findHealthCheck(componentId: string): Promise<HealthCheck | null> {
    return this.prismaClient.healthCheck.findUnique({
      where: { componentId },
    });
  }

  async findAllHealthChecks(): Promise<HealthCheck[]> {
    return this.prismaClient.healthCheck.findMany({
      orderBy: { lastCheckAt: 'desc' },
    });
  }

  async findUnhealthyComponents(): Promise<HealthCheck[]> {
    return this.prismaClient.healthCheck.findMany({
      where: {
        state: { in: ['degraded', 'unhealthy'] },
      },
      orderBy: { consecutiveFailures: 'desc' },
    });
  }

  async upsertHealthCheck(data: {
    componentId: string;
    componentType: ComponentType;
    componentName: string;
    state: HealthState;
    responseTimeMs: number;
    errorMessage?: string | null;
    consecutiveFailures: number;
    metadata?: Prisma.InputJsonValue;
  }): Promise<HealthCheck> {
    return this.prismaClient.healthCheck.upsert({
      where: { componentId: data.componentId },
      update: {
        state: data.state,
        lastCheckAt: new Date(),
        responseTimeMs: data.responseTimeMs,
        errorMessage: data.errorMessage,
        consecutiveFailures: data.consecutiveFailures,
        metadata: data.metadata,
      },
      create: data,
    });
  }

  // RecoveryAction operations
  async createRecoveryAction(data: {
    componentId: string;
    actionType: ActionType;
    attemptNumber: number;
  }): Promise<RecoveryAction> {
    return this.prismaClient.recoveryAction.create({ data });
  }

  async completeRecoveryAction(
    id: string,
    success: boolean,
    errorMessage?: string
  ): Promise<RecoveryAction> {
    return this.prismaClient.recoveryAction.update({
      where: { id },
      data: {
        completedAt: new Date(),
        success,
        errorMessage,
      },
    });
  }

  async findRecentRecoveryActions(
    componentId: string,
    limit: number = 10
  ): Promise<RecoveryAction[]> {
    return this.prismaClient.recoveryAction.findMany({
      where: { componentId },
      orderBy: { triggeredAt: 'desc' },
      take: limit,
    });
  }

  async findActiveRecoveries(): Promise<RecoveryAction[]> {
    return this.prismaClient.recoveryAction.findMany({
      where: { completedAt: null },
      orderBy: { triggeredAt: 'desc' },
    });
  }

  // CircuitBreakerState operations
  async findCircuitBreaker(componentId: string): Promise<CircuitBreakerState | null> {
    return this.prismaClient.circuitBreakerState.findUnique({
      where: { componentId },
    });
  }

  async findAllCircuitBreakers(): Promise<CircuitBreakerState[]> {
    return this.prismaClient.circuitBreakerState.findMany();
  }

  async findOpenCircuitBreakers(): Promise<CircuitBreakerState[]> {
    return this.prismaClient.circuitBreakerState.findMany({
      where: { state: 'open' },
    });
  }

  async upsertCircuitBreaker(data: {
    componentId: string;
    state: CircuitState;
    failureCount: number;
    successCount: number;
    lastFailureAt?: Date | null;
    nextRetryAt?: Date | null;
    threshold?: number;
    resetTimeoutMs?: number;
  }): Promise<CircuitBreakerState> {
    return this.prismaClient.circuitBreakerState.upsert({
      where: { componentId: data.componentId },
      update: {
        state: data.state,
        failureCount: data.failureCount,
        successCount: data.successCount,
        lastFailureAt: data.lastFailureAt,
        nextRetryAt: data.nextRetryAt,
      },
      create: {
        componentId: data.componentId,
        state: data.state,
        failureCount: data.failureCount,
        successCount: data.successCount,
        lastFailureAt: data.lastFailureAt,
        nextRetryAt: data.nextRetryAt,
        threshold: data.threshold ?? 5,
        resetTimeoutMs: data.resetTimeoutMs ?? 30000,
      },
    });
  }

  async resetCircuitBreaker(componentId: string): Promise<CircuitBreakerState> {
    return this.prismaClient.circuitBreakerState.update({
      where: { componentId },
      data: {
        state: 'closed',
        failureCount: 0,
        successCount: 0,
        lastFailureAt: null,
        nextRetryAt: null,
      },
    });
  }
}

export const healthRepository = new HealthRepository();
