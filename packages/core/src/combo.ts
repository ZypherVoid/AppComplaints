export const COMBO_WINDOW_MS = 30 * 60 * 1000;
export const COMBO_MAX_MULTIPLIER = 2;

/** Combo count for a completion at `now`, given the previous completion. */
export function nextCombo(prev: { at: string; combo: number } | null, now: Date): number {
  if (!prev) return 1;
  const gap = now.getTime() - new Date(prev.at).getTime();
  return gap >= 0 && gap <= COMBO_WINDOW_MS ? prev.combo + 1 : 1;
}

/** x1.0, x1.1, x1.2 ... capped at x2.0. */
export function comboMultiplier(combo: number): number {
  return Math.min(Math.round((1 + 0.1 * (Math.max(combo, 1) - 1)) * 10) / 10, COMBO_MAX_MULTIPLIER);
}
