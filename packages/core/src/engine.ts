import { evaluateAchievements } from './achievements';
import { comboMultiplier, nextCombo } from './combo';
import { localDateKey } from './dates';
import { levelFromXp, type LevelInfo } from './levels';
import { evaluateQuest, generateDailyQuests } from './quests';
import { rankForLevel, type Rank } from './ranks';
import { completedTasks, computeStats, totalXp } from './stats';
import { computeStreak, type StreakInfo } from './streak';
import type { DailyQuest, Difficulty, Task, UnlockedAchievement } from './types';
import { computeAward, DIFFICULTY_XP, isCritical } from './xp';

export interface GameState {
  tasks: Task[];
  quests: DailyQuest[];
  achievements: UnlockedAchievement[];
  seed: string; // user id, makes daily quests deterministic across devices
}

export interface Profile {
  xp: number;
  level: LevelInfo;
  rank: Rank;
  streak: StreakInfo;
}

export type GameEvent =
  | { type: 'xp'; taskId: string; amount: number; crit: boolean; combo: number }
  | { type: 'xpLost'; taskId: string; amount: number }
  | { type: 'levelUp'; level: number }
  | { type: 'rankUp'; rank: Rank }
  | { type: 'achievement'; key: string }
  | { type: 'questComplete'; questId: string; bonusXp: number };

/** Everything about the player is derived from records, which makes sync conflict-free. */
export function deriveProfile(state: Pick<GameState, 'tasks' | 'quests'>, today: string): Profile {
  const xp = totalXp(state.tasks, state.quests);
  const level = levelFromXp(xp);
  const days = completedTasks(state.tasks).map((t) => localDateKey(new Date(t.completedAt!)));
  return { xp, level, rank: rankForLevel(level.level), streak: computeStreak(days, today) };
}

export function createTask(
  input: { id: string; title: string; difficulty: Difficulty; notes?: string | null; dueDate?: string | null },
  now: Date,
): Task {
  const ts = now.toISOString();
  return { ...input, xpValue: DIFFICULTY_XP[input.difficulty], xpAwarded: 0, createdAt: ts, updatedAt: ts };
}

/** Marks a task complete and stamps the XP it earned (streak x combo x crit). */
export function completeTask(tasks: Task[], taskId: string, now: Date): Task {
  const task = tasks.find((t) => t.id === taskId);
  if (!task) throw new Error(`Unknown task ${taskId}`);
  if (task.completedAt) return task;

  const others = completedTasks(tasks).filter((t) => t.id !== taskId);
  const today = localDateKey(now);
  const days = others.map((t) => localDateKey(new Date(t.completedAt!)));
  const streak = computeStreak([...days, today], today).current;

  const prev = others.reduce<Task | null>((p, t) => (!p || t.completedAt! > p.completedAt! ? t : p), null);
  const combo = nextCombo(prev ? { at: prev.completedAt!, combo: prev.combo ?? 1 } : null, now);
  const crit = isCritical(task.id);
  const xpAwarded = computeAward({ base: task.xpValue, streak, comboMultiplier: comboMultiplier(combo), crit });

  const ts = now.toISOString();
  return { ...task, completedAt: ts, xpAwarded, crit, combo, updatedAt: ts };
}

/** Un-checking removes exactly the XP that was awarded. */
export function uncompleteTask(task: Task, now: Date): Task {
  return { ...task, completedAt: null, xpAwarded: 0, crit: false, combo: undefined, updatedAt: now.toISOString() };
}

/** Ensure today's 3 quests exist and all quest progress matches the tasks. */
export function syncQuests(state: GameState, today: string): DailyQuest[] {
  const quests = state.quests.some((q) => q.date === today)
    ? state.quests
    : [...state.quests, ...generateDailyQuests(today, state.seed)];
  return quests.map((q) => evaluateQuest(q, state.tasks));
}

export interface ApplyResult {
  state: GameState;
  profile: Profile;
  events: GameEvent[];
}

/**
 * Takes the previous state and a new task list, recomputes quests,
 * unlocks achievements and returns the events the UI should celebrate.
 */
export function applyTasks(prev: GameState, tasks: Task[], now: Date): ApplyResult {
  const today = localDateKey(now);
  const before = deriveProfile(prev, today);
  const quests = syncQuests({ ...prev, tasks }, today);
  const next: GameState = { ...prev, tasks, quests };
  const after = deriveProfile(next, today);
  const events: GameEvent[] = [];

  const prevById = new Map(prev.tasks.map((t) => [t.id, t]));
  for (const t of tasks) {
    const old = prevById.get(t.id);
    if (t.completedAt && !old?.completedAt)
      events.push({ type: 'xp', taskId: t.id, amount: t.xpAwarded ?? 0, crit: !!t.crit, combo: t.combo ?? 1 });
    if (!t.completedAt && old?.completedAt)
      events.push({ type: 'xpLost', taskId: t.id, amount: old.xpAwarded ?? 0 });
  }

  const prevQuest = new Map(prev.quests.map((q) => [q.id, q]));
  for (const q of quests)
    if (q.completed && !prevQuest.get(q.id)?.completed)
      events.push({ type: 'questComplete', questId: q.id, bonusXp: q.bonusXp });

  if (after.level.level > before.level.level) events.push({ type: 'levelUp', level: after.level.level });
  if (after.rank.minLevel > before.rank.minLevel) events.push({ type: 'rankUp', rank: after.rank });

  const stats = computeStats(tasks, quests, today);
  const unlocked = evaluateAchievements(stats, prev.achievements.map((a) => a.key));
  for (const key of unlocked) events.push({ type: 'achievement', key });
  next.achievements = [...prev.achievements, ...unlocked.map((key) => ({ key, unlockedAt: now.toISOString() }))];

  return { state: next, profile: after, events };
}

const diffRank = { trivial: 0, easy: 1, medium: 2, hard: 3, epic: 4 } as const;

/** Open tasks for widgets: overdue/due-today first, then by due date, then hardest first. */
export function topTasks(tasks: Task[], today: string, n = 3): Task[] {
  return tasks
    .filter((t) => !t.completedAt && !t.deleted)
    .sort((a, b) => {
      const da = a.dueDate ?? '9999-12-31', db = b.dueDate ?? '9999-12-31';
      const ua = da <= today ? 0 : 1, ub = db <= today ? 0 : 1;
      return ua - ub || da.localeCompare(db) || diffRank[b.difficulty] - diffRank[a.difficulty];
    })
    .slice(0, n);
}
