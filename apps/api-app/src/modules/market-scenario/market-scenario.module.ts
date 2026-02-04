/**
 * Market Scenario Module
 */

import { Module } from '@nestjs/common';
import { MarketScenarioController } from './market-scenario.controller';
import { MarketScenarioService } from './market-scenario.service';

@Module({
  controllers: [MarketScenarioController],
  providers: [MarketScenarioService],
  exports: [MarketScenarioService],
})
export class MarketScenarioModule {}
