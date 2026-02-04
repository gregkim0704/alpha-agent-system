/**
 * Self-Healing Orchestrator Service
 * Coordinates all self-healing components for autonomous system recovery
 *
 * SOLID Principles:
 * - SRP: Orchestrates self-healing workflow
 * - OCP: Extensible via pluggable components
 * - DIP: Depends on interfaces, not implementations
 */

import type { HealthState, SystemHealthReport, HealthMetrics } from '@alpha-risk/types';
import type {
  ISelfHealingOrchestrator,
  IHealthMonitor,
  ICircuitBreaker,
  IRecoveryManager,
  FullComponentConfig,
  CircuitState,
} from '../interfaces/self-healing.interface';
import { HealthMonitor } from './health-monitor.service';
import { CircuitBreaker } from './circuit-breaker.service';
import { RecoveryManager } from './recovery-manager.service';

/**
 * Self-Healing Orchestrator Implementation
 */
export class SelfHealingOrchestrator implements ISelfHealingOrchestrator {
  private readonly healthMonitor: IHealthMonitor & { stopAll: () => void };
  private readonly circuitBreaker: ICircuitBreaker & {
    initializeCircuit: (id: string, config?: { threshold: number; resetTimeoutMs: number }) => void;
    removeCircuit: (id: string) => void;
  };
  private readonly recoveryManager: IRecoveryManager;
  private readonly components: Map<string, FullComponentConfig> = new Map();
  private isRunning = false;
  private startTime: Date | null = null;
  private lastIncidentAt: Date | null = null;
  private healthChangeUnsubscribe: (() => void) | null = null;
  private circuitChangeUnsubscribe: (() => void) | null = null;

  constructor(
    healthMonitor?: IHealthMonitor,
    circuitBreaker?: ICircuitBreaker,
    recoveryManager?: IRecoveryManager
  ) {
    this.healthMonitor = (healthMonitor ?? new HealthMonitor()) as IHealthMonitor & { stopAll: () => void };
    this.circuitBreaker = (circuitBreaker ?? new CircuitBreaker()) as ICircuitBreaker & {
      initializeCircuit: (id: string, config?: { threshold: number; resetTimeoutMs: number }) => void;
      removeCircuit: (id: string) => void;
    };
    this.recoveryManager = recoveryManager ?? new RecoveryManager();
  }

  /**
   * Start the self-healing system
   */
  async start(): Promise<void> {
    if (this.isRunning) return;

    this.isRunning = true;
    this.startTime = new Date();

    // Subscribe to health state changes
    this.healthChangeUnsubscribe = this.healthMonitor.onHealthChange(
      this.handleHealthChange.bind(this)
    );

    // Subscribe to circuit state changes
    this.circuitChangeUnsubscribe = this.circuitBreaker.onStateChange(
      this.handleCircuitChange.bind(this)
    );

    // Perform initial health check
    await this.healthMonitor.checkAllHealth();

    console.log('[SelfHealing] Orchestrator started');
  }

  /**
   * Stop the self-healing system
   */
  async stop(): Promise<void> {
    if (!this.isRunning) return;

    this.isRunning = false;

    // Unsubscribe from events
    this.healthChangeUnsubscribe?.();
    this.circuitChangeUnsubscribe?.();

    // Stop health monitor
    this.healthMonitor.stopAll();

    // Cancel any active recoveries
    for (const componentId of this.components.keys()) {
      if (this.recoveryManager.isRecovering(componentId)) {
        this.recoveryManager.cancelRecovery(componentId);
      }
    }

    console.log('[SelfHealing] Orchestrator stopped');
  }

  /**
   * Get comprehensive system health report
   */
  async getHealthReport(): Promise<SystemHealthReport> {
    const healthChecks = await this.healthMonitor.checkAllHealth();
    const circuitBreakers = Array.from(this.components.keys())
      .map(id => this.circuitBreaker.getState(id))
      .filter((state): state is NonNullable<typeof state> => state !== null);

    const overallState = this.determineOverallState(healthChecks);
    const metrics = this.calculateMetrics(healthChecks);
    const activeRecoveries = this.getActiveRecoveries();
    const recommendations = this.generateRecommendations(healthChecks, circuitBreakers);

    return {
      timestamp: new Date(),
      overallState,
      components: healthChecks,
      metrics,
      activeRecoveries,
      circuitBreakers,
      recommendations,
    };
  }

  /**
   * Register a component with full self-healing capabilities
   */
  registerComponent(config: FullComponentConfig): void {
    this.components.set(config.id, config);

    // Register with health monitor
    this.healthMonitor.registerComponent(config);

    // Initialize circuit breaker
    this.circuitBreaker.initializeCircuit(config.id, config.circuitBreakerConfig);

    // Register recovery strategy
    this.recoveryManager.registerStrategy(config.id, config.recoveryStrategy);

    console.log(`[SelfHealing] Registered component: ${config.name}`);
  }

  /**
   * Unregister a component
   */
  unregisterComponent(componentId: string): void {
    // Cancel any active recovery
    if (this.recoveryManager.isRecovering(componentId)) {
      this.recoveryManager.cancelRecovery(componentId);
    }

    // Unregister from all subsystems
    this.healthMonitor.unregisterComponent(componentId);
    this.circuitBreaker.removeCircuit(componentId);
    this.components.delete(componentId);

    console.log(`[SelfHealing] Unregistered component: ${componentId}`);
  }

  /**
   * Force immediate health check cycle
   */
  async forceHealthCheck(): Promise<SystemHealthReport> {
    await this.healthMonitor.checkAllHealth();
    return this.getHealthReport();
  }

