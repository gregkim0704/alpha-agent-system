/**
 * Strategy Option Module
 */

import { Module } from '@nestjs/common';
import { StrategyOptionController } from './strategy-option.controller';
import { StrategyOptionService } from './strategy-option.service';

@Module({
  controllers: [StrategyOptionController],
  providers: [StrategyOptionService],
  exports: [StrategyOptionService],
})
export class StrategyOptionModule {}
