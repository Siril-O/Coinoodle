import { useAudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text } from 'react-native';
import { useI18n } from '../i18n/I18n';
import { pronunciations } from '../i18n/audio';
import type { Currency } from '../money/currencies';
import type { MoneyItem } from '../money/usd';

/** Use real denominations to read an amount without runtime speech services. */
export function moneySpeechPieces(amount: number, catalog: readonly MoneyItem[]): MoneyItem[] {
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 500000) return [];
  const sorted = [...catalog].filter(item => item.cents > 0).sort((a, b) => b.cents - a.cents);
  let remainder = amount;
  const greedy: MoneyItem[] = [];
  for (const item of sorted) while (remainder >= item.cents) { greedy.push(item); remainder -= item.cents; }
  if (!remainder) return greedy;
  // Restricted drawers need exact change even when largest-first gets stuck.
  const previous = new Int32Array(amount + 1).fill(-1);
  previous[0] = 0;
  for (let value = 1; value <= amount; value++) {
    const index = sorted.findIndex(item => item.cents <= value && previous[value - item.cents] !== -1);
    if (index >= 0) previous[value] = index;
  }
  if (previous[amount] === -1) return [];
  const result: MoneyItem[] = [];
  for (let value = amount; value > 0;) { const item = sorted[previous[value]]; result.push(item); value -= item.cents; }
  return result;
}

let stopCurrentSpeaker: (() => void) | null = null;

/** Explicit listening stays available when celebration sound effects are disabled. */
export function MoneySpeaker({ amount, currency, secondaryAmount, compact = false }: { amount: number; currency: Currency; secondaryAmount?: number; compact?: boolean }) {
  const { language, money, t } = useI18n();
  const player = useAudioPlayer(null);
  const remaining = useRef<number[]>([]);
  const active = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  // A price must name its total, never enumerate a possible payment.
  const exact = currency.money.find(item => item.cents === amount);
  const secondary = secondaryAmount === undefined ? undefined : currency.money.find(item => item.cents === secondaryAmount);
  const first = exact ? [exact] : [];
  const second = secondary ? [secondary] : [];
  const clips = [...first, ...second].map(item => pronunciations[language][item.id] ?? item.audio);
  const label = `${{ en: 'Listen', pl: 'Posłuchaj', uk: 'Послухай' }[language]}: ${money(amount, currency.code)}${secondaryAmount === undefined ? '' : `; ${money(secondaryAmount, currency.code)}`}`;

  const stop = useCallback(() => {
    active.current = false;
    remaining.current = [];
    try { player.pause(); } catch { /* The hook may already have released its player on unmount. */ }
    setPlaying(false);
    if (stopCurrentSpeaker === stop) stopCurrentSpeaker = null;
  }, [player]);

  useEffect(() => {
    function finish() { active.current = false; remaining.current = []; setPlaying(false); }
    const subscription = player.addListener('playbackStatusUpdate', status => {
      if (!active.current) return;
      if (status.error) { finish(); setUnavailable(true); return; }
      if (!status.didJustFinish) return;
      const next = remaining.current.shift();
      if (next === undefined) { finish(); return; }
      try { player.replace(next); player.play(); } catch { finish(); setUnavailable(true); }
    });
    const app = AppState.addEventListener('change', state => { if (state !== 'active') stop(); });
    return () => { subscription.remove(); app.remove(); active.current = false; remaining.current = []; try { player.pause(); } catch { /* Already released. */ } if (stopCurrentSpeaker === stop) stopCurrentSpeaker = null; };
  }, [player, stop]);

  useEffect(() => { stop(); setUnavailable(false); }, [amount, secondaryAmount, currency, language, stop]);

  function listen() {
    if (playing) { stop(); return; }
    stopCurrentSpeaker?.();
    if (!clips.length) return;
    remaining.current = clips.slice(1);
    active.current = true;
    stopCurrentSpeaker = stop;
    setPlaying(true); setUnavailable(false);
    try { player.replace(clips[0]); player.play(); } catch { stop(); setUnavailable(true); }
  }

  const available = !!exact && (secondaryAmount === undefined || !!secondary);
  if (!available) return null;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !available, selected: playing }} disabled={!available} hitSlop={compact ? 8 : undefined} onPress={listen} style={[s.button, compact && s.compact, playing && s.active, !available && s.disabled]}>
    <Text accessible={false} style={[s.icon, compact && { fontSize: 17 }]}>{playing ? '■' : '🔊'}</Text>
    {unavailable && <Text accessibilityRole="alert" style={s.error}>{t('Sound is unavailable. You can still play.')}</Text>}
  </Pressable>;
}

const s = StyleSheet.create({
  button: { minWidth: 48, minHeight: 44, paddingHorizontal: 10, borderRadius: 14, backgroundColor: '#EAF1E5', justifyContent: 'center', alignItems: 'center' },
  compact: { minWidth: 28, width: 28, minHeight: 32, paddingHorizontal: 0, borderRadius: 8, backgroundColor: 'transparent', flexShrink: 0 },
  active: { backgroundColor: '#D5EDC7' }, disabled: { opacity: 0.4 }, icon: { fontSize: 23, color: '#26715A' }, error: { maxWidth: 130, fontSize: 11, color: '#A33424' },
});