  /**
   * Handle health state changes
   */
  private async handleHealthChange(
    componentId: string,
    oldState: HealthState,
    newState: HealthState
  ): Promise<void> {
    console.log(`[SelfHealing] Health change: ${componentId} ${oldState} -> ${newState}`);

    if (newState === 'unhealthy' || newState === 'degraded') {
      this.lastIncidentAt = new Date();
      await this.initiateRecovery(componentId, `Health state changed to ${newState}`);
    }
  }

  /**
   * Handle circuit breaker state changes
   */
  private handleCircuitChange(
    componentId: string,
    oldState: CircuitState,
    newState: CircuitState
  ): void {
    console.log(`[SelfHealing] Circuit change: ${componentId} ${oldState} -> ${newState}`);

    if (newState === 'open') {
      this.lastIncidentAt = new Date();
    }
  }

  /**
   * Initiate recovery for a component
   */
  private async initiateRecovery(componentId: string, reason: string): Promise<void> {
    const config = this.components.get(componentId);
    if (!config?.config.autoRecoveryEnabled) {
      console.log(`[SelfHealing] Auto-recovery disabled for ${componentId}`);
      return;
    }

    if (this.recoveryManager.isRecovering(componentId)) {
      console.log(`[SelfHealing] Recovery already in progress for ${componentId}`);
      return;
    }

    try {
      console.log(`[SelfHealing] Initiating recovery for ${componentId}: ${reason}`);
      await this.recoveryManager.triggerRecovery(componentId, reason);
    } catch (error) {
      console.error(`[SelfHealing] Recovery failed for ${componentId}:`, error);
      // Open circuit breaker as last resort
      this.circuitBreaker.open(componentId);
    }
  }

  /**
   * Determine overall system health state
   */
  private determineOverallState(healthChecks: { state: HealthState }[]): HealthState {
    const states = healthChecks.map(h => h.state);

    if (states.some(s => s === 'unhealthy')) {
      return 'unhealthy';
    }
    if (states.some(s => s === 'degraded')) {
      return 'degraded';
    }
    if (states.some(s => s === 'recovering')) {
      return 'recovering';
    }
    return 'healthy';
  }

  /**
   * Calculate system health metrics
   */
  private calculateMetrics(healthChecks: { state: HealthState; responseTimeMs: number }[]): HealthMetrics {
    const healthyCount = healthChecks.filter(h => h.state === 'healthy').length;
    const totalCount = healthChecks.length || 1;
    const uptime = (healthyCount / totalCount) * 100;

    const responseTimes = healthChecks.map(h => h.responseTimeMs);
    const averageResponseTime = responseTimes.length > 0
      ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
      : 0;

    const errorCount = healthChecks.filter(h => h.state === 'unhealthy').length;
    const errorRate = (errorCount / totalCount) * 100;

    // Calculate throughput based on uptime
    const uptimeSeconds = this.startTime
      ? (Date.now() - this.startTime.getTime()) / 1000
      : 1;
    const throughput = (healthyCount * 60) / Math.max(uptimeSeconds, 1); // healthy checks per minute

    return {
      uptime,
      averageResponseTime,
      errorRate,
      throughput,
      lastIncidentAt: this.lastIncidentAt,
    };
  }

  /**
   * Get all active recoveries
   */
  private getActiveRecoveries(): { id: string; componentId: string; actionType: string; triggeredAt: Date; completedAt: null; success: boolean; errorMessage: null; attemptNumber: number }[] {
    const recoveries: { id: string; componentId: string; actionType: string; triggeredAt: Date; completedAt: null; success: boolean; errorMessage: null; attemptNumber: number }[] = [];

    for (const componentId of this.components.keys()) {
      if (this.recoveryManager.isRecovering(componentId)) {
        recoveries.push({
          id: `active-${componentId}`,
          componentId,
          actionType: 'retry',
          triggeredAt: new Date(),
          completedAt: null,
          success: false,
          errorMessage: null,
          attemptNumber: 1,
        });
      }
    }

    return recoveries;
  }

  /**
   * Generate system recommendations
   */
  private generateRecommendations(
    healthChecks: { componentId: string; state: HealthState; consecutiveFailures: number }[],
    circuitBreakers: { componentId: string; state: CircuitState; failureCount: number }[]
  ): string[] {
    const recommendations: string[] = [];

    // Check for unhealthy components
    const unhealthy = healthChecks.filter(h => h.state === 'unhealthy');
    if (unhealthy.length > 0) {
      recommendations.push(
        `${unhealthy.length} component(s) are unhealthy. Investigate: ${unhealthy.map(h => h.componentId).join(', ')}`
      );
    }

    // Check for open circuits
    const openCircuits = circuitBreakers.filter(c => c.state === 'open');
    if (openCircuits.length > 0) {
      recommendations.push(
        `${openCircuits.length} circuit breaker(s) are open. Services may be experiencing issues.`
      );
    }

    // Check for high failure counts
    const highFailures = healthChecks.filter(h => h.consecutiveFailures > 3);
    if (highFailures.length > 0) {
      recommendations.push(
        `Components with repeated failures: ${highFailures.map(h => h.componentId).join(', ')}`
      );
    }

    // General recommendations
    if (recommendations.length === 0) {
      recommendations.push('System is operating normally. No action required.');
    }

    return recommendations;
  }
}

// Factory function
export function createSelfHealingOrchestrator(
  healthMonitor?: IHealthMonitor,
  circuitBreaker?: ICircuitBreaker,
  recoveryManager?: IRecoveryManager
): ISelfHealingOrchestrator {
  return new SelfHealingOrchestrator(healthMonitor, circuitBreaker, recoveryManager);
}
