import type { Language } from './language';
import { messages, type MessageKey } from './messages.ts';
export function translate(language: Language, key: MessageKey, params: Record<string, string | number> = {}): string {
  return messages[language][key].replace(/\{(\w+)\}/g, (match, name: string) => String(params[name] ?? match));
}
