import { addDays, daysBetween, isoWeekKey } from './dates';

export interface StreakInfo {
  current: number; // 0 if the streak is broken
  longest: number;
  freezesLeft: number; // 0 or 1 for the current ISO week
  frozenDays: string[]; // missed days that were covered by a freeze
  lostStreak: number; // >0 when a streak just ended (show encouragement)
  doneToday: boolean;
}

/**
 * Derives the streak purely from the set of days the user completed something.
 * Missed days are covered automatically by a freeze (max 1 per ISO week).
 * Today never counts as missed: the user still has time.
 */
export function computeStreak(activeDays: string[], today: string): StreakInfo {
  const days = [...new Set(activeDays)].filter((d) => d <= today).sort();
  const usedWeeks = new Set<string>();
  const frozenDays: string[] = [];

  // Try to cover the missed days between two dates (exclusive) with freezes.
  const tryFreeze = (from: string, to: string): boolean => {
    const missed: string[] = [];
    for (let i = 1; i < daysBetween(from, to); i++) missed.push(addDays(from, i));
    const weeks = missed.map(isoWeekKey);
    // Each missed day needs its own week's freeze, and weeks must be unused.
    if (new Set(weeks).size !== weeks.length || weeks.some((w) => usedWeeks.has(w))) return false;
    weeks.forEach((w) => usedWeeks.add(w));
    frozenDays.push(...missed);
    return true;
  };

  let run = 0;
  let longest = 0;
  for (let i = 0; i < days.length; i++) {
    if (i === 0 || daysBetween(days[i - 1], days[i]) === 1 || tryFreeze(days[i - 1], days[i])) run++;
    else run = 1;
    longest = Math.max(longest, run);
  }

  const last = days[days.length - 1];
  let current = run;
  let lostStreak = 0;
  if (last && last !== today && daysBetween(last, today) > 1 && !tryFreeze(last, today)) {
    lostStreak = run;
    current = 0;
  }

  return {
    current,
    longest,
    freezesLeft: usedWeeks.has(isoWeekKey(today)) ? 0 : 1,
    frozenDays,
    lostStreak,
    doneToday: last === today,
  };
}
