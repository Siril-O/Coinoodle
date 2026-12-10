import type { Language } from '../i18n/language';
export type CurrencyCode = 'USD' | 'CAD' | 'EUR' | 'PLN' | 'UAH';
type Forms = readonly [string, string, string];
const units: Record<Language, Record<CurrencyCode, readonly [Forms, Forms]>> = {
  en: {
    USD: [['dollar','dollars','dollars'], ['cent','cents','cents']],
    CAD: [['dollar','dollars','dollars'], ['cent','cents','cents']],
    EUR: [['euro','euros','euros'], ['cent','cents','cents']],
    PLN: [['zloty','zlotys','zlotys'], ['grosz','groszy','groszy']],
    UAH: [['hryvnia','hryvnias','hryvnias'], ['kopiika','kopiikas','kopiikas']],
  },
  pl: {
    USD: [['dolar','dolary','dolarów'], ['cent','centy','centów']],
    CAD: [['dolar','dolary','dolarów'], ['cent','centy','centów']],
    EUR: [['euro','euro','euro'], ['cent','centy','centów']],
    PLN: [['złoty','złote','złotych'], ['grosz','grosze','groszy']],
    UAH: [['hrywna','hrywny','hrywien'], ['kopiejka','kopiejki','kopiejek']],
  },
  uk: {
    USD: [['долар','долари','доларів'], ['цент','центи','центів']],
    CAD: [['долар','долари','доларів'], ['цент','центи','центів']],
    EUR: [['євро','євро','євро'], ['цент','центи','центів']],
    PLN: [['злотий','злотих','злотих'], ['грош','гроші','грошів']],
    UAH: [['гривня','гривні','гривень'], ['копійка','копійки','копійок']],
  },
};
function unit(value: number, forms: Forms, language: Language): string {
  if (language === 'en') return forms[value === 1 ? 0 : 2];
  if (language === 'pl' && value === 1) return forms[0];
  const last = value % 10, lastTwo = value % 100;
  if (lastTwo >= 11 && lastTwo <= 14) return forms[2];
  if (language === 'uk' && last === 1) return forms[0];
  return forms[last >= 2 && last <= 4 ? 1 : 2];
}
function validate(cents: number) {
  if (!Number.isSafeInteger(cents) || cents < 0) throw new RangeError('Money must be a non-negative, safe integer number of minor units.');
}
/** Currency selects the money; language independently selects the words. No decimal notation. */
export function formatMoney(cents: number, currency: CurrencyCode = 'USD', style: 'words' | 'symbols' = 'words', language: Language = currency === 'PLN' ? 'pl' : currency === 'UAH' ? 'uk' : 'en'): string {
  validate(cents);
  const major = Math.floor(cents / 100), minor = cents % 100;
  const parts: string[] = [];
  if (style === 'symbols') {
    const minorSymbol = (currency === 'USD' || currency === 'CAD') ? '¢' : currency === 'EUR' ? 'c' : currency === 'PLN' ? ' gr' : language === 'uk' ? ' коп' : ' kop';
    if (major) parts.push((currency === 'USD' || currency === 'CAD') ? `$${major}` : currency === 'EUR' ? `€${major}` : currency === 'PLN' ? `${major} zł` : `${major} ₴`);
    if (minor || !major) parts.push(`${minor}${minorSymbol}`);
    return parts.join(' + ');
  }
  if (major) parts.push(`${major} ${unit(major, units[language][currency][0], language)}`);
  if (minor || !major) parts.push(`${minor} ${unit(minor, units[language][currency][1], language)}`);
  return parts.join(' ');
}
export function formatUsdAmount(cents: number, style: 'words' | 'symbols' = 'words'): string { return formatMoney(cents, 'USD', style); }

const numbers: Record<Language, Record<number, string>> = {
  en: {1:'one',2:'two',5:'five',10:'ten',20:'twenty',25:'twenty-five',50:'fifty',100:'one hundred',200:'two hundred',500:'five hundred',1000:'one thousand',2000:'two thousand'},
  pl: {1:'jeden',2:'dwa',5:'pięć',10:'dziesięć',20:'dwadzieścia',25:'dwadzieścia pięć',50:'pięćdziesiąt',100:'sto',200:'dwieście',500:'pięćset',1000:'tysiąc',2000:'dwa tysiące'},
  uk: {1:'один',2:'два',5:'п’ять',10:'десять',20:'двадцять',25:'двадцять п’ять',50:'п’ятдесят',100:'сто',200:'двісті',500:'п’ятсот',1000:'тисяча',2000:'дві тисячі'},
};
/** Build-time pronunciation script for bundled denomination recordings. */
export function spokenMoney(cents: number, currency: CurrencyCode, language: Language): string {
  validate(cents);
  const major = Math.floor(cents / 100), minor = cents % 100;
  function part(value: number, minorUnit: boolean) {
    const feminine = currency === 'UAH';
    const numeral = feminine && value <= 2 && language !== 'en'
      ? language === 'pl' ? value === 1 ? 'jedna' : 'dwie' : value === 1 ? 'одна' : 'дві'
      : numbers[language][value] ?? String(value);
    return `${numeral} ${unit(value, units[language][currency][minorUnit ? 1 : 0], language)}`;
  }
  return [major ? part(major, false) : '', minor || !major ? part(minor, true) : ''].filter(Boolean).join(' ');
}
