/**
 * Simulation Module
 * Core module for Game Theory-based strategic simulation
 * Integrates NashEquilibriumSolver
 */

import { Module } from '@nestjs/common';
import { SimulationController } from './simulation.controller';
import { SimulationService } from './simulation.service';
import { CEOContextModule } from '../ceo-context/ceo-context.module';
import { MarketScenarioModule } from '../market-scenario/market-scenario.module';
import { StrategyOptionModule } from '../strategy-option/strategy-option.module';

@Module({
  imports: [CEOContextModule, MarketScenarioModule, StrategyOptionModule],
  controllers: [SimulationController],
  providers: [SimulationService],
  exports: [SimulationService],
})
export class SimulationModule {}
