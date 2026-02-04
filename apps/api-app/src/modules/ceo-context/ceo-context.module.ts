/**
 * CEO Context Module
 * Manages CEO decision-maker profiles
 */

import { Module } from '@nestjs/common';
import { CEOContextController } from './ceo-context.controller';
import { CEOContextService } from './ceo-context.service';

@Module({
  controllers: [CEOContextController],
  providers: [CEOContextService],
  exports: [CEOContextService],
})
export class CEOContextModule {}
