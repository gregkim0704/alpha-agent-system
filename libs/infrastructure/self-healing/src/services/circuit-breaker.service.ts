/**
 * Circuit Breaker Service
 * Prevents cascade failures by breaking circuits to failing services
 *
 * SOLID Principles:
 * - SRP: Only handles circuit breaking logic
 * - OCP: Extensible via configuration
 * - DIP: Implements ICircuitBreaker interface
 */

import type { CircuitBreakerState } from '@alpha-risk/types';
import type {
  ICircuitBreaker,
  CircuitState,
} from '../interfaces/self-healing.interface';

type StateChangeCallback = (
  componentId: string,
  oldState: CircuitState,
  newState: CircuitState
) => void;

interface CircuitConfig {
  threshold: number;
  resetTimeoutMs: number;
}

interface InternalCircuitState {
  state: CircuitState;
  failureCount: number;
  successCount: number;
  lastFailureAt: Date | null;
  nextRetryAt: Date | null;
  config: CircuitConfig;
}

/**
 * Circuit Breaker Error
 */
export class CircuitBreakerOpenError extends Error {
  constructor(componentId: string) {
    super(`Circuit breaker is open for component: ${componentId}`);
    this.name = 'CircuitBreakerOpenError';
  }
}

/**
 * Circuit Breaker Implementation
 */
export class CircuitBreaker implements ICircuitBreaker {
  private circuits: Map<string, InternalCircuitState> = new Map();
  private callbacks: Set<StateChangeCallback> = new Set();
  private defaultConfig: CircuitConfig = {
    threshold: 5,
    resetTimeoutMs: 30000,
  };

  /**
   * Initialize circuit for a component
   */
  initializeCircuit(componentId: string, config?: Partial<CircuitConfig>): void {
    if (this.circuits.has(componentId)) return;

    this.circuits.set(componentId, {
      state: 'closed',
      failureCount: 0,
      successCount: 0,
      lastFailureAt: null,
      nextRetryAt: null,
      config: { ...this.defaultConfig, ...config },
    });
  }

  /**
   * Execute a function with circuit breaker protection
   */
  async execute<T>(componentId: string, fn: () => Promise<T>): Promise<T> {
    // Auto-initialize if not exists
    if (!this.circuits.has(componentId)) {
      this.initializeCircuit(componentId);
    }

    const circuit = this.circuits.get(componentId)!;

    // Check if circuit is open
    if (circuit.state === 'open') {
      // Check if we should transition to half-open
      if (circuit.nextRetryAt && new Date() >= circuit.nextRetryAt) {
        this.transitionState(componentId, 'half_open');
      } else {
        throw new CircuitBreakerOpenError(componentId);
      }
    }

    try {
      const result = await fn();
      this.recordSuccess(componentId);
      return result;
    } catch (error) {
      this.recordFailure(componentId);
      throw error;
    }
  }

  /**
   * Get current circuit state
   */
  getState(componentId: string): CircuitBreakerState | null {
    const circuit = this.circuits.get(componentId);
    if (!circuit) return null;

    return {
      id: componentId,
      componentId,
      state: circuit.state,
      failureCount: circuit.failureCount,
      successCount: circuit.successCount,
      lastFailureAt: circuit.lastFailureAt,
      nextRetryAt: circuit.nextRetryAt,
      threshold: circuit.config.threshold,
      resetTimeoutMs: circuit.config.resetTimeoutMs,
    };
  }

  /**
   * Manually open the circuit
   */
  open(componentId: string): void {
    const circuit = this.circuits.get(componentId);
    if (!circuit) return;

    this.transitionState(componentId, 'open');
    circuit.nextRetryAt = new Date(Date.now() + circuit.config.resetTimeoutMs);
  }

  /**
   * Manually close the circuit
   */
  close(componentId: string): void {
    this.transitionState(componentId, 'closed');
  }

  /**
   * Reset the circuit breaker
   */
  reset(componentId: string): void {
    const circuit = this.circuits.get(componentId);
    if (!circuit) return;

    circuit.state = 'closed';
    circuit.failureCount = 0;
    circuit.successCount = 0;
    circuit.lastFailureAt = null;
    circuit.nextRetryAt = null;
  }

  /**
   * Subscribe to circuit state changes
   */
  onStateChange(callback: StateChangeCallback): () => void {
    this.callbacks.add(callback);
    return () => this.callbacks.delete(callback);
  }

  /**
   * Remove a circuit
   */
  removeCircuit(componentId: string): void {
    this.circuits.delete(componentId);
  }

  private recordSuccess(componentId: string): void {
    const circuit = this.circuits.get(componentId);
    if (!circuit) return;

    circuit.successCount++;

    if (circuit.state === 'half_open') {
      // Successful request in half-open state closes the circuit
      this.transitionState(componentId, 'closed');
      circuit.failureCount = 0;
    }
  }

  private recordFailure(componentId: string): void {
    const circuit = this.circuits.get(componentId);
    if (!circuit) return;

    circuit.failureCount++;
    circuit.lastFailureAt = new Date();

    if (circuit.state === 'half_open') {
      // Failure in half-open state opens the circuit again
      this.transitionState(componentId, 'open');
      circuit.nextRetryAt = new Date(Date.now() + circuit.config.resetTimeoutMs);
    } else if (circuit.state === 'closed' && circuit.failureCount >= circuit.config.threshold) {
      // Threshold reached, open the circuit
      this.transitionState(componentId, 'open');
      circuit.nextRetryAt = new Date(Date.now() + circuit.config.resetTimeoutMs);
    }
  }

  private transitionState(componentId: string, newState: CircuitState): void {
    const circuit = this.circuits.get(componentId);
    if (!circuit) return;

    const oldState = circuit.state;
    if (oldState === newState) return;

    circuit.state = newState;

    // Reset counters on state change
    if (newState === 'closed') {
      circuit.failureCount = 0;
      circuit.successCount = 0;
      circuit.nextRetryAt = null;
    }

    // Notify listeners
    for (const callback of this.callbacks) {
      try {
        callback(componentId, oldState, newState);
      } catch (error) {
        console.error('Error in circuit state change callback:', error);
      }
    }
  }
}

// Factory function
export function createCircuitBreaker(): ICircuitBreaker {
  return new CircuitBreaker();
}
