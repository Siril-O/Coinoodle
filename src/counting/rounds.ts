export type Difficulty = 'easy' | 'medium' | 'hard';
export type Denomination = { id: string; cents: number; kind: 'coin' | 'bill' };
export type Payment = { id: string; pieces: string[]; total: number };
export type GoodsId = 'teddy' | 'car' | 'cupcake' | 'crayons' | 'book' | 'ball' | 'dinosaur' | 'kite';
export type Round = { number: number; item: { name: string; picture: GoodsId }; price: number; options: Payment[] };
export const difficulties: { id: Difficulty; label: string; detail: string }[] = [
  { id: 'easy', label: 'Easy', detail: 'Small prices · familiar values' },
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
/** Levels change values and distractor similarity, never fix the number of bills or coins. */
export function createRound(difficulty: Difficulty, completed: number, catalog: readonly Denomination[], random = Math.random, amountCeiling?: number): Round {
  const ceiling = amountCeiling ?? (difficulty === 'easy' ? 500 : difficulty === 'medium' ? 1000 : 2500);
  const allowed = catalog.filter(x => x.cents <= ceiling && (difficulty === 'hard' || x.cents >= 5));
  const mode = completed % 3; // Alternate whole-unit, cent, and mixed amounts in every currency.
  const candidates: { pieces: string[]; total: number }[] = [];
  function collect(start: number, pieces: string[], total: number, bills: number, coins: number) {
    if (pieces.length && (mode === 0 ? coins === 0 : mode === 1 ? bills === 0 : bills > 0 && coins > 0)) {
      candidates.push({ pieces, total });
    }
    if (pieces.length === 5) return;
    for (let i = start; i < allowed.length; i++) {
      const money = allowed[i];
      if (total + money.cents > ceiling || (mode === 0 && money.cents < 100) || (mode === 1 && money.cents >= 100)) continue;
      collect(i, [...pieces, money.id], total + money.cents, bills + Number(money.cents >= 100), coins + Number(money.cents < 100));
    }
  }
  collect(0, [], 0, 0, 0);
  const unique = [...new Map(shuffled(candidates, random).map(option => [option.total, option])).values()];
  if (unique.length < 4) throw new Error('At least four different payment totals are required.');
  const answer = unique[Math.floor(random() * unique.length)];
  const alternatives = unique.filter(x => x.total !== answer.total);
  const nearby = alternatives.sort((a, b) => Math.abs(a.total - answer.total) - Math.abs(b.total - answer.total));
  const obvious = alternatives.filter(x => Math.abs(x.total - answer.total) >= Math.max(10, answer.total * 0.2));
  const distractors = difficulty === 'hard' ? nearby.slice(0, 3) : difficulty === 'medium' ? shuffled(nearby.slice(0, 8), random).slice(0, 3) : shuffled(obvious.length >= 3 ? obvious : alternatives, random).slice(0, 3);
  const options = shuffled([answer, ...distractors], random).map((option, i) => ({ ...option, id: `option-${i}` }));
  return { number: completed + 1, item: goods[completed % goods.length], price: answer.total, options };
}
