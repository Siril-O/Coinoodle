import { countTitle, useI18n } from './i18n/I18n';
import { useGamePreferences } from './GamePreferences';
import { GameResults } from './GameResults';
import { GAME_LENGTH, newGame, recordTry, restoreGame, validCountingQuestion, type Game } from './shopping/game';
import { TryAgainDialog } from './TryAgainDialog';
import { ProductCard } from './goods/ProductCard';
import { PaymentChoices } from './counting/PaymentChoices';
import { ShowMe, teachingLabels } from './teaching/ShowMe';
import { PracticeStage } from './teaching/PracticeStage';
import { MoneySpeaker } from './teaching/MoneySpeaker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { createRound, difficulties, Difficulty, Payment, Round } from './counting/rounds';
import type { Currency } from './money/currencies';

const USD_KEY = 'little-shop.count-dollars.v1';
const sounds = { correct: require('../assets/audio/success-tune.wav'), wrong: require('../assets/audio/wrong.wav') };

export function CountDollars({ currency, initialDifficulty, onDifficultyChange, onBack, onRoundChange, onSuccess }: { currency: Currency; initialDifficulty: Difficulty; onDifficultyChange: (level: Difficulty) => void; onBack: () => void; onRoundChange: () => void; onSuccess: () => void }) {
  const { t, money, language } = useI18n();
  const helpLabels = teachingLabels[language];
  const { soundEffects } = useGamePreferences();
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
  const [showHelp, setShowHelp] = useState(false);
  const [lastWrong, setLastWrong] = useState<Payment | null>(null);
  const [generationError, setGenerationError] = useState(false);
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
      try {
        const fallback = createRound(level, count, catalog);
        const restored = validCountingQuestion(savedQuestion, fallback, catalog);
        const question = validCountingQuestion(savedQuestion, fallback, catalog) ? savedQuestion : fallback;
        if (!restored && progress.solved < GAME_LENGTH) progress = newGame();
        if (active) { setGame(progress); setDifficulty(level); setCompleted(count); setAttempted(played); setRound(question); setGenerationError(false); save(level, count, played, progress, question); }
      } catch { if (active) setGenerationError(true); }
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
    const count = completed + (correct ? 1 : 0);
    const played = attempted + 1;
    const progress = recordTry(game, correct);
    let question = round;
    try {
      if (correct && progress.solved < GAME_LENGTH) question = createRound(difficulty, count, catalog);
    } catch {
      locked.current = false; setGenerationError(true); return;
    }
    setGenerationError(false);
    if (correct) onSuccess();
    try {
      setAudioError(''); player.pause(); player.replace(correct ? sounds.correct : sounds.wrong); if (soundEffects) player.play();
    } catch { setAudioError(t("Sound is unavailable right now. You can still play.")); }
    setGame(progress); setCompleted(count); setAttempted(played);
    if (!correct) {
      setLastWrong(option);
      setWrongHint(t('The price is {amount}. Count the money once more.', { amount: formatAmount(round.price, 'symbols') }));
      save(difficulty, count, played, progress);
      return;
    }
    setLastWrong(null); setShowHelp(false); setRound(question);
    save(difficulty, count, played, progress, question);
    onRoundChange();
  }
  function startGame(level: Difficulty) {
    let question: Round;
    try { question = createRound(level, completed, catalog); }
    catch { setGenerationError(true); return; }
    if (level !== difficulty) onDifficultyChange(level);
    const progress = newGame();
    locked.current = false; setWrongHint(''); setLastWrong(null); setShowHelp(false); setGenerationError(false);
    setGame(progress); setDifficulty(level); setRound(question);
    save(level, completed, attempted, progress, question);
    onRoundChange();
  }
  function leaveResults() {
    save(difficulty, completed, attempted, newGame());
    onBack();
  }

  return <>
    <GameResults game={game} difficulty={difficulty} canIncrease={difficulty !== 'easy' || completed >= 20} onPlay={startGame} onLeave={leaveResults} />
    <ShowMe visible={showHelp} onClose={() => setShowHelp(false)} currency={currency.code} groups={round ? [
      ...(lastWrong ? [{ label: helpLabels.yourChoice, items: lastWrong.pieces.map(id => moneyById[id]) }] : []),
      { label: helpLabels.payThisPrice, items: (round.options.find(option => option.total === round.price)?.pieces ?? []).map(id => moneyById[id]) },
    ] : []} />
    <TryAgainDialog hint={wrongHint} onClose={() => { setWrongHint(''); locked.current = false; }} />
    <View style={s.navigation}>
      <Pressable accessibilityRole="button" accessibilityLabel={t("Back to activities")} onPress={onBack} style={s.back}><Text style={s.link}>←</Text></Pressable>
      <Text accessibilityRole="header" style={s.title}>{t(countTitle[currency.code])}</Text>
      <Text accessibilityLabel={t('Round {number} of {total}', { number: Math.min(game.solved + 1, GAME_LENGTH), total: GAME_LENGTH })} style={s.progress}>{Math.min(game.solved + 1, GAME_LENGTH)}/{GAME_LENGTH}</Text>
    </View>
    {!round ? generationError ? <Pressable accessibilityRole="button" onPress={() => startGame(difficulty)} style={s.retry}><Text style={s.link}>{helpLabels.roundError} ↻</Text></Pressable> : <ActivityIndicator color="#26715A" style={{ padding: 40 }} /> : <>
      <PracticeStage difficulty={difficulty} completed={completed} solved={game.solved} currency={currency} />
      <ProductCard round={round} currency={currency.code} compact={narrow} showRound={false} />
      <View style={s.helpRow}>{!showHelp && <MoneySpeaker amount={round.price} currency={currency} />}<Pressable accessibilityRole="button" onPress={() => setShowHelp(true)} style={s.help}><Text style={s.link}>☞ {helpLabels.showMe}</Text></Pressable></View>
      <PaymentChoices options={round.options} catalog={catalog} currency={currency.code} onChoose={choose} disabled={finished || !!wrongHint || showHelp} />
      {generationError && <Text accessibilityRole="alert" style={s.feedbackBody}>{helpLabels.roundError}</Text>}
      {!!saveError && <View style={s.saveWarning}><Text accessibilityRole="alert" style={s.feedbackBody}>{saveError}</Text><Pressable accessibilityRole="button" disabled={saving} onPress={() => void save(difficulty, completed, attempted)} style={s.retry}><Text style={s.link}>{t("Try saving again")}</Text></Pressable></View>}
    </>}
    {(!!audioError || !!audioStatus.error) && <Text accessibilityRole="alert" style={s.feedbackBody}>{audioError || t("Sound couldn’t play. You can still keep going.")}</Text>}
  </>;
}

