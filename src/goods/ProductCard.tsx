import { goodsName, useI18n } from '../i18n/I18n';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { Round } from '../counting/rounds';
import type { CurrencyCode } from '../money/format';
import { GoodsPicture } from './GoodsPicture';
import { PriceTag } from './PriceTag';

/** The same artwork, scale, and price tag in both shopping activities. */
export function ProductCard({ round, currency, compact = false, showRound = true }: { round: Round; currency: CurrencyCode; compact?: boolean; showRound?: boolean }) {
  const { t } = useI18n();
  const { width } = useWindowDimensions();
  const stackPrice = compact && width < 600;
  return <View style={[s.card, compact && s.compactCard]}>
    <GoodsPicture id={round.item.picture} style={[s.picture, compact && s.compactPicture]} />
    <View style={s.info}>
      {showRound && <Text style={s.round}>{t('Round {number}', { number: round.number })}</Text>}
      <Text style={s.name}>{t(goodsName[round.item.picture])}</Text>
      {(!compact || stackPrice) && <PriceTag cents={round.price} currency={currency} />}
    </View>
    {compact && !stackPrice && <View style={s.compactPrice}><PriceTag cents={round.price} currency={currency} /></View>}
  </View>;
}
const s = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 20, backgroundColor: '#F0F0DE' },
  compactCard: { padding: 8, gap: 8 }, compactPicture: { width: 64, height: 64 }, compactPrice: { flexShrink: 1, maxWidth: '60%', alignSelf: 'center' },
  picture: { width: 100, height: 100, flexShrink: 0 },
  info: { flex: 1, gap: 4 },
  round: { fontSize: 10, fontWeight: '700', letterSpacing: 1.4, color: '#65736C' },
  name: { fontSize: 17, fontWeight: '700', color: '#223D35' },
});
