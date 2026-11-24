import { hash01 } from './xp';
import { localDateKey } from './dates';
import type { DailyQuest, QuestType, Task } from './types';

interface QuestTemplate {
  type: QuestType;
  targets: number[];
  bonusXp: number;
  label: (target: number) => string;
}

export const QUEST_TEMPLATES: QuestTemplate[] = [
  { type: 'complete_n', targets: [3, 5], bonusXp: 30, label: (n) => `Complete ${n} tasks` },
  { type: 'complete_hard', targets: [1, 2], bonusXp: 50, label: (n) => `Finish ${n} Hard+ task${n > 1 ? 's' : ''}` },
  { type: 'complete_epic', targets: [1], bonusXp: 75, label: () => 'Conquer an Epic task' },
  { type: 'before_9am', targets: [1], bonusXp: 25, label: () => 'Complete a task before 9am' },
  { type: 'earn_xp', targets: [100, 150], bonusXp: 40, label: (n) => `Earn ${n} XP` },
  { type: 'combo', targets: [3], bonusXp: 35, label: () => 'Hit a x1.2 combo' },
  { type: 'medium_plus', targets: [2, 3], bonusXp: 40, label: (n) => `Complete ${n} Medium+ tasks` },
  { type: 'on_time', targets: [2], bonusXp: 30, label: (n) => `Finish ${n} tasks on or before their due date` },
];

export function questLabel(q: Pick<DailyQuest, 'type' | 'target'>): string {
  return QUEST_TEMPLATES.find((t) => t.type === q.type)!.label(q.target);
}

/** 3 distinct quests, deterministic per (seed, date) so every device agrees. */
export function generateDailyQuests(date: string, seed: string): DailyQuest[] {
  const pool = [...QUEST_TEMPLATES];
  const picked: DailyQuest[] = [];
  for (let i = 0; i < 3; i++) {
    const idx = Math.floor(hash01(`${seed}:${date}:${i}`) * pool.length);
    const t = pool.splice(idx, 1)[0];
    const target = t.targets[Math.floor(hash01(`${seed}:${date}:${i}:t`) * t.targets.length)];
    picked.push({
      id: `${date}-${t.type}`,
      date,
      type: t.type,
      target,
      progress: 0,
      completed: false,
      bonusXp: t.bonusXp,
    });
  }
  return picked;
}

const rank = { trivial: 0, easy: 1, medium: 2, hard: 3, epic: 4 } as const;

/**
 * Recomputes quest progress from the tasks completed on the quest's day.
 * Being derived means un-checking a task also rolls back quest progress.
 */
export function evaluateQuest(quest: DailyQuest, tasks: Task[]): DailyQuest {
  const done = tasks
    .filter((t) => t.completedAt && !t.deleted && localDateKey(new Date(t.completedAt)) === quest.date)
    .sort((a, b) => a.completedAt!.localeCompare(b.completedAt!));

  let progress = 0;
  switch (quest.type) {
    case 'complete_n':
      progress = done.length;
      break;
    case 'complete_hard':
      progress = done.filter((t) => rank[t.difficulty] >= rank.hard).length;
      break;
    case 'complete_epic':
      progress = done.filter((t) => t.difficulty === 'epic').length;
      break;
    case 'medium_plus':
      progress = done.filter((t) => rank[t.difficulty] >= rank.medium).length;
      break;
    case 'before_9am':
      progress = done.filter((t) => new Date(t.completedAt!).getHours() < 9).length;
      break;
    case 'earn_xp':
      progress = done.reduce((s, t) => s + (t.xpAwarded ?? 0), 0);
      break;
    case 'combo':
      progress = done.reduce((m, t) => Math.max(m, t.combo ?? 1), 0);
      break;
    case 'on_time':
      progress = done.filter((t) => t.dueDate && quest.date <= t.dueDate).length;
      break;
  }
  return { ...quest, progress: Math.min(progress, quest.target), completed: progress >= quest.target };
}
