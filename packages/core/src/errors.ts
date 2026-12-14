import type {
  Capability,
  PermissionErrorOptions,
  PermissionReason,
  PermissionState,
} from './types';

export class PermissionError extends Error {
  readonly capability: Capability;
  readonly reason: PermissionReason;
  readonly state: PermissionState | null;
  override readonly cause?: unknown;

  constructor(options: PermissionErrorOptions) {
    super(options.message ?? `Unable to use ${options.capability}: ${options.reason}.`);
    this.name = 'PermissionError';
    this.capability = options.capability;
    this.reason = options.reason;
    this.state = options.state ?? null;
    this.cause = options.cause;
  }
}
