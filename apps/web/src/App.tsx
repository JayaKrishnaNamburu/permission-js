import type { Capability } from '@permissionjs/core';
import type { PermissionResult } from '@permissionjs/react';
import { usePermission } from '@permissionjs/react';
import { CodeBlock } from './components/CodeBlock';
import { CopyButton } from './components/CopyButton';
import { EnvironmentStrip } from './components/EnvironmentStrip';
import { GitHubLink } from './components/GitHubLink';
import { SkillInstall } from './components/SkillInstall';
import { SnapshotPanel } from './components/SnapshotPanel';
import { StateRail } from './components/StateRail';
import { CameraDemo } from './demos/CameraDemo';
import { ClipboardReadDemo } from './demos/ClipboardReadDemo';
import { ClipboardWriteDemo } from './demos/ClipboardWriteDemo';
import { GeolocationDemo } from './demos/GeolocationDemo';
import { MicrophoneDemo } from './demos/MicrophoneDemo';
import { NotificationsDemo } from './demos/NotificationsDemo';
import type { DemoProps } from './demos/types';
import { CAPABILITIES } from './lib/capabilities';
import { readoutState } from './lib/diagnostics';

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

  const permissions: Record<Capability, PermissionResult> = {
    camera,
    microphone,
    geolocation,
    notifications,
    'clipboard-read': clipboardRead,
    'clipboard-write': clipboardWrite,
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
            <p className="micro masthead__meta">Capability bench · 06 channels</p>
            <a className="docs-link" href="/docs/index.html">
              API docs
            </a>
            <GitHubLink />
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="page hero__grid">
          <div className="hero__main">
            <p className="micro hero__eyebrow">Browser permission APIs, made consistent</p>
            <h1 className="hero__title">Each capability reports before it asks.</h1>
            <p className="hero__intro">
              The browser already provides the permission APIs. @permissionjs is the consistency
              layer on top: one typed client for the six capabilities we cover, with compatibility
              checks and browser-specific fallbacks handled. These examples inspect first, request
              only from your click, and print each JSON result below the controls.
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

          <div className="hero__snapshot">
            <SnapshotPanel onRefresh={refreshAll} />
          </div>
        </div>
      </section>

      <StateRail
        items={CAPABILITIES.map((spec) => ({
          spec,
          state: readoutState(
            permissions[spec.capability].diagnostic,
            permissions[spec.capability].loading,
          ),
        }))}
      />

      <EnvironmentStrip diagnostic={camera.diagnostic} />

      <main className="page">
        <div className="column-labels" aria-hidden="true">
          <span className="micro">Capability</span>
          <span className="micro">Diagnostic</span>
          <span className="micro">Apparatus</span>
        </div>

        {CAPABILITIES.map((spec) => (
          <Demo key={spec.capability} spec={spec} permission={permissions[spec.capability]} />
        ))}
      </main>

      <footer className="footer">
        <div className="page footer__inner">
          <p className="micro">@permissionjs · Capability bench</p>
          <p className="footer__note">
            Inspect first. Request from a gesture. Branch on the error name.
          </p>
        </div>
      </footer>
    </div>
  );
}
