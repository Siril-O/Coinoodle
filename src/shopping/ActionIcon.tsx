import { StyleSheet, View } from 'react-native';

/** Bundled shapes keep action icons consistent across native and web. */
export function ActionIcon({ name, color }: { name: 'clear' | 'pay'; color: string }) {
  return <View accessible={false} pointerEvents="none" style={s.icon}>
    {name === 'clear' ? <>
      <View style={[s.resetCircle, { borderColor: color, borderLeftColor: 'transparent' }]} />
      <View style={[s.arrow, { borderColor: color }]} />
    </> : <View style={[s.circle, { borderColor: color }]}>
      <View style={[s.check, { borderColor: color }]} />
    </View>}
  </View>;
}
const s = StyleSheet.create({
  icon: { width: 24, height: 24 },
  resetCircle: { position: 'absolute', top: 3, left: 3, width: 19, height: 19, borderWidth: 2.5, borderRadius: 10, transform: [{ rotate: '25deg' }] },
  arrow: { position: 'absolute', top: 1, left: 2, width: 8, height: 8, borderLeftWidth: 2.5, borderBottomWidth: 2.5 },
  circle: { width: 24, height: 24, borderWidth: 2, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  check: { width: 6, height: 10, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ translateY: -1 }, { rotate: '45deg' }] },
});
