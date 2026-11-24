export type Difficulty = 'trivial' | 'easy' | 'medium' | 'hard' | 'epic';

export interface Task {
  id: string;
  title: string;
  notes?: string | null;
  difficulty: Difficulty;
  xpValue: number; // base XP from difficulty
  dueDate?: string | null; // 'YYYY-MM-DD'
  completedAt?: string | null; // ISO timestamp
  xpAwarded?: number; // actual XP granted (after multipliers); 0 when not completed
  crit?: boolean;
  combo?: number;
  createdAt: string;
  updatedAt: string;
  deleted?: boolean;
}

export type QuestType =
  | 'complete_n'
  | 'complete_hard'
  | 'complete_epic'
  | 'before_9am'
  | 'earn_xp'
  | 'combo'
  | 'medium_plus'
  | 'on_time';

export interface DailyQuest {
  id: string;
  date: string; // 'YYYY-MM-DD'
  type: QuestType;
  target: number;
  progress: number;
  completed: boolean;
  bonusXp: number;
  updatedAt?: string;
}

export interface UnlockedAchievement {
  key: string;
  unlockedAt: string;
}
