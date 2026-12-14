import { PermissionClient } from '@permissionjs/core';
import type { ReactNode } from 'react';
import { createContext, useContext, useMemo } from 'react';

const defaultClient = new PermissionClient();
const PermissionsContext = createContext<PermissionClient | null>(null);

/**
 * Supplies one {@link PermissionClient} to the hook tree.
 *
 * Optional: without a provider, hooks share a default client. Use it to inject a
 * shared or subclassed client.
 */
export interface PermissionsProviderProps {
  client?: PermissionClient;
  children: ReactNode;
}

/**
 * Provides a shared {@link PermissionClient} to {@link usePermission}.
 * Wrap the subtree that uses the hook.
 */
export function PermissionsProvider({ client, children }: PermissionsProviderProps) {
  const value = useMemo(() => client ?? new PermissionClient(), [client]);

  return <PermissionsContext.Provider value={value}>{children}</PermissionsContext.Provider>;
}

/**
 * Returns the client from the nearest {@link PermissionsProvider}, or the
 * shared default client when there is no provider.
 */
export function usePermissionsClient(): PermissionClient {
  return useContext(PermissionsContext) ?? defaultClient;
}
