/**
 * Resilient Decorator
 * Provides automatic circuit breaking and retry logic for methods
 *
 * Usage:
 * @Resilient({ maxRetries: 3, timeout: 5000 })
 * async fetchData() { ... }
 */

import { CircuitBreaker, CircuitBreakerOpenError } from '../services/circuit-breaker.service';

export interface ResilientOptions {
  /**
   * Unique identifier for the circuit breaker
   */
  circuitId?: string;

  /**
   * Maximum number of retries before giving up
   */
  maxRetries?: number;

  /**
   * Delay between retries in milliseconds
   */
  retryDelay?: number;

  /**
   * Backoff multiplier for exponential backoff
   */
  backoffMultiplier?: number;

  /**
   * Timeout for each attempt in milliseconds
   */
  timeout?: number;

  /**
   * Number of failures before circuit opens
   */
  circuitThreshold?: number;

  /**
   * Time to wait before trying again after circuit opens
   */
  circuitResetMs?: number;

  /**
   * Fallback value or function when all retries fail
   */
  fallback?: unknown | (() => unknown);

  /**
   * Whether to use circuit breaker (default: true)
   */
  useCircuitBreaker?: boolean;

  /**
   * Custom error filter - return true to retry, false to fail immediately
   */
  shouldRetry?: (error: Error) => boolean;
}

const DEFAULT_OPTIONS: Required<Omit<ResilientOptions, 'circuitId' | 'fallback' | 'shouldRetry'>> = {
  maxRetries: 3,
  retryDelay: 1000,
  backoffMultiplier: 2,
  timeout: 30000,
  circuitThreshold: 5,
  circuitResetMs: 30000,
  useCircuitBreaker: true,
};

// Shared circuit breaker instance
const globalCircuitBreaker = new CircuitBreaker();

/**
 * Resilient method decorator
 */
export function Resilient(options: ResilientOptions = {}) {
  return function (
    target: object,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ): PropertyDescriptor {
    const originalMethod = descriptor.value;
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const circuitId = opts.circuitId ?? `${target.constructor.name}.${propertyKey}`;

    // Initialize circuit breaker for this method
    if (opts.useCircuitBreaker) {
      (globalCircuitBreaker as CircuitBreaker & {
        initializeCircuit: (id: string, config: { threshold: number; resetTimeoutMs: number }) => void;
      }).initializeCircuit(circuitId, {
        threshold: opts.circuitThreshold,
        resetTimeoutMs: opts.circuitResetMs,
      });
    }

    descriptor.value = async function (...args: unknown[]): Promise<unknown> {
      const execute = async (): Promise<unknown> => {
        let lastError: Error | null = null;

        for (let attempt = 1; attempt <= opts.maxRetries; attempt++) {
          try {
            // Apply timeout
            const result = await Promise.race([
              originalMethod.apply(this, args),
              createTimeout(opts.timeout),
            ]);
            return result;
          } catch (error) {
            lastError = error instanceof Error ? error : new Error(String(error));

            // Check if we should retry
            if (opts.shouldRetry && !opts.shouldRetry(lastError)) {
              throw lastError;
            }

            // Don't retry circuit breaker open errors
            if (error instanceof CircuitBreakerOpenError) {
              throw error;
            }

            // Last attempt, don't wait
            if (attempt === opts.maxRetries) {
              break;
            }

            // Wait with exponential backoff
            const delay = opts.retryDelay * Math.pow(opts.backoffMultiplier, attempt - 1);
            await sleep(delay);
          }
        }

        // All retries exhausted
        if (opts.fallback !== undefined) {
          return typeof opts.fallback === 'function' ? opts.fallback() : opts.fallback;
        }

        throw lastError ?? new Error('All retries exhausted');
      };

      // Execute with circuit breaker if enabled
      if (opts.useCircuitBreaker) {
        return globalCircuitBreaker.execute(circuitId, execute);
      }

      return execute();
    };

    return descriptor;
  };
}

/**
 * Simple retry decorator without circuit breaker
 */
export function Retry(maxRetries: number = 3, delay: number = 1000) {
  return Resilient({
    maxRetries,
    retryDelay: delay,
    useCircuitBreaker: false,
  });
}

/**
 * Circuit breaker only decorator
 */
export function CircuitBreakerProtected(threshold: number = 5, resetMs: number = 30000) {
  return Resilient({
    maxRetries: 1,
    useCircuitBreaker: true,
    circuitThreshold: threshold,
    circuitResetMs: resetMs,
  });
}

/**
 * Timeout decorator
 */
export function Timeout(ms: number, fallback?: unknown) {
  return Resilient({
    maxRetries: 1,
    timeout: ms,
    useCircuitBreaker: false,
    fallback,
  });
}

// Helper functions
function createTimeout(ms: number): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error(`Operation timed out after ${ms}ms`)), ms);
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Get the global circuit breaker instance for manual control
 */
export function getGlobalCircuitBreaker(): CircuitBreaker {
  return globalCircuitBreaker;
}
