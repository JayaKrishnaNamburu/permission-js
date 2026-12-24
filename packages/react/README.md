# @permissionjs/react

React provider and `usePermission` hook for the @permissionjs permission
compatibility layer. Hooks observe only; they never prompt or acquire. Covers
camera, microphone, geolocation, notifications, clipboard, storage access, and
Bluetooth through the typed `Capability` union from `@permissionjs/core`.

## Install

```sh
pnpm add @permissionjs/react react
```

`@permissionjs/core` is a peer dependency and is installed with the hook package.
`PermissionsProvider` is optional; without it hooks and `usePermissionsClient()`
share a default `PermissionClient`. Wrap a subtree to inject a shared or
subclassed client.

## Usage

```tsx
'use client';

import { PermissionError } from '@permissionjs/core';
import { PermissionsProvider, usePermission, usePermissionsClient } from '@permissionjs/react';
import { useRef } from 'react';

function CameraStatus() {
  const client = usePermissionsClient();
  const { status, loading, refresh } = usePermission('camera');
  const videoRef = useRef<HTMLVideoElement>(null);

  if (loading) {
    return <p>Checking camera…</p>;
  }

  async function start() {
    if (!status?.available) {
      return;
    }

    try {
      const camera = await client.camera.acquire();
      const stream = await camera.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      if (error instanceof PermissionError) {
        console.error(error.reason, error.state);
      } else {
        console.error(error);
      }
    }
  }

  return (
    <div>
      <video ref={videoRef} autoPlay playsInline muted />
      <p>{status?.reason ?? 'not reported'}</p>
      <button type="button" onClick={start} disabled={!status?.available}>
        Start camera
      </button>
      <button type="button" onClick={refresh}>
        Refresh
      </button>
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

## Rules

1. Render from `status.reason` and `status.available`; do not request on mount.
2. Gate on `status.available`, then call `acquire()` and handle methods from an
   event handler (including `bluetooth.requestDevice()` and
   `storageAccess.requestStorageAccess()`).
3. Branch on `PermissionError.reason` for SDK checks and on platform error names
   or geolocation `code` for native handle calls.
4. In Next.js, components that call hooks need `'use client'`.

## Docs

Install the agent skill with:

```sh
npx skills add JayaKrishnaNamburu/permission-js --skill permissionjs
```
