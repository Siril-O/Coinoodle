export type DrawerGroup = { kind: 'mixed' | 'bill' | 'coin'; width: number; columns: number; cellWidth: number; cellHeight: number; pictureWidth?: number };
const GAP = 8;
function group(kind: DrawerGroup['kind'], count: number, width: number, height: number, columns: number): DrawerGroup {
  const rows = Math.ceil(count / columns);
  return { kind, width, columns, cellWidth: (width - GAP * (columns - 1)) / columns,
    cellHeight: Math.max(kind === 'bill' ? 142 : 148, (height - GAP * (rows - 1)) / rows) };
}

function compactCoinBank(bank: DrawerGroup): DrawerGroup {
  const previousPicture = pilePictureSize('coin', bank.cellWidth, bank.cellHeight) * .75;
  const pictureWidth = previousPicture * .9;
  const cellWidth = Math.max(100, previousPicture + 24) * .9;
  return { ...bank, width: cellWidth * bank.columns + GAP * (bank.columns - 1), cellWidth,
    cellHeight: Math.max(116, previousPicture + 64) * .9, pictureWidth };
}

/** Small sets share the whole drawer; large sets retain separate note and coin banks. */
export function drawerLayout(notes: number, coins: number, width: number, height: number): DrawerGroup[] {
  if (!notes && !coins) return [];
  width = Math.max(100, width); height = Math.max(100, height);
  const count = notes + coins;
  if (!notes || !coins || width < 650) {
    const kind = !coins ? 'bill' : !notes ? 'coin' : 'mixed';
    const preferred = notes === 3 && !coins && width >= 650 ? 2 : count <= 3 ? count : count === 4 ? 2 : count <= 6 ? 3 : count <= 8 ? 4 : 5;
    // Keep pictures recognizable on phones; the drawer scrolls for larger sets.
    const columns = Math.max(1, Math.min(preferred, Math.floor((width + GAP) / (notes ? 150 : 136))));
    const bank = group(kind, count, width, height, columns);
    return [kind === 'coin' ? compactCoinBank(bank) : bank];
  }
  let best: { score: number; groups: DrawerGroup[] } | undefined;
  const noteColumns = Math.min(2, notes);
  for (let coinColumns = 1; coinColumns <= Math.min(4, coins); coinColumns++) {
    for (const fraction of [.35, .4, .45, .5, .55, .6, .65]) {
      const noteWidth = (width - GAP) * fraction;
      const coinWidth = width - GAP - noteWidth;
      const noteGroup = group('bill', notes, noteWidth, height, noteColumns);
      const coinGroup = group('coin', coins, coinWidth, height, coinColumns);
      if (noteGroup.cellWidth < 138 || coinGroup.cellWidth < 128) continue;
      const notePicture = pilePictureSize('bill', noteGroup.cellWidth, noteGroup.cellHeight);
      const coinPicture = pilePictureSize('coin', coinGroup.cellWidth, coinGroup.cellHeight);
      const overflow = Math.max(0, Math.ceil(notes / noteColumns) * (noteGroup.cellHeight + GAP) - GAP - height)
        + Math.max(0, Math.ceil(coins / coinColumns) * (coinGroup.cellHeight + GAP) - GAP - height);
      const score = Math.min(notePicture / 1.6, coinPicture) - overflow * .15;
      if (!best || score > best.score) best = { score, groups: [noteGroup, coinGroup] };
    }
  }
  if (best) {
    const [noteBank, coinBank] = best.groups;
    // Scale the coin compartment with its photograph, then give that width to notes.
    const compactCoins = compactCoinBank(coinBank);
    return [group('bill', notes, width - GAP - compactCoins.width, height, noteBank.columns), compactCoins];
  }
  // Narrow drawers use one bank instead of reserving unusable space for either kind.
  return [group('mixed', count, width, height, Math.max(1, Math.floor((width + GAP) / 154)))];
}

/** Width of the actual photograph; stacked layers and the label have their own room. */
export function pilePictureSize(kind: 'coin' | 'bill', width: number, height: number): number {
  return Math.max(40, kind === 'coin'
    ? Math.min(260, width - 18, height - 64)
    : Math.min(440, width - 26, (height - 64) * 2.15));
}
