import { useI18n } from '../i18n/I18n';
import { MoneyPicture } from '../money/MoneyPicture';
import { useRef } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import type { MoneyItem } from '../money/usd';

export type DragPoint = { x: number; y: number };
type Props = {
  item: MoneyItem; label: string;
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
  return <View {...pan.panHandlers} accessibilityRole="button" accessibilityLabel={t('Drag {amount} to the payment tray, or tap to add one', { amount: props.label })} accessibilityActions={[{name: 'activate', label: t("Add one to payment")}]} onAccessibilityAction={() => props.onAdd(props.item)} onAccessibilityTap={() => props.onAdd(props.item)} style={[s.pile, coin ? s.coinPile : s.billPile]}>
    <View pointerEvents="none" accessible={false} style={coin ? s.coinStack : s.billStack}>
      {[3, 2, 1, 0].map(layer => <MoneyPicture key={layer} item={props.item} style={coin ? [s.coin, { top: layer * 4 }] : [s.bill, { top: layer * 5, left: layer * 3 }]} />)}
    </View>
    {!coin && <View pointerEvents="none" style={s.noteClip}><View style={s.clipTip} /></View>}
    <View pointerEvents="none" style={s.labelPlate}><Text style={s.hint}>{props.label}</Text></View>
  </View>;
}
const s = StyleSheet.create({
  pile: { alignItems: 'center', justifyContent: 'center', padding: 5, paddingTop: 10, borderRadius: 10, backgroundColor: '#213B32', borderWidth: 2, borderTopColor: '#142C24', borderLeftColor: '#172F27', borderRightColor: '#688074', borderBottomColor: '#6E8577', minHeight: 150 },
  coinPile: { width: 130 }, billPile: { width: 154 },
  coinStack: { width: 116, height: 128 }, billStack: { width: 140, height: 110 },
  coin: { position: 'absolute', left: 0, width: 116, height: 116 }, bill: { position: 'absolute', width: 130, height: 90 },
  labelPlate: { marginTop: 7, marginBottom: 3, backgroundColor: '#EEE8CC', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4 }, hint: { fontSize: 10, fontWeight: '700', color: '#354B3D' }, noteClip: { position: 'absolute', top: 0, right: 22, width: 12, height: 42, borderRadius: 3, backgroundColor: '#9BA99C', borderLeftWidth: 2, borderLeftColor: '#D2D9CB', borderRightWidth: 2, borderRightColor: '#596E61', transform: [{rotate: '-4deg'}] }, clipTip: { position: 'absolute', bottom: 0, left: -3, width: 14, height: 7, borderRadius: 3, backgroundColor: '#B9C4B3' },
});
