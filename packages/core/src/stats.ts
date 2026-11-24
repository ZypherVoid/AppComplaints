import { localDateKey } from './dates';
import { levelFromXp } from './levels';
import { rankIndex } from './ranks';
import { computeStreak } from './streak';
import type { DailyQuest, Difficulty, Task } from './types';

export interface Stats {
  totalTasks: number;
  totalXp: number;
  level: number;
  rankIndex: number;
  byDifficulty: Record<Difficulty, number>;
  xpPerDay: Record<string, number>;
  currentStreak: number;
  longestStreak: number;
  maxCombo: number;
  crits: number;
  earlyBird: number; // before 7am
  nightOwl: number; // 10pm or later
  weekendTasks: number;
  questsCompleted: number;
  perfectQuestDays: number;
  onTimeTasks: number;
  maxTasksInDay: number;
}

export const completedTasks = (tasks: Task[]) => tasks.filter((t) => t.completedAt && !t.deleted);

export function totalXp(tasks: Task[], quests: DailyQuest[]): number {
  return (
    completedTasks(tasks).reduce((s, t) => s + (t.xpAwarded ?? 0), 0) +
    quests.filter((q) => q.completed).reduce((s, q) => s + q.bonusXp, 0)
  );
}

export function computeStats(tasks: Task[], quests: DailyQuest[], today: string): Stats {
  const done = completedTasks(tasks);
  const byDifficulty: Record<Difficulty, number> = { trivial: 0, easy: 0, medium: 0, hard: 0, epic: 0 };
  const xpPerDay: Record<string, number> = {};
  const perDay: Record<string, number> = {};
  let maxCombo = 0, crits = 0, earlyBird = 0, nightOwl = 0, weekendTasks = 0, onTimeTasks = 0;

  for (const t of done) {
    const at = new Date(t.completedAt!);
    const day = localDateKey(at);
    byDifficulty[t.difficulty]++;
    xpPerDay[day] = (xpPerDay[day] ?? 0) + (t.xpAwarded ?? 0);
    perDay[day] = (perDay[day] ?? 0) + 1;
    maxCombo = Math.max(maxCombo, t.combo ?? 1);
    if (t.crit) crits++;
    if (at.getHours() < 7) earlyBird++;
    if (at.getHours() >= 22) nightOwl++;
    if (at.getDay() === 0 || at.getDay() === 6) weekendTasks++;
    if (t.dueDate && day <= t.dueDate) onTimeTasks++;
  }

  const questDays: Record<string, number> = {};
  for (const q of quests.filter((q) => q.completed)) {
    xpPerDay[q.date] = (xpPerDay[q.date] ?? 0) + q.bonusXp;
    questDays[q.date] = (questDays[q.date] ?? 0) + 1;
  }

  const xp = totalXp(tasks, quests);
  const level = levelFromXp(xp).level;
  const streak = computeStreak(Object.keys(perDay), today);

  return {
    totalTasks: done.length,
    totalXp: xp,
    level,
    rankIndex: rankIndex(level),
    byDifficulty,
    xpPerDay,
    currentStreak: streak.current,
    longestStreak: streak.longest,
    maxCombo,
    crits,
    earlyBird,
    nightOwl,
    weekendTasks,
    questsCompleted: quests.filter((q) => q.completed).length,
    perfectQuestDays: Object.values(questDays).filter((n) => n >= 3).length,
    onTimeTasks,
    maxTasksInDay: Math.max(0, ...Object.values(perDay)),
  };
}
