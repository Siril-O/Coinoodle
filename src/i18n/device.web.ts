import { resolveLanguage } from './language';
/** Standard browser preferences; saved app settings take precedence after initial detection. */
export function detectDeviceLanguage() {
  if (typeof navigator === 'undefined') return resolveLanguage(undefined, []);
  return resolveLanguage(undefined, navigator.languages?.length ? navigator.languages : [navigator.language]);
}
