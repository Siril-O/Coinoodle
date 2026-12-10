import { pronunciations } from './i18n/audio';
import { useI18n } from './i18n/I18n';
import { MoneyPicture } from './money/MoneyPicture';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Currency } from './money/currencies';
import type { MoneyItem } from './money/usd';

export function MeetMoney({ currency, onBack }: { currency: Currency; onBack: () => void }) {
  const { t, money, language } = useI18n();
  const [speaking, setSpeaking] = useState('');
  const [error, setError] = useState('');
  const player = useAudioPlayer(null, { updateInterval: 100 });
  const status = useAudioPlayerStatus(player);
  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false }).catch(() => setError(t("Sound is unavailable right now.")));
    const sub = AppState.addEventListener('change', state => { if (state !== 'active') player.pause(); });
    return () => sub.remove();
  }, [player]);
  function hear(item: MoneyItem) {
    setError(''); setSpeaking(item.id);
    try { player.pause(); player.replace(pronunciations[language][item.id]); player.play(); }
    catch { setError(t("Sound couldn’t play. Tap the picture to try again.")); }
  }
  return <>
    <View style={s.navigation}><Pressable accessibilityRole="button" accessibilityLabel={t("Back to activities")} onPress={onBack} style={s.back}><Text style={s.link}>←</Text></Pressable><Text accessibilityRole="header" style={s.title}>{t("Meet the money")}</Text></View>
    {!!(error || status.error) && <Text accessibilityRole="alert" style={s.error}>{error || t("Sound couldn’t play. Tap a picture to try again.")}</Text>}
    {(['coin', 'bill'] as const).filter(kind => currency.money.some(item => item.kind === kind)).map(kind => <View key={kind}>
      <Text accessibilityRole="header" style={s.sectionTitle}>{kind === 'coin' ? t("Coins") : (currency.code === 'USD' || currency.code === 'CAD') ? t("Dollar bills") : currency.code === 'EUR' ? t("Euro notes") : currency.code === 'UAH' ? t("Hryvnia notes") : t("Złoty notes")}</Text>
      <View style={s.grid}>{currency.money.filter(item => item.kind === kind).map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={t('Hear {amount}', { amount: money(item.cents, currency.code) })} onPress={() => hear(item)} style={({ pressed }) => [s.tile, kind === 'bill' && s.billTile, speaking === item.id && status.playing && s.speaking, pressed && s.pressed]}>
        <MoneyPicture item={item} style={kind === 'coin' ? s.coin : s.bill} />
        <View style={s.caption}><Text style={s.value}>{money(item.cents, currency.code, 'symbols')}</Text><Text accessible={false} style={s.sound}>🔊</Text></View>
      </Pressable>)}</View>
    </View>)}
  </>;
}
const s = StyleSheet.create({
  navigation: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 50 }, back: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, link: { fontSize: 22, fontWeight: '700', color: '#26715A' }, title: { fontSize: 24, fontWeight: '800', color: '#223D35' }, sectionTitle: { fontSize: 20, fontWeight: '800', color: '#223D35', marginTop: 18, marginBottom: 12 }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, tile: { flexGrow: 1, flexBasis: '28%', minWidth: 140, maxWidth: '100%', alignItems: 'center', justifyContent: 'center', padding: 14, gap: 10, borderRadius: 20, borderWidth: 2, borderColor: '#DFE4D9', backgroundColor: '#fff' }, billTile: { flexBasis: '100%', width: '100%', minWidth: 0, paddingVertical: 20 }, coin: { width: 116, height: 116 }, bill: { width: '100%', maxWidth: 620, aspectRatio: 2.15 }, caption: { flexDirection: 'row', alignItems: 'center', gap: 12 }, value: { fontSize: 21, fontWeight: '800', color: '#223D35' }, sound: { fontSize: 24, fontWeight: '700', color: '#26715A' }, speaking: { borderColor: '#26715A', backgroundColor: '#EAF1E5' }, pressed: { opacity: 0.75 }, error: { color: '#A33424', fontSize: 14, lineHeight: 20, marginVertical: 10 },
});
