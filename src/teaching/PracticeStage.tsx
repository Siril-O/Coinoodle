import { StyleSheet, Text, View } from 'react-native';
import type { Difficulty } from '../counting/rounds';
import { practiceMoney } from '../counting/rounds';
import { useI18n } from '../i18n/I18n';
import type { Currency } from '../money/currencies';
import { MoneyPicture } from '../money/MoneyPicture';

const labels = {
  en: ['Whole amounts', 'Small coins', 'Coins and whole amounts'],
  pl: ['Pełne kwoty', 'Drobne monety', 'Monety i pełne kwoty'],
  uk: ['Цілі суми', 'Дрібні монети', 'Монети й цілі суми'],
};
/** Brief picture-led introduction when a beginner starts a new ten-question block. */
export function PracticeStage({ difficulty, completed, solved, currency }: { difficulty: Difficulty; completed: number; solved: number; currency: Currency }) {
  const { language } = useI18n();
  if (difficulty !== 'easy' || solved !== 0 || completed > 20 || completed % 10 !== 0) return null;
  const available = practiceMoney(difficulty, completed, currency.money);
  const minor = available.filter(item => item.cents < 100);
  const whole = available.filter(item => item.cents >= 100);
  const stage = minor.length && whole.length ? 2 : minor.length ? 1 : 0;
  const examples = stage === 2 ? [minor[0], whole[0]] : available.slice(0, 2);
  return <View style={s.card}>{examples.map(item => <MoneyPicture key={item.id} item={item} style={{ width: item.kind === 'coin' ? 42 : 68, height: 42 }} />)}<Text style={s.label}>{labels[language][stage]}</Text></View>;
}
const s = StyleSheet.create({ card: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderRadius: 14, backgroundColor: '#FFF0C8', marginBottom: 8 }, label: { flexShrink: 1, fontSize: 16, fontWeight: '700', color: '#634A20' } });
