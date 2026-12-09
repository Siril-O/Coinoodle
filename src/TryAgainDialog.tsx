import { useI18n } from './i18n/I18n';
import { useEffect, useRef } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { GoodsPicture } from './goods/GoodsPicture';

export function TryAgainDialog({ hint, onClose }: { hint: string; onClose: () => void }) {
  const { t } = useI18n();
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!hint) return;
    const timeout = setTimeout(() => close.current(), 5000);
    return () => clearTimeout(timeout);
  }, [hint]);

  return <Modal visible={!!hint} transparent animationType="fade" onRequestClose={onClose}>
    <View style={s.backdrop}><View accessibilityViewIsModal style={s.card}>
      <GoodsPicture id="teddy" style={s.picture} />
      <Text accessibilityRole="header" style={s.title}>{t("Try again!")}</Text>
      <Text style={s.hint}>{hint}</Text>
      <Pressable accessibilityRole="button" onPress={onClose} style={s.button}><Text style={s.buttonText}>{t("Try again →")}</Text></Pressable>
    </View></View>
  </Modal>;
}
const s = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: 'rgba(20,40,30,0.5)' },
  card: { width: '100%', maxWidth: 360, borderRadius: 28, padding: 24, gap: 16, alignItems: 'center', backgroundColor: '#FCF9F1' },
  picture: { width: 100, height: 100 }, title: { fontSize: 28, fontWeight: '800', color: '#223D35' }, hint: { fontSize: 17, lineHeight: 25, textAlign: 'center', color: '#52685A' },
  button: { minHeight: 50, width: '100%', alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: '#26715A' }, buttonText: { fontSize: 17, fontWeight: '800', color: '#fff' },
});
