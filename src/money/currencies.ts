import { usdMoney, type MoneyItem } from './usd';
import { eurMoney } from './eur';
import type { CurrencyCode } from './format';
export type Currency = { code: CurrencyCode; name: string; symbol: string; gameTitle: string; money: MoneyItem[] };
export const currencies: Record<CurrencyCode, Currency> = {
  USD: { code: 'USD', name: 'US dollars', symbol: '$', gameTitle: 'Count dollars', money: usdMoney },
  EUR: { code: 'EUR', name: 'Euros', symbol: '€', gameTitle: 'Count euros', money: eurMoney },
};
