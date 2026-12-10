import { createContext, useCallback, useContext } from 'react';
import { formatMoney, type CurrencyCode } from '../money/format';
import type { Language } from './language';
import { translate } from './translate';
import type { MessageKey } from './messages';
export const LanguageContext = createContext<Language>('en');
export function useTranslations(language: Language) {
  const t = useCallback((key: MessageKey, params?: Record<string, string | number>) => translate(language, key, params), [language]);
  const money = useCallback((amount: number, currency: CurrencyCode, style: 'words' | 'symbols' = 'words') => formatMoney(amount, currency, style, language), [language]);
  return { language, t, money };
}
export function useI18n() { return useTranslations(useContext(LanguageContext)); }
export const countTitle = { USD: 'Count dollars', CAD: 'Count Canadian dollars', EUR: 'Count euros', PLN: 'Count złoty', UAH: 'Count hryvnias' } as const;
export const currencyName = { USD: 'US dollars', CAD: 'Canadian dollars', EUR: 'Euros', PLN: 'Polish złoty', UAH: 'Ukrainian hryvnia' } as const;
export const levelName = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;
export const levelDetail = { easy: 'Small steps · simple amounts', medium: 'Mixed prices · closer choices', hard: 'Trickier prices · pennies included' } as const;
export const goodsName = { teddy: 'Teddy bear', car: 'Toy car', cupcake: 'Cupcake', crayons: 'Box of crayons', book: 'Storybook', ball: 'Beach ball', dinosaur: 'Toy dinosaur', kite: 'Kite' } as const;
