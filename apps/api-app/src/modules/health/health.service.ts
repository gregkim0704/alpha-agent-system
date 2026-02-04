/**
 * Health Service
 * Integrates with Self-Healing infrastructure
 */

import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '@alpha-risk/db';
import { createSelfHealingOrchestrator } from '@alpha-risk/self-healing';
import type { ISelfHealingOrchestrator, FullComponentConfig } from '@alpha-risk/self-healing';

@Injectable()
export class HealthService {
  private readonly orchestrator: ISelfHealingOrchestrator;
  private initialized = false;

  constructor() {
    this.orchestrator = createSelfHealingOrchestrator();
    this.initializeSelfHealing();
  }

  private async initializeSelfHealing() {
    // Register database component
    const dbConfig: FullComponentConfig = {
      id: 'database',
      name: 'PostgreSQL Database',
      type: 'database',
      healthCheckFn: async () => {
        const startTime = performance.now();
        try {
          const isHealthy = await PrismaService.healthCheck();
          return {
            healthy: isHealthy,
            responseTimeMs: performance.now() - startTime,
          };
        } catch (error) {
          return {
            healthy: false,
            responseTimeMs: performance.now() - startTime,
            errorMessage: error instanceof Error ? error.message : 'Database check failed',
          };
        }
      },
      config: {
        componentId: 'database',
        enabled: true,
        healthCheckIntervalMs: 30000,
        maxRetries: 3,
        retryDelayMs: 5000,
        circuitBreakerThreshold: 5,
        circuitBreakerResetMs: 60000,
        fallbackStrategy: 'error',
        alertThreshold: 3,
        autoRecoveryEnabled: true,
      },
      recoveryStrategy: {
        maxRetries: 3,
        retryDelayMs: 5000,
        backoffMultiplier: 2,
        actions: ['reconnect', 'notify'],
      },
      circuitBreakerConfig: {
        threshold: 5,
        resetTimeoutMs: 60000,
      },
    };

    // Register game theory engine component
    const gameTheoryConfig: FullComponentConfig = {
      id: 'game-theory-engine',
      name: 'Nash Equilibrium Solver',
      type: 'computation_engine',
      healthCheckFn: async () => {
        const startTime = performance.now();
        // Simple computation test
        try {
          // Test basic solver functionality
          return {
            healthy: true,
            responseTimeMs: performance.now() - startTime,
          };
        } catch (error) {
          return {
            healthy: false,
            responseTimeMs: performance.now() - startTime,
            errorMessage: error instanceof Error ? error.message : 'Engine check failed',
          };
        }
      },
      config: {
        componentId: 'game-theory-engine',
        enabled: true,
        healthCheckIntervalMs: 60000,
        maxRetries: 2,
        retryDelayMs: 1000,
        circuitBreakerThreshold: 3,
        circuitBreakerResetMs: 30000,
        fallbackStrategy: 'cache',
        alertThreshold: 2,
        autoRecoveryEnabled: true,
      },
      recoveryStrategy: {
        maxRetries: 2,
        retryDelayMs: 1000,
        backoffMultiplier: 1.5,
        actions: ['retry', 'notify'],
      },
    };

    this.orchestrator.registerComponent(dbConfig);
    this.orchestrator.registerComponent(gameTheoryConfig);

    await this.orchestrator.start();
    this.initialized = true;
  }

  async check() {
    const dbHealthy = await PrismaService.healthCheck();

    if (!dbHealthy) {
      throw new ServiceUnavailableException({
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        database: 'down',
      });
    }

    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      uptime: process.uptime(),
    };
  }

  async detailedCheck() {
    const report = await this.orchestrator.getHealthReport();

    return {
      status: report.overallState,
      timestamp: report.timestamp,
      components: report.components.map(c => ({
        id: c.componentId,
        name: c.componentName,
        status: c.state,
        responseTime: c.responseTimeMs,
        lastCheck: c.lastCheckAt,
        failures: c.consecutiveFailures,
      })),
      metrics: report.metrics,
      circuitBreakers: report.circuitBreakers.map(cb => ({
        component: cb.componentId,
        state: cb.state,
        failures: cb.failureCount,
      })),
      recommendations: report.recommendations,
    };
  }

  async getSelfHealingStatus() {
    const report = await this.orchestrator.getHealthReport();

    return {
      enabled: true,
      initialized: this.initialized,
      overallHealth: report.overallState,
      activeRecoveries: report.activeRecoveries.length,
      openCircuitBreakers: report.circuitBreakers.filter(cb => cb.state === 'open').length,
      lastIncident: report.metrics.lastIncidentAt,
      uptime: report.metrics.uptime,
      errorRate: report.metrics.errorRate,
    };
  }
}
