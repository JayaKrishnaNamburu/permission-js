import type { Capability } from '@permissionjs/core';

export interface CapabilitySpec {
  capability: Capability;
  index: string;
  name: string;
  shortName: string;
  summary: string;
  apparatus: string;
  example: string;
}

export const CAPABILITIES: CapabilitySpec[] = [
  {
    capability: 'camera',
    index: '01',
    name: 'Camera',
    shortName: 'Camera',
    summary: 'Open a video preview from the default camera.',
    apparatus: 'Video preview',
    example: `button.addEventListener('click', async () => {
  const state = await client.inspect('camera');

  const blocked =
    !state.supported ||
    !state.secureContext ||
    state.policy.allowed === false ||
    state.state === 'denied';

  if (blocked) return;

  const session = await client.camera.acquire();
  video.srcObject = session.stream;
});`,
  },
  {
    capability: 'microphone',
    index: '02',
    name: 'Microphone',
    shortName: 'Mic',
    summary: 'Watch the input level of the default microphone.',
    apparatus: 'Input level',
    example: `button.addEventListener('click', async () => {
  const mic = await client.microphone.acquire();

  // mic.stream feeds an analyser or recorder
  mic.onEnded(() => console.log('ended'));
});`,
  },
  {
    capability: 'geolocation',
    index: '03',
    name: 'Geolocation',
    shortName: 'Location',
    summary: 'Read one position fix, with its accuracy.',
    apparatus: 'Position fix',
    example: `button.addEventListener('click', async () => {
  const position = await client.geolocation.get({
    enableHighAccuracy: true,
    timeout: 12_000,
  });

  console.log(position.coords);
});`,
  },
  {
    capability: 'notifications',
    index: '04',
    name: 'Notifications',
    shortName: 'Notify',
    summary: 'Ask for notification permission, then deliver a test.',
    apparatus: 'Delivery',
    example: `button.addEventListener('click', async () => {
  const result = await client.notifications.request();

  if (result === 'granted') {
    new Notification('Ready');
  }
});`,
  },
  {
    capability: 'clipboard-read',
    index: '05',
    name: 'Clipboard read',
    shortName: 'Read',
    summary: 'Read whatever text is currently on the clipboard.',
    apparatus: 'Clipboard in',
    example: `button.addEventListener('click', async () => {
  const state = await client.inspect('clipboard-read');

  const blocked =
    !state.supported ||
    !state.secureContext ||
    state.policy.allowed === false ||
    state.state === 'denied';

  if (blocked) return;

  const text = await client.clipboard.readText();
  console.log(text);
});`,
  },
  {
    capability: 'clipboard-write',
    index: '06',
    name: 'Clipboard write',
    shortName: 'Write',
    summary: 'Put text on the clipboard from a click.',
    apparatus: 'Clipboard out',
    example: `button.addEventListener('click', async () => {
  // one write per user gesture
  await client.clipboard.writeText('Hello');
});`,
  },
];
