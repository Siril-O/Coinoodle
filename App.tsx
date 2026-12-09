import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, BackHandler, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { MeetMoney } from './src/MeetMoney';
import { CountDollars } from './src/CountDollars';
import { ConfettiBurst } from './src/ConfettiBurst';
import { Shop } from './src/Shop';
import { currencies } from './src/money/currencies';
import type { CurrencyCode } from './src/money/format';

const KEY = 'little-shop.settings.v1';
const levels = [
  { name: 'Starting fresh', detail: 'Let’s get to know our money.', stage: 0 },
  { name: 'I know a little', detail: 'Let’s count money together.', stage: 1 },
  { name: 'Ready to shop', detail: 'Let’s practice paying for things.', stage: 2 },
];
const baseStages = [
  { title: 'Meet the money', detail: 'Get to know the coins and bills in your pocket.', example: 'Can you find the quarter?', symbol: '¢' },
  { title: 'Count dollars', detail: 'Pick the bills and coins that pay the exact price.', example: '$1 + $1 + $5 = ?', symbol: '$' },
  { title: 'Let’s go shopping', detail: 'Drag coins and bills from their stacks to pay for an item.', example: 'An apple costs $2. How will you pay?', symbol: '$' },
  { title: 'Find another way', detail: 'Make the same amount with different coins and bills.', example: 'How many ways can you make $1?', symbol: '=' },
  { title: 'Give change', detail: 'Work out how much money should come back.', example: 'Pay $5 for a $3 toy. What’s your change?', symbol: '↔' },
];
type Settings = { version: 1; currency: CurrencyCode; startingLevel: number };
type Screen = 'welcome' | 'home' | 'journey' | 'meet' | 'count' | 'shop';

function Button({ label, onPress, secondary = false, disabled = false }: { label: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [s.button, secondary && s.secondary, pressed && s.pressed, disabled && { opacity: 0.6 }]}>
    <Text style={[s.buttonText, secondary && { color: c.ink }]}>{label}</Text>
  </Pressable>;
}
function Coin({ label = '$', small = false }: { label?: string; small?: boolean }) {
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.coin, small && s.smallCoin]}><Text style={[s.coinText, small && { fontSize: 24 }]}>{label}</Text></View>;
}

