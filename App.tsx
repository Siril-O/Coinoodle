import { LanguageContext, useTranslations, currencyName, countTitle, levelName, levelDetail } from './src/i18n/I18n';
import { languages, resolveLanguage, languageForCurrency, type Language } from './src/i18n/language';
import { detectDeviceLanguage } from './src/i18n/device';
import { defaultPreferences, GamePreferencesContext, PracticeSettings, type GamePreferences } from './src/GamePreferences';
import { CompareMoney } from './src/CompareMoney';
import { difficulties, type Difficulty } from './src/counting/rounds';
import { ActivityPicture } from './src/ActivityPicture';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { MeetMoney } from './src/MeetMoney';
import { CountDollars } from './src/CountDollars';
import { ConfettiBurst } from './src/ConfettiBurst';
import { Shop } from './src/Shop';
import { currencies } from './src/money/currencies';
import type { CurrencyCode } from './src/money/format';

const KEY = 'little-shop.settings.v1';
const levels = difficulties.map(level => ({ ...level, name: level.label }));
const baseStages = [
  { title: 'Meet the money', detail: 'Get to know the coins and bills in your pocket.', example: 'Can you find the quarter?', symbol: '¢' },
  { title: 'Count dollars', detail: 'Pick the bills and coins that pay the exact price.', example: '$1 + $1 + $5 = ?', symbol: '$' },
  { title: 'Let’s go shopping', detail: 'Drag coins and bills from their stacks to pay for an item.', example: 'An apple costs $2. How will you pay?', symbol: '$' },
  { title: 'Give change', detail: 'Work out how much money should come back.', example: 'Pay $5 for a $3 toy. What’s your change?', symbol: '↔' },
  { title: 'Compare money', detail: 'Which amount is less, more, or the same?', example: '', symbol: '=' },
] as const;
type Settings = GamePreferences & { language: Language; version: 1; currency: CurrencyCode; startingLevel: number; difficulty: Difficulty };
type Screen = 'compare' | 'welcome' | 'activities' | 'meet' | 'count' | 'shop' | 'change';

function Button({ label, onPress, secondary = false, disabled = false }: { label: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [s.button, secondary && s.secondary, pressed && s.pressed, disabled && { opacity: 0.6 }]}>
    <Text style={[s.buttonText, secondary && { color: c.ink }]}>{label}</Text>
  </Pressable>;
}
function Coin({ label = '$', small = false }: { label?: string; small?: boolean }) {
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.coin, small && s.smallCoin]}><Text style={[s.coinText, small && { fontSize: 24 }]}>{label}</Text></View>;
}

