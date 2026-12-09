export type DropZone = { x: number; y: number; width: number; height: number };
export type PlacedMoney = { id: number; moneyId: string };
export function isInsideTray(x: number, y: number, tray: DropZone): boolean {
  return tray.width > 0 && tray.height > 0 && x >= tray.x && x <= tray.x + tray.width && y >= tray.y && y <= tray.y + tray.height;
}
export function paymentTotal(payment: readonly PlacedMoney[], values: Readonly<Record<string, { cents: number }>>): number {
  return payment.reduce((total, piece) => {
    const money = values[piece.moneyId];
    if (!money) throw new Error('Unknown money denomination');
    return total + money.cents;
  }, 0);
}
