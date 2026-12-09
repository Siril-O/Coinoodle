import { useI18n } from './i18n/I18n';
import { useGamePreferences } from './GamePreferences';
import { currencyStorageCode } from './money/currencies';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GameResults } from './GameResults';
import { TryAgainDialog } from './TryAgainDialog';
import { compareAmounts, createComparison, validComparison, type Comparison, type Relation } from './comparing/rounds';
import type { Difficulty } from './counting/rounds';
import type { Currency } from './money/currencies';
import { MoneyPicture } from './money/MoneyPicture';
import { GAME_LENGTH, newGame, recordTry, restoreGame, type Game } from './shopping/game';

const sounds = { correct: require('../assets/audio/success-tune.wav'), wrong: require('../assets/audio/wrong.wav') };
export function CompareMoney({ currency, initialDifficulty, onDifficultyChange, onBack, onSuccess, onRoundChange }: { currency: Currency; initialDifficulty: Difficulty; onDifficultyChange: (level: Difficulty) => void; onBack: () => void; onSuccess: () => void; onRoundChange: () => void }) {
  const { t, money } = useI18n();
  const { soundEffects, visualHints } = useGamePreferences();
  const selectedLevel = useRef(initialDifficulty).current;
  const [difficulty, setDifficulty] = useState(selectedLevel);
  const [game, setGame] = useState<Game>(newGame);
  const [completed, setCompleted] = useState(0);
  const [question, setQuestion] = useState<Comparison | null>(null);
  const [hint, setHint] = useState('');
  const [error, setError] = useState('');
  const locked = useRef(false);
  const queue = useRef(Promise.resolve());
  const player = useAudioPlayer(null);
  const key = `coinoodle.compare.${currencyStorageCode(currency)}.v1`;
  const narrow = useWindowDimensions().width < 600;
  const byId = Object.fromEntries(currency.money.map(item => [item.id, item]));
  useEffect(() => {
    let active = true;
    void (async () => {
      let count = 0, progress = newGame(), restored: Comparison | null = null;
      try {
        const raw = await AsyncStorage.getItem(key);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved.version === 1 && Number.isSafeInteger(saved.completed) && saved.completed >= 0) {
            count = saved.completed;
            if (saved.difficulty === selectedLevel && validComparison(saved.question, currency.money, selectedLevel)) { progress = restoreGame(saved.game); restored = saved.question; }
          }
        }
      } catch { if (active) setError(t("Saved progress couldn’t load. You can still play.")); }
      if (active) { setCompleted(count); setGame(progress); setQuestion(restored ?? createComparison(selectedLevel, count, currency.money)); }
    })();
    return () => { active = false; };
  }, [key, currency.money, selectedLevel]);
  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false }).catch(() => {});
    const sub = AppState.addEventListener('change', state => { if (state !== 'active') player.pause(); });
    return () => sub.remove();
  }, [player]);
  useEffect(() => { locked.current = false; }, [question]);
  function save(level: Difficulty, count: number, progress: Game, next: Comparison | null) {
    queue.current = queue.current.then(() => AsyncStorage.setItem(key, JSON.stringify({ version: 1, difficulty: level, completed: count, game: progress, question: next }))).catch(() => setError(t("Progress couldn’t be saved on this device.")));
  }
  function choose(relation: Relation) {
    if (!question || locked.current || game.solved === GAME_LENGTH) return;
    locked.current = true;
    const correct = relation === compareAmounts(question.left.total, question.right.total);
    const progress = recordTry(game, correct), count = completed + Number(correct);
    setGame(progress); setCompleted(count);
    try { player.pause(); player.replace(correct ? sounds.correct : sounds.wrong); if (soundEffects) player.play(); } catch { /* Continue without sound. */ }
    if (!correct) { setHint(t("Count the money on both sides once more.")); save(difficulty, count, progress, question); return; }
    onSuccess();
    const next = progress.solved === GAME_LENGTH ? question : createComparison(difficulty, count, currency.money);
    setQuestion(next); save(difficulty, count, progress, next); onRoundChange();
  }
  function play(level: Difficulty) {
    if (level !== difficulty) onDifficultyChange(level);
    const progress = newGame(), next = createComparison(level, completed, currency.money);
    setDifficulty(level); setGame(progress); setQuestion(next); locked.current = false; setHint(''); save(level, completed, progress, next); onRoundChange();
  }
  return <>
    <GameResults game={game} difficulty={difficulty} onPlay={play} onLeave={() => { save(difficulty, completed, newGame(), question); onBack(); }} />
    <TryAgainDialog hint={hint} onClose={() => { setHint(''); locked.current = false; }} />
    <View style={s.navigation}><Pressable accessibilityRole="button" accessibilityLabel={t("Back to activities")} onPress={onBack} style={s.back}><Text style={s.backText}>←</Text></Pressable><Text accessibilityRole="header" style={s.title}>{t("Compare money")}</Text><Text accessibilityLabel={t('Round {number} of {total}', { number: Math.min(game.solved + 1, GAME_LENGTH), total: GAME_LENGTH })} style={s.progress}>{Math.min(game.solved + 1, GAME_LENGTH)}/{GAME_LENGTH}</Text></View>
    <Text accessibilityRole="header" style={s.prompt}>{t("Less, equal, or more?")}</Text>
    {!question ? <ActivityIndicator color="#26715A" style={{ padding: 40 }} /> : <>
      <View style={s.trays}>{([question.left, question.right] as const).map((group, side) => <View key={side} accessibilityLabel={t(side === 0 ? 'Left money: {amount}' : 'Right money: {amount}', { amount: group.pieces.map(id => money(byId[id].cents, currency.code)).join(', ') })} style={[s.tray, side === 1 && s.rightTray]}>
        <View style={s.badge}><Text style={s.badgeText}>{side === 0 ? 'A' : 'B'}</Text></View>
        <View style={s.money}>{group.pieces.map((id, i) => <MoneyPicture key={i} item={byId[id]} style={byId[id].kind === 'coin' ? narrow ? s.phoneCoin : s.coin : narrow ? s.phoneBill : s.bill} />)}</View>
      </View>)}</View>
      <View style={s.answers}>{([{ symbol: '<', label: t("Less") }, { symbol: '=', label: t("Equal") }, { symbol: '>', label: t("More") }] as const).map(answer => <Pressable key={answer.symbol} accessibilityRole="button" accessibilityLabel={t(answer.symbol === '<' ? 'Left amount is less than right amount' : answer.symbol === '=' ? 'Left amount is equal to right amount' : 'Left amount is more than right amount')} onPress={() => choose(answer.symbol)} style={({ pressed }) => [s.answer, pressed && { opacity: 0.75 }]}><Text accessible={false} style={s.symbol}>{answer.symbol}</Text><Text style={s.answerLabel}>{answer.label}</Text></Pressable>)}</View>
    </>}
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
  </>;
}
const s = StyleSheet.create({
  navigation: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 50 }, back: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, backText: { fontSize: 22, fontWeight: '700', color: '#26715A' }, title: { flex: 1, fontSize: 22, fontWeight: '800', color: '#223D35' }, progress: { fontSize: 17, fontWeight: '800', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#EAF1E5', color: '#26715A' }, prompt: { fontSize: 23, fontWeight: '800', color: '#223D35', textAlign: 'center', marginVertical: 22 }, trays: { flexDirection: 'row', gap: 12 }, tray: { flex: 1, minWidth: 0, borderRadius: 24, borderWidth: 2, borderColor: '#D5B65D', backgroundColor: '#FFF1C9', padding: 12, minHeight: 270 }, rightTray: { borderColor: '#83A38F', backgroundColor: '#EAF1E5' }, badge: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFDF6', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }, badgeText: { fontSize: 18, fontWeight: '800', color: '#26715A' }, money: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 8 }, coin: { width: 104, height: 104 }, phoneCoin: { width: 72, height: 72 }, bill: { width: '100%', height: 96 }, phoneBill: { width: '100%', height: 74 }, answers: { flexDirection: 'row', gap: 10, marginTop: 20 }, answer: { flex: 1, minHeight: 112, borderRadius: 20, backgroundColor: '#26715A', alignItems: 'center', justifyContent: 'center', padding: 8 }, symbol: { fontSize: 48, lineHeight: 56, fontWeight: '800', color: '#fff' }, answerLabel: { fontSize: 18, fontWeight: '700', color: '#fff' }, error: { marginTop: 12, color: '#A33424', fontSize: 14 },
});
