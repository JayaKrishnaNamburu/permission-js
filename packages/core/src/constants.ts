export const CAPABILITIES = [
  'camera',
  'microphone',
  'geolocation',
  'notifications',
  'clipboard-read',
  'clipboard-write',
  'storage-access',
  'bluetooth',
] as const;

export type Capability = (typeof CAPABILITIES)[number];

export const PERMISSION_STATES = ['granted', 'denied', 'prompt'] as const;

export type PermissionState = (typeof PERMISSION_STATES)[number];

export function isCapability(value: unknown): value is Capability {
  return typeof value === 'string' && (CAPABILITIES as readonly string[]).includes(value);
}
