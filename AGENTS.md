# Project decisions

- Build a kids’ money-learning app with React Native, Expo, and TypeScript.
- Keep the implementation simple. No backend, accounts, API calls, analytics, ads, or cloud sync.
- Store settings and future learning progress only on the local device.
- Support US dollars and euros with separate bundled denomination catalogs, pictures, and pronunciation. Keep currency definitions separate from activity logic.
- Support guided progression and chosen difficulty. Do not equate selecting a starting level with completing lessons.
- Current scope: welcome/setup, home, learning journey, and Meet the money with real bundled USD coin/bill pictures and offline audio. Count dollars is a four-option exact-payment game with item pictures, real money pictures, three difficulty levels, and local solved-round progress. Later activities remain previews.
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
- Do not show a separate Count cents stage: counting already includes coin-only, whole-unit, and mixed rounds. Journey order: Meet the money, Count dollars/euros, Let’s go shopping, Find another way, Give change.

- Style the shopping money shelf as a green cashier drawer with recessed denomination compartments, note clips, and label plates. Keep coins large and retain drag, tap, and scrolling behavior.

- Shopping uses a compact mixed grid of note and coin compartments, with no in-game level selector. Retain the saved shopping difficulty. On wide screens place the product beside the payment tray; on phones stack them and keep the drawer scrollable.

- App branding, package name, Expo slug, and project folder are Coinoodle/coinoodle. Preserve legacy local-storage keys for existing progress.
- In the shopping drawer, show notes in two left columns (three rows for EUR), with coins grouped on the right on wide screens. Stack the two groups on narrow screens.

- Use plain commit messages without automated co-author trailers. Keep employer-specific references, accounts, and tools out of the project and published Git metadata.
