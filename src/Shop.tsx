import { ActionIcon } from './shopping/ActionIcon';
import { ProductCard } from './goods/ProductCard';
import { MoneyPicture } from './money/MoneyPicture';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Animated, AppState, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { difficulties, type Difficulty, type Round } from './counting/rounds';
import type { Currency } from './money/currencies';
import { formatMoney } from './money/format';
import type { MoneyItem } from './money/usd';
import { createShopRound } from './shopping/rounds';
import { MoneyPile, type DragPoint } from './shopping/MoneyPile';
import { isInsideTray, paymentTotal, type DropZone, type PlacedMoney } from './shopping/payment';

const emptyZone: DropZone = { x: 0, y: 0, width: 0, height: 0 };
const sounds = { correct: require('../assets/audio/success-tune.wav'), wrong: require('../assets/audio/wrong.wav') };

export function Shop({ currency, onBack, onSuccess }: { currency: Currency; onBack: () => void; onSuccess: () => void }) {
  const wide = useWindowDimensions().width >= 700;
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
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [completed, setCompleted] = useState(0);
  const [attempted, setAttempted] = useState(0);
  const [round, setRound] = useState<Round | null>(null);
  const [feedback, setFeedback] = useState('Drag money into the tray. Tap money in the tray to take it back.');
  const [error, setError] = useState('');
  const player = useAudioPlayer(null);
  const audioStatus = useAudioPlayerStatus(player);
  const queue = useRef(Promise.resolve());
  const key = `little-shop.shopping.${currency.code}.v1`;
  const money = Object.fromEntries(currency.money.map(item => [item.id, item]));
  const total = paymentTotal(basket, money);
  const format = (cents: number) => formatMoney(cents, currency.code, 'symbols');
  const notes = currency.money.filter(item => item.kind === 'bill');
  const coins = currency.money.filter(item => item.kind === 'coin');

  function measure() {
    board.current?.measureInWindow((x, y) => { boardOrigin.current = { x, y }; });
    tray.current?.measureInWindow((x, y, width, height) => { dropZone.current = { x, y, width, height }; });
  }
  useEffect(() => {
    let active = true;
    async function load() {
      let level: Difficulty = 'medium'; let solved = 0; let played = 0;
      try {
        const raw = await AsyncStorage.getItem(key);
        if (raw) {
          const value = JSON.parse(raw);
          if (value?.version !== 1 || !difficulties.some(d => d.id === value.difficulty) || !Number.isSafeInteger(value.completed) || value.completed < 0 || !Number.isSafeInteger(value.attempted) || value.attempted < value.completed) throw new Error('Invalid progress');
          level = value.difficulty; solved = value.completed; played = value.attempted;
        }
      } catch { if (active) setError('Saved progress couldn’t be loaded. You can still play.'); }
      if (active) { setDifficulty(level); setCompleted(solved); setAttempted(played); setRound(createShopRound(level, played, currency.money)); }
    }
    void load();
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false }).catch(() => {});
    const sub = AppState.addEventListener('change', state => { if (state !== 'active') { player.pause(); setDragged(null); } });
    return () => { active = false; sub.remove(); };
  }, [currency, key, player]);

  function save(level: Difficulty, solved: number, played: number) {
    queue.current = queue.current.then(() => AsyncStorage.setItem(key, JSON.stringify({ version: 1, difficulty: level, completed: solved, attempted: played })))
      .catch(() => setError('Progress couldn’t be saved on this device. You can keep playing.'));
  }
  function add(item: MoneyItem) {
    if (!round) return;
    setBasket(previous => [...previous, { id: nextId.current++, moneyId: item.id }]);
    setFeedback('Tap Pay when your money matches the price.');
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
    try { player.pause(); player.replace(correct ? sounds.correct : sounds.wrong); player.play(); }
    catch { setError('Sound is unavailable. You can still play.'); }
  }
  function pay() {
    if (!round || !basket.length || paying.current) return;
    if (total !== round.price) {
      play(false);
      setFeedback(total < round.price ? `Add ${format(round.price - total)} more.` : `Take back ${format(total - round.price)}. You have too much.`);
      return;
    }
    paying.current = true;
    play(true); onSuccess();
    const solved = completed + 1; const played = attempted + 1;
    setCompleted(solved); setAttempted(played); setBasket([]);
    setRound(createShopRound(difficulty, played, currency.money));
    setFeedback(`✓ Paid exactly ${format(total)}! Here’s your next item.`);
    save(difficulty, solved, played);
    shelf.current?.scrollTo({ y: 0, animated: false });
  }
  useEffect(() => { paying.current = false; }, [round]);

  return <View ref={board} onLayout={measure} style={s.board}>
    <View style={s.navigation}><Pressable accessibilityRole="button" accessibilityLabel="Back to my journey" onPress={onBack} style={s.back}><Text style={s.link}>←</Text></Pressable><Text accessibilityRole="header" style={s.title}>Let’s go shopping</Text><Text style={s.meta}>{currency.symbol} · {completed} solved</Text></View>
    {!round ? <ActivityIndicator style={{padding: 40}} color="#26715A" /> : <>
      <View style={[s.counter, wide && s.counterWide]}>
      <View style={wide && s.productWide}><ProductCard round={round} currency={currency.code} /></View>
      <View ref={tray} collapsable={false} onLayout={measure} testID="payment-tray" style={[s.tray, wide && s.paymentWide, overTray && s.trayActive]}>
        <View style={s.trayHeader}><Text style={s.trayTitle}>{overTray ? 'Let go to add it!' : 'Your payment'}</Text><Text style={s.total}>{format(total)}</Text></View>
        {basket.length ? <ScrollView ref={paymentScroll} horizontal contentContainerStyle={s.payment} onContentSizeChange={() => paymentScroll.current?.scrollToEnd({animated: false})}>
          {basket.map(piece => <Pressable key={piece.id} accessibilityRole="button" accessibilityLabel={`Remove ${formatMoney(money[piece.moneyId].cents, currency.code)} from payment`} onPress={() => { setBasket(previous => previous.filter(x => x.id !== piece.id)); setFeedback('Tap Pay when you’re ready.'); }} style={s.placed}>
            <MoneyPicture item={money[piece.moneyId]} style={money[piece.moneyId].kind === 'coin' ? s.placedCoin : s.placedBill} />
            <Text style={s.remove}>×</Text>
          </Pressable>)}
        </ScrollView> : <View style={s.emptyTray}><Text style={s.emptyText}>Drop coins and bills here</Text><Text style={s.meta}>Use as many as you need</Text></View>}
      </View>
      </View>
      <Text accessibilityLiveRegion="polite" style={s.feedback}>{feedback}</Text>
      <View style={s.actions}><Pressable accessibilityRole="button" accessibilityLabel="Clear tray" accessibilityHint="Remove all money from your payment" disabled={!basket.length || !!dragged} onPress={() => { setBasket([]); setFeedback('The tray is empty. Try a different combination.'); }} style={[s.clear, !basket.length && s.disabled]}><ActionIcon name="clear" color="#26715A" /></Pressable><Pressable accessibilityRole="button" disabled={!basket.length || !!dragged} accessibilityLabel="Pay" onPress={pay} style={[s.pay, (!basket.length || !!dragged) && s.disabled]}><ActionIcon name="pay" color="#FFFFFF" /><Text style={s.payText}>Pay</Text></Pressable></View>
      {!!(error || audioStatus.error) && <Text accessibilityRole="alert" style={s.error}>{error || 'Sound couldn’t play. You can still keep going.'}</Text>}
      <View style={s.cashDrawer}>
      <ScrollView ref={shelf} scrollEnabled={!dragged} contentContainerStyle={s.shelf}>
        <View style={[s.drawerGroups, wide && s.drawerGroupsWide]}>
          {[notes, coins].map((items, index) => <View key={index} style={[s.piles, index === 0 ? s.noteColumns : wide && s.coinColumns]}>
            {items.map(item => <MoneyPile key={item.id} item={item} label={formatMoney(item.cents, currency.code)} onStart={dragStart} onMove={dragMove} onEnd={dragEnd} onCancel={() => {setDragged(null);setOverTray(false);}} onAdd={add} />)}
          </View>)}
        </View>
      </ScrollView>
      <View pointerEvents="none" style={s.drawerLip}><View style={s.drawerHandle} /></View>
      </View>
    </>}
    {!!dragged && <View pointerEvents="none" accessible={false} style={s.ghostLayer}><Animated.View style={[s.ghost, {transform: ghostPosition.getTranslateTransform()}]}><MoneyPicture item={dragged} style={dragged.kind === 'coin' ? s.ghostCoin : s.ghostBill} /></Animated.View></View>}
  </View>;
}

