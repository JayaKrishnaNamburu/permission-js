import type { DiagnosticBase } from './diagnostics';
import { ADVICE, createDiagnostic, getDiagnosticBase } from './diagnostics';
import type { Capability, CapabilityDiagnostic } from './types';

export interface AccessEnvironment {
  base: DiagnosticBase;
  blocked: CapabilityDiagnostic | null;
}

/**
 * Shared environment guard for every capability accessor. A blocked diagnostic
 * means the document itself prevents the capability from being used, so the
 * accessor must never try to query or prompt.
 */
export abstract class AccessGuard {
  protected environment(capability: Capability): AccessEnvironment {
    const base = getDiagnosticBase(capability);

    if (typeof window === 'undefined' || typeof navigator === 'undefined') {
      return {
        base,
        blocked: createDiagnostic(base, {
          supported: false,
          advice: [ADVICE.unsupported],
        }),
      };
    }

    if (!base.secureContext) {
      return {
        base,
        blocked: createDiagnostic(base, {
          advice: [ADVICE.https],
        }),
      };
    }

    if (base.policy.allowed === false) {
      return {
        base,
        blocked: createDiagnostic(base, {
          state: 'denied',
          advice: [ADVICE.policy],
        }),
      };
    }

    return { base, blocked: null };
  }

  /**
   * True when the diagnostic describes a document-level blocker. A missing
   * device is not included because the browser reports that at request time.
   */
  protected unavailable(diagnostic: CapabilityDiagnostic): boolean {
    return (
      !diagnostic.supported ||
      !diagnostic.secureContext ||
      diagnostic.policy.allowed === false ||
      diagnostic.state === 'denied'
    );
  }
}
