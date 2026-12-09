import { resolveLanguage } from './language';
/** Hermes Intl resolves the device locale on iOS and Android without a network request. */
export function detectDeviceLanguage() {
  try { return resolveLanguage(undefined, [Intl.DateTimeFormat().resolvedOptions().locale]); }
  catch { return resolveLanguage(undefined, []); }
}
