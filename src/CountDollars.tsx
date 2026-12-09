import { ProductCard } from './goods/ProductCard';
import { MoneyPicture } from './money/MoneyPicture';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { createRound, difficulties, Difficulty, Payment, Round } from './counting/rounds';
import { formatMoney } from './money/format';
import type { Currency } from './money/currencies';

const USD_KEY = 'little-shop.count-dollars.v1';
const sounds = { correct: require('../assets/audio/success-tune.wav'), wrong: require('../assets/audio/wrong.wav') };

export function CountDollars({ currency, onBack, onRoundChange, onSuccess }: { currency: Currency; onBack: () => void; onRoundChange: () => void; onSuccess: () => void }) {
  const money = currency.money;
  const KEY = currency.code === 'USD' ? USD_KEY : 'little-shop.count-euros.v1';
  const moneyById = Object.fromEntries(money.map(item => [item.id, item]));
  const formatAmount = (cents: number, style: 'words' | 'symbols' = 'words') => formatMoney(cents, currency.code, style);
  const { width } = useWindowDimensions();
  const narrow = width < 600;
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [completed, setCompleted] = useState(0);
  const [round, setRound] = useState<Round | null>(null);
  const [attempted, setAttempted] = useState(0);
  const [lastAnswer, setLastAnswer] = useState<{ correct: boolean; price: number; paid: number } | null>(null);
  const player = useAudioPlayer(null, { updateInterval: 100 });
  const audioStatus = useAudioPlayerStatus(player);
  const [audioError, setAudioError] = useState('');
  const saveQueue = useRef(Promise.resolve());
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const locked = useRef(false);

  useEffect(() => {
    let active = true;
    async function load() {
      let level: Difficulty = 'medium';
      let count = 0;
      let played = 0;
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const value = JSON.parse(raw);
          if (value?.version !== 1 || !difficulties.some(x => x.id === value.difficulty) || !Number.isSafeInteger(value.completed) || value.completed < 0) throw new Error('Invalid progress');
          const storedAttempted = value.attempted ?? value.completed;
          if (!Number.isSafeInteger(storedAttempted) || storedAttempted < value.completed) throw new Error('Invalid attempted count');
          level = value.difficulty; count = value.completed; played = storedAttempted;
        }
      } catch {
        if (active) setSaveError('We couldn’t load your saved rounds. You can still play.');
      }
      if (active) { setDifficulty(level); setCompleted(count); setAttempted(played); setRound(createRound(level, played, money)); }
    }
    void load();
    return () => { active = false; };
  }, []);

  useEffect(() => { locked.current = false; }, [round]);

  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false })
      .catch(() => setAudioError('Sound is unavailable right now. You can still play.'));
    const sub = AppState.addEventListener('change', state => { if (state !== 'active') player.pause(); });
    return () => sub.remove();
  }, [player]);

  function save(level: Difficulty, count: number, played: number) {
    setSaving(true); setSaveError('');
    // Keep writes in order while allowing the next question to appear immediately.
    const pending = saveQueue.current.then(() => AsyncStorage.setItem(KEY,
      JSON.stringify({ version: 1, difficulty: level, completed: count, attempted: played })));
    saveQueue.current = pending.catch(() => {
      setSaveError('Your progress couldn’t be saved on this device. You can keep playing or try saving again.');
    });
    const handled = saveQueue.current;
    void handled.then(() => { if (saveQueue.current === handled) setSaving(false); });
  }

  function choose(option: Payment) {
    if (!round || locked.current) return;
    locked.current = true;
    const correct = option.total === round.price;
    if (correct) onSuccess();
    try {
      setAudioError(''); player.pause(); player.replace(correct ? sounds.correct : sounds.wrong); player.play();
    } catch { setAudioError('Sound is unavailable right now. You can still play.'); }
    const count = completed + (correct ? 1 : 0);
    const played = attempted + 1;
    setLastAnswer({ correct, price: round.price, paid: option.total });
    setCompleted(count); setAttempted(played);
    setRound(createRound(difficulty, played, money));
    save(difficulty, count, played);
    onRoundChange();
  }
  function changeDifficulty(level: Difficulty) {
    if (level === difficulty || locked.current) return;
    setDifficulty(level); setLastAnswer(null);
    setRound(createRound(level, attempted, money));
    save(level, completed, attempted);
  }

  return <>
    <View style={s.navigation}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back to my journey" onPress={onBack} style={s.back}><Text style={s.link}>←</Text></Pressable>
      <Text accessibilityRole="header" style={s.title}>{currency.gameTitle}</Text>
      <Text style={s.saved}>{completed} solved</Text>
    </View>
    <View accessibilityRole="tablist" accessibilityLabel="Difficulty" style={s.levels}>{difficulties.map(level => <Pressable key={level.id} accessibilityRole="tab" accessibilityState={{ selected: difficulty === level.id, disabled: saving || !round }} disabled={saving || !round} onPress={() => changeDifficulty(level.id)} style={[s.level, difficulty === level.id && s.activeLevel]}><Text style={[s.levelText, difficulty === level.id && s.activeLevelText]}>{level.label}</Text></Pressable>)}</View>
    <Text style={s.levelDetail}>{difficulties.find(x => x.id === difficulty)?.detail}</Text>
    {!round ? <ActivityIndicator color="#26715A" style={{ padding: 40 }} /> : <>
      <ProductCard round={round} currency={currency.code} />
      <View accessibilityLiveRegion="polite" style={s.feedback}>
        <Text style={[s.feedbackTitle, lastAnswer && { color: lastAnswer.correct ? '#26715A' : '#855221' }]}>{lastAnswer ? lastAnswer.correct ? '✓ Previous round: correct!' : 'Previous round: not quite' : 'Which money pays this price?'}</Text>
        <Text style={s.feedbackBody}>{lastAnswer ? lastAnswer.correct ? `Exactly ${formatAmount(lastAnswer.price, 'symbols')}. Now try this item!` : `You chose ${formatAmount(lastAnswer.paid, 'symbols')}; the price was ${formatAmount(lastAnswer.price, 'symbols')}.` : 'Count each piece. Tap the choice that pays exactly.'}</Text>
      </View>
      <View style={s.options}>{round.options.map((option, index) => {
        const bills = option.pieces.filter(id => moneyById[id].kind === 'bill');
        const coins = option.pieces.filter(id => moneyById[id].kind === 'coin');
        const description = option.pieces.map(id => formatAmount(moneyById[id].cents)).join(', ');
        return <Pressable key={`${round.number}-${difficulty}-${option.id}`} accessibilityRole="button" accessibilityLabel={`Option ${index + 1}: ${description}. Pay with this money.`} accessibilityState={{ disabled: false }} onPress={() => choose(option)} style={({ pressed }) => [s.option, narrow && s.phoneOption, pressed && { opacity: 0.75 }]}>
          <View style={s.optionTop}><Text style={s.optionLetter}>{'ABCD'[index]}</Text><Text style={s.optionHint}>Tap to pay</Text></View>
          {!!bills.length && <View style={[s.bills]}>{bills.map((id, i) => <View key={`bill-${i}`} style={[s.billRow]}><MoneyPicture item={moneyById[id]} style={[s.billImage, narrow && s.phoneBillImage]} /><Text style={s.denomination}>{formatAmount(moneyById[id].cents, 'symbols')}</Text></View>)}</View>}
          {!!coins.length && <View style={s.coins}>{coins.map((id, i) => <View key={`coin-${i}`} style={s.coin}><MoneyPicture item={moneyById[id]} style={s.coinImage} /></View>)}</View>}
        </Pressable>;
      })}</View>
      {!!saveError && <View style={s.saveWarning}><Text accessibilityRole="alert" style={s.feedbackBody}>{saveError}</Text><Pressable accessibilityRole="button" disabled={saving} onPress={() => void save(difficulty, completed, attempted)} style={s.retry}><Text style={s.link}>Try saving again</Text></Pressable></View>}
    </>}
    {(!!audioError || !!audioStatus.error) && <Text accessibilityRole="alert" style={s.feedbackBody}>{audioError || "Sound couldn’t play. You can still keep going."}</Text>}
    <Text style={s.footnote}>No rush. Take your time and count each piece.</Text>
  </>;
}