export default function App() {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [screen, setScreen] = useState<Screen>('welcome');
  const [settings, setSettings] = useState<Settings | null>(null);
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>('USD');
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [celebration, setCelebration] = useState(0);
  const [preview, setPreview] = useState<number | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const value: unknown = JSON.parse(raw);
          if (typeof value !== 'object' || value === null || !('version' in value) || value.version !== 1 || !('currency' in value) || (value.currency !== 'USD' && value.currency !== 'EUR') || !('startingLevel' in value) || typeof value.startingLevel !== 'number' || !Number.isInteger(value.startingLevel) || value.startingLevel < 0 || value.startingLevel >= levels.length) throw new Error('Invalid settings');
          const stored = value as Settings;
          setSettings(stored);
          setSelected(stored.startingLevel);
          setSelectedCurrency(stored.currency);
          setScreen('home');
        }
      } catch { setError('We couldn’t load your starting level. Please choose it again.'); }
      finally { setLoading(false); }
    }
    void load();
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (preview !== null) { setPreview(null); return true; }
      if (screen === 'meet' || screen === 'count' || screen === 'shop') { setScreen('journey'); return true; }
      if (screen === 'journey' || (screen === 'welcome' && settings)) {
        if (settings) { setSelected(settings.startingLevel); setSelectedCurrency(settings.currency); }
        setError(''); setScreen('home'); return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [screen, settings, preview]);

  async function saveSetup() {
    setSaving(true); setError('');
    const next: Settings = { version: 1, currency: selectedCurrency, startingLevel: selected };
    try {
      await AsyncStorage.setItem(KEY, JSON.stringify(next));
      setSettings(next); setScreen('home');
    } catch { setError('Your level couldn’t be saved on this device. Please try again.'); }
    finally { setSaving(false); }
  }
  const currency = currencies[settings?.currency ?? 'USD'];
  const shownCurrency = screen === 'welcome' ? currencies[selectedCurrency] : currency;
  const stages = baseStages.map((stage, index) => ({ ...stage, title: index === 1 ? currency.gameTitle : stage.title, symbol: stage.symbol === '$' ? currency.symbol : stage.symbol === '¢' && currency.code === 'EUR' ? 'c' : stage.symbol, example: index === 0 && currency.code === 'EUR' ? 'Can you find the 1-euro coin?' : stage.example.replaceAll('$', currency.symbol).replaceAll('¢', currency.code === 'EUR' ? 'c' : '¢') }));
  const current = levels[settings?.startingLevel ?? 0].stage;

  return <SafeAreaProvider><SafeAreaView style={s.safe}><StatusBar style="dark" />
    {loading ? <View style={s.loading}><ActivityIndicator size="large" color={c.green} /><Text style={s.body}>Opening Coinoodle…</Text></View> : screen === 'shop' ? <Shop key={currency.code} currency={currency} onBack={() => setScreen('journey')} onSuccess={() => setCelebration(value => value + 1)} /> :
      <ScrollView ref={scroll} contentContainerStyle={s.scroll} key={screen}>
        <View style={[s.container, screen === 'count' && { maxWidth: 960 }]}>
          {screen !== 'count' && <View style={s.header}><Text style={s.brand}>Coinoodle<Text style={{ color: c.green }}>.</Text></Text><Pressable accessibilityRole="button" accessibilityLabel="Change currency" onPress={() => setScreen('welcome')} style={s.badge}><Text style={s.badgeText}>{shownCurrency.code} · {shownCurrency.symbol}</Text></Pressable></View>}
          {screen === 'welcome' && <>
            <View style={s.hero}><Coin label={shownCurrency.symbol} /><Text style={s.eyebrow}>SMALL STEPS. BIG DISCOVERIES.</Text><Text accessibilityRole="header" style={s.title}>A little money.{'\n'}A world to learn.</Text><Text style={s.body}>Count, explore, and play your way to money confidence.</Text></View>
            <Text style={s.sectionTitle}>Choose your money</Text>
            <View style={s.currencyChoices}>{Object.values(currencies).map(option => <Pressable key={option.code} accessibilityRole="radio" accessibilityState={{ checked: selectedCurrency === option.code }} disabled={saving} onPress={() => setSelectedCurrency(option.code)} style={[s.currencyChoice, selectedCurrency === option.code && s.selectedLevel]}><Text style={s.currencySymbol}>{option.symbol}</Text><Text style={s.cardTitle}>{option.name}</Text></Pressable>)}</View>
            <Text style={s.sectionTitle}>Where shall we begin?</Text><Text style={s.helper}>Pick a starting point. You can change it anytime.</Text>
            <View style={s.list}>{levels.map((level, index) => <Pressable key={level.name} accessibilityRole="radio" accessibilityState={{ checked: selected === index }} disabled={saving} onPress={() => setSelected(index)} style={({ pressed }) => [s.level, selected === index && s.selectedLevel, pressed && s.pressed]}>
              <View style={s.flex}><Text style={s.cardTitle}>{level.name}</Text><Text style={s.helper}>{level.detail}</Text></View><View style={[s.radio, selected === index && { borderColor: c.green }]}>{selected === index && <View style={s.radioDot} />}</View>
            </Pressable>)}</View>
            {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
            <Button label={saving ? 'Saving…' : settings ? 'Save learning settings' : 'Let’s begin →'} disabled={saving} onPress={() => void saveSetup()} />
            {settings && <Button label="Cancel" secondary disabled={saving} onPress={() => { setSelected(settings.startingLevel); setSelectedCurrency(settings.currency); setError(''); setScreen('home'); }} />}
            <Text style={s.footnote}>No account needed. Your learning stays on this device.</Text>
          </>}
          {screen === 'home' && <>
            <View style={s.hero}><Text style={s.eyebrow}>YOUR NEXT LITTLE ADVENTURE</Text><Text accessibilityRole="header" style={s.title}>Hello,{'\n'}money explorer!</Text><Text style={s.body}>Big discoveries start with a little curiosity.</Text></View>
            <View style={s.feature}><Coin small label={stages[current].symbol} /><Text style={s.featureLabel}>YOUR STARTING POINT · STAGE {current + 1}</Text><Text style={s.featureTitle}>{stages[current].title}</Text><Text style={s.body}>{stages[current].detail}</Text><Button label={current === 0 ? "Meet the money →" : current === 1 ? `${currency.gameTitle} →` : current === 2 ? "Play shop →" : "Explore my journey →"} onPress={() => setScreen(current === 0 ? 'meet' : current === 1 ? 'count' : current === 2 ? 'shop' : 'journey')} /></View>
            <View style={s.note}><Text style={s.cardTitle}>A little at a time</Text><Text style={s.helper}>Explore at your own pace. Every small discovery counts.</Text></View>
            <Button label={current === 0 ? "View learning journey" : "Meet the money · Look & listen"} secondary onPress={() => setScreen(current === 0 ? 'journey' : 'meet')} />
            <Pressable accessibilityRole="button" onPress={() => { setError(''); setScreen('welcome'); }} style={s.textButton}><Text style={s.link}>Level & currency</Text></Pressable>
            <Text style={s.footnote}>Saved on this device · {currency.name}</Text>
          </>}
          {screen === 'count' && <CountDollars key={currency.code} currency={currency} onSuccess={() => setCelebration(value => value + 1)} onBack={() => setScreen('journey')} onRoundChange={() => scroll.current?.scrollTo({ y: 0, animated: false })} />}
          {screen === 'meet' && <MeetMoney key={currency.code} currency={currency} onBack={() => setScreen('journey')} />}
          {screen === 'journey' && <>
            <Pressable accessibilityRole="button" onPress={() => setScreen('home')} style={s.back}><Text style={s.link}>← Home</Text></Pressable>
            <Text style={s.eyebrow}>ONE DISCOVERY AT A TIME</Text><Text accessibilityRole="header" style={s.title}>Your money{'\n'}journey.</Text><Text style={s.body}>Get to know real money, then choose how to pay. Pick an activity to begin.</Text>
            <View style={s.journey}>{stages.map((stage, index) => <View key={stage.title} style={s.stageRow}>
              <View style={s.track}><View style={[s.stageNumber, index === current && s.activeNumber]}><Text style={[s.numberText, index === current && { color: '#fff' }]}>{index + 1}</Text></View>{index < stages.length - 1 && <View style={s.trackLine} />}</View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Stage ${index + 1}: ${stage.title}${index === current ? ', your starting point' : ''}. ${index < 2 || index === 2 ? 'Open activity' : 'Preview stage'}.`} onPress={() => index === 2 ? setScreen('shop') : index < 2 ? setScreen(index === 0 ? 'meet' : 'count') : setPreview(index)} style={({ pressed }) => [s.stageCard, index === current && s.currentCard, pressed && s.pressed]}>
                {index === current && <Text style={s.currentLabel}>START HERE</Text>}<Text style={s.cardTitle}>{stage.title}</Text><Text style={s.helper}>{stage.detail}</Text><Text style={s.previewLink}>{index === 0 ? "Look & listen →" : index === 1 ? "Pick & pay →" : index === 2 ? "Drag & pay →" : "Take a peek →"}</Text>
              </Pressable>
            </View>)}</View>
            <Text style={s.footnote}>Meet the money, {currency.gameTitle}, and Let’s go shopping are ready to play. More activities are coming next.</Text>
          </>}
        </View>
      </ScrollView>}
    {(screen === 'count' || screen === 'shop') && <ConfettiBurst trigger={celebration} />}
    <Modal visible={preview !== null} transparent animationType="fade" onRequestClose={() => setPreview(null)}>
      <View style={s.scrim}><View accessibilityViewIsModal style={s.modal}><ScrollView>{preview !== null && <>
        <Coin small label={stages[preview].symbol} /><Text style={s.eyebrow}>STAGE {preview + 1} · PREVIEW</Text><Text accessibilityRole="header" style={s.featureTitle}>{stages[preview].title}</Text><Text style={s.body}>{stages[preview].detail}</Text><View style={s.example}><Text style={s.cardTitle}>{stages[preview].example}</Text></View><Text style={s.helper}>The practice activity for this stage is coming next.</Text><Button label="Back to my journey" onPress={() => setPreview(null)} />
      </>}</ScrollView></View></View>
    </Modal>
  </SafeAreaView></SafeAreaProvider>;
}

const c = { background: '#FCF9F1', ink: '#223D35', green: '#26715A', muted: '#65736C', line: '#DFE4D9', pale: '#EAF1E5', gold: '#F6C85C' };
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background }, scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 30 }, container: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 20, gap: 12 }, brand: { fontSize: 25, fontWeight: '800', color: c.ink, letterSpacing: -1 }, badge: { borderWidth: 1, borderColor: c.line, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 }, badgeText: { color: c.ink, fontWeight: '600', fontSize: 12 },
  currencyChoices: { flexDirection: 'row', gap: 12, marginTop: 10, marginBottom: 24 }, currencyChoice: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 18, borderWidth: 2, borderColor: c.line, borderRadius: 20, backgroundColor: '#fff' }, currencySymbol: { fontSize: 32, fontWeight: '800', color: c.green },
  hero: { paddingTop: 18, paddingBottom: 28, gap: 14 }, eyebrow: { fontSize: 11, letterSpacing: 1.8, fontWeight: '800', color: c.green, marginTop: 12 }, title: { fontSize: 40, lineHeight: 46, fontWeight: '800', letterSpacing: -1.5, color: c.ink }, body: { fontSize: 17, lineHeight: 26, color: c.muted },
  coin: { width: 88, height: 88, borderRadius: 44, backgroundColor: c.gold, borderWidth: 5, borderColor: '#EAB748', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-12deg' }], marginBottom: 6 }, smallCoin: { width: 54, height: 54, borderRadius: 27, borderWidth: 3 }, coinText: { fontSize: 44, fontWeight: '800', color: '#805A13' },
  sectionTitle: { fontSize: 21, fontWeight: '700', color: c.ink, marginBottom: 6 }, helper: { fontSize: 14, lineHeight: 22, color: c.muted }, list: { gap: 12, marginTop: 18, marginBottom: 12 }, level: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18, borderWidth: 2, borderColor: c.line, borderRadius: 20, backgroundColor: '#fff' }, selectedLevel: { borderColor: c.green, backgroundColor: c.pale }, flex: { flex: 1, gap: 4 }, cardTitle: { fontSize: 18, fontWeight: '700', color: c.ink }, radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#ADB8AF', alignItems: 'center', justifyContent: 'center' }, radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: c.green },
  button: { minHeight: 56, backgroundColor: c.green, borderRadius: 18, paddingVertical: 16, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', marginTop: 12 }, buttonText: { color: '#fff', fontSize: 17, fontWeight: '700', textAlign: 'center' }, secondary: { backgroundColor: c.pale }, pressed: { opacity: 0.75 }, footnote: { textAlign: 'center', color: c.muted, fontSize: 12, lineHeight: 19, marginTop: 22 }, error: { color: '#A33424', lineHeight: 22, marginTop: 12 },
  feature: { backgroundColor: '#F0F0DE', borderRadius: 28, padding: 24, gap: 12 }, featureLabel: { color: c.green, fontWeight: '800', fontSize: 11, letterSpacing: 1.2 }, featureTitle: { fontSize: 29, fontWeight: '800', color: c.ink, letterSpacing: -0.5 }, note: { paddingVertical: 24, gap: 8 }, textButton: { minHeight: 48, paddingVertical: 15, alignItems: 'center' }, link: { fontSize: 15, fontWeight: '700', color: c.green }, back: { alignSelf: 'flex-start', minHeight: 48, paddingVertical: 14, paddingRight: 20, marginBottom: 8 },
  journey: { marginTop: 28 }, stageRow: { flexDirection: 'row', gap: 14 }, track: { width: 38, alignItems: 'center' }, stageNumber: { width: 38, height: 38, borderRadius: 19, backgroundColor: c.pale, alignItems: 'center', justifyContent: 'center', marginTop: 16 }, activeNumber: { backgroundColor: c.green }, numberText: { color: c.green, fontSize: 15, fontWeight: '800' }, trackLine: { width: 2, backgroundColor: c.line, flex: 1, marginTop: 8 }, stageCard: { flex: 1, padding: 20, borderRadius: 22, backgroundColor: '#fff', borderWidth: 1, borderColor: c.line, gap: 8, marginBottom: 16 }, currentCard: { backgroundColor: c.pale, borderColor: c.green }, currentLabel: { color: c.green, fontSize: 10, fontWeight: '800', letterSpacing: 1.4 }, previewLink: { color: c.green, fontWeight: '700', fontSize: 13, marginTop: 4 },
  scrim: { flex: 1, backgroundColor: 'rgba(20,40,30,0.4)', justifyContent: 'center', padding: 24 }, modal: { maxWidth: 500, width: '100%', maxHeight: '85%', alignSelf: 'center', backgroundColor: c.background, borderRadius: 28, padding: 28 }, example: { padding: 20, backgroundColor: c.pale, borderRadius: 18, marginVertical: 22 },
});
