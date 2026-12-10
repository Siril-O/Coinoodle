# Project decisions

- Build a kids’ money-learning app with React Native, Expo, and TypeScript.
- Keep the implementation simple. No backend, accounts, API calls, analytics, ads, or cloud sync.
- Store settings and future learning progress only on the local device.
- Support US dollars and euros with separate bundled denomination catalogs, pictures, and pronunciation. Keep currency definitions separate from activity logic.
- Support guided progression and chosen difficulty. Do not equate selecting a starting level with completing lessons.
- Current scope: welcome/setup, home, learning journey, and Meet the money with real bundled USD coin/bill pictures and offline audio. Count dollars is a four-option exact-payment game with item pictures, real money pictures, three difficulty levels, and local solved-round progress. Give change is playable with the shared shopping scene.
- Show child-facing money values as words (e.g. "1 dollar 5 cents") or separated symbols, never decimal dollar notation. Use integer cents internally.
- Money pronunciation uses bundled recordings, never a remote speech service or a device voice download.

- In Count dollars, keep the header compact and prioritize large, clearly separated money pictures in the four payment choices.

- In Count dollars, every answer plays a bundled correct/wrong sound and immediately advances to the next round. Count attempts separately from correct answers; keep progress local.

- Correct answers in Count dollars play a short success tune and trigger non-blocking confetti over the next round. Keep goods icons large. Respect reduced-motion settings for the confetti.

- Difficulty must not fix bill/coin counts. Vary payments within every level; tune difficulty through price ranges, denominations, and distractor similarity. Show quiz prices with currency signs, e.g. "$2 + 10¢".

- Payment coins must be large enough to identify by appearance. Show 116px coin pictures with room to wrap; do not rely on tiny value labels in quiz choices. Meet the money keeps values for learning.

- Let’s go shopping is a separate drag-and-pay activity: reusable note stacks and coin towers, a fixed payment tray, removable pieces, and an explicit Pay button. Wrong payments stay for correction; exact payments celebrate and advance. Persist progress locally per currency.

- Clip white photo margins from euro coins at render time across all activities, including the 5-cent coin. Keep original photographs. The shop shelf includes every bundled denomination, including €50/€100/€200 and $50/$100; shop Medium/Hard allow larger prices so those notes can be used.

- Use a shared product card in counting and drag-and-pay: bundled soft 3D goods, matching picture sizing, and a golden price tag with red text.
- Do not show a separate Count cents stage: counting already includes coin-only, whole-unit, and mixed rounds. Activity grid: Meet the money, Count dollars/euros, Let’s go shopping, Give change.

- Style the shopping money shelf as a green cashier drawer with recessed denomination compartments, note clips, and label plates. Keep coins large and retain drag, tap, and scrolling behavior.

- Shopping uses a compact mixed grid of note and coin compartments, with no in-game level selector. Retain the saved shopping difficulty. On wide screens place the product beside the payment tray; on phones stack them and keep the drawer scrollable.

- App branding, package name, Expo slug, and project folder are Coinoodle/coinoodle. Preserve legacy local-storage keys for existing progress.
- In the shopping drawer, show notes in two left columns (three rows for EUR), with coins grouped on the right on wide screens. Stack the two groups on narrow screens.

- Use plain commit messages without automated co-author trailers. Keep employer-specific references, accounts, and tools out of the project and published Git metadata.

- Show a picture-led activity grid instead of the numbered learning journey. Omit Find another way. Give change is playable through the shared Shop component: show the item price and customer payment, validate returned money against paid minus price, and persist change progress separately per currency.

- Launch directly into the activity grid, including first use with USD defaults. Remove the intermediate greeting/home screen. Keep currency and learning settings accessible from the grid; completing or cancelling settings returns to activities.

- Default all counting, shopping, and change activities to Easy when no valid difficulty is saved. Retain explicitly saved difficulty and existing progress.

- Easy starts with 10 rounds of small whole-unit prices (1–3 dollars/euros), followed by 10 coin-only rounds up to 50 cents, then small mixed amounts. Easy change uses the nearest customer payment; show only relevant small denominations in its shop drawer. Keep piece counts variable.
- Keep the activity grid free of the local-progress footer. Use a large Settings button with a sliders picture and a clear currency description.

- In Give change, put the compact item/price row above two equally sized side-by-side trays: warm yellow read-only Customer gives and green interactive You give back. Match money picture sizes between both trays and the drawer. Keep both totals equally prominent.

- Give change tray headers use bundled soft 3D offering/receiving hand illustrations. Highlight only the interactive change tray during dragging, with a stronger drop cue over its measured drop zone; clear the cue on drop, cancel, or app background.

- Shopping and Give change are 10-customer games. Put 1/10 progress in the header and omit round text from their product cards. Results show first-try percentage and extra tries. Offer the next difficulty only above 80% (9/10 or 10/10); Hard remains the maximum. Persist session/question locally, and keep corrections in the same round.

- Every wrong submitted answer in counting, shopping, or change opens a friendly Try again popup. Retain the current question and placed money for correction. Count only successful rounds toward beginner progression; count extra attempts separately.

- One global Easy/Medium/Hard choice in Settings applies to counting, shopping, and change. All three are 10-question games using shared results and progression rules. No per-game difficulty selectors or redundant instruction/round/footer text. Meet the money is a uniform tappable coin and note catalog with the same back/header pattern.
- PLN is supported with nine circulation coins and six banknotes, bundled pictures and Polish Zosia recordings. Show values as 1 zł + 5 gr; keep independent per-currency progress. USD notes use clean Commons photos without added specimen overlays.

- Support independent English, Polish, and Ukrainian language selection with every currency. Detect browser/device preferences on first launch and retain saved choices locally. Currency changes select PLN→Polish, UAH→Ukrainian, USD/EUR→English; language can then be overridden. Never reset learning progress for a language change. Localize UI, accessibility labels, goods names, money words, and bundled offline pronunciations.

- Web screens use unique hash URLs so refresh, bookmarks, and browser Back/Forward work on static GitHub Pages hosting. Keep native navigation independent of browser globals.
- Beginner topics change between ten-question games: whole units, minor coins, then mixed amounts; sparse catalogs use a viable visible-money fallback. Keep progression in the background without stage banners; postpone the suggested difficulty increase until both first blocks are complete.

- Shopping and Give change share a measured adaptive cash drawer: small sets use the whole width, with larger money photos; three notes use two upper compartments and a full-width lower compartment. Dense mixed sets retain two note columns on the left and a dynamically sized coin bank on the right. Keep all denominations accessible on phones through scrolling.
- Product cards show a shop-window picture with the price and its audio control integrated into the frame; omit visible product names in every activity.

- In Give change at viewport widths of 820px and above, place the product display beside the customer and change trays in three columns, preserving more height for money. At smaller widths, keep the product above the two trays.

- Shopping and Give change have a fixed bottom action bar below the scrollable cash drawer: Reset, Show me, and Pay/Give change. Direction hints appear inside the change tray only after a wrong answer, never as an always-visible full-width bar. Coin compartments shrink with their 25% smaller photos, allocating spare width to bills.

- CAD uses five everyday Canadian coins (5¢, 10¢, 25¢, $1, $2) and five polymer notes ($5–$100). Keep its saved progress separate from USD. Default to English while retaining independent language choice. All prices must be payable with the selected catalog; do not introduce penny amounts. Preserve official banknote SPECIMEN markings.

- Fit counting choices and comparison money groups to the available viewport height on tablets, including landscape. Keep shopping controls fixed and drawers scrollable. Only money pictures, not their compartment backgrounds or labels, start a drawer tap or drag.