const s = StyleSheet.create({
  navigation: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 }, back: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center' }, link: { fontSize: 15, fontWeight: '700', color: '#26715A' }, headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 16, marginBottom: 8 }, eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1.5, color: '#26715A' }, saved: { fontSize: 12, color: '#65736C' }, title: { flex: 1, fontSize: 22, fontWeight: '800', color: '#223D35', letterSpacing: -0.5 }, body: { fontSize: 16, lineHeight: 24, color: '#65736C' },
  levels: { flexDirection: 'row', backgroundColor: '#EAF1E5', borderRadius: 16, padding: 4, marginTop: 4, gap: 4 }, level: { flex: 1, borderRadius: 12, minHeight: 44, alignItems: 'center', justifyContent: 'center', padding: 8 }, activeLevel: { backgroundColor: '#26715A' }, levelText: { fontSize: 14, fontWeight: '700', color: '#26715A' }, activeLevelText: { color: '#fff' }, levelDetail: { fontSize: 12, textAlign: 'center', color: '#65736C', marginTop: 6, marginBottom: 10 },

  feedback: { paddingVertical: 12, minHeight: 76, gap: 4 }, feedbackTitle: { color: '#223D35', fontWeight: '700', fontSize: 17 }, feedbackBody: { color: '#65736C', fontSize: 14, lineHeight: 21 }, options: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, option: { width: '47%', flexGrow: 1, maxWidth: '50%', padding: 12, borderWidth: 2, borderColor: '#DFE4D9', backgroundColor: '#fff', borderRadius: 20, gap: 8 }, phoneOption: { width: '100%', maxWidth: '100%' }, correctOption: { borderColor: '#26715A', backgroundColor: '#EAF1E5' }, wrongOption: { borderColor: '#C99959', backgroundColor: '#FFF5E7' }, optionTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 }, optionLetter: { fontSize: 14, fontWeight: '800', color: '#26715A' }, optionHint: { fontSize: 10, color: '#65736C', flexShrink: 1 }, bills: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' }, stackedBills: { flexDirection: 'column', gap: 6 }, stackedBillRow: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', width: '100%' }, phoneBillImage: { height: 66 }, billRow: { flexGrow: 1, flexBasis: '40%', minWidth: 110, alignItems: 'center', gap: 2 }, billImage: { width: '100%', height: 88 }, denomination: { color: '#223D35', fontSize: 12, fontWeight: '700' }, coins: { flexDirection: 'row', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }, coin: { alignItems: 'center', gap: 6, paddingVertical: 6 }, coinImage: { width: 116, height: 116 }, coinDenomination: { fontSize: 18, fontWeight: '800', color: '#223D35' },
  next: { backgroundColor: '#26715A', borderRadius: 18, alignItems: 'center', justifyContent: 'center', minHeight: 56, marginTop: 20, padding: 14 }, nextText: { color: '#fff', fontSize: 17, fontWeight: '700' }, footnote: { color: '#65736C', textAlign: 'center', fontSize: 12, lineHeight: 20, marginTop: 12 }, saveWarning: { marginTop: 18 }, retry: { minHeight: 48, justifyContent: 'center' },
});
