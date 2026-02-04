/**
 * Self-Healing Infrastructure Types
 * Defines health monitoring and auto-recovery structures
 */

export type HealthState = 'healthy' | 'degraded' | 'unhealthy' | 'recovering';

export type ComponentType =
  | 'database'
  | 'cache'
  | 'external_api'
  | 'computation_engine'
  | 'message_queue'
  | 'service';

export interface HealthCheck {
  componentId: string;
  componentType: ComponentType;
  componentName: string;
  state: HealthState;
  lastCheckAt: Date;
  responseTimeMs: number;
  errorMessage: string | null;
  consecutiveFailures: number;
  metadata: Record<string, unknown>;
}

export interface HealthMetrics {
  uptime: number; // percentage
  averageResponseTime: number;
  errorRate: number;
  throughput: number;
  lastIncidentAt: Date | null;
}

export interface RecoveryAction {
  id: string;
  componentId: string;
  actionType: 'restart' | 'reconnect' | 'failover' | 'circuit_break' | 'retry' | 'notify';
  triggeredAt: Date;
  completedAt: Date | null;
  success: boolean;
  errorMessage: string | null;
  attemptNumber: number;
}

export interface CircuitBreakerState {
  componentId: string;
  state: 'closed' | 'open' | 'half_open';
  failureCount: number;
  successCount: number;
  lastFailureAt: Date | null;
  nextRetryAt: Date | null;
  threshold: number;
  resetTimeoutMs: number;
}

export interface SelfHealingConfig {
  componentId: string;
  enabled: boolean;
  healthCheckIntervalMs: number;
  maxRetries: number;
  retryDelayMs: number;
  circuitBreakerThreshold: number;
  circuitBreakerResetMs: number;
  fallbackStrategy: 'cache' | 'default' | 'error' | 'queue';
  alertThreshold: number;
  autoRecoveryEnabled: boolean;
}

export interface SystemHealthReport {
  timestamp: Date;
  overallState: HealthState;
  components: HealthCheck[];
  metrics: HealthMetrics;
  activeRecoveries: RecoveryAction[];
  circuitBreakers: CircuitBreakerState[];
  recommendations: string[];
}
