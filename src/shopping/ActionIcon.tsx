import { StyleSheet, View } from 'react-native';

/** Bundled shapes keep action icons consistent across native and web. */
export function ActionIcon({ name, color }: { name: 'clear' | 'pay'; color: string }) {
  return <View accessible={false} pointerEvents="none" style={s.icon}>
    {name === 'clear' ? <>
      <View style={[s.bin, { borderColor: color }]} />
      <View style={[s.handle, { borderColor: color }]} />
      <View style={[s.lid, { backgroundColor: color }]} />
      <View style={[s.line, { left: 9, backgroundColor: color }]} />
      <View style={[s.line, { right: 9, backgroundColor: color }]} />
    </> : <View style={[s.circle, { borderColor: color }]}>
      <View style={[s.check, { borderColor: color }]} />
    </View>}
  </View>;
}
const s = StyleSheet.create({
  icon: { width: 24, height: 24 },
  bin: { position: 'absolute', top: 8, left: 5, width: 14, height: 14, borderWidth: 2, borderTopWidth: 0, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 },
  handle: { position: 'absolute', top: 2, left: 9, width: 6, height: 5, borderWidth: 2, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  lid: { position: 'absolute', top: 6, left: 3, width: 18, height: 2, borderRadius: 1 },
  line: { position: 'absolute', top: 11, width: 2, height: 7, borderRadius: 1 },
  circle: { width: 24, height: 24, borderWidth: 2, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  check: { width: 6, height: 10, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ translateY: -1 }, { rotate: '45deg' }] },
});
