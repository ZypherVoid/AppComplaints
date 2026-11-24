import { describe, expect, it } from 'vitest';
import { comboMultiplier, computeStreak, nextCombo } from '../src';

describe('streak', () => {
  it('empty history', () => {
    expect(computeStreak([], '2026-11-24')).toMatchObject({ current: 0, longest: 0, freezesLeft: 1, lostStreak: 0 });
  });

  it('counts consecutive days, today is not yet missed', () => {
    const s = computeStreak(['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23'], '2026-11-24');
    expect(s).toMatchObject({ current: 4, longest: 4, doneToday: false, lostStreak: 0 });
    expect(computeStreak(['2026-11-23', '2026-11-24'], '2026-11-24')).toMatchObject({ current: 2, doneToday: true });
  });

  it('a freeze covers one missed day per week', () => {
    // Mon 23 active, Tue 24 missed, Wed 25 active
    const s = computeStreak(['2026-11-22', '2026-11-23', '2026-11-25'], '2026-11-25');
    expect(s.current).toBe(3);
    expect(s.frozenDays).toEqual(['2026-11-24']);
    expect(s.freezesLeft).toBe(0);
  });

  it('two missed days in the same week break the streak', () => {
    const s = computeStreak(['2026-11-22', '2026-11-23', '2026-11-26'], '2026-11-26');
    expect(s.current).toBe(1);
    expect(s.longest).toBe(2);
  });

  it('freeze refills each ISO week', () => {
    // missed Tue 17 (week 47) and Tue 24 (week 48)
    const days = ['2026-11-16', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23', '2026-11-25'];
    const s = computeStreak(days, '2026-11-25');
    expect(s.current).toBe(8);
    expect(s.frozenDays).toEqual(['2026-11-17', '2026-11-24']);
  });

  it('reports a lost streak (for encouragement) when the gap is too big', () => {
    const s = computeStreak(['2026-11-18', '2026-11-19', '2026-11-20'], '2026-11-24');
    expect(s).toMatchObject({ current: 0, lostStreak: 3, longest: 3 });
  });

  it('yesterday missed is auto-covered by an unused freeze', () => {
    const s = computeStreak(['2026-11-21', '2026-11-22'], '2026-11-24');
    expect(s).toMatchObject({ current: 2, lostStreak: 0, freezesLeft: 0 });
  });
});

describe('combo', () => {
  const t0 = new Date('2026-11-24T10:00:00Z');
  it('builds within 30 minutes and resets after', () => {
    expect(nextCombo(null, t0)).toBe(1);
    expect(nextCombo({ at: t0.toISOString(), combo: 1 }, new Date(t0.getTime() + 29 * 60_000))).toBe(2);
    expect(nextCombo({ at: t0.toISOString(), combo: 2 }, new Date(t0.getTime() + 30 * 60_000))).toBe(3);
    expect(nextCombo({ at: t0.toISOString(), combo: 5 }, new Date(t0.getTime() + 31 * 60_000))).toBe(1);
  });
  it('multiplier is x1.0, x1.1, x1.2 ... capped at x2', () => {
    expect(comboMultiplier(1)).toBe(1);
    expect(comboMultiplier(2)).toBe(1.1);
    expect(comboMultiplier(3)).toBe(1.2);
    expect(comboMultiplier(50)).toBe(2);
  });
});
