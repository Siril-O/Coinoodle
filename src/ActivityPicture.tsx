import { StyleSheet, Text, View } from 'react-native';
import type { Currency } from './money/currencies';
import { MoneyPicture } from './money/MoneyPicture';
import { GoodsPicture } from './goods/GoodsPicture';

export function ActivityPicture({ activity, currency }: { activity: number; currency: Currency }) {
  const coins = currency.money.filter(item => item.kind === 'coin');
  const note = currency.money.find(item => item.kind === 'bill')!;
  return <View accessible={false} pointerEvents="none" style={[s.scene, { backgroundColor: ['#F5E9C9', '#E6EFE1', '#F6E2D9', '#E4EAF4', '#EDE4F3'][activity] }]}>
    {activity === 4 ? <View style={s.compareRow}><MoneyPicture item={coins[0]} style={s.compareCoin} /><Text style={s.compareSymbol}>&lt;</Text><View><MoneyPicture item={coins[coins.length - 1]} style={s.compareCoin} /></View></View> : activity === 0 ? <>
      <MoneyPicture item={note} style={s.note} />
      <MoneyPicture item={coins[coins.length - 1]} style={[s.coin, s.frontCoin]} />
    </> : activity === 1 ? <View style={s.coinRow}>
      {coins.slice(-3).map((item, index) => <MoneyPicture key={item.id} item={item} style={[s.countCoin, { marginTop: index % 2 ? 24 : 0 }]} />)}
    </View> : <>
      <GoodsPicture id={activity === 2 ? 'car' : 'cupcake'} style={s.toy} />
      <View style={s.badge}><Text style={s.symbol}>{activity === 2 ? currency.symbol : '↩'}</Text></View>
      {activity === 3 && <MoneyPicture item={coins[coins.length - 1]} style={[s.coin, s.changeCoin]} />}
    </>}
  </View>;
}
const s = StyleSheet.create({
  compareRow: { flexDirection: 'row', alignItems: 'center', gap: 12 }, compareCoin: { width: 76, height: 76 }, compareSymbol: { fontSize: 44, fontWeight: '800', color: '#26715A' },
  scene: { height: 145, borderRadius: 18, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  note: { width: 176, height: 104, transform: [{ rotate: '-9deg' }], marginRight: 30 },
  coin: { width: 78, height: 78, position: 'absolute' }, frontCoin: { right: 28, bottom: 10 },
  coinRow: { flexDirection: 'row', alignItems: 'center', gap: 5 }, countCoin: { width: 72, height: 72 },
  toy: { width: 140, height: 136, marginRight: 20 },
  badge: { position: 'absolute', right: 24, top: 20, width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF9E9' }, symbol: { fontSize: 30, fontWeight: '800', color: '#26715A' }, changeCoin: { right: 22, bottom: -8, width: 64, height: 64 },
});
