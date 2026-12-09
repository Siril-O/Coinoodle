export type Difficulty = 'easy' | 'medium' | 'hard';
export type Denomination = { id: string; cents: number; kind: 'coin' | 'bill' };
export type Payment = { id: string; pieces: string[]; total: number };
export type GoodsId = 'teddy' | 'car' | 'cupcake' | 'crayons' | 'book' | 'ball' | 'dinosaur' | 'kite';
export type Round = { number: number; item: { name: string; picture: GoodsId }; price: number; options: Payment[] };
export const difficulties: { id: Difficulty; label: string; detail: string }[] = [
  { id: 'easy', label: 'Easy', detail: 'Small steps · simple amounts' },
  { id: 'medium', label: 'Medium', detail: 'Mixed prices · closer choices' },
  { id: 'hard', label: 'Hard', detail: 'Trickier prices · pennies included' },
];
const goods = [
  { name: 'Teddy bear', picture: 'teddy' }, { name: 'Toy car', picture: 'car' },
  { name: 'Cupcake', picture: 'cupcake' }, { name: 'Box of crayons', picture: 'crayons' },
  { name: 'Storybook', picture: 'book' }, { name: 'Beach ball', picture: 'ball' },
  { name: 'Toy dinosaur', picture: 'dinosaur' }, { name: 'Kite', picture: 'kite' },
] as const;
function shuffled<T>(values: readonly T[], random: () => number): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
/** Start with whole units, then explore cents before mixing the two. */
export function practiceMoney<T extends Denomination>(difficulty: Difficulty, played: number, catalog: readonly T[]): readonly T[] {
  if (difficulty !== 'easy') return catalog;
  const whole = catalog.filter(item => item.cents >= 100 && item.cents <= 500);
  const minor = catalog.filter(item => item.cents >= 5 && item.cents <= 50);
  const preferred = played < 10 ? whole : played < 20 ? minor : catalog.filter(item => item.cents >= 5 && item.cents <= 500);
  if (preferred.length > 1) return preferred;
  // One minor denomination (UAH) cannot make four distinct totals in three pieces.
  // Include small whole units so this phase can still introduce that coin.
  if (played >= 10 && played < 20 && minor.length) return catalog.filter(item => item.cents >= 5 && item.cents <= 500);
  if (whole.length > 1) return whole;
  if (minor.length > 1) return minor;
  const smallest = Math.min(...catalog.map(item => item.cents));
  return catalog.filter(item => item.cents <= smallest * 5);

}
/** Levels change values and distractor similarity, never fix the number of bills or coins. */
export function createRound(difficulty: Difficulty, completed: number, catalog: readonly Denomination[], random = Math.random, amountCeiling?: number): Round {
  const smallest = Math.min(...catalog.map(item => item.cents));
  const ceiling = Math.max(amountCeiling ?? (difficulty === 'easy' ? 500 : difficulty === 'medium' ? 1000 : 2500), smallest * 5);
  const allowed = practiceMoney(difficulty, completed, catalog).filter(x => x.cents <= ceiling && (difficulty === 'hard' || x.cents >= 5));
  const requestedMode = difficulty === 'easy' ? completed < 10 ? 0 : completed < 20 ? 1 : 2 : completed % 3;
  const candidates: { pieces: string[]; total: number }[][] = [[], [], []];
  function collect(start: number, pieces: string[], total: number, bills: number, coins: number) {
    if (pieces.length) {
      const mode = coins === 0 ? 0 : bills === 0 ? 1 : 2;
      candidates[mode].push({ pieces, total });
    }
    if (pieces.length === (difficulty === 'easy' ? 3 : 5)) return;
    for (let i = start; i < allowed.length; i++) {
      const money = allowed[i];
      if (total + money.cents > ceiling) continue;
      collect(i, [...pieces, money.id], total + money.cents, bills + Number(money.cents >= 100), coins + Number(money.cents < 100));
    }
  }
  collect(0, [], 0, 0, 0);
  // Sparse currencies and coins/bills-only drawers may not support the requested
  // mode. Keep every option in the visible drawer and fall back to a viable mode.
  const modes = [...new Set([requestedMode, 2, 0, 1])];
  const mode = modes.find(value => new Set(candidates[value].map(option => option.total)).size >= 4);
  if (mode === undefined) throw new Error('At least four different payment totals are required.');
  const unique = [...new Map(shuffled(candidates[mode], random).map(option => [option.total, option])).values()];
  const easyLimit = Math.max(mode === 0 ? 300 : mode === 1 ? 50 : 250, smallest * 3);
  const smallAnswers = difficulty === 'easy' ? unique.filter(option => option.total <= easyLimit) : unique;
  const answers = smallAnswers.length ? smallAnswers : unique;
  const answer = answers[Math.floor(random() * answers.length)];
  const alternatives = unique.filter(x => x.total !== answer.total);
  const nearby = alternatives.sort((a, b) => Math.abs(a.total - answer.total) - Math.abs(b.total - answer.total));
  const obvious = alternatives.filter(x => Math.abs(x.total - answer.total) >= Math.max(10, answer.total * 0.2));
  const distractors = difficulty === 'hard' ? nearby.slice(0, 3) : difficulty === 'medium' ? shuffled(nearby.slice(0, 8), random).slice(0, 3) : shuffled(obvious.length >= 3 ? obvious : alternatives, random).slice(0, 3);
  const options = shuffled([answer, ...distractors], random).map((option, i) => ({ ...option, id: `option-${i}` }));
  return { number: completed + 1, item: goods[completed % goods.length], price: answer.total, options };
}

