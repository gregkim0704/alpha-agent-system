/**
 * Recovery Manager Service
 * Handles automatic recovery of failed components
 *
 * SOLID Principles:
 * - SRP: Only handles recovery logic
 * - OCP: Extensible via recovery strategies
 * - DIP: Implements IRecoveryManager interface
 */

import type { RecoveryAction } from '@alpha-risk/types';
import type {
  IRecoveryManager,
  RecoveryStrategy,
  RecoveryActionType,
} from '../interfaces/self-healing.interface';

interface ActiveRecovery {
  componentId: string;
  strategy: RecoveryStrategy;
  currentAttempt: number;
  action: RecoveryAction;
  abortController: AbortController;
}

/**
 * Recovery Manager Implementation
 */
export class RecoveryManager implements IRecoveryManager {
  private strategies: Map<string, RecoveryStrategy> = new Map();
  private recoveryHistory: Map<string, RecoveryAction[]> = new Map();
  private activeRecoveries: Map<string, ActiveRecovery> = new Map();

  private static idCounter = 0;

  private generateId(): string {
    return `recovery-${Date.now()}-${RecoveryManager.idCounter++}`;
  }

  /**
   * Register a recovery strategy for a component
   */
  registerStrategy(componentId: string, strategy: RecoveryStrategy): void {
    this.strategies.set(componentId, strategy);
    if (!this.recoveryHistory.has(componentId)) {
      this.recoveryHistory.set(componentId, []);
    }
  }

  /**
   * Trigger recovery for a component
   */
  async triggerRecovery(componentId: string, reason: string): Promise<RecoveryAction> {
    const strategy = this.strategies.get(componentId);
    if (!strategy) {
      throw new Error(`No recovery strategy registered for component: ${componentId}`);
    }

    // Check if recovery is already in progress
    if (this.activeRecoveries.has(componentId)) {
      throw new Error(`Recovery already in progress for component: ${componentId}`);
    }

    const action: RecoveryAction = {
      id: this.generateId(),
      componentId,
      actionType: strategy.actions[0] || 'retry',
      triggeredAt: new Date(),
      completedAt: null,
      success: false,
      errorMessage: null,
      attemptNumber: 1,
    };

    const abortController = new AbortController();

    const activeRecovery: ActiveRecovery = {
      componentId,
      strategy,
      currentAttempt: 1,
      action,
      abortController,
    };

    this.activeRecoveries.set(componentId, activeRecovery);

    try {
      await this.executeRecovery(activeRecovery);
      action.success = true;
      strategy.onSuccess?.();
    } catch (error) {
      action.success = false;
      action.errorMessage = error instanceof Error ? error.message : 'Unknown error';
      strategy.onFailure?.(error instanceof Error ? error : new Error(String(error)));
    } finally {
      action.completedAt = new Date();
      this.activeRecoveries.delete(componentId);
      this.addToHistory(componentId, action);
    }

    return action;
  }

  /**
   * Get recovery history for a component
   */
  getRecoveryHistory(componentId: string, limit: number = 10): RecoveryAction[] {
    const history = this.recoveryHistory.get(componentId) ?? [];
    return history.slice(-limit);
  }

  /**
   * Check if recovery is in progress
   */
  isRecovering(componentId: string): boolean {
    return this.activeRecoveries.has(componentId);
  }

  /**
   * Cancel ongoing recovery
   */
  cancelRecovery(componentId: string): void {
    const activeRecovery = this.activeRecoveries.get(componentId);
    if (activeRecovery) {
      activeRecovery.abortController.abort();
      this.activeRecoveries.delete(componentId);
    }
  }

  private async executeRecovery(recovery: ActiveRecovery): Promise<void> {
    const { strategy, abortController } = recovery;

    for (let attempt = 1; attempt <= strategy.maxRetries; attempt++) {
      if (abortController.signal.aborted) {
        throw new Error('Recovery cancelled');
      }

      recovery.currentAttempt = attempt;
      recovery.action.attemptNumber = attempt;

      // Try each action in sequence
      for (const actionType of strategy.actions) {
        if (abortController.signal.aborted) {
          throw new Error('Recovery cancelled');
        }

        recovery.action.actionType = actionType;

        try {
          await this.executeAction(recovery.componentId, actionType);
          return; // Success
        } catch (error) {
          console.error(`Recovery action ${actionType} failed for ${recovery.componentId}:`, error);
        }
      }

      // All actions failed, wait before retry
      if (attempt < strategy.maxRetries) {
        const delay = strategy.retryDelayMs * Math.pow(strategy.backoffMultiplier, attempt - 1);
        await this.sleep(delay, abortController.signal);
      }
    }

    // All retries exhausted, try fallback
    if (strategy.fallback) {
      await strategy.fallback();
    } else {
      throw new Error(`Recovery failed after ${strategy.maxRetries} attempts`);
    }
  }

  private async executeAction(componentId: string, actionType: RecoveryActionType): Promise<void> {
    // These are placeholder implementations
    // In a real system, these would interact with actual infrastructure
    switch (actionType) {
      case 'restart':
        await this.performRestart(componentId);
        break;
      case 'reconnect':
        await this.performReconnect(componentId);
        break;
      case 'failover':
        await this.performFailover(componentId);
        break;
      case 'circuit_break':
        await this.performCircuitBreak(componentId);
        break;
      case 'retry':
        await this.performRetry(componentId);
        break;
      case 'notify':
        await this.performNotify(componentId);
        break;
      default:
        throw new Error(`Unknown action type: ${actionType}`);
    }
  }

  private async performRestart(componentId: string): Promise<void> {
    // Emit restart event - actual restart handled by orchestrator
    console.log(`[Recovery] Restarting component: ${componentId}`);
    await this.sleep(1000);
  }

  private async performReconnect(componentId: string): Promise<void> {
    // Emit reconnect event
    console.log(`[Recovery] Reconnecting component: ${componentId}`);
    await this.sleep(500);
  }

  private async performFailover(componentId: string): Promise<void> {
    // Emit failover event
    console.log(`[Recovery] Failover for component: ${componentId}`);
    await this.sleep(2000);
  }

  private async performCircuitBreak(componentId: string): Promise<void> {
    // Emit circuit break event
    console.log(`[Recovery] Circuit break for component: ${componentId}`);
  }

  private async performRetry(componentId: string): Promise<void> {
    // Simple retry - does nothing, just a marker
    console.log(`[Recovery] Retry for component: ${componentId}`);
  }

  private async performNotify(componentId: string): Promise<void> {
    // Send notification
    console.log(`[Recovery] Notification sent for component: ${componentId}`);
  }

  private sleep(ms: number, signal?: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(resolve, ms);
      signal?.addEventListener('abort', () => {
        clearTimeout(timeout);
        reject(new Error('Sleep aborted'));
      });
    });
  }

  private addToHistory(componentId: string, action: RecoveryAction): void {
    const history = this.recoveryHistory.get(componentId) ?? [];
    history.push(action);

    // Keep only last 100 entries
    if (history.length > 100) {
      history.shift();
    }

    this.recoveryHistory.set(componentId, history);
  }
}

// Factory function
export function createRecoveryManager(): IRecoveryManager {
  return new RecoveryManager();
}
