import { cadMoney } from './cad';
import { uahMoney } from './uah';
import { plnMoney } from './pln';
import { usdMoney, type MoneyItem } from './usd';
import { eurMoney } from './eur';
import type { CurrencyCode } from './format';
export type Currency = { code: CurrencyCode; name: string; symbol: string; gameTitle: string; money: MoneyItem[]; moneyKind?: 'all' | 'coins' | 'bills' };
export const currencies: Record<CurrencyCode, Currency> = {
  USD: { code: 'USD', name: 'US dollars', symbol: '$', gameTitle: 'Count dollars', money: usdMoney },
  CAD: { code: 'CAD', name: 'Canadian dollars', symbol: '$', gameTitle: 'Count Canadian dollars', money: cadMoney },
  EUR: { code: 'EUR', name: 'Euros', symbol: '€', gameTitle: 'Count euros', money: eurMoney },
  UAH: { code: 'UAH', name: 'Ukrainian hryvnia', symbol: '₴', gameTitle: 'Count hryvnias', money: uahMoney },
  PLN: { code: 'PLN', name: 'Polish złoty', symbol: 'zł', gameTitle: 'Count złoty', money: plnMoney },
};

export function currencyStorageCode(currency: Currency): string { return currency.code + (currency.moneyKind && currency.moneyKind !== 'all' ? `.${currency.moneyKind}` : ''); }
