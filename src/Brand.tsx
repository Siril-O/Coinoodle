import { StyleSheet, Text, View } from 'react-native';

/** Currency-neutral coin mark, drawn locally on every platform. */
export function Brand() {
  return <View accessible accessibilityLabel="Coinoodle" style={s.brand}>
    <View accessible={false} style={s.mark}>
      <View style={s.backCoin} />
      <View style={s.coin}><View style={s.rim}><Text style={s.initial}>C</Text></View></View>
    </View>
    <Text accessible={false} style={s.name}>Coinoodle<Text style={s.dot}>.</Text></Text>
  </View>;
}
const s = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  name: { fontSize: 25, fontWeight: '800', letterSpacing: -1, color: '#223D35' }, dot: { color: '#26715A' },
  mark: { width: 46, height: 44 },
  backCoin: { position: 'absolute', right: 0, top: 0, width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFE7A2', borderWidth: 2, borderColor: '#D9A839' },
  coin: { position: 'absolute', left: 0, bottom: 0, width: 37, height: 37, borderRadius: 19, backgroundColor: '#F6C85C', borderWidth: 2, borderColor: '#D9A839', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-12deg' }] },
  rim: { width: 27, height: 27, borderRadius: 14, borderWidth: 1, borderColor: '#D9A839', alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: 23, lineHeight: 26, fontWeight: '900', color: '#26715A' },
});
