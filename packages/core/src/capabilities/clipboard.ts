import { AccessGuard } from '../access';
import {
  ADVICE,
  createDiagnostic,
  diagnosticToError,
  uniqueAdvice,
  withPolicyHint,
} from '../diagnostics';
import {
  hasTransientActivation,
  isChromium,
  isSecureContext,
  queryPermissionState,
  requireBrowser,
} from '../environment';
import { PermissionError } from '../errors';
import { canResetPermission, resetPermission } from '../reset';
import type {
  Advice,
  CapabilityDiagnostic,
  ClipboardOperation,
  PermissionWatcher,
  ResetResult,
  WatchHandle,
} from '../types';
import { watchPermission } from '../watch';

/**
 * Clipboard read and write capability. Use it standalone for a minimal bundle,
 * or through `PermissionClient.clipboard`.
 *
 * @example
 * ```ts
 * import { ClipboardAccess } from '@permissionjs/core/clipboard';
 *
 * const clipboard = new ClipboardAccess();
 * const diagnostic = await clipboard.inspect('clipboard-read');
 * const text = await clipboard.readText(); // call from a gesture
 * ```
 */
export class ClipboardAccess extends AccessGuard {
  /**
   * Reports clipboard facts for one direction without touching the clipboard.
   */
  async inspect(capability: ClipboardOperation): Promise<CapabilityDiagnostic> {
    const { base, blocked } = this.environment(capability);
    if (blocked) {
      return blocked;
    }

    const clipboard = navigator.clipboard;
    const method = capability === 'clipboard-read' ? clipboard?.readText : clipboard?.writeText;
    if (!clipboard || typeof method !== 'function') {
      return createDiagnostic(base, {
        supported: false,
        advice: [ADVICE.unsupported],
      });
    }

    const query = await queryPermissionState(capability);
    const requiresGesture = capability === 'clipboard-read' ? true : !isChromium();

    if (query.queryable && query.state === 'denied') {
      return createDiagnostic(base, {
        state: 'denied',
        queryable: true,
        advice: withPolicyHint(base, [ADVICE.settings]),
      });
    }

    if (query.queryable && query.state === 'granted') {
      return createDiagnostic(base, {
        state: 'granted',
        queryable: true,
        advice: [],
      });
    }

    if (query.queryable && query.state === 'prompt') {
      return createDiagnostic(base, {
        state: 'prompt',
        queryable: true,
        canRequest: true,
        advice: requiresGesture ? [ADVICE.gesture] : [],
      });
    }

    return createDiagnostic(base, {
      canRequest: true,
      advice: uniqueAdvice([ADVICE.notQueryable], requiresGesture ? [ADVICE.gesture] : undefined),
    });
  }

  /**
   * Observes one clipboard direction and emits immediately. Stop the handle on
   * unmount.
   */
  watch(capability: ClipboardOperation, listener: PermissionWatcher): WatchHandle {
    return watchPermission(capability, () => this.inspect(capability), listener);
  }

  /** Whether this browser exposes `navigator.permissions.revoke()`. */
  canReset(): boolean {
    return canResetPermission();
  }

  /**
   * Best-effort reset for one clipboard direction. `reset: false` is a normal
   * result; show `diagnostic.advice`.
   */
  reset(capability: ClipboardOperation): Promise<ResetResult> {
    return resetPermission(capability, () => this.inspect(capability));
  }

  /**
   * Reads text from the clipboard.
   *
   * Call from a click or tap handler. Rejects with a {@link PermissionError}
   * when the browser requires a gesture or the user denies access.
   */
  async readText(): Promise<string> {
    requireBrowser('clipboard-read');
    const diagnostic = await this.inspect('clipboard-read');

    if (this.unavailable(diagnostic)) {
      throw diagnosticToError(diagnostic, 'Unable to read from the clipboard.');
    }

    try {
      return await navigator.clipboard.readText();
    } catch (error) {
      throw this.normalizeClipboardError(error, 'clipboard-read', diagnostic.advice);
    }
  }

  /**
   * Writes text to the clipboard. Call from a click or tap handler.
   *
   * Throws `TypeError` when `text` is not a string, and {@link PermissionError}
   * when the browser denies or blocks the write.
   */
  async writeText(text: string): Promise<void> {
    requireBrowser('clipboard-write');
    const diagnostic = await this.inspect('clipboard-write');

    if (this.unavailable(diagnostic)) {
      throw diagnosticToError(diagnostic, 'Unable to write to the clipboard.');
    }

    if (typeof text !== 'string') {
      throw new TypeError('Clipboard text must be a string.');
    }

    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      throw this.normalizeClipboardError(error, 'clipboard-write', diagnostic.advice);
    }
  }

  private normalizeClipboardError(
    error: unknown,
    capability: ClipboardOperation,
    advice: readonly Advice[],
  ): PermissionError {
    const name =
      error instanceof DOMException ? error.name : (error as { name?: string } | undefined)?.name;

    if (name === 'NotAllowedError') {
      if (!hasTransientActivation()) {
        return new PermissionError('The clipboard requires a user gesture.', {
          name: 'NotAllowedError',
          capability,
          advice: [ADVICE.gesture],
          cause: error,
        });
      }

      return new PermissionError('Clipboard access was denied.', {
        name: 'NotAllowedError',
        capability,
        advice: [ADVICE.settings],
        cause: error,
      });
    }

    if (name === 'SecurityError') {
      if (!isSecureContext()) {
        return new PermissionError('The clipboard requires a secure context.', {
          name: 'SecurityError',
          capability,
          advice: [ADVICE.https],
          cause: error,
        });
      }

      return new PermissionError('Clipboard access is blocked by the page policy.', {
        name: 'SecurityError',
        capability,
        advice: [ADVICE.policy],
        cause: error,
      });
    }

    if (name === 'NotSupportedError') {
      return new PermissionError('This browser does not support this clipboard operation.', {
        name: 'NotSupportedError',
        capability,
        advice: [ADVICE.unsupported],
        cause: error,
      });
    }

    if (name === 'AbortError') {
      return new PermissionError('The clipboard operation was aborted.', {
        name: 'AbortError',
        capability,
        advice,
        cause: error,
      });
    }

    return new PermissionError('Unable to access the clipboard.', {
      name: 'UnknownError',
      capability,
      advice,
      cause: error,
    });
  }
}
