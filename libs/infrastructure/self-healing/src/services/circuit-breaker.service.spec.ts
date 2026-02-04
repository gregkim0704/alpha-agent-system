/**
 * Circuit Breaker Tests
 * Tests for Self-Healing infrastructure
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CircuitBreaker, CircuitBreakerOpenError } from './circuit-breaker.service';

describe('CircuitBreaker', () => {
  let circuitBreaker: CircuitBreaker;

  beforeEach(() => {
    circuitBreaker = new CircuitBreaker();
  });

  describe('execute', () => {
    it('should execute function successfully when circuit is closed', async () => {
      const fn = vi.fn().mockResolvedValue('success');

      const result = await circuitBreaker.execute('test-component', fn);

      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should open circuit after threshold failures', async () => {
      const threshold = 5;
      (circuitBreaker as any).initializeCircuit('test-component', { threshold, resetTimeoutMs: 30000 });

      const failingFn = vi.fn().mockRejectedValue(new Error('failure'));

      // Fail threshold times
      for (let i = 0; i < threshold; i++) {
        await expect(circuitBreaker.execute('test-component', failingFn)).rejects.toThrow('failure');
      }

      // Next call should throw CircuitBreakerOpenError
      await expect(circuitBreaker.execute('test-component', failingFn)).rejects.toThrow(CircuitBreakerOpenError);
    });

    it('should record success and reset failure count', async () => {
      (circuitBreaker as any).initializeCircuit('test-component', { threshold: 5, resetTimeoutMs: 30000 });

      const failingFn = vi.fn().mockRejectedValue(new Error('failure'));
      const successFn = vi.fn().mockResolvedValue('success');

      // Fail a few times
      for (let i = 0; i < 3; i++) {
        await expect(circuitBreaker.execute('test-component', failingFn)).rejects.toThrow();
      }

      // Success should reset failure count
      await circuitBreaker.execute('test-component', successFn);

      const state = circuitBreaker.getState('test-component');
      expect(state?.failureCount).toBe(0);
    });
  });

  describe('getState', () => {
    it('should return null for unregistered component', () => {
      const state = circuitBreaker.getState('unknown-component');
      expect(state).toBeNull();
    });

    it('should return current state for registered component', () => {
      (circuitBreaker as any).initializeCircuit('test-component');

      const state = circuitBreaker.getState('test-component');

      expect(state).not.toBeNull();
      expect(state?.state).toBe('closed');
      expect(state?.failureCount).toBe(0);
    });
  });

  describe('open/close/reset', () => {
    beforeEach(() => {
      (circuitBreaker as any).initializeCircuit('test-component', { threshold: 5, resetTimeoutMs: 30000 });
    });

    it('should manually open circuit', () => {
      circuitBreaker.open('test-component');

      const state = circuitBreaker.getState('test-component');
      expect(state?.state).toBe('open');
    });

    it('should manually close circuit', () => {
      circuitBreaker.open('test-component');
      circuitBreaker.close('test-component');

      const state = circuitBreaker.getState('test-component');
      expect(state?.state).toBe('closed');
    });

    it('should reset circuit to initial state', () => {
      // Simulate some failures
      const failingFn = vi.fn().mockRejectedValue(new Error('failure'));
      circuitBreaker.execute('test-component', failingFn).catch(() => {});
      circuitBreaker.execute('test-component', failingFn).catch(() => {});

      circuitBreaker.reset('test-component');

      const state = circuitBreaker.getState('test-component');
      expect(state?.state).toBe('closed');
      expect(state?.failureCount).toBe(0);
      expect(state?.successCount).toBe(0);
    });
  });

  describe('state change notifications', () => {
    it('should notify subscribers on state change', async () => {
      (circuitBreaker as any).initializeCircuit('test-component', { threshold: 2, resetTimeoutMs: 30000 });

      const callback = vi.fn();
      circuitBreaker.onStateChange(callback);

      const failingFn = vi.fn().mockRejectedValue(new Error('failure'));

      // Trigger circuit open
      await circuitBreaker.execute('test-component', failingFn).catch(() => {});
      await circuitBreaker.execute('test-component', failingFn).catch(() => {});

      expect(callback).toHaveBeenCalledWith('test-component', 'closed', 'open');
    });

    it('should allow unsubscribing from notifications', () => {
      const callback = vi.fn();
      const unsubscribe = circuitBreaker.onStateChange(callback);

      unsubscribe();

      circuitBreaker.open('test-component');

      expect(callback).not.toHaveBeenCalled();
    });
  });

  describe('half-open state', () => {
    it('should transition to closed on success in half-open state', async () => {
      (circuitBreaker as any).initializeCircuit('test-component', { threshold: 2, resetTimeoutMs: 100 });

      const failingFn = vi.fn().mockRejectedValue(new Error('failure'));
      const successFn = vi.fn().mockResolvedValue('success');

      // Open the circuit
      await circuitBreaker.execute('test-component', failingFn).catch(() => {});
      await circuitBreaker.execute('test-component', failingFn).catch(() => {});

      // Wait for reset timeout
      await new Promise(resolve => setTimeout(resolve, 150));

      // This should transition to half-open and then closed on success
      await circuitBreaker.execute('test-component', successFn);

      const state = circuitBreaker.getState('test-component');
      expect(state?.state).toBe('closed');
    });
  });
});