export default function App() {
  const detectedLanguage = useRef(detectDeviceLanguage()).current;
  const [selectedLanguage, setSelectedLanguage] = useState<Language>(detectedLanguage);
  const settingsQueue = useRef(Promise.resolve());
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [screen, setScreen] = useState<Screen>('activities');
  const [settings, setSettings] = useState<Settings | null>(null);
  const [preferences, setPreferences] = useState<GamePreferences>(defaultPreferences);
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>('USD');
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [celebration, setCelebration] = useState(0);
  const language = settings?.language ?? detectedLanguage;
  const displayLanguage = screen === 'welcome' ? selectedLanguage : language;
  const { t } = useTranslations(displayLanguage);
  useEffect(() => { if (typeof document !== 'undefined') document.documentElement.lang = displayLanguage; }, [displayLanguage]);

  useEffect(() => {
    async function load() {
      setSettings({ ...defaultPreferences, language: detectedLanguage, version: 1, currency: 'USD', startingLevel: 0, difficulty: 'easy' });
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const value: unknown = JSON.parse(raw);
          if (typeof value !== 'object' || value === null || !('version' in value) || value.version !== 1 || !('currency' in value) || (value.currency !== 'USD' && value.currency !== 'EUR' && value.currency !== 'PLN' && value.currency !== 'UAH') || !('startingLevel' in value) || typeof value.startingLevel !== 'number' || !Number.isInteger(value.startingLevel) || value.startingLevel < 0 || value.startingLevel >= levels.length) throw new Error('Invalid settings');
          const legacy = value as Settings;
          const stored = { ...legacy, language: resolveLanguage(legacy.language, [detectedLanguage]), moneyKind: (['all', 'coins', 'bills'] as const).includes(legacy.moneyKind) ? legacy.moneyKind : 'all' as const, soundEffects: typeof legacy.soundEffects === 'boolean' ? legacy.soundEffects : true, visualHints: typeof legacy.visualHints === 'boolean' ? legacy.visualHints : true, difficulty: difficulties.some(level => level.id === legacy.difficulty) ? legacy.difficulty : 'easy' as Difficulty };
          setSettings(stored); setPreferences(stored); setSelectedLanguage(stored.language);
          setSelected(levels.findIndex(level => level.id === stored.difficulty));
          setSelectedCurrency(stored.currency);
          setScreen('activities');
        }
      } catch { setError(t("Saved settings couldn’t be loaded. You can play with dollars or choose your currency in settings.")); }
      finally { setLoading(false); }
    }
    void load();
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'compare' || screen === 'meet' || screen === 'count' || screen === 'shop' || screen === 'change') { setScreen('activities'); return true; }
      if (screen === 'welcome' && settings) {
        if (settings) { setSelected(levels.findIndex(level => level.id === settings.difficulty)); setSelectedCurrency(settings.currency); setPreferences(settings); setSelectedLanguage(settings.language); }
        setError(''); setScreen('activities'); return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [screen, settings]);

  function persistSettings(next: Settings) {
    const pending = settingsQueue.current.then(() => AsyncStorage.setItem(KEY, JSON.stringify(next)));
    settingsQueue.current = pending.catch(() => {});
    return pending;
  }
  function updateDifficulty(difficulty: Difficulty) {
    const next: Settings = { ...defaultPreferences, ...settings, language, version: 1, currency: settings?.currency ?? 'USD', startingLevel: levels.findIndex(level => level.id === difficulty), difficulty };
    setSettings(next); setSelected(next.startingLevel);
    void persistSettings(next).catch(() => setError(t("Your difficulty couldn’t be saved. Please try again in Settings.")));
  }
  async function saveSetup() {
    setSaving(true); setError('');
    const next: Settings = { ...preferences, language: selectedLanguage, version: 1, currency: selectedCurrency, startingLevel: selected, difficulty: levels[selected].id };
    try {
      await persistSettings(next);
      setSettings(next); setScreen('activities');
    } catch { setError(t("Your level couldn’t be saved on this device. Please try again.")); }
    finally { setSaving(false); }
  }
  const baseCurrency = currencies[settings?.currency ?? 'USD'];
  const currency = useMemo(() => ({ ...baseCurrency, moneyKind: settings?.moneyKind ?? 'all', money: baseCurrency.money.filter(item => !settings || settings.moneyKind === 'all' || item.kind === (settings.moneyKind === 'coins' ? 'coin' : 'bill')) }), [baseCurrency, settings?.moneyKind]);
  const shownCurrency = screen === 'welcome' ? currencies[selectedCurrency] : currency;
  const stages = baseStages.map((stage, index) => ({ ...stage, title: index === 1 ? t(countTitle[currency.code]) : t(stage.title), detail: t(stage.detail) }));

  return <LanguageContext.Provider value={displayLanguage}><GamePreferencesContext.Provider value={settings ?? defaultPreferences}><SafeAreaProvider><SafeAreaView style={s.safe}><StatusBar style="dark" />
    {loading ? <View style={s.loading}><ActivityIndicator size="large" color={c.green} /><Text style={s.body}>{t("Opening Coinoodle…")}</Text></View> : (screen === 'shop' || screen === 'change') ? <Shop key={`${currency.code}.${screen}`} mode={screen === 'change' ? 'change' : 'pay'} initialDifficulty={settings?.difficulty ?? 'easy'} onDifficultyChange={updateDifficulty} currency={currency} onBack={() => setScreen('activities')} onSuccess={() => setCelebration(value => value + 1)} /> :
      <ScrollView ref={scroll} contentContainerStyle={s.scroll} key={screen}>
        <View style={[s.container, (screen === 'count' || screen === 'compare') ? { maxWidth: 960 } : (screen === 'activities' || screen === 'meet') && { maxWidth: 760 }]}>
          {screen !== 'compare' && screen !== 'count' && screen !== 'meet' && <View style={s.header}><Text style={s.brand}>Coinoodle<Text style={{ color: c.green }}>.</Text></Text><Pressable accessibilityRole="button" accessibilityLabel={t("Change currency")} onPress={() => setScreen('welcome')} style={s.badge}><Text style={s.badgeText}>{shownCurrency.code} · {shownCurrency.symbol}</Text></Pressable></View>}
          {screen === 'welcome' && <>
            <Text accessibilityRole="header" style={s.sectionTitle}>{t("Settings")}</Text>
            <Text style={s.sectionTitle}>{t("Choose your money")}</Text>
            <View style={s.currencyChoices}>{Object.values(currencies).map(option => <Pressable key={option.code} accessibilityRole="radio" accessibilityState={{ checked: selectedCurrency === option.code }} disabled={saving} onPress={() => { setSelectedCurrency(option.code); if (selectedCurrency !== option.code) setSelectedLanguage(languageForCurrency(option.code)); }} style={[s.currencyChoice, selectedCurrency === option.code && s.selectedLevel]}><Text style={s.currencySymbol}>{option.symbol}</Text><Text style={s.cardTitle}>{t(currencyName[option.code])}</Text></Pressable>)}</View>
            <Text style={s.sectionTitle}>{t('Language')}</Text>
            <View style={s.languageChoices}>{languages.map(option => <Pressable key={option.code} accessibilityRole="radio" accessibilityState={{ checked: selectedLanguage === option.code }} disabled={saving} onPress={() => setSelectedLanguage(option.code)} style={[s.languageChoice, selectedLanguage === option.code && s.selectedLevel]}><Text style={s.cardTitle}>{option.name}</Text></Pressable>)}</View>
            <Text style={s.sectionTitle}>{t("Choose difficulty")}</Text><Text style={s.helper}>{t("One difficulty for all games.")}</Text>
            <View style={s.list}>{levels.map((level, index) => <Pressable key={level.name} accessibilityRole="radio" accessibilityState={{ checked: selected === index }} disabled={saving} onPress={() => setSelected(index)} style={({ pressed }) => [s.level, selected === index && s.selectedLevel, pressed && s.pressed]}>
              <View style={s.flex}><Text style={s.cardTitle}>{t(levelName[level.id])}</Text><Text style={s.helper}>{t(levelDetail[level.id])}</Text></View><View style={[s.radio, selected === index && { borderColor: c.green }]}>{selected === index && <View style={s.radioDot} />}</View>
            </Pressable>)}</View>
            <PracticeSettings value={preferences} onChange={setPreferences} disabled={saving} />
            {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
            <Button label={saving ? t("Saving…") : settings ? t("Save learning settings") : t("Let’s begin →")} disabled={saving} onPress={() => void saveSetup()} />
            {settings && <Button label={t("Cancel")} secondary disabled={saving} onPress={() => { setSelected(levels.findIndex(level => level.id === settings.difficulty)); setSelectedCurrency(settings.currency); setPreferences(settings); setSelectedLanguage(settings.language); setError(''); setScreen('activities'); }} />}

          </>}
          {screen === 'count' && <CountDollars key={currency.code} currency={currency} initialDifficulty={settings?.difficulty ?? 'easy'} onDifficultyChange={updateDifficulty} onSuccess={() => setCelebration(value => value + 1)} onBack={() => setScreen('activities')} onRoundChange={() => scroll.current?.scrollTo({ y: 0, animated: false })} />}
          {screen === 'compare' && <CompareMoney key={currency.code} currency={currency} initialDifficulty={settings?.difficulty ?? 'easy'} onDifficultyChange={updateDifficulty} onSuccess={() => setCelebration(value => value + 1)} onBack={() => setScreen('activities')} onRoundChange={() => scroll.current?.scrollTo({ y: 0, animated: false })} />}
          {screen === 'meet' && <MeetMoney key={currency.code} currency={currency} onBack={() => setScreen('activities')} />}
          {screen === 'activities' && <>
            {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
            <Text accessibilityRole="header" style={s.tasksTitle}>{t("What shall we play?")}</Text>
            <Text style={s.helper}>{t("Pick an activity and explore your money.")}</Text>
            <View style={s.taskGrid}>{stages.map((stage, index) => <Pressable key={stage.title} accessibilityRole="button" accessibilityLabel={stage.title} onPress={() => setScreen((['meet', 'count', 'shop', 'change', 'compare'] as const)[index])} style={({ pressed }) => [s.taskCard, pressed && s.pressed]}>
              <ActivityPicture activity={index} currency={baseCurrency} />
              <View style={s.taskInfo}><Text style={s.cardTitle}>{stage.title}</Text><Text style={s.helper}>{stage.detail}</Text><Text style={s.previewLink}>{[t("Look & listen →"), t("Pick & pay →"), t("Drag & pay →"), t("Give change →"), t("Compare →")][index]}</Text></View>
            </Pressable>)}</View>
            <Pressable accessibilityRole="button" accessibilityLabel={t('Settings. Currency, language and difficulty.')} onPress={() => { setError(''); setScreen('welcome'); }} style={({ pressed }) => [s.settingsButton, pressed && s.pressed]}>
              <View accessible={false} pointerEvents="none" style={s.settingsPicture}>{[0, 1, 2].map(row => <View key={row} style={s.sliderLine}><View style={[s.sliderKnob, { left: row === 1 ? 17 : 5 }]} /></View>)}</View>
              <View style={s.flex}><Text style={s.cardTitle}>{t("Settings")}</Text><Text style={s.helper}>{t('Currency, language & difficulty')}</Text></View><Text accessible={false} style={s.settingsArrow}>→</Text>
            </Pressable>
          </>}
        </View>
      </ScrollView>}
    {(screen === 'compare' || screen === 'count' || screen === 'shop' || screen === 'change') && <ConfettiBurst trigger={celebration} />}
  </SafeAreaView></SafeAreaProvider></GamePreferencesContext.Provider></LanguageContext.Provider>;
}

const c = { background: '#FCF9F1', ink: '#223D35', green: '#26715A', muted: '#65736C', line: '#DFE4D9', pale: '#EAF1E5', gold: '#F6C85C' };
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background }, scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 30 }, container: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 20, gap: 12 }, brand: { fontSize: 25, fontWeight: '800', color: c.ink, letterSpacing: -1 }, badge: { borderWidth: 1, borderColor: c.line, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 }, badgeText: { color: c.ink, fontWeight: '600', fontSize: 12 },
  languageChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, marginBottom: 24 }, languageChoice: { flexGrow: 1, flexBasis: '28%', minHeight: 52, borderRadius: 16, borderWidth: 2, borderColor: c.line, alignItems: 'center', justifyContent: 'center', padding: 10, backgroundColor: '#fff' },
  currencyChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 10, marginBottom: 24 }, currencyChoice: { flex: 1, minWidth: 130, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 18, borderWidth: 2, borderColor: c.line, borderRadius: 20, backgroundColor: '#fff' }, currencySymbol: { fontSize: 32, fontWeight: '800', color: c.green },
  hero: { paddingTop: 18, paddingBottom: 28, gap: 14 }, eyebrow: { fontSize: 11, letterSpacing: 1.8, fontWeight: '800', color: c.green, marginTop: 12 }, title: { fontSize: 40, lineHeight: 46, fontWeight: '800', letterSpacing: -1.5, color: c.ink }, body: { fontSize: 17, lineHeight: 26, color: c.muted },
  coin: { width: 88, height: 88, borderRadius: 44, backgroundColor: c.gold, borderWidth: 5, borderColor: '#EAB748', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-12deg' }], marginBottom: 6 }, smallCoin: { width: 54, height: 54, borderRadius: 27, borderWidth: 3 }, coinText: { fontSize: 44, fontWeight: '800', color: '#805A13' },
  sectionTitle: { fontSize: 21, fontWeight: '700', color: c.ink, marginBottom: 6 }, helper: { fontSize: 14, lineHeight: 22, color: c.muted }, list: { gap: 12, marginTop: 18, marginBottom: 12 }, level: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18, borderWidth: 2, borderColor: c.line, borderRadius: 20, backgroundColor: '#fff' }, selectedLevel: { borderColor: c.green, backgroundColor: c.pale }, flex: { flex: 1, gap: 4 }, cardTitle: { fontSize: 18, fontWeight: '700', color: c.ink }, radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#ADB8AF', alignItems: 'center', justifyContent: 'center' }, radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: c.green },
  button: { minHeight: 56, backgroundColor: c.green, borderRadius: 18, paddingVertical: 16, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', marginTop: 12 }, buttonText: { color: '#fff', fontSize: 17, fontWeight: '700', textAlign: 'center' }, secondary: { backgroundColor: c.pale }, pressed: { opacity: 0.75 }, footnote: { textAlign: 'center', color: c.muted, fontSize: 12, lineHeight: 19, marginTop: 22 }, error: { color: '#A33424', lineHeight: 22, marginTop: 12 },
  textButton: { minHeight: 48, paddingVertical: 15, alignItems: 'center' }, link: { fontSize: 15, fontWeight: '700', color: c.green }, back: { alignSelf: 'flex-start', minHeight: 48, paddingVertical: 14, paddingRight: 20, marginBottom: 8 },
  settingsButton: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 20, minHeight: 76, padding: 14, borderRadius: 20, backgroundColor: c.pale, borderWidth: 1, borderColor: c.line }, settingsPicture: { width: 48, height: 48, borderRadius: 14, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', gap: 8 }, sliderLine: { width: 28, height: 2, borderRadius: 1, backgroundColor: c.green }, sliderKnob: { position: 'absolute', top: -3, width: 7, height: 8, borderRadius: 3, borderWidth: 2, borderColor: c.green, backgroundColor: '#fff' }, settingsArrow: { fontSize: 24, fontWeight: '700', color: c.green },
  tasksTitle: { fontSize: 30, fontWeight: '800', color: c.ink, marginBottom: 8 }, taskGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 22 }, taskCard: { flexGrow: 1, flexBasis: '45%', minWidth: 230, backgroundColor: '#fff', borderRadius: 24, padding: 10, borderWidth: 1, borderColor: c.line }, taskInfo: { padding: 10, gap: 6 },
  previewLink: { color: c.green, fontWeight: '700', fontSize: 13, marginTop: 4 },
});
