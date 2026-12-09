export const languages = [
  { code: 'en', name: 'English' },
  { code: 'pl', name: 'Polski' },
  { code: 'uk', name: 'Українська' },
] as const;
export type Language = typeof languages[number]['code'];
export function isLanguage(value: unknown): value is Language { return languages.some(item => item.code === value); }
/** Use the first supported language in the browser/device preference order. */
export function resolveLanguage(saved: unknown, preferred: readonly string[]): Language {
  if (isLanguage(saved)) return saved;
  for (const tag of preferred) {
    const code = tag.trim().toLowerCase().split(/[-_]/)[0];
    if (isLanguage(code)) return code;
  }
  return 'en';
}
export function languageForCurrency(currency: string): Language {
  return currency === 'PLN' ? 'pl' : currency === 'UAH' ? 'uk' : 'en';
}
