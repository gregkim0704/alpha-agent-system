/**
 * Database Module
 * Provides Prisma client as a NestJS provider
 */

import { Module, Global, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '@alpha-risk/db';

/**
 * NestJS wrapper for PrismaService
 */
class PrismaProvider implements OnModuleInit, OnModuleDestroy {
  private readonly prismaService = PrismaService;

  async onModuleInit() {
    await this.prismaService.connect();
  }

  async onModuleDestroy() {
    await this.prismaService.disconnect();
  }

  getClient() {
    return this.prismaService.getInstance();
  }
}

export const PRISMA_SERVICE = 'PRISMA_SERVICE';

@Global()
@Module({
  providers: [
    {
      provide: PRISMA_SERVICE,
      useFactory: () => {
        const provider = new PrismaProvider();
        return provider.getClient();
      },
    },
  ],
  exports: [PRISMA_SERVICE],
})
export class DatabaseModule {}
