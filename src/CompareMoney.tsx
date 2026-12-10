import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { paymentPictureLayout } from './counting/layout';
import type { MoneyItem } from './money/usd';
import { useI18n } from './i18n/I18n';
import { useGamePreferences } from './GamePreferences';
import { currencyStorageCode } from './money/currencies';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GameResults } from './GameResults';
import { TryAgainDialog } from './TryAgainDialog';
import { MoneySpeaker } from './teaching/MoneySpeaker';
import { ShowMe, teachingLabels } from './teaching/ShowMe';
import { compareAmounts, createComparison, createRelationPlan, validComparison, type Comparison, type Relation } from './comparing/rounds';
import type { Difficulty } from './counting/rounds';
import type { Currency } from './money/currencies';
import { MoneyPicture } from './money/MoneyPicture';
import { GAME_LENGTH, newGame, recordTry, restoreGame, type Game } from './shopping/game';

function validRelationPlan(value: unknown): value is Relation[] {
  return Array.isArray(value) && value.length === GAME_LENGTH
    && ['<', '=', '>'].map(relation => value.filter(item => item === relation).length).sort().join(',') === '3,3,4';
}

const sounds = { correct: require('../assets/audio/success-tune.wav'), wrong: require('../assets/audio/wrong.wav') };
export function CompareMoney({ currency, initialDifficulty, onDifficultyChange, onBack, onSuccess, onRoundChange }: { currency: Currency; initialDifficulty: Difficulty; onDifficultyChange: (level: Difficulty) => void; onBack: () => void; onSuccess: () => void; onRoundChange: () => void }) {
  const { t, money, language } = useI18n();
  const screen = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const shortLandscape = screen.width > screen.height && screen.height < 700;
  const trayHeight = Math.max(170, Math.min(340, screen.height - insets.top - insets.bottom - (shortLandscape ? 280 : 300)));
  const { soundEffects } = useGamePreferences();
  const selectedLevel = useRef(initialDifficulty).current;
  const [difficulty, setDifficulty] = useState(selectedLevel);
  const [relationPlan, setRelationPlan] = useState<Relation[]>(createRelationPlan);
  const [game, setGame] = useState<Game>(newGame);
  const [completed, setCompleted] = useState(0);
  const [question, setQuestion] = useState<Comparison | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [hint, setHint] = useState('');
  const [error, setError] = useState('');
  const locked = useRef(false);
  const queue = useRef(Promise.resolve());
  const player = useAudioPlayer(null);
  const key = `coinoodle.compare.${currencyStorageCode(currency)}.v1`;
  const byId = Object.fromEntries(currency.money.map(item => [item.id, item]));
  useEffect(() => {
    let active = true;
    void (async () => {
      let count = 0, progress = newGame(), restored: Comparison | null = null, plan = createRelationPlan();
      try {
        const raw = await AsyncStorage.getItem(key);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved.version === 1 && Number.isSafeInteger(saved.completed) && saved.completed >= 0) {
            count = saved.completed;
            if (saved.difficulty === selectedLevel && validComparison(saved.question, currency.money, selectedLevel)) {
              progress = restoreGame(saved.game); restored = saved.question;
              if (validRelationPlan(saved.relationPlan)) plan = saved.relationPlan;
              // Retain a legacy in-progress question while creating its balanced plan.
              const index = Math.min(progress.solved, GAME_LENGTH - 1);
              const current = compareAmounts(saved.question.left.total, saved.question.right.total);
              if (plan[index] !== current) {
                const matching = plan.indexOf(current);
                [plan[index], plan[matching]] = [plan[matching], plan[index]];
              }
            }
          }
        }
      } catch { if (active) setError(t("Saved progress couldn’t load. You can still play.")); }
      if (!active) return;
      try {
        const next = restored ?? createComparison(selectedLevel, count, currency.money, Math.random, plan[progress.solved]);
        setCompleted(count); setGame(progress); setRelationPlan(plan); setQuestion(next); locked.current = false;
        save(selectedLevel, count, progress, next, plan);
      } catch {
        setError(t('This question couldn’t load. Try again.'));
      }
    })();
    return () => { active = false; };
  }, [key, currency.money, selectedLevel]);
  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false }).catch(() => {});
    const sub = AppState.addEventListener('change', state => { if (state !== 'active') player.pause(); });
    return () => sub.remove();
  }, [player]);
  useEffect(() => { locked.current = false; }, [question]);
  function save(level: Difficulty, count: number, progress: Game, next: Comparison | null, plan: Relation[] = relationPlan) {
    queue.current = queue.current.then(() => AsyncStorage.setItem(key, JSON.stringify({ version: 1, difficulty: level, completed: count, game: progress, question: next, relationPlan: plan }))).catch(() => setError(t("Progress couldn’t be saved on this device.")));
  }
  function choose(relation: Relation) {
    if (!question || locked.current || game.solved === GAME_LENGTH) return;
    locked.current = true;
    const correct = relation === compareAmounts(question.left.total, question.right.total);
    const progress = recordTry(game, correct), count = completed + Number(correct);
    let next = question;
    try {
      if (correct && progress.solved < GAME_LENGTH) next = createComparison(difficulty, count, currency.money, Math.random, relationPlan[progress.solved]);
    } catch {
      setError(t('This question couldn’t load. Try again.')); locked.current = false; return;
    }
    setError(''); setGame(progress); setCompleted(count);
    try { player.pause(); player.replace(correct ? sounds.correct : sounds.wrong); if (soundEffects) player.play(); } catch { /* Continue without sound. */ }
    if (!correct) { setHint(t("Count the money on both sides once more.")); save(difficulty, count, progress, question); return; }
    setQuestion(next); save(difficulty, count, progress, next);
    onSuccess(); onRoundChange();
  }
  function play(level: Difficulty, leave = false) {
    try {
      const progress = newGame(), plan = createRelationPlan();
      const next = createComparison(level, completed, currency.money, Math.random, plan[0]);
      if (level !== difficulty) onDifficultyChange(level);
      setDifficulty(level); setGame(progress); setRelationPlan(plan); setQuestion(next); locked.current = false; setHint(''); setShowHelp(false); setError('');
      save(level, completed, progress, next, plan); onRoundChange();
      if (leave) onBack();
    } catch { setError(t('This question couldn’t load. Try again.')); locked.current = false; }
  }
  return <>
    <GameResults game={game} difficulty={difficulty} canIncrease={difficulty !== 'easy' || completed >= 20} onPlay={play} onLeave={() => play(difficulty, true)} />
    {question && <ShowMe visible={showHelp} onClose={() => setShowHelp(false)} groups={[{ label: 'A', items: question.left.pieces.map(id => byId[id]) }, { label: 'B', items: question.right.pieces.map(id => byId[id]) }]} currency={currency.code} />}
    <TryAgainDialog hint={hint} onClose={() => { setHint(''); locked.current = false; }} />
    <View style={s.navigation}><Pressable accessibilityRole="button" accessibilityLabel={t("Back to activities")} onPress={onBack} style={s.back}><Text style={s.backText}>←</Text></Pressable><Text accessibilityRole="header" style={s.title}>{t("Compare money")}</Text><Text accessibilityLabel={t('Round {number} of {total}', { number: Math.min(game.solved + 1, GAME_LENGTH), total: GAME_LENGTH })} style={s.progress}>{Math.min(game.solved + 1, GAME_LENGTH)}/{GAME_LENGTH}</Text></View>
    <Text accessibilityRole="header" style={[s.prompt, shortLandscape && { marginVertical: 8 }]}>{t("Less, equal, or more?")}</Text>
    {!question ? <View style={{ padding: 40 }}>{error ? <Pressable accessibilityRole="button" onPress={() => play(difficulty)} style={s.answer}><Text style={s.answerLabel}>{t('Try again →')}</Text></Pressable> : <ActivityIndicator color="#26715A" />}</View> : <>
      <View style={s.trays}>{([question.left, question.right] as const).map((group, side) => <View key={side} accessibilityLabel={t(side === 0 ? 'Left money: {amount}' : 'Right money: {amount}', { amount: group.pieces.map(id => money(byId[id].cents, currency.code)).join(', ') })} style={[s.tray, { height: trayHeight, minHeight: 0 }, side === 1 && s.rightTray]}>
        <View style={s.trayHeading}><View style={s.badge}><Text style={s.badgeText}>{side === 0 ? 'A' : 'B'}</Text></View>{!showHelp && <MoneySpeaker key={`${completed}-${side}`} amount={group.total} currency={currency} />}</View>
        <ComparisonPictures items={group.pieces.map(id => byId[id])} height={trayHeight - 94} />
      </View>)}</View>
      <Pressable accessibilityRole="button" onPress={() => setShowHelp(true)} style={s.help}><Text style={s.helpText}>☝ {teachingLabels[language].showMe}</Text></Pressable>
      <View style={[s.answers, shortLandscape && { marginTop: 8 }]}>{([{ symbol: '<', label: t("A has less") }, { symbol: '=', label: t("A has the same") }, { symbol: '>', label: t("A has more") }] as const).map(answer => <Pressable key={answer.symbol} accessibilityRole="button" accessibilityLabel={t(answer.symbol === '<' ? 'Left amount is less than right amount' : answer.symbol === '=' ? 'Left amount is equal to right amount' : 'Left amount is more than right amount')} onPress={() => choose(answer.symbol)} style={({ pressed }) => [s.answer, shortLandscape && { minHeight: 82 }, pressed && { opacity: 0.75 }]}><Text accessible={false} style={s.symbol}>{answer.symbol}</Text><Text style={s.answerLabel}>{answer.label}</Text></Pressable>)}</View>
    </>}
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
  </>;
}
/** Give every piece room without growing the comparison beyond the screen. */
function ComparisonPictures({ items, height }: { items: MoneyItem[]; height: number }) {
  const [width, setWidth] = useState(1);
  const layout = paymentPictureLayout(items.map(item => item.kind), width, height);
  const rows = Array.from({ length: Math.ceil(items.length / layout.columns) }, (_, row) => items.slice(row * layout.columns, (row + 1) * layout.columns));
  return <View onLayout={({ nativeEvent: { layout } }) => setWidth(previous => previous === layout.width ? previous : layout.width)} style={{ flex: 1, justifyContent: 'center', gap: 6 }}>
    {rows.map((row, rowIndex) => <View key={rowIndex} style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', height: layout.rowHeights[rowIndex], gap: 6 }}>
      {row.map((item, index) => <MoneyPicture key={index} item={item} style={{ width: layout.pictureWidth, height: layout.pictureWidth / (item.kind === 'coin' ? 1 : 2.15) }} />)}
    </View>)}
  </View>;
}

