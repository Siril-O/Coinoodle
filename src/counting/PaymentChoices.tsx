import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useI18n } from '../i18n/I18n';
import { MoneyPicture } from '../money/MoneyPicture';
import type { CurrencyCode } from '../money/format';
import type { MoneyItem } from '../money/usd';
import type { Payment } from './rounds';
import { paymentCardHeight, paymentPictureLayout } from './layout';

export type PaymentChoicesProps = {
  options: Payment[];
  catalog: MoneyItem[];
  currency: CurrencyCode;
  onChoose: (option: Payment) => void;
  disabled?: boolean;
};

/** Four full-card targets; photographs, rather than denomination labels, supply the answer. */
export function PaymentChoices({ options, catalog, currency, onChoose, disabled = false }: PaymentChoicesProps) {
  const { t, money } = useI18n();
  const { width, height } = useWindowDimensions();
  const [measured, setMeasured] = useState({ width: 0, top: 0 });
  const phone = width < 600;
  const insets = useSafeAreaInsets();
  const gap = phone ? 8 : 12;
  const containerWidth = measured.width || width - 48;
  const cardWidth = Math.max(1, (containerWidth - gap) / 2);
  const cardHeight = paymentCardHeight(height - insets.top - insets.bottom, measured.top || 300, gap);
  const byId = Object.fromEntries(catalog.map(item => [item.id, item]));

  return <View onLayout={({ nativeEvent: { layout } }) => setMeasured(previous => previous.width === layout.width && previous.top === layout.y ? previous : { width: layout.width, top: layout.y })} style={[s.choices, { gap }]}>
    {options.map((option, index) => {
      const pieces = option.pieces.map(id => byId[id]);
      const description = pieces.map(item => money(item.cents, currency)).join(', ');
      const layout = paymentPictureLayout(pieces.map(item => item.kind), cardWidth - 20, cardHeight - 46);
      const rows = Array.from({ length: Math.ceil(pieces.length / layout.columns) }, (_, row) => pieces.slice(row * layout.columns, (row + 1) * layout.columns));
      return <Pressable key={option.id} accessibilityRole="button" accessibilityLabel={t('Option {number}: {amount}. Pay with this money.', { number: index + 1, amount: description })} accessibilityState={{ disabled }} disabled={disabled} onPress={() => onChoose(option)} style={({ pressed }) => [s.card, { width: cardWidth, height: cardHeight, padding: phone ? 8 : 10 }, pressed && s.pressed]}>
        <Text style={s.letter}>{'ABCD'[index]}</Text>
        <View style={s.money}>{rows.map((row, rowIndex) => <View key={rowIndex} style={[s.pictureRow, { height: layout.rowHeights[rowIndex] }]}>{row.map((item, pieceIndex) => <MoneyPicture key={`${rowIndex}-${pieceIndex}`} item={item} style={{ width: layout.pictureWidth, height: layout.pictureWidth / (item.kind === 'coin' ? 1 : 2.15) }} />)}</View>)}</View>
      </Pressable>;
    })}
  </View>;
}

const s = StyleSheet.create({
  choices: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', marginTop: 8, alignItems: 'stretch' },
  card: { minHeight: 44, padding: 12, borderWidth: 2, borderColor: '#DFE4D9', borderRadius: 20, backgroundColor: '#fff', gap: 6 },
  letter: { color: '#26715A', fontSize: 14, lineHeight: 18, fontWeight: '800' },
  money: { flex: 1, justifyContent: 'center', gap: 6 },
  pictureRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  pressed: { opacity: 0.75, borderColor: '#26715A' },
});
