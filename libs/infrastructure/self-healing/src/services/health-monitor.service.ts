/**
 * Health Monitor Service
 * Monitors component health and detects failures
 *
 * SOLID Principles:
 * - SRP: Only responsible for health monitoring
 * - OCP: Extensible via custom health check functions
 * - DIP: Depends on IHealthMonitor interface
 */

import type { HealthState, HealthCheck, ComponentType } from '@alpha-risk/types';
import type {
  IHealthMonitor,
  ComponentConfig,
  HealthCheckResult,
} from '../interfaces/self-healing.interface';

type HealthChangeCallback = (
  componentId: string,
  oldState: HealthState,
  newState: HealthState
) => void;

interface RegisteredComponent {
  config: ComponentConfig;
  lastCheck: HealthCheck | null;
  intervalId: NodeJS.Timeout | null;
}

/**
 * Health Monitor Implementation
 */
export class HealthMonitor implements IHealthMonitor {
  private components: Map<string, RegisteredComponent> = new Map();
  private callbacks: Set<HealthChangeCallback> = new Set();

  /**
   * Register a component for health monitoring
   */
  registerComponent(config: ComponentConfig): void {
    if (this.components.has(config.id)) {
      throw new Error(`Component ${config.id} is already registered`);
    }

    const registered: RegisteredComponent = {
      config,
      lastCheck: null,
      intervalId: null,
    };

    this.components.set(config.id, registered);

    // Start periodic health checks if enabled
    if (config.config.enabled && config.config.healthCheckIntervalMs > 0) {
      this.startPeriodicCheck(config.id);
    }
  }

  /**
   * Unregister a component
   */
  unregisterComponent(componentId: string): void {
    const component = this.components.get(componentId);
    if (!component) return;

    if (component.intervalId) {
      clearInterval(component.intervalId);
    }

    this.components.delete(componentId);
  }

  /**
   * Perform health check on a specific component
   */
  async checkHealth(componentId: string): Promise<HealthCheck> {
    const component = this.components.get(componentId);
    if (!component) {
      throw new Error(`Component ${componentId} is not registered`);
    }

    const startTime = performance.now();
    let result: HealthCheckResult;

    try {
      result = await Promise.race([
        component.config.healthCheckFn(),
        this.createTimeout(component.config.config.healthCheckIntervalMs),
      ]);
    } catch (error) {
      result = {
        healthy: false,
        responseTimeMs: performance.now() - startTime,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      };
    }

    const oldState = component.lastCheck?.state ?? 'healthy';
    const newState = this.determineHealthState(component, result);

    const healthCheck: HealthCheck = {
      componentId,
      componentType: component.config.type,
      componentName: component.config.name,
      state: newState,
      lastCheckAt: new Date(),
      responseTimeMs: result.responseTimeMs,
      errorMessage: result.errorMessage ?? null,
      consecutiveFailures: this.updateFailureCount(component, result.healthy),
      metadata: result.metadata ?? {},
    };

    component.lastCheck = healthCheck;

    // Notify listeners if state changed
    if (oldState !== newState) {
      this.notifyStateChange(componentId, oldState, newState);
    }

    return healthCheck;
  }

  /**
   * Perform health check on all registered components
   */
  async checkAllHealth(): Promise<HealthCheck[]> {
    const checks = await Promise.all(
      Array.from(this.components.keys()).map(id => this.checkHealth(id))
    );
    return checks;
  }

  /**
   * Get current health status
   */
  getHealthStatus(componentId: string): HealthCheck | null {
    return this.components.get(componentId)?.lastCheck ?? null;
  }

  /**
   * Subscribe to health state changes
   */
  onHealthChange(callback: HealthChangeCallback): () => void {
    this.callbacks.add(callback);
    return () => this.callbacks.delete(callback);
  }

  /**
   * Stop all periodic checks
   */
  stopAll(): void {
    for (const component of this.components.values()) {
      if (component.intervalId) {
        clearInterval(component.intervalId);
        component.intervalId = null;
      }
    }
  }

  private startPeriodicCheck(componentId: string): void {
    const component = this.components.get(componentId);
    if (!component) return;

    component.intervalId = setInterval(
      () => this.checkHealth(componentId).catch(console.error),
      component.config.config.healthCheckIntervalMs
    );
  }

  private createTimeout(ms: number): Promise<HealthCheckResult> {
    return new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Health check timeout')), ms);
    });
  }

  private determineHealthState(
    component: RegisteredComponent,
    result: HealthCheckResult
  ): HealthState {
    const config = component.config.config;
    const currentFailures = component.lastCheck?.consecutiveFailures ?? 0;

    if (result.healthy) {
      // If was recovering and now healthy, mark as healthy
      if (component.lastCheck?.state === 'recovering') {
        return 'healthy';
      }
      return 'healthy';
    }

    // Failed check
    const newFailures = currentFailures + 1;

    if (newFailures >= config.alertThreshold) {
      return 'unhealthy';
    } else if (newFailures >= Math.ceil(config.alertThreshold / 2)) {
      return 'degraded';
    }

    // Still within tolerance, keep current state or mark as degraded
    return component.lastCheck?.state === 'unhealthy' ? 'recovering' : 'degraded';
  }

  private updateFailureCount(component: RegisteredComponent, healthy: boolean): number {
    if (healthy) {
      return 0; // Reset on success
    }
    return (component.lastCheck?.consecutiveFailures ?? 0) + 1;
  }

  private notifyStateChange(
    componentId: string,
    oldState: HealthState,
    newState: HealthState
  ): void {
    for (const callback of this.callbacks) {
      try {
        callback(componentId, oldState, newState);
      } catch (error) {
        console.error('Error in health change callback:', error);
      }
    }
  }
}

// Factory function
export function createHealthMonitor(): IHealthMonitor {
  return new HealthMonitor();
}
