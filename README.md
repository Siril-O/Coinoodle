# Coinoodle

A small, offline-first money-learning app for kids, built with Expo, React Native, and TypeScript.

## Run

```sh
cd coinoodle
npm install
npm start
```

Open the QR code in a compatible version of Expo Go on iOS or Android. Keep the phone and computer on the same network during development. For an installed simulator, press `i` for iOS or `a` for Android. Use `npm run web` for a browser preview.

The development server serves the JavaScript bundle. Release builds bundle the app on the device and do not require that server.

## Included

- Welcome/setup with three starting points.
- Home showing the selected starting stage.
- Six-stage learning journey: Meet the money, Count dollars/euros, and Let’s go shopping open activities; later stages have preview dialogs.
- Meet the money: four common coins and seven bill denominations, with real bundled photographs, word values, and tap-to-hear offline audio.
- Dollar/cent formatting uses labels such as "1 dollar 5 cents" instead of decimal dollar notation.
- Count dollars: a product and symbol-formatted price, four real-money payment choices with large coin photographs and no small coin-value labels, exact-payment feedback, and immediate advancement after every answer with a bundled success tune and gentle wrong-answer tone. Correct answers trigger a confetti burst that carries over into the next question, respects reduced motion, and does not intercept touches. Every level rotates bill-only, coin-only, and mixed payments with varying piece counts. Difficulty changes price ranges, available denominations, and how close the distractors are. Quiz prices use currency signs, such as "$2 + 10¢". Difficulty, attempted rounds, and the solved-round count save locally.
- Starting-level changes saved with AsyncStorage and restored after restart.
- Android back-button navigation and scrollable layouts for phones and tablets.

Meet the money is a look-and-listen activity. Count dollars is a shopping quiz with generated payment choices. Give change reuses the shop drawer to practise returning the difference between the customer payment and the item price. Lesson completion, adaptive progression, free play, parent controls, and purchases are not implemented yet.

## Local data only

There is no backend, account, API client, analytics, or cloud sync. Photographs and spoken value recordings are bundled with the app, and playback needs no network or device voice download. Microphone and background audio capabilities are disabled. Only versioned settings and Count dollars difficulty/solved-round progress are currently stored on the device. Invalid saved settings return to setup, and storage failures show a retry message. Uninstalling or clearing app storage removes settings. Expo updates and Android backups are disabled; the AsyncStorage iOS backup exclusion is enabled.

USD, EUR, PLN, and UAH are enabled. Choose a currency in Settings from the activity grid. The choice is saved locally; quiz progress is stored separately for each currency. Euro assets include all eight coins and six Europa-series notes (€5–€200). All money amounts in future activity logic should use integer minor units with currency-specific definitions.

## Verify

```sh
npm run typecheck
npm test
npx expo export --platform all --output-dir ../work/export
```

## Drag-and-pay shop

Let’s go shopping shows reusable stacks of the selected currency’s bills/notes and coin towers. Drag one piece into the fixed payment tray, or tap a stack to add one. Tap a placed piece to remove it; Clear tray returns all money. Pay checks for an exact amount. Wrong payments stay in the tray with an adjustment hint. Exact payments play the success tune and confetti and advance immediately. Difficulty and completed rounds are saved on this device per currency; the current tray is temporary. All assets remain bundled and offline.

The shop shelf includes all bundled notes, including €50, €100, and €200 (€200 has no USD counterpart). Medium shop prices go up to 100 major units; Hard up to 500. Quiz price ranges are unchanged. Euro coin photo margins are clipped in the shared renderer, including the 5-cent coin.

## Goods artwork and journey

Both shopping activities share the same soft 3D goods pictures and golden price tag with red pricing. Generated PNG assets and prompt details are recorded in assets/goods/SOURCES.txt. The separate Count cents stage was removed because the counting activity already includes cent-only rounds. Existing starting-level presets continue to point to their intended activities.

The project uses the Coinoodle app name and Expo slug. Legacy `little-shop.*` local-storage keys are intentionally retained so existing settings and progress survive the rename.

## Web deployment

The web app is published at https://siril-o.github.io/Coinoodle/ through GitHub Pages. Pushes to `main` run checks and publish a fresh static export. The workflow sets `GITHUB_PAGES=true` to prefix bundled asset URLs with `/Coinoodle`; local and native builds keep their normal paths. App settings and progress stay in the current browser on that device.

## Activity selection and change

The activity screen shows five illustrated cards: Meet the money, Count money, Let’s go shopping, Give change, and Compare money. Give change shows a customer payment made from bundled denominations and asks the player to return the difference using the same cash drawer. Wrong answers retain the money for correction; correct change celebrates and advances. Change progress is saved separately per currency on the device.

Coinoodle opens directly to the activity grid. First use defaults to USD; currency and learning settings remain available from the activity screen. Saving or cancelling settings returns to the grid.

Easy is the default activity difficulty. It starts with whole-unit prices of 1–3 dollars/euros, then introduces coin-only amounts up to 50 cents before small mixed prices. The Easy drawer limits denominations to the current learning phase. Existing saved difficulty is retained.

Shopping and Give change run as 10-round games with a results popup. The score is the percentage of customers solved on the first try; retries keep the same customer in play. A score above 80% offers the next difficulty, up to Hard. Current sessions and questions are stored locally per activity/currency.

All three games use 10-question sessions and shared results. Settings controls one difficulty for every game; choosing a harder level in results updates that shared preference. Meet the money is a simple list of uniform tap-to-hear cards.

PLN includes 1/2/5/10/20/50 groszy and 1/2/5 zł coins, plus 10/20/50/100/200/500 zł banknotes. Coin pictures are bundled from Mennica Polska and clean banknote photographs from Metal Market Europe; pronunciation uses bundled Polish recordings. See assets/money/pln/SOURCES.json.


Compare money shows two groups of real money and large <, =, and > choices. It shares 10-question sessions, the five-second wrong-answer popup, results, sounds, confetti, and difficulty upgrades with the other games. Easy starts with small whole amounts. Sessions save locally.

Settings include both kinds of money, coins only, or bills only, plus sound effects and live Give change hints. Activity progress is separate for each currency and money selection. Bills-only beginners start with the smallest available notes; change questions stay solvable with the selected drawer.

UAH includes 50 kopiikas and 1/2/5/10 hryvnia coins, plus 20/50/100/200/500/1000/2000 hryvnia notes listed in the NBU circulation catalog. Pronunciation uses bundled Ukrainian recordings. See assets/money/uah/SOURCES.json.


Language is independent of currency. English, Polish, and Ukrainian include menus, game messages, item names, accessibility labels, money words, and offline denomination pronunciations for all four currencies. First launch selects the first supported browser language (`navigator.languages`) or device locale (`Intl`); unsupported preferences fall back to English. Saved language settings take precedence. No cookies, location lookup, API, or language download is used.

Changing currency suggests a language immediately: PLN → Polish, UAH → Ukrainian, USD/EUR → English. The separate language control can override that suggestion before saving, and selecting the already-selected currency preserves a manual language choice. Currency, difficulty, and game progress do not change when choosing a language. Existing settings migrate without losing progress.

Translations and locale selection are in src/i18n. The pronunciation map reuses the 52 original recordings and adds 104 bundled clips, covering all 156 denomination/language combinations. Build-time recording details and phrases are in assets/audio/localized/SOURCES.json.
