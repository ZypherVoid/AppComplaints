import { describe, expect, it } from 'vitest';
import { computeAward, DIFFICULTY_XP, isCritical, streakMultiplier } from '../src';

describe('xp', () => {
  it('maps difficulty to points', () => {
    expect(DIFFICULTY_XP).toEqual({ trivial: 5, easy: 10, medium: 25, hard: 50, epic: 100 });
  });

  it('streak multiplier is +5%/day capped at +50%', () => {
    expect(streakMultiplier(0)).toBe(1);
    expect(streakMultiplier(1)).toBeCloseTo(1.05);
    expect(streakMultiplier(4)).toBeCloseTo(1.2);
    expect(streakMultiplier(10)).toBeCloseTo(1.5);
    expect(streakMultiplier(365)).toBeCloseTo(1.5);
  });

  it('combines multipliers and rounds', () => {
    expect(computeAward({ base: 25, streak: 0, comboMultiplier: 1, crit: false })).toBe(25);
    expect(computeAward({ base: 25, streak: 2, comboMultiplier: 1, crit: false })).toBe(28); // 27.5
    expect(computeAward({ base: 100, streak: 10, comboMultiplier: 1.2, crit: true })).toBe(360);
  });

  it('crit is deterministic and ~10%', () => {
    expect(isCritical('abc')).toBe(isCritical('abc'));
    let crits = 0;
    for (let i = 0; i < 10_000; i++) if (isCritical(`task-${i}`)) crits++;
    expect(crits / 10_000).toBeGreaterThan(0.08);
    expect(crits / 10_000).toBeLessThan(0.12);
  });
});
