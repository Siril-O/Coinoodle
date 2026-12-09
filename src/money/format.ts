export type CurrencyCode = 'USD' | 'EUR' | 'PLN' | 'UAH';

/** Money values are always integer cents. Child-facing labels never use decimals. */
export function formatMoney(cents: number, currency: CurrencyCode = 'USD', style: 'words' | 'symbols' = 'words'): string {
  if (currency === 'UAH') return formatUah(cents, style);
  if (currency === 'PLN') return formatPln(cents, style);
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

function polishUnit(value: number, one: string, few: string, many: string): string {
  if (value === 1) return one;
  return value % 10 >= 2 && value % 10 <= 4 && (value % 100 < 12 || value % 100 > 14) ? few : many;
}
function formatPln(grosze: number, style: 'words' | 'symbols'): string {
  if (!Number.isSafeInteger(grosze) || grosze < 0) throw new RangeError('Money must be a non-negative, safe integer number of grosze.');
  const major = Math.floor(grosze / 100);
  const minor = grosze % 100;
  const parts: string[] = [];
  if (major) parts.push(style === 'symbols' ? `${major} zł` : `${major} ${polishUnit(major, 'złoty', 'złote', 'złotych')}`);
  if (minor || !major) parts.push(style === 'symbols' ? `${minor} gr` : `${minor} ${polishUnit(minor, 'grosz', 'grosze', 'groszy')}`);
  return parts.join(style === 'symbols' ? ' + ' : ' ');
}

function ukrainianUnit(value: number, one: string, few: string, many: string): string {
  const last = value % 10, lastTwo = value % 100;
  if (lastTwo >= 11 && lastTwo <= 14) return many;
  return last === 1 ? one : last >= 2 && last <= 4 ? few : many;
}
function formatUah(kopiikas: number, style: 'words' | 'symbols'): string {
  if (!Number.isSafeInteger(kopiikas) || kopiikas < 0) throw new RangeError('Money must be a non-negative, safe integer number of kopiikas.');
  const major = Math.floor(kopiikas / 100), minor = kopiikas % 100;
  const parts: string[] = [];
  if (major) parts.push(style === 'symbols' ? `${major} ₴` : `${major} ${ukrainianUnit(major, 'гривня', 'гривні', 'гривень')}`);
  if (minor || !major) parts.push(style === 'symbols' ? `${minor} коп` : `${minor} ${ukrainianUnit(minor, 'копійка', 'копійки', 'копійок')}`);
  return parts.join(style === 'symbols' ? ' + ' : ' ');
}
