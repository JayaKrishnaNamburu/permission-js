import type { ReadoutState } from '../lib/diagnostics';

export function StateLamp({ state, size = 'sm' }: { state: ReadoutState; size?: 'sm' | 'md' }) {
  return <span className={`lamp lamp--${size} lamp--${state}`} aria-hidden="true" />;
}
