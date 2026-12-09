import { createRound, type Denomination, type Difficulty } from '../counting/rounds';
export function createShopRound(difficulty: Difficulty, played: number, catalog: readonly Denomination[], random = Math.random) {
  const ceiling = difficulty === 'easy' ? 500 : difficulty === 'medium' ? 10000 : 50000;
  return createRound(difficulty, played, catalog, random, ceiling);
}
