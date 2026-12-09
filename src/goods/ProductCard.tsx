import { StyleSheet, Text, View } from 'react-native';
import type { Round } from '../counting/rounds';
import type { CurrencyCode } from '../money/format';
import { GoodsPicture } from './GoodsPicture';
import { PriceTag } from './PriceTag';

/** The same artwork, scale, and price tag in both shopping activities. */
export function ProductCard({ round, currency }: { round: Round; currency: CurrencyCode }) {
  return <View style={s.card}>
    <GoodsPicture id={round.item.picture} style={s.picture} />
    <View style={s.info}>
      <Text style={s.round}>ROUND {round.number}</Text>
      <Text style={s.name}>{round.item.name}</Text>
      <PriceTag cents={round.price} currency={currency} />
    </View>
  </View>;
}
const s = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 20, backgroundColor: '#F0F0DE' },
  picture: { width: 100, height: 100, flexShrink: 0 },
  info: { flex: 1, gap: 4 },
  round: { fontSize: 10, fontWeight: '700', letterSpacing: 1.4, color: '#65736C' },
  name: { fontSize: 17, fontWeight: '700', color: '#223D35' },
});
