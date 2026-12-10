import { drawerLayout, pilePictureSize } from './shopping/drawerLayout';
import { useI18n } from './i18n/I18n';
import { useGamePreferences } from './GamePreferences';
import { currencyStorageCode } from './money/currencies';
import { changeCue } from './shopping/changeCue';
import { GameResults } from './GameResults';
import { moneySpeechPieces } from './teaching/MoneySpeaker';
import { ShowMe, teachingLabels } from './teaching/ShowMe';
import { TryAgainDialog } from './TryAgainDialog';
import { GAME_LENGTH, newGame, recordTry, restoreGame, validQuestion, type Game } from './shopping/game';
import { ActionIcon } from './shopping/ActionIcon';
import { ProductCard } from './goods/ProductCard';
import { MoneyPicture } from './money/MoneyPicture';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Animated, AppState, Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { createChangeRound, difficulties, practiceMoney, type ChangeRound, type Difficulty, type Round } from './counting/rounds';
import type { Currency } from './money/currencies';
import type { MoneyItem } from './money/usd';
import { createShopRound } from './shopping/rounds';
import { MoneyPile, type DragPoint } from './shopping/MoneyPile';
import { isInsideTray, paymentTotal, type DropZone, type PlacedMoney } from './shopping/payment';

const emptyZone: DropZone = { x: 0, y: 0, width: 0, height: 0 };
const sounds = { correct: require('../assets/audio/success-tune.wav'), wrong: require('../assets/audio/wrong.wav') };

