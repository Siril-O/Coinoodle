import { countTitle, useI18n } from './i18n/I18n';
import { useGamePreferences } from './GamePreferences';
import { currencyStorageCode } from './money/currencies';
import { GameResults } from './GameResults';
import { GAME_LENGTH, newGame, recordTry, restoreGame, validCountingQuestion, type Game } from './shopping/game';
import { TryAgainDialog } from './TryAgainDialog';
import { ProductCard } from './goods/ProductCard';
import { MoneyPicture } from './money/MoneyPicture';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { createRound, difficulties, Difficulty, Payment, Round } from './counting/rounds';
import type { Currency } from './money/currencies';

const USD_KEY = 'little-shop.count-dollars.v1';
const sounds = { correct: require('../assets/audio/success-tune.wav'), wrong: require('../assets/audio/wrong.wav') };

export function CountDollars({ currency, initialDifficulty, onDifficultyChange, onBack, onRoundChange, onSuccess }: { currency: Currency; initialDifficulty: Difficulty; onDifficultyChange: (level: Difficulty) => void; onBack: () => void; onRoundChange: () => void; onSuccess: () => void }) {
  const { t, money } = useI18n();
  const { soundEffects, visualHints } = useGamePreferences();
  const selectedLevel = useRef(initialDifficulty).current;
  const catalog = currency.money;
  const baseKey = currency.code === 'USD' ? USD_KEY : currency.code === 'EUR' ? 'little-shop.count-euros.v1' : `coinoodle.count-${currency.code.toLowerCase()}.v1`;
  const KEY = baseKey + (currency.moneyKind && currency.moneyKind !== 'all' ? `.${currency.moneyKind}` : '');
  const moneyById = Object.fromEntries(catalog.map(item => [item.id, item]));
  const formatAmount = (cents: number, style: 'words' | 'symbols' = 'words') => money(cents, currency.code, style);
  const { width } = useWindowDimensions();
  const narrow = width < 600;
  const [difficulty, setDifficulty] = useState<Difficulty>(selectedLevel);
  const [completed, setCompleted] = useState(0);
  const [round, setRound] = useState<Round | null>(null);
  const [attempted, setAttempted] = useState(0);
  const [game, setGame] = useState<Game>(newGame);
  const finished = game.solved === GAME_LENGTH;
  const player = useAudioPlayer(null, { updateInterval: 100 });
  const audioStatus = useAudioPlayerStatus(player);
  const [wrongHint, setWrongHint] = useState('');
  const [audioError, setAudioError] = useState('');
  const saveQueue = useRef(Promise.resolve());
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const locked = useRef(false);

  useEffect(() => {
    let active = true;
    async function load() {
      let level: Difficulty = selectedLevel;
      let count = 0;
      let played = 0;
      let progress = newGame();
      let savedQuestion: unknown;
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const value = JSON.parse(raw);
          if (value?.version !== 1 || !difficulties.some(x => x.id === value.difficulty) || !Number.isSafeInteger(value.completed) || value.completed < 0) throw new Error('Invalid progress');
          const storedAttempted = value.attempted ?? value.completed;
          if (!Number.isSafeInteger(storedAttempted) || storedAttempted < value.completed) throw new Error('Invalid attempted count');
          count = value.completed; played = storedAttempted;
          if (value.difficulty === selectedLevel) { progress = restoreGame(value.game); savedQuestion = value.question; }
        }
      } catch {
        if (active) setSaveError(t("We couldn’t load your saved rounds. You can still play."));
      }
      const fallback = createRound(level, count, catalog);
      const restored = validCountingQuestion(savedQuestion, fallback, catalog);
      const question = validCountingQuestion(savedQuestion, fallback, catalog) ? savedQuestion : fallback;
      if (!restored && progress.solved < GAME_LENGTH) progress = newGame();
      if (active) { setGame(progress); setDifficulty(level); setCompleted(count); setAttempted(played); setRound(question); }
    }
    void load();
    return () => { active = false; };
  }, [KEY, catalog, selectedLevel]);

  useEffect(() => { locked.current = false; }, [round]);

  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false })
      .catch(() => setAudioError(t("Sound is unavailable right now. You can still play.")));
    const sub = AppState.addEventListener('change', state => { if (state !== 'active') player.pause(); });
    return () => sub.remove();
  }, [player]);

  function save(level: Difficulty, count: number, played: number, progress: Game = game, question = round) {
    setSaving(true); setSaveError('');
    // Keep writes in order while allowing the next question to appear immediately.
    const pending = saveQueue.current.then(() => AsyncStorage.setItem(KEY,
      JSON.stringify({ version: 1, difficulty: level, completed: count, attempted: played, game: progress, question })));
    saveQueue.current = pending.catch(() => {
      setSaveError(t("Your progress couldn’t be saved on this device. You can keep playing or try saving again."));
    });
    const handled = saveQueue.current;
    void handled.then(() => { if (saveQueue.current === handled) setSaving(false); });
  }

  function choose(option: Payment) {
    if (!round || locked.current || finished) return;
    locked.current = true;
    const correct = option.total === round.price;
    if (correct) onSuccess();
    try {
      setAudioError(''); player.pause(); player.replace(correct ? sounds.correct : sounds.wrong); if (soundEffects) player.play();
    } catch { setAudioError(t("Sound is unavailable right now. You can still play.")); }
    const count = completed + (correct ? 1 : 0);
    const played = attempted + 1;
    const progress = recordTry(game, correct);
    setGame(progress);
    setCompleted(count); setAttempted(played);
    if (!correct) {
      setWrongHint(t('The price is {amount}. Count the money once more.', { amount: formatAmount(round.price, 'symbols') }));
      save(difficulty, count, played, progress);
      return;
    }
    const question = progress.solved < GAME_LENGTH ? createRound(difficulty, count, catalog) : round;
    setRound(question);
    save(difficulty, count, played, progress, question);
    onRoundChange();
  }
  function startGame(level: Difficulty) {
    if (level !== difficulty) onDifficultyChange(level);
    const progress = newGame();
    const question = createRound(level, completed, catalog);
    locked.current = false; setWrongHint(''); setGame(progress); setDifficulty(level); setRound(question);
    save(level, completed, attempted, progress, question);
    onRoundChange();
  }
  function leaveResults() {
    save(difficulty, completed, attempted, newGame());
    onBack();
  }

  return <>
    <GameResults game={game} difficulty={difficulty} onPlay={startGame} onLeave={leaveResults} />
    <TryAgainDialog hint={wrongHint} onClose={() => { setWrongHint(''); locked.current = false; }} />
    <View style={s.navigation}>
      <Pressable accessibilityRole="button" accessibilityLabel={t("Back to activities")} onPress={onBack} style={s.back}><Text style={s.link}>←</Text></Pressable>
      <Text accessibilityRole="header" style={s.title}>{t(countTitle[currency.code])}</Text>
      <Text accessibilityLabel={t('Round {number} of {total}', { number: Math.min(game.solved + 1, GAME_LENGTH), total: GAME_LENGTH })} style={s.progress}>{Math.min(game.solved + 1, GAME_LENGTH)}/{GAME_LENGTH}</Text>
    </View>
    {!round ? <ActivityIndicator color="#26715A" style={{ padding: 40 }} /> : <>
      <ProductCard round={round} currency={currency.code} showRound={false} />
      <View style={s.options}>{round.options.map((option, index) => {
        const bills = option.pieces.filter(id => moneyById[id].kind === 'bill');
        const coins = option.pieces.filter(id => moneyById[id].kind === 'coin');
        const description = option.pieces.map(id => formatAmount(moneyById[id].cents)).join(', ');
        return <Pressable key={`${round.number}-${difficulty}-${option.id}`} accessibilityRole="button" accessibilityLabel={t('Option {number}: {amount}. Pay with this money.', { number: index + 1, amount: description })} accessibilityState={{ disabled: false }} onPress={() => choose(option)} style={({ pressed }) => [s.option, narrow && s.phoneOption, pressed && { opacity: 0.75 }]}>
          <View style={s.optionTop}><Text style={s.optionLetter}>{'ABCD'[index]}</Text></View>
          {!!bills.length && <View style={[s.bills]}>{bills.map((id, i) => <View key={`bill-${i}`} style={[s.billRow]}><MoneyPicture item={moneyById[id]} style={[s.billImage, narrow && s.phoneBillImage]} /><Text style={s.denomination}>{formatAmount(moneyById[id].cents, 'symbols')}</Text></View>)}</View>}
          {!!coins.length && <View style={s.coins}>{coins.map((id, i) => <View key={`coin-${i}`} style={s.coin}><MoneyPicture item={moneyById[id]} style={s.coinImage} /></View>)}</View>}
        </Pressable>;
      })}</View>
      {!!saveError && <View style={s.saveWarning}><Text accessibilityRole="alert" style={s.feedbackBody}>{saveError}</Text><Pressable accessibilityRole="button" disabled={saving} onPress={() => void save(difficulty, completed, attempted)} style={s.retry}><Text style={s.link}>{t("Try saving again")}</Text></Pressable></View>}
    </>}
    {(!!audioError || !!audioStatus.error) && <Text accessibilityRole="alert" style={s.feedbackBody}>{audioError || t("Sound couldn’t play. You can still keep going.")}</Text>}
  </>;
}

