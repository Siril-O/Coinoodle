import { useI18n } from './i18n/I18n';
import { createContext, useContext } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
export type MoneyKind = 'all' | 'coins' | 'bills';
export type GamePreferences = { moneyKind: MoneyKind; soundEffects: boolean; visualHints: boolean };
export const defaultPreferences: GamePreferences = { moneyKind: 'all', soundEffects: true, visualHints: true };
export const GamePreferencesContext = createContext<GamePreferences>(defaultPreferences);
export const useGamePreferences = () => useContext(GamePreferencesContext);
export function PracticeSettings({ value, onChange, disabled }: { value: GamePreferences; onChange: (value: GamePreferences) => void; disabled: boolean }) {
  const { t } = useI18n();
  return <View style={s.section}>
    <Text style={s.heading}>{t("Practice with")}</Text>
    <View style={s.options}>{([{ id: 'all', label: t("Both"), picture: '🪙 💵' }, { id: 'coins', label: t("Coins only"), picture: '🪙' }, { id: 'bills', label: t("Bills only"), picture: '💵' }] as const).map(option => <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{ checked: value.moneyKind === option.id }} disabled={disabled} onPress={() => onChange({ ...value, moneyKind: option.id })} style={[s.option, value.moneyKind === option.id && s.selected]}><Text accessible={false} style={s.picture}>{option.picture}</Text><Text style={s.label}>{option.label}</Text></Pressable>)}</View>
    {([{ id: 'soundEffects', title: t("Sound effects"), symbol: '♪' }, { id: 'visualHints', title: t("Change hints"), symbol: '↑ ↓' }] as const).map(option => <View key={option.id} style={s.toggle}><Text accessible={false} style={s.icon}>{option.symbol}</Text><Text style={s.toggleTitle}>{option.title}</Text><Switch disabled={disabled} accessibilityLabel={option.title} value={value[option.id]} onValueChange={enabled => onChange({ ...value, [option.id]: enabled })} trackColor={{ false: '#D5DDD3', true: '#26715A' }} thumbColor="#fff" /></View>)}
  </View>;
}
const s = StyleSheet.create({ section: { gap: 12, marginTop: 24 }, heading: { fontSize: 22, fontWeight: '800', color: '#223D35' }, options: { flexDirection: 'row', gap: 8 }, option: { flex: 1, minHeight: 110, padding: 8, gap: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 18, borderWidth: 2, borderColor: '#DFE4D9', backgroundColor: '#fff' }, selected: { backgroundColor: '#EAF1E5', borderColor: '#26715A' }, picture: { fontSize: 28 }, label: { fontSize: 15, fontWeight: '700', color: '#223D35', textAlign: 'center' }, toggle: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12, borderRadius: 18, backgroundColor: '#EAF1E5' }, icon: { fontSize: 26, fontWeight: '800', color: '#26715A', minWidth: 44, textAlign: 'center' }, toggleTitle: { flex: 1, fontSize: 18, fontWeight: '700', color: '#223D35' } });
