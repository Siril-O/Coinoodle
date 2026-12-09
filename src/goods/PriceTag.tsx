import type { ReactNode } from 'react';
import { useI18n } from '../i18n/I18n';
import { StyleSheet, Text, View } from 'react-native';
import { type CurrencyCode } from '../money/format';

export function PriceTag({ cents, currency, accessory }: { cents: number; currency: CurrencyCode; accessory?: ReactNode }) {
  const { money } = useI18n();
  const label = money(cents, currency, 'symbols');
  const displayLabel = label.length > 8 ? label.replace(' + ', '\n+ ') : label;
  return <View style={s.tag}>
    <View accessible={false} pointerEvents="none" style={s.point} />
    <View accessible={false} pointerEvents="none" style={s.hole} />
    <Text accessibilityLabel={money(cents, currency)} style={[s.price, label.length > 8 ? { fontSize: 22 } : label.length >= 5 && { fontSize: 28 }]}>{displayLabel}</Text>{accessory}
  </View>;
}
const s = StyleSheet.create({
  tag: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 3, maxWidth: '100%', marginLeft: 10, paddingVertical: 9, paddingLeft: 16, paddingRight: 4, borderRadius: 10, backgroundColor: '#F3E4CD', borderBottomWidth: 3, borderBottomColor: '#D2B994' },
  point: { position: 'absolute', width: 22, height: 22, top: '50%', marginTop: -11, left: -9, transform: [{rotate: '45deg'}], borderRadius: 4, backgroundColor: '#F3E4CD' },
  hole: { position: 'absolute', left: 1, top: '50%', marginTop: -4, width: 8, height: 8, borderRadius: 4, backgroundColor: '#F0F0DE', borderWidth: 1, borderColor: '#C5AD8B' },
  price: { color: '#A52B29', fontSize: 32, fontWeight: '800', flex: 1, textAlign: 'center' },
});
