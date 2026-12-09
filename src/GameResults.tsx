import { useI18n } from './i18n/I18n';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Difficulty } from './counting/rounds';
import { GoodsPicture } from './goods/GoodsPicture';
import { GAME_LENGTH, gameScore, nextDifficulty, type Game } from './shopping/game';

export function GameResults({ game, difficulty, customers = false, canIncrease = true, onPlay, onLeave }: { game: Game; difficulty: Difficulty; customers?: boolean; canIncrease?: boolean; onPlay: (level: Difficulty) => void; onLeave: () => void }) {
  const { t } = useI18n();
  const harder = canIncrease ? nextDifficulty(game, difficulty) : null;
  return <Modal visible={game.solved === GAME_LENGTH} transparent animationType="fade" onRequestClose={onLeave}>
    <View style={s.backdrop}><View accessibilityViewIsModal style={s.card}><ScrollView contentContainerStyle={s.content}>
      <GoodsPicture id="teddy" style={s.picture} />
      <Text accessibilityRole="header" style={s.title}>{t("Great job!")}</Text>
      <Text style={s.subtitle}>{customers ? t('You helped {count} customers.', { count: GAME_LENGTH }) : t('{count} questions solved!', { count: GAME_LENGTH })}</Text>
      <Text style={s.score}>{gameScore(game)}%</Text>
      <View style={s.stats}><View style={s.stat}><Text style={s.value}>{game.firstTry}/{GAME_LENGTH}</Text><Text style={s.label}>{t("First try")}</Text></View><View style={s.stat}><Text style={s.value}>{game.extraTries}</Text><Text style={s.label}>{t("Extra tries")}</Text></View></View>
      {harder && <Pressable accessibilityRole="button" onPress={() => onPlay(harder)} style={s.primary}><Text style={s.primaryText}>{t('Try {level} →', { level: harder === 'medium' ? t('Medium') : t('Hard') })}</Text></Pressable>}
      <Pressable accessibilityRole="button" onPress={() => onPlay(difficulty)} style={harder ? s.secondary : s.primary}><Text style={harder ? s.link : s.primaryText}>{t("Play again")}</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={onLeave} style={s.secondary}><Text style={s.link}>{t("Choose an activity")}</Text></Pressable>
    </ScrollView></View></View>
  </Modal>;
}
const s = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: 'rgba(20,40,30,0.5)' }, card: { width: '100%', maxWidth: 420, maxHeight: '90%', borderRadius: 28, backgroundColor: '#FCF9F1', padding: 22 }, content: { alignItems: 'center', gap: 10 }, picture: { width: 100, height: 100 }, title: { fontSize: 30, fontWeight: '800', color: '#223D35' }, subtitle: { fontSize: 16, color: '#65736C' }, score: { fontSize: 44, fontWeight: '800', color: '#26715A' }, stats: { flexDirection: 'row', gap: 12, width: '100%', marginBottom: 8 }, stat: { flex: 1, padding: 14, alignItems: 'center', gap: 4, borderRadius: 16, backgroundColor: '#EAF1E5' }, value: { fontSize: 24, fontWeight: '800', color: '#223D35' }, label: { fontSize: 12, color: '#65736C' }, primary: { width: '100%', minHeight: 48, borderRadius: 14, backgroundColor: '#26715A', justifyContent: 'center', alignItems: 'center' }, primaryText: { fontSize: 17, fontWeight: '800', color: '#fff' }, secondary: { width: '100%', minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 14, backgroundColor: '#EAF1E5' }, link: { fontSize: 15, fontWeight: '700', color: '#26715A' },
});