export function Shop({ currency, mode = 'pay', initialDifficulty, onDifficultyChange, onBack, onSuccess }: { currency: Currency; initialDifficulty: Difficulty; onDifficultyChange: (level: Difficulty) => void; mode?: 'pay' | 'change'; onBack: () => void; onSuccess: () => void }) {
  const { t, money, language } = useI18n();
  const teaching = teachingLabels[language];
  const { soundEffects, visualHints } = useGamePreferences();
  const selectedLevel = useRef(initialDifficulty).current;
  const isChange = mode === 'change';
  const actionLabel = isChange ? t("Give change") : t("Pay");
  const createActivityRound = isChange ? createChangeRound : createShopRound;
  const windowSize = useWindowDimensions();
  const wide = windowSize.width >= 700;
  const shortLandscape = windowSize.width > windowSize.height && windowSize.height < 700;
  const changeColumns = isChange && windowSize.width >= 820;
  const [drawerSize, setDrawerSize] = useState({ width: 0, height: 0 });
  const board = useRef<ComponentRef<typeof View>>(null);
  const tray = useRef<ComponentRef<typeof View>>(null);
  const shelf = useRef<ComponentRef<typeof ScrollView>>(null);
  const paymentScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const boardOrigin = useRef({ x: 0, y: 0 });
  const dropZone = useRef<DropZone>(emptyZone);
  const ghostPosition = useRef(new Animated.ValueXY()).current;
  const nextId = useRef(0);
  const paying = useRef(false);
  const [dragged, setDragged] = useState<MoneyItem | null>(null);
  const [overTray, setOverTray] = useState(false);
  const [basket, setBasket] = useState<PlacedMoney[]>([]);
  const [difficulty, setDifficulty] = useState<Difficulty>(selectedLevel);
  const [game, setGame] = useState<Game>(newGame);
  const finished = game.solved === GAME_LENGTH;
  const [completed, setCompleted] = useState(0);
  const [attempted, setAttempted] = useState(0);
  const [round, setRound] = useState<(Round & Partial<Pick<ChangeRound, 'paid' | 'tender'>>) | null>(null);
  const compactCustomer = isChange && windowSize.width >= 600 && round?.tender?.length === 1;
  const [feedback, setFeedback] = useState('');
  const [wrongHint, setWrongHint] = useState('');
  const [error, setError] = useState('');
  const [showHelp, setShowHelp] = useState(false);
  const player = useAudioPlayer(null);
  const audioStatus = useAudioPlayerStatus(player);
  const queue = useRef(Promise.resolve());
  const key = `little-shop.${isChange ? 'change' : 'shopping'}.${currencyStorageCode(currency)}.v1`;
  const moneyById = Object.fromEntries(currency.money.map(item => [item.id, item]));
  const target = round ? isChange ? (round.paid ?? 0) - round.price : round.price : 0;
  const total = paymentTotal(basket, moneyById);
  const cue = changeCue(total, target);
  const format = (cents: number) => money(cents, currency.code, 'symbols');
  const available = practiceMoney(difficulty, attempted, currency.money);
  const notes = available.filter(item => item.kind === 'bill');
  const coins = available.filter(item => item.kind === 'coin');
  const drawerGroups = drawerLayout(notes.length, coins.length, drawerSize.width || Math.min(1100, windowSize.width) - 54, drawerSize.height || windowSize.height - (isChange ? 410 : 310));

  function measure() {
    board.current?.measureInWindow((x, y) => { boardOrigin.current = { x, y }; });
    tray.current?.measureInWindow((x, y, width, height) => { dropZone.current = { x, y, width, height }; });
  }
  useEffect(() => {
    let active = true;
    async function load() {
      let level: Difficulty = selectedLevel; let solved = 0; let played = 0; let savedGame = newGame(); let savedQuestion: unknown;
      try {
        const raw = await AsyncStorage.getItem(key);
        if (raw) {
          const value = JSON.parse(raw);
          if (value?.version !== 1 || !difficulties.some(d => d.id === value.difficulty) || !Number.isSafeInteger(value.completed) || value.completed < 0 || !Number.isSafeInteger(value.attempted) || value.attempted < value.completed) throw new Error('Invalid progress');
          solved = value.completed; played = value.attempted;
          if (value.difficulty === selectedLevel) { savedGame = restoreGame(value.game); savedQuestion = value.question; }
        }
      } catch { if (active) setError(t("Saved progress couldn’t be loaded. You can still play.")); }
      try {
        const fallback = createActivityRound(level, played, currency.money);
        const restored = validQuestion(savedQuestion, fallback, currency.money, isChange);
        const question = validQuestion(savedQuestion, fallback, currency.money, isChange) ? { ...fallback, ...savedQuestion, item: fallback.item } : fallback;
        if (!restored && savedGame.solved < GAME_LENGTH) savedGame = newGame();
        if (active) { setGame(savedGame); setDifficulty(level); setCompleted(solved); setAttempted(played); setRound(question); save(level, solved, played, savedGame, question); }
      } catch { if (active) setError(teaching.roundError); }
    }
    void load();
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false }).catch(() => {});
    const sub = AppState.addEventListener('change', state => { if (state !== 'active') { player.pause(); setDragged(null); setOverTray(false); } });
    return () => { active = false; sub.remove(); };
  }, [currency, key, player, isChange, createActivityRound, selectedLevel]);

  function save(level: Difficulty, solved: number, played: number, progress: Game, question = round) {
    queue.current = queue.current.then(() => AsyncStorage.setItem(key, JSON.stringify({ version: 1, difficulty: level, completed: solved, attempted: played, game: progress, question })))
      .catch(() => setError(t("Progress couldn’t be saved on this device. You can keep playing.")));
  }
  function add(item: MoneyItem) {
    if (!round || finished) return;
    setBasket(previous => [...previous, { id: nextId.current++, moneyId: item.id }]);
    setFeedback(isChange ? '' : t("Tap Pay when your money matches the price."));
  }
  function dragStart(item: MoneyItem, point: DragPoint) {
    measure();
    ghostPosition.setValue({ x: point.x - boardOrigin.current.x, y: point.y - boardOrigin.current.y });
    setDragged(item); setOverTray(false);
  }
  function dragMove(point: DragPoint) {
    ghostPosition.setValue({ x: point.x - boardOrigin.current.x, y: point.y - boardOrigin.current.y });
    setOverTray(isInsideTray(point.x, point.y, dropZone.current));
  }
  function dragEnd(item: MoneyItem, point: DragPoint, wasTap: boolean) {
    if (wasTap || isInsideTray(point.x, point.y, dropZone.current)) add(item);
    setDragged(null); setOverTray(false);
  }
  function play(correct: boolean) {
    try { player.pause(); player.replace(correct ? sounds.correct : sounds.wrong); if (soundEffects) player.play(); }
    catch { setError(t("Sound is unavailable. You can still play.")); }
  }
  function pay() {
    if (!round || !basket.length || paying.current || finished || wrongHint) return;
    const progress = recordTry(game, total === target);
    if (total !== target) {
      setGame(progress);
      paying.current = true;
      play(false);
      save(difficulty, completed, attempted, progress);
      setWrongHint(total < target ? t('Add {amount} more.', { amount: format(target - total) }) : t('Take back {amount}. You have too much.', { amount: format(total - target) }));
      setFeedback('');
      return;
    }
    const solved = completed + 1; const played = attempted + 1;
    let question: typeof round;
    try { question = progress.solved < GAME_LENGTH ? createActivityRound(difficulty, played, currency.money) : round; }
    catch { setError(teaching.roundError); return; }
    paying.current = true;
    setGame(progress); setShowHelp(false); setError('');
    play(true); onSuccess();
    setCompleted(solved); setAttempted(played); setBasket([]);
    setRound(question);
    setFeedback(isChange ? t('✓ Correct! {amount} change. Next customer!', { amount: format(total) }) : t('✓ Paid exactly {amount}! Here’s your next item.', { amount: format(total) }));
    save(difficulty, solved, played, progress, question);
    shelf.current?.scrollTo({ y: 0, animated: false });
  }
  useEffect(() => { paying.current = false; }, [round]);

  function startGame(level: Difficulty) {
    let question: NonNullable<typeof round>;
    try { question = createActivityRound(level, attempted, currency.money); }
    catch { setError(teaching.roundError); return; }
    if (level !== difficulty) onDifficultyChange(level);
    const progress = newGame();
    paying.current = false;
    setGame(progress); setDifficulty(level); setBasket([]); setDragged(null); setOverTray(false); setFeedback(''); setWrongHint(''); setShowHelp(false); setError('');
    setRound(question);
    save(level, completed, attempted, progress, question);
    shelf.current?.scrollTo({ y: 0, animated: false });
  }

  function leaveResults() {
    save(difficulty, completed, attempted, newGame());
    onBack();
  }

  return <View ref={board} onLayout={measure} style={s.board}>
    <View style={s.navigation}><Pressable accessibilityRole="button" accessibilityLabel={t("Back to activities")} onPress={onBack} style={s.back}><Text style={s.link}>←</Text></Pressable><Text accessibilityRole="header" style={s.title}>{isChange ? t("Give change") : t("Let’s go shopping")}</Text><Text accessibilityLabel={t('Round {number} of {total}', { number: Math.min(game.solved + 1, GAME_LENGTH), total: GAME_LENGTH })} style={s.gameProgress}>{Math.min(game.solved + 1, GAME_LENGTH)}/{GAME_LENGTH}</Text></View>
    {!round ? error ? <View style={s.loadError}><Text accessibilityRole="alert" style={s.error}>{error}</Text><Pressable accessibilityRole="button" onPress={onBack} style={s.clear}><Text style={s.link}>←</Text></Pressable></View> : <ActivityIndicator style={{padding: 40}} color="#26715A" /> : <>
      <View style={[s.counter, ((!isChange && wide) || changeColumns) && s.counterWide, changeColumns && s.changeCounterRow, !isChange && wide && s.shoppingCounter]}>
      <View style={[!isChange && wide && s.productWide, changeColumns && s.changeProduct]}><View style={s.productRow}><View style={{ flex: 1 }}><ProductCard round={round} currency={currency.code} compact={isChange || wide} pictureSize={shortLandscape ? 64 : undefined} showRound={false} /></View></View></View>
      <View style={[!isChange && wide && s.paymentWide, isChange && s.trayPairRow, changeColumns && s.changeTrayPair]}>
      {isChange && <View testID="customer-tray" accessibilityLabel={t('Customer gives {amount}', { amount: money(round.paid ?? 0, currency.code) })} style={[s.tray, s.changeTray, !wide && s.changeTrayNarrow, s.customerTray, shortLandscape && s.shortChangeTray, compactCustomer && s.singleCustomerTray]}>
        <View style={[s.trayHeader, (!wide || compactCustomer) && s.changeHeaderNarrow]}><View style={s.trayLabel}><Image accessible={false} source={require('../assets/tray-cues/customer-hand.png')} style={[s.trayHand, (!wide || changeColumns || compactCustomer) && s.trayHandNarrow]} /><Text style={[s.trayTitle, (!wide || changeColumns || compactCustomer) && s.trayTitleNarrow]}>{t("Customer gives")}</Text></View><Text style={[s.total, s.customerTotal]}>{format(round.paid ?? 0)}</Text></View>
        <ScrollView horizontal contentContainerStyle={s.payment}>
          {round.tender?.map((id, index) => <View key={index} pointerEvents="none" style={s.placed}><MoneyPicture item={moneyById[id]} style={moneyById[id].kind === 'coin' ? s.changeCoin : s.changeBill} /></View>)}
        </ScrollView>
      </View>}
      <View ref={tray} collapsable={false} onLayout={measure} testID="payment-tray" style={[s.tray, isChange && s.changeTray, isChange && !wide && s.changeTrayNarrow, shortLandscape && (isChange ? s.shortChangeTray : s.shortTray), isChange && !!dragged && s.changeTrayInviting, !!dragged && overTray && s.trayActive]}>
        <View style={[s.trayHeader, isChange && !wide && s.changeHeaderNarrow]}><View style={s.trayLabel}>{isChange && <Image accessible={false} source={require('../assets/tray-cues/change-hand.png')} style={[s.trayHand, (!wide || changeColumns) && s.trayHandNarrow]} />}<Text style={[s.trayTitle, isChange && (!wide || changeColumns) && s.trayTitleNarrow]}>{overTray ? t("Let go to add it!") : isChange ? dragged ? t("Drop here!") : t("You give back") : t("Your payment")}</Text></View><Text style={s.total}>{format(total)}</Text></View>
      {isChange && visualHints && game.roundTries > 0 && <View accessibilityLiveRegion="polite" style={[s.changeCue, cue === 'less' && s.changeCueLess, cue === 'ready' && s.changeCueReady]}><Text accessible={false} style={s.cueArrow}>{cue === 'more' ? '↑' : cue === 'less' ? '↓' : '✓'}</Text><Text style={s.cueText}>{cue === 'more' ? t("Add more") : cue === 'less' ? t("Take some back") : t("Ready to give back!")}</Text></View>}
        {basket.length ? <ScrollView ref={paymentScroll} horizontal contentContainerStyle={s.payment} onContentSizeChange={() => paymentScroll.current?.scrollToEnd({animated: false})}>
          {basket.map(piece => <Pressable key={piece.id} accessibilityRole="button" accessibilityLabel={t('Remove {amount} from payment', { amount: money(moneyById[piece.moneyId].cents, currency.code) })} onPress={() => { setBasket(previous => previous.filter(x => x.id !== piece.id)); setFeedback(isChange ? '' : t('Tap {action} when you’re ready.', { action: actionLabel })); }} style={s.placed}>
            <MoneyPicture item={moneyById[piece.moneyId]} style={moneyById[piece.moneyId].kind === 'coin' ? isChange ? s.changeCoin : s.placedCoin : isChange ? s.changeBill : s.placedBill} />
            <Text style={s.remove}>×</Text>
          </Pressable>)}
        </ScrollView> : <View style={s.emptyTray}><Text style={s.emptyText}>{isChange ? t("Drop change here") : t("Drop coins and bills here")}</Text>{!isChange && <Text style={s.meta}>{t("Use as many as you need")}</Text>}</View>}
      </View>
      </View>
      </View>

      {!!feedback && <Text accessibilityLiveRegion="polite" style={s.feedback}>{feedback}</Text>}

      {!!(error || audioStatus.error) && <Text accessibilityRole="alert" style={s.error}>{error || t("Sound couldn’t play. You can still keep going.")}</Text>}
      <View style={s.cashDrawer} onLayout={({ nativeEvent: { layout } }) => setDrawerSize(previous => { const width = Math.floor(layout.width - 22), height = Math.floor(layout.height - 40); return previous.width === width && previous.height === height ? previous : { width, height }; })}>
      <ScrollView ref={shelf} scrollEnabled={!dragged} contentContainerStyle={s.shelf}>
        <View style={s.adaptiveGroups}>
          {drawerGroups.map(layout => <View key={layout.kind} style={[s.piles, { width: layout.width, justifyContent: 'center' }]}>
            {(layout.kind === 'bill' ? notes : layout.kind === 'coin' ? coins : [...notes, ...coins]).map((item, itemIndex) => <MoneyPile key={item.id} item={item} size={{ width: layout.kind === 'bill' && notes.length === 3 && layout.columns === 2 && itemIndex === 2 ? layout.width : layout.cellWidth * (layout.kind === 'mixed' && item.kind === 'coin' ? .9 : 1), height: layout.cellHeight * (layout.kind === 'mixed' && item.kind === 'coin' ? .9 : 1), pictureWidth: layout.pictureWidth ?? pilePictureSize(item.kind, layout.cellWidth, layout.cellHeight) * (item.kind === 'coin' ? .675 : 1) }} label={money(item.cents, currency.code)} onStart={dragStart} onMove={dragMove} onEnd={dragEnd} onCancel={() => {setDragged(null);setOverTray(false);}} onAdd={add} />)}
          </View>)}
        </View>
      </ScrollView>
      <View pointerEvents="none" style={s.drawerLip}><View style={s.drawerHandle} /></View>
      </View>
      <View style={s.actions}><Pressable accessibilityRole="button" accessibilityLabel={t("Reset")} accessibilityHint={t("Remove all money from the tray")} disabled={!basket.length || !!dragged} onPress={() => { setBasket([]); setFeedback(isChange ? '' : t("The tray is empty. Try a different combination.")); }} style={[s.clear, !basket.length && s.disabled]}><ActionIcon name="clear" color="#26715A" /><Text style={s.resetText}>{t("Reset")}</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel={teaching.showMe} disabled={!!dragged || finished} onPress={() => { setWrongHint(''); paying.current = false; setShowHelp(true); }} style={s.help}><Text accessible={false} style={s.helpIcon}>?</Text><Text style={s.helpText}>{teaching.showMe}</Text></Pressable><Pressable accessibilityRole="button" disabled={!basket.length || !!dragged} accessibilityLabel={actionLabel} onPress={pay} style={[s.pay, (!basket.length || !!dragged) && s.disabled]}><ActionIcon name="pay" color="#FFFFFF" /><Text style={s.payText}>{actionLabel}</Text></Pressable></View>
    </>}
    <TryAgainDialog hint={wrongHint} onClose={() => { setWrongHint(''); paying.current = false; }} />
    <ShowMe visible={showHelp} onClose={() => setShowHelp(false)} groups={[{ label: basket.length ? teaching.yourChoice : isChange ? t('You give back') : teaching.payThisPrice, items: basket.length ? basket.map(piece => moneyById[piece.moneyId]) : moneySpeechPieces(target, available) }]} currency={currency.code} />
    <GameResults game={game} difficulty={difficulty} canIncrease={difficulty !== 'easy' || attempted >= 20} customers onPlay={startGame} onLeave={leaveResults} />
    {!!dragged && <View pointerEvents="none" accessible={false} style={s.ghostLayer}><Animated.View style={[s.ghost, {transform: ghostPosition.getTranslateTransform()}]}><MoneyPicture item={dragged} style={dragged.kind === 'coin' ? s.ghostCoin : s.ghostBill} /></Animated.View></View>}
  </View>;
}

