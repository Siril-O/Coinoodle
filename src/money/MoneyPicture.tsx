import { useState } from 'react';
import { Image, StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import type { MoneyItem } from './usd';

/** Clip the white photo margin at display time; keep the original money photographs intact. */
export function MoneyPicture({ item, style }: { item: MoneyItem; style: StyleProp<ImageStyle> }) {
  if (item.kind === 'bill' && item.id.startsWith('pln-')) return <BanknotePhoto item={item} style={style} />;
  const scale = ({ 'uah-coin-1': 146, 'uah-coin-2': 137, 'uah-coin-5': 134, 'uah-coin-10': 132, 'uah-kopiika-50': 120 } as Record<string, number>)[item.id];
  const clipMargin = item.kind === 'coin' && (item.id.startsWith('eur-') || ['uah-coin-1', 'uah-coin-2', 'uah-coin-5', 'uah-coin-10', 'uah-kopiika-50', 'penny', 'nickel', 'dime', 'pln-grosz-1', 'pln-grosz-2', 'pln-grosz-5'].includes(item.id));
  if (!clipMargin) return <Image accessible={false} source={item.image} resizeMode="contain" style={style} />;
  return <View accessible={false} style={[style as StyleProp<ViewStyle>, s.clip]}>
    <Image accessible={false} source={item.image} resizeMode="cover" style={[s.photo, item.id === 'pln-grosz-1' && s.groszPhoto, !!scale && { width: `${scale}%`, height: `${scale}%`, top: `${(100 - scale) / 2}%`, left: `${(100 - scale) / 2}%` }]} />
  </View>;
}
const s = StyleSheet.create({
  clip: { borderRadius: 999, overflow: 'hidden' },
  groszPhoto: { width: '119%', height: '119%', top: '-9.5%', left: '-9.5%' },
  photo: { position: 'absolute', width: '104%', height: '104%', top: '-2%', left: '-2%' },
});

/** Keep the banknote large while hiding the source photograph's square white surround. */
function BanknotePhoto({ item, style }: { item: MoneyItem; style: StyleProp<ImageStyle> }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const width = Math.min(size.width, size.height * 2);
  return <View accessible={false} onLayout={({ nativeEvent: { layout } }) => setSize(previous => previous.width === layout.width && previous.height === layout.height ? previous : { width: layout.width, height: layout.height })} style={[style as StyleProp<ViewStyle>, { alignItems: 'center', justifyContent: 'center' }]}>
    <View style={{ width, height: width / 2, overflow: 'hidden' }}><Image accessible={false} source={item.image} resizeMode="cover" style={{ width: '100%', height: '100%' }} /></View>
  </View>;
}
