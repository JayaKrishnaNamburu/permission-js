import type { Capability } from '@permissionjs/core';
import type { PermissionResult } from '@permissionjs/react';
import { usePermission } from '@permissionjs/react';
import { CapabilityRail } from './components/CapabilityRail';
import { CodeBlock } from './components/CodeBlock';
import { CopyButton } from './components/CopyButton';
import { EnvironmentStrip } from './components/EnvironmentStrip';
import { GitHubLink } from './components/GitHubLink';
import { SkillInstall } from './components/SkillInstall';
import { SnapshotPanel } from './components/SnapshotPanel';
import { BluetoothDemo } from './demos/BluetoothDemo';
import { CameraDemo } from './demos/CameraDemo';
import { ClipboardReadDemo } from './demos/ClipboardReadDemo';
import { ClipboardWriteDemo } from './demos/ClipboardWriteDemo';
import { GeolocationDemo } from './demos/GeolocationDemo';
import { MicrophoneDemo } from './demos/MicrophoneDemo';
import { NotificationsDemo } from './demos/NotificationsDemo';
import { StorageAccessDemo } from './demos/StorageAccessDemo';
import type { DemoProps } from './demos/types';
import { CAPABILITIES } from './lib/capabilities';

const INSTALL_COMMAND = 'pnpm add @permissionjs/core @permissionjs/react';

function Demo({ spec, permission }: DemoProps) {
  switch (spec.capability) {
    case 'camera':
      return <CameraDemo spec={spec} permission={permission} />;
    case 'microphone':
      return <MicrophoneDemo spec={spec} permission={permission} />;
    case 'geolocation':
      return <GeolocationDemo spec={spec} permission={permission} />;
    case 'notifications':
      return <NotificationsDemo spec={spec} permission={permission} />;
    case 'clipboard-read':
      return <ClipboardReadDemo spec={spec} permission={permission} />;
    case 'clipboard-write':
      return <ClipboardWriteDemo spec={spec} permission={permission} />;
    case 'storage-access':
      return <StorageAccessDemo spec={spec} permission={permission} />;
    case 'bluetooth':
      return <BluetoothDemo spec={spec} permission={permission} />;
    default:
      return null;
  }
}

export function App() {
  const camera = usePermission('camera');
  const microphone = usePermission('microphone');
  const geolocation = usePermission('geolocation');
  const notifications = usePermission('notifications');
  const clipboardRead = usePermission('clipboard-read');
  const clipboardWrite = usePermission('clipboard-write');
  const storageAccess = usePermission('storage-access');
  const bluetooth = usePermission('bluetooth');

  const permissions: Record<Capability, PermissionResult> = {
    camera,
    microphone,
    geolocation,
    notifications,
    'clipboard-read': clipboardRead,
    'clipboard-write': clipboardWrite,
    'storage-access': storageAccess,
    bluetooth,
  };

  function refreshAll() {
    for (const permission of Object.values(permissions)) {
      permission.refresh();
    }
  }

  return (
    <div id="top">
      <header className="masthead">
        <div className="page masthead__inner">
          <a className="wordmark" href="#top">
            <span className="wordmark__mark" aria-hidden="true" />
            @permissionjs
          </a>
          <div className="masthead__links">
            <p className="micro masthead__meta">
              Capability bench · {String(CAPABILITIES.length).padStart(2, '0')} channels
            </p>
            <GitHubLink />
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="page">
          <div className="hero__top">
            <div className="hero__lead">
              <p className="micro hero__eyebrow">Browser permission APIs, made consistent</p>
              <h1 className="hero__title">Each capability reports before it asks.</h1>
            </div>
            <div className="hero__aside">
              <p className="hero__intro">
                The browser already provides the permission APIs. @permissionjs is the compatibility
                layer on top: one typed client for the eight capabilities we cover, with real-time
                status, availability checks, and typed capability handles. These examples query
                first, call native APIs from your click, and print each JSON result below the
                controls.
              </p>
              <p className="hero__note">
                Capability imports are tree-shakable: pull in only the capability you need.
              </p>
              <div className="install">
                <CodeBlock
                  code={INSTALL_COMMAND}
                  language="sh"
                  header={
                    <>
                      <span className="micro">Install</span>
                      <span className="code-panel__meta">SH</span>
                      <CopyButton text={INSTALL_COMMAND} label="Copy install command" />
                    </>
                  }
                />
              </div>
              <SkillInstall />
            </div>
          </div>

          <div className="hero__snapshot">
            <SnapshotPanel onRefresh={refreshAll} />
          </div>
        </div>
      </section>

      <CapabilityRail items={CAPABILITIES} />

      <EnvironmentStrip status={camera.status} />

      <main className="page">
        <div className="column-labels" aria-hidden="true">
          <span className="micro">Capability</span>
          <span className="micro">Status</span>
          <span className="micro">Usage</span>
        </div>

        {CAPABILITIES.map((spec) => (
          <Demo key={spec.capability} spec={spec} permission={permissions[spec.capability]} />
        ))}
      </main>

      <footer className="footer">
        <div className="page footer__inner">
          <p className="micro">@permissionjs · Capability bench</p>
          <p className="footer__note">Query first. Use capability handles. Branch on the reason.</p>
        </div>
      </footer>
    </div>
  );
}
