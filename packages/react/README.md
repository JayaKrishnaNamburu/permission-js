# @permissionjs/react

React provider and `usePermission` hook for browser capability access and
diagnostics. Hooks observe only; they never prompt or acquire.

A thin React binding over the typed client. The web platform does the work; this
package makes the same consistency layer observable from React.

## Install

```sh
pnpm add @permissionjs/react react
```

`@permissionjs/core` is a peer dependency and is installed with the hook package.

## Usage

```tsx
'use client';

import { PermissionsProvider, usePermission, usePermissionsClient } from '@permissionjs/react';

function CameraStatus() {
  const client = usePermissionsClient();
  const { diagnostic, loading, refresh } = usePermission('camera');

  if (loading) {
    return <p>Checking camera…</p>;
  }

  return (
    <div>
      <p>{diagnostic?.state ?? 'not reported'}</p>
      <button
        type="button"
        onClick={() => client.camera.acquire({ video: true })}
        disabled={
          !diagnostic ||
          !diagnostic.supported ||
          !diagnostic.secureContext ||
          diagnostic.policy.allowed === false ||
          diagnostic.state === 'denied'
        }
      >
        Start camera
      </button>
      <button type="button" onClick={refresh}>
        Re-inspect
      </button>
      {diagnostic?.advice.map((item) => <p key={item.id}>{item.message}</p>)}
    </div>
  );
}

export function App() {
  return (
    <PermissionsProvider>
      <CameraStatus />
    </PermissionsProvider>
  );
}
```

The provider is optional; without it, hooks share a default `PermissionClient`.
Wrap a subtree when you need a shared or subclassed client.

## Rules

1. Render from `diagnostic`; do not request on mount.
2. Call acquisition methods from an event handler.
3. Branch on `PermissionError.name`, and on `error.code` for geolocation.
4. In Next.js, components that call hooks need `'use client'`.

## Docs

Install the agent skill with:

```sh
npx skills add JayaKrishnaNamburu/permission-js --skill permissionjs
```
