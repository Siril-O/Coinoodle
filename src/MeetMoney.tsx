import { MoneyPicture } from './money/MoneyPicture';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useState } from 'react';
import { AppState, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatMoney } from './money/format';
import type { Currency } from './money/currencies';
import type { MoneyItem } from './money/usd';

export function MeetMoney({ currency, onBack }: { currency: Currency; onBack: () => void }) {
  const money = currency.money;
  const formatAmount = (cents: number, style: 'words' | 'symbols' = 'words') => formatMoney(cents, currency.code, style);
  const [kind, setKind] = useState<'coin' | 'bill'>('coin');
  const [selected, setSelected] = useState(money[0]);
  const [audioError, setAudioError] = useState('');
  const player = useAudioPlayer(null, { updateInterval: 100 });
  const status = useAudioPlayerStatus(player);
  const items = money.filter(item => item.kind === kind);
  const value = formatAmount(selected.cents);

  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false })
      .catch(() => setAudioError('Sound is unavailable right now. You can still explore the pictures.'));
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') player.pause();
    });
    return () => sub.remove();
  }, [player]);

  function hear(item: MoneyItem) {
    setSelected(item);
    setAudioError('');
    try {
      // A single player prevents overlapping voices. Replacing also resets replay to the start.
      player.pause();
      player.replace(item.audio);
      player.play();
    } catch { setAudioError('We couldn’t play that sound. Tap Listen to try again.'); }
  }

  function changeKind(next: 'coin' | 'bill') {
    player.pause();
    setAudioError('');
    setKind(next);
    setSelected(money.find(item => item.kind === next)!);
  }

  return <>
    <Pressable accessibilityRole="button" onPress={onBack} style={s.back}><Text style={s.link}>← My journey</Text></Pressable>
    <Text style={s.eyebrow}>STAGE 1 · LOOK & LISTEN</Text>
    <Text accessibilityRole="header" style={s.title}>Meet the money.</Text>
    <Text style={s.body}>Tap a coin or bill. Let’s hear what it’s worth!</Text>
    <View accessibilityRole="tablist" style={s.tabs}>
      {(['coin', 'bill'] as const).map(tab => <Pressable key={tab} accessibilityRole="tab" accessibilityState={{ selected: kind === tab }} onPress={() => changeKind(tab)} style={[s.tab, kind === tab && s.activeTab]}>
        <Text style={[s.tabText, kind === tab && s.activeTabText]}>{tab === 'coin' ? 'Coins' : currency.code === 'EUR' ? 'Euro notes' : 'Dollar bills'}</Text>
      </Pressable>)}
    </View>
    <View style={s.mainCard}>
      <View style={s.cardTop}><Text style={s.moneyName}>{selected.name}</Text><Text style={s.symbol}>{formatAmount(selected.cents, 'symbols')}</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Hear ${value}`} onPress={() => hear(selected)} style={({ pressed }) => [s.pictureButton, pressed && s.pressed]}>
        <MoneyPicture item={selected} style={selected.kind === 'coin' ? s.coinImage : s.billImage} />
      </Pressable>
      <Text accessibilityRole="header" style={s.value}>{value}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Listen: ${value}`} onPress={() => hear(selected)} style={({ pressed }) => [s.listen, pressed && s.pressed]}>
        <Text style={s.listenText}>{status.playing ? '♫  Listen again' : '♪  Listen'}</Text>
      </Pressable>
      <Text style={s.caption}>{status.playing ? `“${value}”` : 'Tap the picture or Listen to hear its value.'}</Text>
      {(!!audioError || !!status.error) && <Text accessibilityRole="alert" style={s.error}>{audioError || 'We couldn’t play that sound. Tap Listen to try again.'}</Text>}
    </View>
    <Text style={s.sectionTitle}>Pick {kind === 'coin' ? 'a coin' : 'a bill'} to explore</Text>
    <View style={s.grid}>{items.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`${item.name}, ${formatAmount(item.cents)}. Tap to hear.`} accessibilityState={{ selected: item.id === selected.id }} onPress={() => hear(item)} style={({ pressed }) => [s.tile, item.id === selected.id && s.selectedTile, pressed && s.pressed]}>
      <MoneyPicture item={item} style={item.kind === 'coin' ? s.tileCoin : s.tileBill} />
      <Text style={s.tileValue}>{formatAmount(item.cents)}</Text><Text style={s.tileName}>{item.name}</Text>
    </Pressable>)}</View>
    <View style={s.tip}><Text style={s.tipTitle}>{kind === 'coin' ? 'Small doesn’t mean less!' : 'Look for the number'}</Text><Text style={s.body}>{kind === 'coin' ? 'Size alone doesn’t tell you the value. Look for the number on each coin.' : 'Notes can look alike. The number tells you how much each one is worth.'}</Text></View>
  </>;
}

