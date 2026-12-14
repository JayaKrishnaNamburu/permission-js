import Bowser from 'bowser';

export type BrowserName =
  'chrome' | 'safari' | 'firefox' | 'edge' | 'opera' | 'samsung-internet' | 'other';

export type BrowserOS = 'macos' | 'windows' | 'linux' | 'ios' | 'android' | 'chromeos' | 'other';

/**
 * Structured browser and OS facts, including engine-level booleans that are
 * safer than user-agent matching. `isWebKit` is true for Safari and every iOS
 * browser; `isChromium` is false on iOS even when the browser is Chrome.
 */
export interface BrowserInfo {
  name: BrowserName;
  version: string | null;
  os: BrowserOS;
  isWebKit: boolean;
  isChromium: boolean;
  isIOS: boolean;
}

let cachedBrowserInfo: BrowserInfo | null | undefined;

/**
 * Returns browser and OS facts, or `null` when there is no `window` or
 * `navigator` (for example during SSR). The result is cached after the first
 * call.
 *
 * @example
 * ```ts
 * import { getBrowserInfo } from '@permissionjs/core/browser';
 *
 * const browser = getBrowserInfo();
 * if (browser?.isWebKit && browser.isIOS) {
 *   // iOS: media requests require a user gesture.
 * }
 * ```
 */
export function getBrowserInfo(): BrowserInfo | null {
  if (cachedBrowserInfo !== undefined) {
    return cachedBrowserInfo;
  }

  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    cachedBrowserInfo = null;
    return cachedBrowserInfo;
  }

  try {
    const parser = Bowser.getParser(navigator.userAgent);
    const rawName = parser.getBrowserName(true);
    const rawOS = parser.getOSName(true);
    const isIOS =
      rawOS === 'ios' || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isWebKit = isIOS || rawName === 'safari';
    const isChromium =
      !isIOS &&
      (rawName === 'chrome' ||
        rawName === 'chromium' ||
        rawName === 'edge' ||
        rawName === 'opera' ||
        rawName === 'samsung_internet' ||
        rawName === 'yandex' ||
        rawName === 'brave' ||
        rawName === 'vivaldi' ||
        rawName === 'naver');

    cachedBrowserInfo = {
      name: normalizeBrowserName(rawName),
      version: parser.getBrowserVersion() || null,
      os: normalizeOS(rawOS),
      isWebKit,
      isChromium,
      isIOS,
    };
  } catch {
    cachedBrowserInfo = null;
  }

  return cachedBrowserInfo;
}

function normalizeBrowserName(name: string): BrowserName {
  switch (name) {
    case 'chrome':
    case 'safari':
    case 'firefox':
    case 'edge':
    case 'opera':
      return name;
    case 'samsung_internet':
      return 'samsung-internet';
    default:
      return 'other';
  }
}

function normalizeOS(name: string): BrowserOS {
  switch (name) {
    case 'macos':
    case 'windows':
    case 'linux':
    case 'ios':
    case 'android':
    case 'chromeos':
      return name;
    default:
      return 'other';
  }
}
