import type { Difficulty } from './types';

export const DIFFICULTY_XP: Record<Difficulty, number> = {
  trivial: 5,
  easy: 10,
  medium: 25,
  hard: 50,
  epic: 100,
};

export const DIFFICULTIES = Object.keys(DIFFICULTY_XP) as Difficulty[];

export const STREAK_BONUS_PER_DAY = 0.05;
export const STREAK_BONUS_CAP = 0.5;
export const CRIT_CHANCE = 0.1;
export const CRIT_MULTIPLIER = 2;

/** +5% per streak day, capped at +50%. Returns e.g. 1.25. */
export function streakMultiplier(streak: number): number {
  return 1 + Math.min(Math.max(streak, 0) * STREAK_BONUS_PER_DAY, STREAK_BONUS_CAP);
}

/** FNV-1a + murmur finalizer -> [0, 1). */
export function hash01(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // murmur3 finalizer for better distribution on similar strings
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * Crit is deterministic per task id, so un-checking and re-checking
 * a task can't be used to re-roll for a crit.
 */
export function isCritical(taskId: string): boolean {
  return hash01(`crit:${taskId}`) < CRIT_CHANCE;
}

export interface AwardInput {
  base: number;
  streak: number;
  comboMultiplier: number;
  crit: boolean;
}

export function computeAward({ base, streak, comboMultiplier, crit }: AwardInput): number {
  const total = base * streakMultiplier(streak) * comboMultiplier * (crit ? CRIT_MULTIPLIER : 1);
  return Math.round(total);
}
