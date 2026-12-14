export type RuntimeContext = 'window' | 'worker' | 'none';

type WorkerGlobalScopeConstructor = abstract new (...args: never[]) => object;

export function getRuntimeContext(): RuntimeContext {
  if (typeof window !== 'undefined') {
    return 'window';
  }

  const WorkerGlobalScopeCtor = (
    globalThis as typeof globalThis & { WorkerGlobalScope?: WorkerGlobalScopeConstructor }
  ).WorkerGlobalScope;

  if (
    typeof WorkerGlobalScopeCtor === 'function' &&
    typeof self !== 'undefined' &&
    self instanceof WorkerGlobalScopeCtor
  ) {
    return 'worker';
  }

  return 'none';
}

export function isBrowserRuntime(): boolean {
  return getRuntimeContext() !== 'none';
}

export function isWorkerContext(): boolean {
  return getRuntimeContext() === 'worker';
}
