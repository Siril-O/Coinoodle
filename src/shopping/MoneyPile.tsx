import { pilePictureSize } from './drawerLayout';
import { useI18n } from '../i18n/I18n';
import { MoneyPicture } from '../money/MoneyPicture';
import { useRef } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import type { MoneyItem } from '../money/usd';

export type DragPoint = { x: number; y: number };
type Props = {
  item: MoneyItem; label: string; size?: { width: number; height: number; pictureWidth?: number };
  onStart: (item: MoneyItem, point: DragPoint) => void;
  onMove: (point: DragPoint) => void;
  onEnd: (item: MoneyItem, point: DragPoint, wasTap: boolean) => void;
  onCancel: () => void;
  onAdd: (item: MoneyItem) => void;
};

export function MoneyPile(props: Props) {
  const { t } = useI18n();
  const latest = useRef(props);
  latest.current = props;
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: event => latest.current.onStart(latest.current.item, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY }),
    onPanResponderMove: (_, gesture) => latest.current.onMove({ x: gesture.moveX, y: gesture.moveY }),
    onPanResponderRelease: (event, gesture) => latest.current.onEnd(latest.current.item, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY }, Math.hypot(gesture.dx, gesture.dy) < 8),
    onPanResponderTerminate: () => latest.current.onCancel(),
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
  })).current;
  const coin = props.item.kind === 'coin';
  const size = props.size;
  const availablePicture = size ? coin ? Math.min(260, size.width - 16, size.height - 57.6) : pilePictureSize('bill', size.width, size.height) : coin ? 116 : 130;
  const picture = Math.min(availablePicture, size?.pictureWidth ?? availablePicture * (coin ? .675 : 1));
  const pictureHeight = coin ? picture : picture / 2.15;
  return <View style={[s.pile, coin ? s.coinPile : s.billPile, size && { width: size.width, height: size.height, minHeight: size.height }]}>
    <View {...pan.panHandlers} accessibilityRole="button" accessibilityLabel={t('Drag {amount} to the payment tray, or tap to add one', { amount: props.label })} accessibilityActions={[{name: 'activate', label: t("Add one to payment")}]} onAccessibilityAction={() => props.onAdd(props.item)} onAccessibilityTap={() => props.onAdd(props.item)} style={{ width: picture + (coin ? 0 : 9), height: pictureHeight + (coin ? 8.1 : 15) }}>
    <View pointerEvents="none" accessible={false} style={{ width: picture + (coin ? 0 : 9), height: pictureHeight + (coin ? 8.1 : 15) }}>
      {[3, 2, 1, 0].map(layer => <MoneyPicture key={layer} item={props.item} style={[coin ? s.coin : s.bill, { width: picture, height: pictureHeight, top: layer * (coin ? 2.7 : 5), left: coin ? 0 : layer * 3 }]} />)}
      {!coin && <View pointerEvents="none" style={[s.noteClip, { height: Math.min(68, Math.max(36, picture * .25)) }]}><View style={s.clipTip} /></View>}
    </View>
    </View>
    <View pointerEvents="none" style={[s.labelPlate, coin && { marginTop: 5, marginBottom: 2 }]}><Text style={[s.hint, availablePicture > 200 && { fontSize: 12 }]}>{props.label}</Text></View>
  </View>;
}
const s = StyleSheet.create({
  pile: { alignItems: 'center', justifyContent: 'center', padding: 5, paddingTop: 10, borderRadius: 10, backgroundColor: '#466A56', borderWidth: 2, borderTopColor: '#304E3C', borderLeftColor: '#345441', borderRightColor: '#91AA94', borderBottomColor: '#99B19C', minHeight: 150 },
  coinPile: { width: 130, paddingTop: 7, paddingBottom: 4 }, billPile: { width: 154 },
  coin: { position: 'absolute', left: 0, width: 116, height: 116 }, bill: { position: 'absolute', width: 130, height: 90 },
  labelPlate: { marginTop: 7, marginBottom: 3, backgroundColor: '#EEE8CC', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4 }, hint: { fontSize: 10, fontWeight: '700', color: '#354B3D' }, noteClip: { position: 'absolute', top: -20, right: 22, width: 12, height: 42, borderRadius: 3, backgroundColor: '#9BA99C', borderLeftWidth: 2, borderLeftColor: '#D2D9CB', borderRightWidth: 2, borderRightColor: '#596E61', transform: [{rotate: '-4deg'}] }, clipTip: { position: 'absolute', bottom: 0, left: -3, width: 14, height: 7, borderRadius: 3, backgroundColor: '#B9C4B3' },
});
