import { describe, expect, it } from 'vitest';
import { levelFromXp, rankForLevel, totalXpForLevel, xpForLevel } from '../src';

describe('levels', () => {
  it('xp for level n = round(100 * n^1.5)', () => {
    expect(xpForLevel(1)).toBe(100);
    expect(xpForLevel(2)).toBe(283);
    expect(xpForLevel(3)).toBe(520);
    expect(xpForLevel(10)).toBe(3162);
  });

  it('computes level and progress from total xp', () => {
    expect(levelFromXp(0)).toEqual({ level: 1, xpIntoLevel: 0, xpForNext: 100, progress: 0 });
    expect(levelFromXp(99).level).toBe(1);
    expect(levelFromXp(100)).toMatchObject({ level: 2, xpIntoLevel: 0, xpForNext: 283 });
    expect(levelFromXp(383)).toMatchObject({ level: 3, xpIntoLevel: 0 });
    const mid = levelFromXp(100 + 141);
    expect(mid.progress).toBeCloseTo(141 / 283);
  });

  it('totalXpForLevel is consistent with levelFromXp', () => {
    for (const lvl of [2, 5, 13, 30]) {
      expect(levelFromXp(totalXpForLevel(lvl)).level).toBe(lvl);
      expect(levelFromXp(totalXpForLevel(lvl) - 1).level).toBe(lvl - 1);
    }
  });

  it('assigns a new rank every 5 levels', () => {
    expect(rankForLevel(1).name).toBe('Bronze');
    expect(rankForLevel(4).name).toBe('Bronze');
    expect(rankForLevel(5).name).toBe('Silver');
    expect(rankForLevel(10).name).toBe('Gold');
    expect(rankForLevel(15).name).toBe('Platinum');
    expect(rankForLevel(20).name).toBe('Diamond');
    expect(rankForLevel(25).name).toBe('Master');
    expect(rankForLevel(30).name).toBe('Legend');
    expect(rankForLevel(99).name).toBe('Legend');
  });
});
