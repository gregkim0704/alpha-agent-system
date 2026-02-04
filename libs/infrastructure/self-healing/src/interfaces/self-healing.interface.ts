/**
 * Self-Healing Infrastructure Interfaces
 * Follows Interface Segregation Principle (ISP)
 */

import type {
  HealthState,
  ComponentType,
  HealthCheck,
  RecoveryAction,
  CircuitBreakerState,
  SelfHealingConfig,
  SystemHealthReport,
} from '@alpha-risk/types';

/**
 * Health Monitor Interface
 */
export interface IHealthMonitor {
  /**
   * Register a component for monitoring
   */
  registerComponent(config: ComponentConfig): void;

  /**
   * Unregister a component
   */
  unregisterComponent(componentId: string): void;

  /**
   * Perform health check on a specific component
   */
  checkHealth(componentId: string): Promise<HealthCheck>;

  /**
   * Perform health check on all registered components
   */
  checkAllHealth(): Promise<HealthCheck[]>;

  /**
   * Get current health status
   */
  getHealthStatus(componentId: string): HealthCheck | null;

  /**
   * Subscribe to health state changes
   */
  onHealthChange(
    callback: (componentId: string, oldState: HealthState, newState: HealthState) => void
  ): () => void;
}

export interface ComponentConfig {
  id: string;
  name: string;
  type: ComponentType;
  healthCheckFn: () => Promise<HealthCheckResult>;
  config: SelfHealingConfig;
}

export interface HealthCheckResult {
  healthy: boolean;
  responseTimeMs: number;
  errorMessage?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Circuit Breaker Interface
 */
export interface ICircuitBreaker {
  /**
   * Execute a function with circuit breaker protection
   */
  execute<T>(componentId: string, fn: () => Promise<T>): Promise<T>;

  /**
   * Get current circuit state
   */
  getState(componentId: string): CircuitBreakerState | null;

  /**
   * Manually open the circuit
   */
  open(componentId: string): void;

  /**
   * Manually close the circuit
   */
  close(componentId: string): void;

  /**
   * Reset the circuit breaker
   */
  reset(componentId: string): void;

  /**
   * Subscribe to circuit state changes
   */
  onStateChange(
    callback: (componentId: string, oldState: CircuitState, newState: CircuitState) => void
  ): () => void;
}

export type CircuitState = 'closed' | 'open' | 'half_open';

/**
 * Recovery Manager Interface
 */
export interface IRecoveryManager {
  /**
   * Register a recovery strategy for a component
   */
  registerStrategy(componentId: string, strategy: RecoveryStrategy): void;

  /**
   * Trigger recovery for a component
   */
  triggerRecovery(componentId: string, reason: string): Promise<RecoveryAction>;

  /**
   * Get recovery history for a component
   */
  getRecoveryHistory(componentId: string, limit?: number): RecoveryAction[];

  /**
   * Check if recovery is in progress
   */
  isRecovering(componentId: string): boolean;

  /**
   * Cancel ongoing recovery
   */
  cancelRecovery(componentId: string): void;
}

export interface RecoveryStrategy {
  maxRetries: number;
  retryDelayMs: number;
  backoffMultiplier: number;
  actions: RecoveryActionType[];
  fallback?: () => Promise<void>;
  onSuccess?: () => void;
  onFailure?: (error: Error) => void;
}

export type RecoveryActionType = 'restart' | 'reconnect' | 'failover' | 'circuit_break' | 'retry' | 'notify';

/**
 * Self-Healing Orchestrator Interface
 */
export interface ISelfHealingOrchestrator {
  /**
   * Start the self-healing system
   */
  start(): Promise<void>;

  /**
   * Stop the self-healing system
   */
  stop(): Promise<void>;

  /**
   * Get system health report
   */
  getHealthReport(): Promise<SystemHealthReport>;

  /**
   * Register a component with full self-healing capabilities
   */
  registerComponent(config: FullComponentConfig): void;

  /**
   * Unregister a component
   */
  unregisterComponent(componentId: string): void;

  /**
   * Force health check cycle
   */
  forceHealthCheck(): Promise<SystemHealthReport>;
}

export interface FullComponentConfig extends ComponentConfig {
  recoveryStrategy: RecoveryStrategy;
  circuitBreakerConfig?: {
    threshold: number;
    resetTimeoutMs: number;
  };
}