const s = StyleSheet.create({
  productRow: { flexDirection: 'row', alignItems: 'center', gap: 6 }, help: { minHeight: 44, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#FFF0C8', borderRadius: 14 }, helpIcon: { color: '#765517', fontSize: 22, fontWeight: '800' }, helpText: { color: '#765517', fontSize: 14, fontWeight: '800' }, loadError: { padding: 24, gap: 16, alignItems: 'center' },
  changeCue: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 3, paddingHorizontal: 8, borderRadius: 10, backgroundColor: '#E8EEE4', marginTop: 2 }, changeCueLess: { backgroundColor: '#F9E4D9' }, changeCueReady: { backgroundColor: '#D5EDC7' }, cueArrow: { fontSize: 18, fontWeight: '800', color: '#26715A' }, cueText: { fontSize: 13, fontWeight: '800', color: '#223D35' },
  board: { flex: 1, minHeight: 0, paddingHorizontal: 16, width: '100%', maxWidth: 1100, alignSelf: 'center' }, navigation: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 50 }, back: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, link: { fontSize: 15, fontWeight: '700', color: '#26715A' }, title: { flex: 1, fontSize: 20, fontWeight: '800', color: '#223D35' }, meta: { fontSize: 11, color: '#65736C' },

  trayLabel: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }, trayHand: { width: 44, height: 44 }, trayHandNarrow: { width: 32, height: 32 }, trayTitleNarrow: { fontSize: 13, flexShrink: 1 }, changeTrayInviting: { backgroundColor: '#E1F4D6', borderColor: '#4EAA60', shadowColor: '#52B964', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 3 },
  shoppingCounter: { width: '100%', maxWidth: 820, alignSelf: 'center' }, shortTray: { height: 140 }, shortChangeTray: { height: 174 }, paymentWide: { flex: 1, minWidth: 0, maxWidth: 626 }, trayPairRow: { flexDirection: 'row', gap: 8 }, changeTray: { flex: 1, minWidth: 0, height: 194 }, changeTrayNarrow: { height: 210, padding: 8 }, changeHeaderNarrow: { flexDirection: 'column', alignItems: 'flex-start', gap: 2 }, singleCustomerTray: { flex: 0, width: 196, minWidth: 196, maxWidth: 196 }, customerTray: { backgroundColor: '#FFF1C9', borderColor: '#D5B65D', borderStyle: 'solid' }, customerTotal: { color: '#8C5D16' }, changeCoin: { width: 116, height: 116 }, changeBill: { width: 130, height: 90 },
  changeCounterRow: { alignItems: 'stretch' }, changeProduct: { width: 179, justifyContent: 'center', backgroundColor: '#F0F0DE', borderRadius: 20 }, changeTrayPair: { flex: 1, minWidth: 0 },
  counter: { gap: 8 }, counterWide: { flexDirection: 'row', alignItems: 'center' }, productWide: { width: 186 },
  tray: { borderWidth: 2, borderStyle: 'dashed', borderColor: '#83A38F', borderRadius: 20, backgroundColor: '#F0F5E9', height: 146, padding: 10 }, trayActive: { backgroundColor: '#D5EDC7', borderColor: '#26715A' }, trayHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, trayTitle: { fontSize: 16, fontWeight: '800', color: '#223D35' }, total: { fontSize: 21, fontWeight: '800', color: '#26715A' }, emptyTray: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 }, emptyText: { fontSize: 18, fontWeight: '600', color: '#6A8171' }, payment: { alignItems: 'center', gap: 10 }, placed: { alignItems: 'center', justifyContent: 'center', paddingTop: 8 }, placedCoin: { width: 100, height: 100 }, placedBill: { width: 140, height: 90 }, remove: { position: 'absolute', top: 4, right: 0, fontSize: 18, fontWeight: '800', color: '#65736C', backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 5 },
  feedback: { minHeight: 28, fontSize: 12, lineHeight: 18, color: '#52685A', paddingTop: 6 }, actions: { flexDirection: 'row', alignItems: 'stretch', flexShrink: 0, gap: 8, paddingTop: 8, paddingBottom: 8, borderTopWidth: 1, borderTopColor: '#DFE4D9', backgroundColor: '#FCF9F1' }, resetText: { color: '#26715A', fontSize: 11, fontWeight: '700' }, clear: { width: 58, minHeight: 52, gap: 2, borderRadius: 14, backgroundColor: '#EAF1E5', justifyContent: 'center', alignItems: 'center' }, pay: { flex: 1, minWidth: 0, paddingHorizontal: 8, flexDirection: 'row', gap: 8, minHeight: 44, borderRadius: 14, backgroundColor: '#2457A6', justifyContent: 'center', alignItems: 'center' }, payText: { fontSize: 17, fontWeight: '800', color: '#fff' }, disabled: { opacity: 0.45 }, cashDrawer: { flex: 1, marginTop: 8, minHeight: 0, backgroundColor: '#658273', borderRadius: 20, borderWidth: 3, borderTopColor: '#9BB09D', borderLeftColor: '#829C89', borderRightColor: '#405C4C', borderBottomColor: '#37523F', overflow: 'hidden', marginBottom: 8 }, shelf: { padding: 8, paddingBottom: 8 }, adaptiveGroups: { flexDirection: 'row', justifyContent: 'center', gap: 8, alignItems: 'flex-start' }, piles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'stretch' }, drawerLip: { height: 18, backgroundColor: '#77937F', borderTopWidth: 2, borderTopColor: '#9BB09D', alignItems: 'center', justifyContent: 'center' }, drawerHandle: { width: 66, height: 6, backgroundColor: '#3A5847', borderRadius: 4, borderBottomWidth: 1, borderBottomColor: '#7A9184' }, error: { color: '#A33424', fontSize: 12 },
  gameProgress: { color: '#26715A', backgroundColor: '#EAF1E5', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, fontSize: 17, fontWeight: '800' },

  ghostLayer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 110 }, ghost: { position: 'absolute', top: 0, left: 0 }, ghostCoin: { width: 116, height: 116, marginLeft: -58, marginTop: -58 }, ghostBill: { width: 154, height: 90, marginLeft: -77, marginTop: -45 },
});