const s = StyleSheet.create({
  navigation: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 }, back: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center' }, link: { fontSize: 15, fontWeight: '700', color: '#26715A' }, headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 16, marginBottom: 8 }, eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1.5, color: '#26715A' }, saved: { fontSize: 12, color: '#65736C' }, title: { flex: 1, fontSize: 22, fontWeight: '800', color: '#223D35', letterSpacing: -0.5 }, body: { fontSize: 16, lineHeight: 24, color: '#65736C' },

  feedbackBody: { color: '#65736C', fontSize: 14, lineHeight: 21 },
  helpRow: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8, marginTop: 4 },
  help: { minHeight: 44, minWidth: 100, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10 },
  progress: { color: '#26715A', backgroundColor: '#EAF1E5', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, fontSize: 17, fontWeight: '800' },
  next: { backgroundColor: '#26715A', borderRadius: 18, alignItems: 'center', justifyContent: 'center', minHeight: 56, marginTop: 20, padding: 14 }, nextText: { color: '#fff', fontSize: 17, fontWeight: '700' }, footnote: { color: '#65736C', textAlign: 'center', fontSize: 12, lineHeight: 20, marginTop: 12 }, saveWarning: { marginTop: 18 }, retry: { minHeight: 48, justifyContent: 'center' },
});