export type ChangeRound = Round & { paid: number; tender: string[] };
/** Customer payment always exceeds the price and uses real catalog denominations. */
export function createChangeRound(difficulty: Difficulty, played: number, catalog: readonly Denomination[], random = Math.random): ChangeRound {
  const ceiling = difficulty === 'easy' ? 500 : difficulty === 'medium' ? 2000 : 10000;
  // Leave room for an overpayment of at most five pieces, including coin-only drawers.
  const tenderCeiling = Math.max(...catalog.map(item => item.cents)) * 5 - Math.min(...catalog.map(item => item.cents));
  const round = createRound(difficulty, played, catalog, random, Math.min(ceiling, tenderCeiling));
  const drawer = practiceMoney(difficulty, played, catalog);
  const sorted = [...catalog].sort((a, b) => a.cents - b.cents);
  const larger = sorted.filter(item => item.cents > round.price);
  const note = larger.length ? larger[Math.min(larger.length - 1, difficulty !== 'easy' && random() < 0.3 ? 1 : 0)] : sorted[sorted.length - 1];
  const count = Math.floor(round.price / note.cents) + 1;
  const first = { paid: count * note.cents, tender: Array.from({ length: count }, () => note.id) };
  if (first.tender.length <= 5 && canMakeAmount(first.paid - round.price, drawer)) return { ...round, ...first };
  // A restricted drawer can lack the change for the nearest larger note (e.g. 20 from 50).
  const payments = sorted.flatMap(item => Array.from({ length: 5 }, (_, i) => ({ paid: item.cents * (i + 1), tender: Array.from({ length: i + 1 }, () => item.id) })))
    .filter(payment => payment.paid > round.price).sort((a, b) => a.paid - b.paid);
  const payment = payments.find(candidate => canMakeAmount(candidate.paid - round.price, drawer));
  if (!payment) throw new Error('No customer payment can be changed with this money.');
  return { ...round, ...payment };
}

/** Check exact change without assuming a greedy decomposition works for a restricted drawer. */
export function canMakeAmount(amount: number, catalog: readonly Denomination[]): boolean {
  if (!Number.isSafeInteger(amount) || amount < 0) return false;
  const values = catalog.map(item => item.cents).filter(value => value <= amount).sort((a, b) => b - a);
  if (amount === 0) return true;
  if (!values.length) return false;
  let remainder = amount;
  for (const value of values) remainder %= value;
  if (remainder === 0) return true;
  function gcd(a: number, b: number): number { return b ? gcd(b, a % b) : a; }
  const unit = values.reduce(gcd);
  if (amount % unit) return false;
  const goal = amount / unit, possible = new Uint8Array(goal + 1); possible[0] = 1;
  for (const value of values) for (let n = value / unit; n <= goal; n++) if (possible[n - value / unit]) possible[n] = 1;
  return possible[goal] === 1;
}
