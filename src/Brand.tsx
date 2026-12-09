import { StyleSheet, Text, View } from 'react-native';

/** A smiling coin with a little noodle curl; drawn locally on every platform. */
export function Brand() {
  return <View accessible accessibilityLabel="Coinoodle" style={s.brand}>
    <View accessible={false} style={s.coin}>
      <View style={[s.eye, { left: 10 }]} /><View style={[s.eye, { right: 10 }]} />
      <View style={s.smile} /><View style={s.noodle} />
    </View>
    <Text accessible={false} style={s.name}>Coinoodle<Text style={s.dot}>.</Text></Text>
  </View>;
}
const s = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  name: { fontSize: 25, fontWeight: '800', letterSpacing: -1, color: '#223D35' }, dot: { color: '#26715A' },
  coin: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F6C85C', borderWidth: 3, borderColor: '#DFAC36', transform: [{ rotate: '-10deg' }] },
  eye: { position: 'absolute', top: 10, width: 3, height: 5, borderRadius: 2, backgroundColor: '#634A20' },
  smile: { position: 'absolute', left: 10, top: 17, width: 14, height: 9, borderBottomWidth: 3, borderLeftWidth: 2, borderRightWidth: 2, borderColor: '#634A20', borderBottomLeftRadius: 12, borderBottomRightRadius: 12 },
  noodle: { position: 'absolute', right: -9, top: -7, width: 18, height: 15, borderWidth: 4, borderColor: '#26715A', borderRadius: 10, borderBottomColor: 'transparent', transform: [{ rotate: '-20deg' }] },
});
