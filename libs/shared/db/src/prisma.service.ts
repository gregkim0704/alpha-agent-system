import { PrismaClient } from '@prisma/client';

/**
 * Singleton PrismaClient with connection management
 * Follows Single Responsibility Principle (SRP)
 */
class PrismaService {
  private static instance: PrismaClient | null = null;
  private static isConnected = false;

  private constructor() {
    // Private constructor for singleton
  }

  static getInstance(): PrismaClient {
    if (!PrismaService.instance) {
      PrismaService.instance = new PrismaClient({
        log: process.env.NODE_ENV === 'development'
          ? ['query', 'info', 'warn', 'error']
          : ['error'],
      });
    }
    return PrismaService.instance;
  }

  static async connect(): Promise<void> {
    if (PrismaService.isConnected) return;

    const client = PrismaService.getInstance();
    await client.$connect();
    PrismaService.isConnected = true;
  }

  static async disconnect(): Promise<void> {
    if (!PrismaService.isConnected || !PrismaService.instance) return;

    await PrismaService.instance.$disconnect();
    PrismaService.isConnected = false;
    PrismaService.instance = null;
  }

  static async healthCheck(): Promise<boolean> {
    try {
      const client = PrismaService.getInstance();
      await client.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}

export const prisma = PrismaService.getInstance();
export { PrismaService };
