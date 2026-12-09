import { useI18n } from '../i18n/I18n';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { type CurrencyCode } from '../money/format';

export function PriceTag({ cents, currency }: { cents: number; currency: CurrencyCode }) {
  const { money } = useI18n();
  const { width } = useWindowDimensions();
  const label = money(cents, currency, 'symbols');
  return <View style={s.tag}>
    <View accessible={false} pointerEvents="none" style={s.point} />
    <View accessible={false} pointerEvents="none" style={s.hole} />
    <Text accessibilityLabel={money(cents, currency)} style={[s.price, width < 420 && label.length > 8 && { fontSize: 26 }]}>{label}</Text>
  </View>;
}
const s = StyleSheet.create({
  tag: { alignSelf: 'flex-start', maxWidth: '100%', marginLeft: 10, paddingVertical: 9, paddingLeft: 22, paddingRight: 16, borderRadius: 10, backgroundColor: '#F3E4CD', borderBottomWidth: 3, borderBottomColor: '#D2B994' },
  point: { position: 'absolute', width: 22, height: 22, top: '50%', marginTop: -11, left: -9, transform: [{rotate: '45deg'}], borderRadius: 4, backgroundColor: '#F3E4CD' },
  hole: { position: 'absolute', left: 1, top: '50%', marginTop: -4, width: 8, height: 8, borderRadius: 4, backgroundColor: '#F0F0DE', borderWidth: 1, borderColor: '#C5AD8B' },
  price: { color: '#A52B29', fontSize: 32, fontWeight: '800', flexShrink: 1 },
});