const s = StyleSheet.create({
  trayHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }, help: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 16, backgroundColor: '#EAF1E5', marginTop: 12 }, helpText: { fontSize: 18, fontWeight: '700', color: '#26715A' },
  navigation: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 50 }, back: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, backText: { fontSize: 22, fontWeight: '700', color: '#26715A' }, title: { flex: 1, fontSize: 22, fontWeight: '800', color: '#223D35' }, progress: { fontSize: 17, fontWeight: '800', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#EAF1E5', color: '#26715A' }, prompt: { fontSize: 23, fontWeight: '800', color: '#223D35', textAlign: 'center', marginVertical: 22 }, trays: { flexDirection: 'row', gap: 12 }, tray: { flex: 1, minWidth: 0, borderRadius: 24, borderWidth: 2, borderColor: '#D5B65D', backgroundColor: '#FFF1C9', padding: 12, minHeight: 270 }, rightTray: { borderColor: '#83A38F', backgroundColor: '#EAF1E5' }, badge: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFDF6', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }, badgeText: { fontSize: 18, fontWeight: '800', color: '#26715A' }, money: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 8 }, coin: { width: 104, height: 104 }, phoneCoin: { width: 72, height: 72 }, bill: { width: '100%', height: 96 }, phoneBill: { width: '100%', height: 74 }, answers: { flexDirection: 'row', gap: 10, marginTop: 20 }, answer: { flex: 1, minHeight: 112, borderRadius: 20, backgroundColor: '#26715A', alignItems: 'center', justifyContent: 'center', padding: 8 }, symbol: { fontSize: 48, lineHeight: 56, fontWeight: '800', color: '#fff' }, answerLabel: { textAlign: 'center', fontSize: 18, fontWeight: '700', color: '#fff' }, error: { marginTop: 12, color: '#A33424', fontSize: 14 },
});
