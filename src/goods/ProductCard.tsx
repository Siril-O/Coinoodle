import type { ReactNode } from 'react';
import { useI18n } from '../i18n/I18n';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { Round } from '../counting/rounds';
import type { CurrencyCode } from '../money/format';
import { GoodsPicture } from './GoodsPicture';
import { PriceTag } from './PriceTag';

/** The product and its price share one shop-window frame. */
export function ProductCard({ round, currency, compact = false, showRound = true, priceAccessory }: { round: Round; currency: CurrencyCode; compact?: boolean; showRound?: boolean; priceAccessory?: ReactNode }) {
  const { t } = useI18n();
  const { width } = useWindowDimensions();
  const pictureSize = width < 600 ? 76 : compact ? 96 : 116;
  return <View style={[s.window, { maxWidth: compact ? 173 : 189 }]}>
    <View accessible={false} style={s.awning}>{[0, 1, 2, 3, 4, 5].map(stripe => <View key={stripe} style={[s.stripe, stripe % 2 === 0 && s.greenStripe]} />)}</View>
    <GoodsPicture id={round.item.picture} style={{ width: pictureSize, height: pictureSize }} />
    {showRound && <Text style={s.round}>{t('Round {number}', { number: round.number })}</Text>}
    <View style={s.priceShelf}><PriceTag cents={round.price} currency={currency} accessory={priceAccessory} /></View>
  </View>;
}
const s = StyleSheet.create({
  window: { width: '100%', alignSelf: 'center', borderRadius: 16, borderWidth: 1, borderColor: '#D5C7AC', borderBottomWidth: 4, backgroundColor: '#FFFCF5', alignItems: 'center', overflow: 'hidden' },
  awning: { flexDirection: 'row', height: 10, width: '100%', marginBottom: 3 }, stripe: { flex: 1, backgroundColor: '#EFE1C5', borderBottomLeftRadius: 4, borderBottomRightRadius: 4 }, greenStripe: { backgroundColor: '#528777' },
  priceShelf: { width: '100%', padding: 6, paddingRight: 10, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#F6EFE1', borderTopWidth: 1, borderTopColor: '#E4D6BF' },
  round: { fontSize: 10, fontWeight: '700', letterSpacing: 1.4, color: '#65736C' },
});
