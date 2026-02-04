// @alpha-risk/db - Prisma Database Client
// Provides singleton PrismaClient instance with connection management

export * from './prisma.service';
export * from './repositories/base.repository';
export * from './repositories/ceo-context.repository';
export * from './repositories/market-scenario.repository';
export * from './repositories/strategy-option.repository';
export * from './repositories/simulation-result.repository';
export * from './repositories/health.repository';

// NestJS DI Module for repositories
export * from './repository.module';
