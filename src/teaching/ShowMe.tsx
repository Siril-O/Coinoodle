import { useEffect, useState } from 'react';
import { useAudioPlayer } from 'expo-audio';
import { AppState, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../i18n/I18n';
import { pronunciations } from '../i18n/audio';
import { MoneyPicture } from '../money/MoneyPicture';
import type { CurrencyCode } from '../money/format';
import type { MoneyItem } from '../money/usd';

export const teachingLabels = {
  en: { showMe: 'Show me', countTogether: 'Let’s count together', yourChoice: 'Your choice', payThisPrice: 'Pay this price', nextStep: 'Next step', again: 'Count again', done: 'Done', close: 'Close', roundError: 'Let’s try that again.' },
  pl: { showMe: 'Pokaż mi', countTogether: 'Policzmy razem', yourChoice: 'Twój wybór', payThisPrice: 'Zapłać tę cenę', nextStep: 'Następny krok', again: 'Policz ponownie', done: 'Gotowe', close: 'Zamknij', roundError: 'Spróbujmy jeszcze raz.' },
  uk: { showMe: 'Покажи мені', countTogether: 'Полічімо разом', yourChoice: 'Твій вибір', payThisPrice: 'Заплати цю ціну', nextStep: 'Наступний крок', again: 'Полічити ще раз', done: 'Готово', close: 'Закрити', roundError: 'Спробуймо ще раз.' },
} as const;

export type ShowMeProps = { visible: boolean; onClose: () => void; groups: { label: string; items: MoneyItem[] }[]; currency: CurrencyCode };

/** Count the actual pictures one at a time; each group keeps its own visible running sum. */
export function ShowMe({ visible, onClose, groups, currency }: ShowMeProps) {
  const { language, money, t } = useI18n();
  const labels = teachingLabels[language];
  const [step, setStep] = useState(0);
  const [audioError, setAudioError] = useState(false);
  const player = useAudioPlayer(null);
  useEffect(() => {
    player.pause();
    if (visible) { setStep(0); setAudioError(false); }
  }, [visible, player]);
  useEffect(() => {
    const app = AppState.addEventListener('change', state => { if (state !== 'active') player.pause(); });
    const status = player.addListener('playbackStatusUpdate', value => { if (value.error) setAudioError(true); });
    return () => { app.remove(); status.remove(); player.pause(); };
  }, [player]);
  function pronounce(item: MoneyItem) {
    try { setAudioError(false); player.pause(); player.replace(pronunciations[language][item.id] ?? item.audio); player.play(); }
    catch { setAudioError(true); }
  }
  function close() { player.pause(); onClose(); }
  const totalSteps = groups.reduce((sum, group) => sum + group.items.length, 0);
  function advance() {
    if (step === totalSteps) { close(); return; }
    const item = groups.flatMap(group => group.items)[step];
    setStep(step + 1);
    if (item) pronounce(item);
  }
  let offset = 0;
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
    <View style={s.backdrop}><View accessibilityViewIsModal style={s.card}>
      <View style={s.heading}><Text accessibilityRole="header" style={s.title}>{labels.countTogether}</Text><Pressable accessibilityRole="button" accessibilityLabel={labels.close} onPress={close} style={s.close}><Text style={s.closeText}>×</Text></Pressable></View>
      <ScrollView contentContainerStyle={s.groups}>
        {groups.map((group, groupIndex) => {
          const counted = Math.max(0, Math.min(group.items.length, step - offset));
          const currentOffset = offset;
          offset += group.items.length;
          const sum = group.items.slice(0, counted).reduce((total, item) => total + item.cents, 0);
          return <View key={groupIndex} style={s.group}>
            <View style={s.groupHeading}><Text style={s.label}>{group.label}</Text><Text accessibilityLiveRegion="polite" accessibilityLabel={money(sum, currency)} style={s.sum}>{money(sum, currency, 'symbols')}</Text></View>
            <View style={s.money}>{group.items.map((item, index) => <Pressable key={index} accessibilityRole="button" accessibilityLabel={money(item.cents, currency)} onPress={() => pronounce(item)} style={[s.piece, index < counted && s.counted, step === currentOffset + index + 1 && s.active]}>
              <MoneyPicture item={item} style={item.kind === 'coin' ? s.coin : s.bill} />
              <Text accessible={false} style={s.tick}>{index < counted ? '✓' : '·'}</Text>
            </Pressable>)}</View>
          </View>;
        })}
      </ScrollView>
      {audioError && <Text accessibilityRole="alert">{t('Sound is unavailable. You can still play.')}</Text>}
      <View style={s.controls}><Pressable accessibilityRole="button" accessibilityLabel={labels.again} onPress={() => { player.pause(); setStep(0); }} style={s.again}><Text style={s.againText}>↺</Text></Pressable><Pressable accessibilityRole="button" onPress={advance} style={s.next}><Text style={s.nextText}>{step < totalSteps ? `${labels.nextStep} →` : `${labels.done} ✓`}</Text></Pressable></View>
    </View></View>
  </Modal>;
}

const s = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16, backgroundColor: 'rgba(20,40,30,0.5)' },
  card: { width: '100%', maxWidth: 620, maxHeight: '94%', borderRadius: 24, padding: 16, backgroundColor: '#FCF9F1', gap: 12 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 }, title: { flex: 1, fontSize: 24, fontWeight: '800', color: '#223D35' }, close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, closeText: { fontSize: 30, color: '#26715A' },
  groups: { gap: 12 }, group: { borderRadius: 18, backgroundColor: '#EAF1E5', padding: 10, gap: 10 }, groupHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 }, label: { flex: 1, color: '#223D35', fontSize: 17, fontWeight: '700' }, sum: { color: '#26715A', fontSize: 26, fontWeight: '800' },
  money: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }, piece: { borderWidth: 3, borderColor: 'transparent', borderRadius: 16, padding: 4, alignItems: 'center', backgroundColor: '#fff' }, counted: { borderColor: '#9ABA9B' }, active: { borderColor: '#26715A', backgroundColor: '#FFF1C7' }, coin: { width: 100, height: 100 }, bill: { width: 132, height: 64 }, tick: { color: '#26715A', fontSize: 20, fontWeight: '800', lineHeight: 24 },
  controls: { flexDirection: 'row', gap: 8 }, again: { minWidth: 52, minHeight: 52, backgroundColor: '#EAF1E5', borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, againText: { color: '#26715A', fontSize: 30, fontWeight: '700' }, next: { flex: 1, minHeight: 52, backgroundColor: '#26715A', borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, nextText: { fontSize: 18, color: '#fff', fontWeight: '800' },
});
