export type CurrencyCode = 'USD' | 'EUR';

/** Money values are always integer cents. Child-facing labels never use decimals. */
export function formatMoney(cents: number, currency: CurrencyCode = 'USD', style: 'words' | 'symbols' = 'words'): string {
  const symbol = currency === 'EUR' ? '€' : '$';
  const minorSymbol = currency === 'EUR' ? 'c' : '¢';
  const major = currency === 'EUR' ? 'euro' : 'dollar';
  if (!Number.isSafeInteger(cents) || cents < 0) {
    throw new RangeError('Money must be a non-negative, safe integer number of cents.');
  }
  const dollars = Math.floor(cents / 100);
  const remainder = cents % 100;
  if (style === 'symbols') {
    if (!dollars) return `${remainder}${minorSymbol}`;
    return remainder ? `${symbol}${dollars} + ${remainder}${minorSymbol}` : `${symbol}${dollars}`;
  }
  const parts: string[] = [];
  if (dollars) parts.push(`${dollars} ${major}${dollars === 1 ? '' : 's'}`);
  if (remainder || !dollars) parts.push(`${remainder} ${remainder === 1 ? 'cent' : 'cents'}`);
  return parts.join(' ');
}

export function formatUsdAmount(cents: number, style: 'words' | 'symbols' = 'words'): string {
  return formatMoney(cents, 'USD', style);
}