const s = StyleSheet.create({
  navigation: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 }, back: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center' }, link: { fontSize: 15, fontWeight: '700', color: '#26715A' }, headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 16, marginBottom: 8 }, eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1.5, color: '#26715A' }, saved: { fontSize: 12, color: '#65736C' }, title: { flex: 1, fontSize: 22, fontWeight: '800', color: '#223D35', letterSpacing: -0.5 }, body: { fontSize: 16, lineHeight: 24, color: '#65736C' },

  feedback: { paddingVertical: 12, minHeight: 76, gap: 4 }, feedbackTitle: { color: '#223D35', fontWeight: '700', fontSize: 17 }, feedbackBody: { color: '#65736C', fontSize: 14, lineHeight: 21 }, options: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, option: { width: '47%', flexGrow: 1, maxWidth: '50%', padding: 12, borderWidth: 2, borderColor: '#DFE4D9', backgroundColor: '#fff', borderRadius: 20, gap: 8 }, phoneOption: { width: '100%', maxWidth: '100%' }, correctOption: { borderColor: '#26715A', backgroundColor: '#EAF1E5' }, wrongOption: { borderColor: '#C99959', backgroundColor: '#FFF5E7' }, optionTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 }, optionLetter: { fontSize: 14, fontWeight: '800', color: '#26715A' }, optionHint: { fontSize: 10, color: '#65736C', flexShrink: 1 }, bills: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' }, stackedBills: { flexDirection: 'column', gap: 6 }, stackedBillRow: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', width: '100%' }, phoneBillImage: { height: 66 }, billRow: { flexGrow: 1, flexBasis: '40%', minWidth: 110, alignItems: 'center', gap: 2 }, billImage: { width: '100%', height: 88 }, denomination: { color: '#223D35', fontSize: 12, fontWeight: '700' }, coins: { flexDirection: 'row', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }, coin: { alignItems: 'center', gap: 6, paddingVertical: 6 }, coinImage: { width: 116, height: 116 }, coinDenomination: { fontSize: 18, fontWeight: '800', color: '#223D35' },
  progress: { color: '#26715A', backgroundColor: '#EAF1E5', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, fontSize: 17, fontWeight: '800' },
  next: { backgroundColor: '#26715A', borderRadius: 18, alignItems: 'center', justifyContent: 'center', minHeight: 56, marginTop: 20, padding: 14 }, nextText: { color: '#fff', fontSize: 17, fontWeight: '700' }, footnote: { color: '#65736C', textAlign: 'center', fontSize: 12, lineHeight: 20, marginTop: 12 }, saveWarning: { marginTop: 18 }, retry: { minHeight: 48, justifyContent: 'center' },
});
