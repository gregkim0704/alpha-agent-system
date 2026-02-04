/**
 * Root Application Module
 * Follows SOLID principles with modular architecture
 */

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RepositoryModule } from '@alpha-risk/db';
import { CEOContextModule } from './modules/ceo-context/ceo-context.module';
import { MarketScenarioModule } from './modules/market-scenario/market-scenario.module';
import { StrategyOptionModule } from './modules/strategy-option/strategy-option.module';
import { SimulationModule } from './modules/simulation/simulation.module';
import { HealthModule } from './modules/health/health.module';
import { DatabaseModule } from './modules/database/database.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),

    // Database & Repositories
    DatabaseModule,
    RepositoryModule,

    // Feature Modules
    CEOContextModule,
    MarketScenarioModule,
    StrategyOptionModule,
    SimulationModule,

    // Infrastructure
    HealthModule,
  ],
})
export class AppModule {}
