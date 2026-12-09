import { practiceMoney, type Denomination, type Difficulty } from '../counting/rounds.ts';

export type Relation = '<' | '=' | '>';
export type MoneyGroup = { pieces: string[]; total: number };
export type Comparison = { left: MoneyGroup; right: MoneyGroup };
export function compareAmounts(left: number, right: number): Relation { return left < right ? '<' : left > right ? '>' : '='; }

/** Balance less/equal/more questions, with different combinations for equal amounts where possible. */
export function createComparison(difficulty: Difficulty, completed: number, catalog: readonly Denomination[], random = Math.random): Comparison {
  const easy = difficulty === 'easy';
  const practice = practiceMoney(difficulty, completed, catalog);
  const smallest = Math.min(...practice.map(item => item.cents));
  const ceiling = Math.max(easy ? completed < 12 ? 300 : completed < 24 ? 50 : 300 : difficulty === 'medium' ? 2000 : 50000, smallest * 3);
  const allowed = practice.filter(item => item.cents <= (easy ? ceiling : difficulty === 'medium' ? Math.max(1000, smallest * 3) : ceiling));
  const variants = new Map<number, MoneyGroup[]>();
  const maxPieces = easy ? 3 : difficulty === 'medium' ? 4 : 5;
  function collect(start: number, pieces: string[], total: number) {
    if (pieces.length) {
      const entries = variants.get(total) ?? [];
      if (entries.length < 3) { entries.push({ pieces, total }); variants.set(total, entries); }
    }
    if (pieces.length === maxPieces) return;
    for (let i = start; i < allowed.length; i++) {
      if (total + allowed[i].cents <= ceiling) collect(i, [...pieces, allowed[i].id], total + allowed[i].cents);
    }
  }
  collect(0, [], 0);
  const totals = [...variants.keys()].sort((a, b) => a - b);
  if (totals.length < 2) throw new Error('Comparison needs at least two amounts.');
  const pick = <T,>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
  const relation: Relation = (['<', '=', '>'] as const)[completed % 3];
  if (relation === '=') {
    const varied = totals.filter(total => variants.get(total)!.length > 1);
    const groups = variants.get(pick(varied.length ? varied : totals))!;
    return { left: groups[0], right: groups[groups.length - 1] };
  }
  const index = Math.floor(random() * (totals.length - 1));
  const lower = totals[index];
  const larger = totals.slice(index + 1, difficulty === 'hard' ? index + 4 : undefined);
  const low = pick(variants.get(lower)!);
  const high = pick(variants.get(pick(larger))!);
  return relation === '<' ? { left: low, right: high } : { left: high, right: low };
}

export function validComparison(value: unknown, catalog: readonly Denomination[], difficulty: Difficulty): value is Comparison {
  if (!value || typeof value !== 'object') return false;
  const question = value as Comparison;
  const values = new Map(catalog.map(item => [item.id, item.cents]));
  const limit = difficulty === 'easy' ? 3 : difficulty === 'medium' ? 4 : 5;
  return [question.left, question.right].every(group => group && Array.isArray(group.pieces) && group.pieces.length > 0 && group.pieces.length <= limit
    && group.pieces.every(id => typeof id === 'string' && values.has(id)) && Number.isSafeInteger(group.total) && group.total > 0 && group.total <= 500000
    && group.pieces.reduce((sum, id) => sum + values.get(id)!, 0) === group.total);
}