const s = StyleSheet.create({
  board: { flex: 1, paddingHorizontal: 16, width: '100%', maxWidth: 1100, alignSelf: 'center' }, navigation: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 50 }, back: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, link: { fontSize: 15, fontWeight: '700', color: '#26715A' }, title: { flex: 1, fontSize: 20, fontWeight: '800', color: '#223D35' }, meta: { fontSize: 11, color: '#65736C' },

  counter: { gap: 8 }, counterWide: { flexDirection: 'row', alignItems: 'center' }, productWide: { width: 300 }, paymentWide: { flex: 1 },
  tray: { borderWidth: 2, borderStyle: 'dashed', borderColor: '#83A38F', borderRadius: 20, backgroundColor: '#F0F5E9', height: 146, padding: 10 }, trayActive: { backgroundColor: '#D5EDC7', borderColor: '#26715A' }, trayHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, trayTitle: { fontSize: 16, fontWeight: '800', color: '#223D35' }, total: { fontSize: 21, fontWeight: '800', color: '#26715A' }, emptyTray: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 }, emptyText: { fontSize: 18, fontWeight: '600', color: '#6A8171' }, payment: { alignItems: 'center', gap: 10 }, placed: { alignItems: 'center', justifyContent: 'center', paddingTop: 8 }, placedCoin: { width: 100, height: 100 }, placedBill: { width: 140, height: 90 }, remove: { position: 'absolute', top: 4, right: 0, fontSize: 18, fontWeight: '800', color: '#65736C', backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 5 },
  feedback: { minHeight: 28, fontSize: 12, lineHeight: 18, color: '#52685A', paddingTop: 6 }, actions: { flexDirection: 'row', gap: 10, paddingBottom: 6 }, clear: { width: 48, minHeight: 44, borderRadius: 14, backgroundColor: '#EAF1E5', justifyContent: 'center', alignItems: 'center' }, pay: { flex: 1, flexDirection: 'row', gap: 8, minHeight: 44, borderRadius: 14, backgroundColor: '#26715A', justifyContent: 'center', alignItems: 'center' }, payText: { fontSize: 17, fontWeight: '800', color: '#fff' }, disabled: { opacity: 0.45 }, cashDrawer: { flex: 1, minHeight: 0, backgroundColor: '#304A43', borderRadius: 20, borderWidth: 3, borderTopColor: '#698279', borderLeftColor: '#536E64', borderRightColor: '#233B34', borderBottomColor: '#1C322C', overflow: 'hidden', marginBottom: 8 }, shelf: { padding: 8, paddingBottom: 16, gap: 14 }, drawerGroups: { gap: 12 }, drawerGroupsWide: { flexDirection: 'row', alignItems: 'flex-start' }, noteColumns: { width: 316, maxWidth: '100%' }, coinColumns: { flex: 1 }, piles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'stretch' }, drawerLip: { height: 18, backgroundColor: '#3D5A50', borderTopWidth: 2, borderTopColor: '#698279', alignItems: 'center', justifyContent: 'center' }, drawerHandle: { width: 66, height: 6, backgroundColor: '#21382F', borderRadius: 4, borderBottomWidth: 1, borderBottomColor: '#7A9184' }, error: { color: '#A33424', fontSize: 12 },
  ghostLayer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 110 }, ghost: { position: 'absolute', top: 0, left: 0 }, ghostCoin: { width: 116, height: 116, marginLeft: -58, marginTop: -58 }, ghostBill: { width: 154, height: 90, marginLeft: -77, marginTop: -45 },
});
