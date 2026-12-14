/**
 * Every capability the SDK understands. Use it to drive menus, settings screens,
 * or validation instead of hard-coding strings.
 */
export const CAPABILITIES = [
  'camera',
  'microphone',
  'geolocation',
  'notifications',
  'clipboard-read',
  'clipboard-write',
] as const;

export type Capability = (typeof CAPABILITIES)[number];

/**
 * The permission states defined by the Permissions API.
 *
 * `prompt` means no decision yet.
 */
export const PERMISSION_STATES = ['granted', 'denied', 'prompt'] as const;

export type PermissionState = (typeof PERMISSION_STATES)[number];

/**
 * Narrows an unknown value to a {@link Capability}.
 *
 * Useful when a capability name comes from a URL, config file, or user input.
 *
 * @example
 * ```ts
 * if (isCapability(requested)) {
 *   const diagnostic = await permissions.inspect(requested);
 * }
 * ```
 */
export function isCapability(value: unknown): value is Capability {
  return typeof value === 'string' && (CAPABILITIES as readonly string[]).includes(value);
}
