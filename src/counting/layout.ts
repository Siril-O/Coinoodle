/** Choose rows that keep every photograph visible and as large as the card permits. */
export function paymentPictureLayout(kinds: readonly ('coin' | 'bill')[], width: number, height: number) {
  const gap = 6;
  let best = { columns: 1, pictureWidth: 0, rowHeights: [] as number[] };
  for (let columns = 1; columns <= kinds.length; columns++) {
    const cellWidth = Math.max(1, (width - gap * (columns - 1)) / columns);
    const rows: number[] = [];
    for (let i = 0; i < kinds.length; i += columns) {
      rows.push(Math.max(...kinds.slice(i, i + columns).map(kind => cellWidth / (kind === 'coin' ? 1 : 2.15))));
    }
    const scale = Math.min(1, Math.max(1, height - gap * (rows.length - 1)) / rows.reduce((sum, h) => sum + h, 0));
    const pictureWidth = Math.min(116, cellWidth * scale);
    if (pictureWidth > best.pictureWidth) best = { columns, pictureWidth, rowHeights: rows.map(h => h * pictureWidth / cellWidth) };
  }
  return best;
}

/** Reserve the measured product/header area, two choice rows and bottom breathing room.
 * Very short viewports retain usable targets and can scroll instead of clipping money. */
export function paymentCardHeight(viewportHeight: number, choicesTop: number, gap: number): number {
  return Math.max(140, Math.min(244, Math.floor((viewportHeight - choicesTop - 36 - gap) / 2)));
}
