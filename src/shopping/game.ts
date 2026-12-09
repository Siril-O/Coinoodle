import type { Difficulty } from '../counting/rounds';

export const GAME_LENGTH = 10;
export type Game = { solved: number; firstTry: number; extraTries: number; roundTries: number };
export function newGame(): Game { return { solved: 0, firstTry: 0, extraTries: 0, roundTries: 0 }; }
export function recordTry(game: Game, correct: boolean): Game {
  if (game.solved >= GAME_LENGTH) return game;
  return correct
    ? { ...game, solved: game.solved + 1, firstTry: game.firstTry + Number(game.roundTries === 0), roundTries: 0 }
    : { ...game, extraTries: game.extraTries + 1, roundTries: game.roundTries + 1 };
}
export function gameScore(game: Game): number { return Math.round(game.firstTry / GAME_LENGTH * 100); }
export function nextDifficulty(game: Game, difficulty: Difficulty): Difficulty | null {
  if (game.solved !== GAME_LENGTH || gameScore(game) <= 80) return null;
  return difficulty === 'easy' ? 'medium' : difficulty === 'medium' ? 'hard' : null;
}
export function restoreGame(value: unknown): Game {
  if (!value || typeof value !== 'object') return newGame();
  const game = value as Game;
  if (![game.solved, game.firstTry, game.extraTries, game.roundTries].every(n => Number.isSafeInteger(n) && n >= 0)
    || game.solved > GAME_LENGTH || game.firstTry > game.solved || game.roundTries > game.extraTries
    || game.solved - game.firstTry > game.extraTries - game.roundTries
    || (game.solved === GAME_LENGTH && game.roundTries !== 0)) return newGame();
  return { solved: game.solved, firstTry: game.firstTry, extraTries: game.extraTries, roundTries: game.roundTries };
}

export type SavedQuestion = { number: number; price: number; item: { name: string; picture: string }; paid?: number; tender?: string[] };
export function validQuestion(value: unknown, expected: SavedQuestion, catalog: readonly { id: string; cents: number }[], change: boolean): value is SavedQuestion {
  if (!value || typeof value !== 'object') return false;
  const question = value as SavedQuestion;
  if (question.number !== expected.number || question.item?.picture !== expected.item.picture || question.item?.name !== expected.item.name
    || !Number.isSafeInteger(question.price) || question.price <= 0 || question.price > 500000) return false;
  if (!change) return true;
  const values = Object.fromEntries(catalog.map(item => [item.id, item.cents]));
  return Number.isSafeInteger(question.paid) && question.paid! > question.price && Array.isArray(question.tender)
    && question.tender.length > 0 && question.tender.length <= 5 && question.tender.every(id => typeof id === 'string' && Object.hasOwn(values, id))
    && question.tender.reduce((sum, id) => sum + values[id], 0) === question.paid;
}

export function validCountingQuestion(value: unknown, expected: SavedQuestion, catalog: readonly { id: string; cents: number }[]): value is import('../counting/rounds').Round {
  if (!validQuestion(value, expected, catalog, false)) return false;
  const question = value as import('../counting/rounds').Round;
  const values = Object.fromEntries(catalog.map(item => [item.id, item.cents]));
  if (!Array.isArray(question.options) || question.options.length !== 4) return false;
  if (!question.options.every(option => option && typeof option.id === 'string' && Array.isArray(option.pieces) && option.pieces.length > 0 && option.pieces.length <= 5
    && option.pieces.every(id => typeof id === 'string' && Object.hasOwn(values, id)) && Number.isSafeInteger(option.total)
    && option.pieces.reduce((sum, id) => sum + values[id], 0) === option.total)) return false;
  return new Set(question.options.map(option => option.id)).size === 4 && new Set(question.options.map(option => option.total)).size === 4
    && question.options.filter(option => option.total === question.price).length === 1;
}
