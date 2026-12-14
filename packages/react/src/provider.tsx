import { PermissionClient } from '@permissionjs/core';
import type { ReactNode } from 'react';
import { createContext, useContext, useMemo } from 'react';

const defaultClient = new PermissionClient();
const PermissionsContext = createContext<PermissionClient | null>(null);

export interface PermissionsProviderProps {
  client?: PermissionClient;
  children: ReactNode;
}

export function PermissionsProvider({ client, children }: PermissionsProviderProps) {
  const value = useMemo(() => client ?? new PermissionClient(), [client]);

  return <PermissionsContext.Provider value={value}>{children}</PermissionsContext.Provider>;
}

export function usePermissionsClient(): PermissionClient {
  return useContext(PermissionsContext) ?? defaultClient;
}
