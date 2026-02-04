/**
 * Repository Module
 * Provides all repositories as NestJS DI providers
 *
 * This module enables proper dependency injection for repositories,
 * improving testability by allowing easy mocking of dependencies.
 *
 * Usage:
 * 1. Import RepositoryModule in your feature module
 * 2. Inject repositories using @Inject(REPOSITORY_TOKENS.XXX)
 *
 * Example:
 * constructor(
 *   @Inject(REPOSITORY_TOKENS.CEO_CONTEXT)
 *   private readonly ceoContextRepo: CEOContextRepository
 * ) {}
 */

import { Module, Global } from '@nestjs/common';
import { REPOSITORY_TOKENS } from './repositories/base.repository';
import { CEOContextRepository } from './repositories/ceo-context.repository';
import { MarketScenarioRepository } from './repositories/market-scenario.repository';
import { StrategyOptionRepository } from './repositories/strategy-option.repository';
import { SimulationResultRepository } from './repositories/simulation-result.repository';
import { HealthRepository } from './repositories/health.repository';
import { prisma } from './prisma.service';

/**
 * Factory functions for creating repository instances
 * These allow injecting a custom PrismaClient for testing
 */
const repositoryProviders = [
  {
    provide: REPOSITORY_TOKENS.CEO_CONTEXT,
    useFactory: () => new CEOContextRepository(prisma),
  },
  {
    provide: REPOSITORY_TOKENS.MARKET_SCENARIO,
    useFactory: () => new MarketScenarioRepository(prisma),
  },
  {
    provide: REPOSITORY_TOKENS.STRATEGY_OPTION,
    useFactory: () => new StrategyOptionRepository(prisma),
  },
  {
    provide: REPOSITORY_TOKENS.SIMULATION_RESULT,
    useFactory: () => new SimulationResultRepository(prisma),
  },
  {
    provide: REPOSITORY_TOKENS.HEALTH,
    useFactory: () => new HealthRepository(prisma),
  },
];

@Global()
@Module({
  providers: repositoryProviders,
  exports: Object.values(REPOSITORY_TOKENS),
})
export class RepositoryModule {}

/**
 * Re-export tokens for convenience
 */
export { REPOSITORY_TOKENS };