const s = StyleSheet.create({
  back: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start', paddingRight: 20, marginBottom: 8 }, link: { fontSize: 15, fontWeight: '700', color: '#26715A' },
  eyebrow: { fontSize: 11, letterSpacing: 1.8, fontWeight: '800', color: '#26715A', marginTop: 12, marginBottom: 10 }, title: { fontSize: 34, fontWeight: '800', letterSpacing: -1.2, color: '#223D35', marginBottom: 10 }, body: { fontSize: 16, lineHeight: 24, color: '#65736C' },
  tabs: { flexDirection: 'row', backgroundColor: '#EAF1E5', borderRadius: 18, padding: 5, marginTop: 24, marginBottom: 18, gap: 5 }, tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 14, padding: 10 }, activeTab: { backgroundColor: '#26715A' }, tabText: { fontSize: 16, fontWeight: '700', color: '#26715A' }, activeTabText: { color: '#fff' },
  mainCard: { borderRadius: 26, padding: 22, backgroundColor: '#fff', borderWidth: 1, borderColor: '#DFE4D9', alignItems: 'center' }, cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, alignSelf: 'stretch' }, moneyName: { flex: 1, color: '#65736C', fontWeight: '600', fontSize: 15 }, symbol: { fontSize: 16, fontWeight: '800', color: '#26715A', backgroundColor: '#EAF1E5', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  pictureButton: { width: '100%', minHeight: 190, alignItems: 'center', justifyContent: 'center', marginVertical: 10 }, coinImage: { width: 170, height: 170 }, billImage: { width: '100%', height: 155 }, value: { fontSize: 34, fontWeight: '800', color: '#223D35', textAlign: 'center', letterSpacing: -0.5 },
  listen: { backgroundColor: '#26715A', minHeight: 54, width: '100%', borderRadius: 16, justifyContent: 'center', alignItems: 'center', padding: 14, marginTop: 18 }, listenText: { fontSize: 18, color: '#fff', fontWeight: '700' }, caption: { color: '#65736C', fontSize: 12, lineHeight: 18, marginTop: 12, textAlign: 'center' }, error: { color: '#A33424', fontSize: 14, lineHeight: 20, marginTop: 12 }, pressed: { opacity: 0.75 },
  sectionTitle: { fontSize: 19, fontWeight: '700', color: '#223D35', marginTop: 28, marginBottom: 14 }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, tile: { width: '47%', flexGrow: 1, maxWidth: '50%', minHeight: 160, padding: 14, borderRadius: 20, borderWidth: 2, borderColor: '#DFE4D9', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', gap: 8 }, selectedTile: { backgroundColor: '#EAF1E5', borderColor: '#26715A' }, tileCoin: { width: 100, height: 100 }, tileBill: { width: '100%', height: 65 }, tileValue: { fontWeight: '800', fontSize: 17, color: '#223D35', textAlign: 'center' }, tileName: { fontSize: 12, color: '#65736C', textAlign: 'center' },
  tip: { backgroundColor: '#F0F0DE', borderRadius: 20, padding: 20, marginTop: 24, gap: 8 }, tipTitle: { color: '#223D35', fontWeight: '700', fontSize: 17 },
});
