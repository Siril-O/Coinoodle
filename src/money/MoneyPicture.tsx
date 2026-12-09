import { Image, StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import type { MoneyItem } from './usd';

/** Clip the white photo margin at display time; keep the original money photographs intact. */
export function MoneyPicture({ item, style }: { item: MoneyItem; style: StyleProp<ImageStyle> }) {
  const clipMargin = item.kind === 'coin' && item.id.startsWith('eur-');
  if (!clipMargin) return <Image accessible={false} source={item.image} resizeMode="contain" style={style} />;
  return <View accessible={false} style={[style as StyleProp<ViewStyle>, s.clip]}>
    <Image accessible={false} source={item.image} resizeMode="cover" style={s.photo} />
  </View>;
}
const s = StyleSheet.create({
  clip: { borderRadius: 999, overflow: 'hidden' },
  photo: { position: 'absolute', width: '104%', height: '104%', top: '-2%', left: '-2%' },
});
