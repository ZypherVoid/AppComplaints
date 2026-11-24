import type { Stats } from './stats';

export interface AchievementDef {
  key: string;
  name: string;
  description: string;
  icon: string;
  check: (s: Stats) => boolean;
}

const a = (key: string, icon: string, name: string, description: string, check: (s: Stats) => boolean): AchievementDef => ({
  key, icon, name, description, check,
});

export const ACHIEVEMENTS: AchievementDef[] = [
  // Task counts
  a('first_task', '🗡️', 'First Blood', 'Complete your first task', (s) => s.totalTasks >= 1),
  a('tasks_10', '📜', 'Apprentice', 'Complete 10 tasks', (s) => s.totalTasks >= 10),
  a('tasks_50', '🛡️', 'Journeyman', 'Complete 50 tasks', (s) => s.totalTasks >= 50),
  a('tasks_100', '⚔️', 'Centurion', 'Complete 100 tasks', (s) => s.totalTasks >= 100),
  a('tasks_500', '🏰', 'Warlord', 'Complete 500 tasks', (s) => s.totalTasks >= 500),
  a('tasks_1000', '🌋', 'Mythic', 'Complete 1,000 tasks', (s) => s.totalTasks >= 1000),
  // Streaks
  a('streak_3', '🔥', 'Kindling', 'Reach a 3-day streak', (s) => s.longestStreak >= 3),
  a('streak_7', '🔥', 'On Fire', 'Reach a 7-day streak', (s) => s.longestStreak >= 7),
  a('streak_14', '☄️', 'Unstoppable', 'Reach a 14-day streak', (s) => s.longestStreak >= 14),
  a('streak_30', '🌞', 'Habit Forged', 'Reach a 30-day streak', (s) => s.longestStreak >= 30),
  a('streak_100', '🌌', 'Eternal Flame', 'Reach a 100-day streak', (s) => s.longestStreak >= 100),
  // Difficulty
  a('first_epic', '🐲', 'Dragon Slayer', 'Complete your first Epic task', (s) => s.byDifficulty.epic >= 1),
  a('epic_10', '🏔️', 'Legendary Deeds', 'Complete 10 Epic tasks', (s) => s.byDifficulty.epic >= 10),
  a('hard_25', '🪨', 'Iron Will', 'Complete 25 Hard tasks', (s) => s.byDifficulty.hard >= 25),
  a('trivial_50', '🐜', 'Small Wins', 'Complete 50 Trivial tasks', (s) => s.byDifficulty.trivial >= 50),
  a('balanced', '⚖️', 'Well Rounded', 'Complete a task of every difficulty', (s) => Object.values(s.byDifficulty).every((n) => n > 0)),
  // Levels & ranks
  a('level_5', '⭐', 'Rising Star', 'Reach level 5', (s) => s.level >= 5),
  a('level_10', '🌟', 'Seasoned', 'Reach level 10', (s) => s.level >= 10),
  a('level_25', '✨', 'Veteran', 'Reach level 25', (s) => s.level >= 25),
  a('rank_silver', '🥈', 'Silver Lining', 'Reach Silver rank', (s) => s.rankIndex >= 1),
  a('rank_gold', '🥇', 'Golden', 'Reach Gold rank', (s) => s.rankIndex >= 2),
  a('rank_diamond', '💎', 'Unbreakable', 'Reach Diamond rank', (s) => s.rankIndex >= 4),
  a('rank_legend', '🐉', 'Living Legend', 'Reach Legend rank', (s) => s.rankIndex >= 6),
  a('xp_1000', '💰', 'Treasure Hunter', 'Earn 1,000 total XP', (s) => s.totalXp >= 1000),
  a('xp_10000', '👑', 'Dragon Hoard', 'Earn 10,000 total XP', (s) => s.totalXp >= 10000),
  // Combos & crits
  a('combo_3', '⚡', 'Chain Reaction', 'Reach a x1.2 combo', (s) => s.maxCombo >= 3),
  a('combo_5', '🌪️', 'Whirlwind', 'Reach a x1.4 combo', (s) => s.maxCombo >= 5),
  a('combo_10', '💥', 'Combo Master', 'Reach a x1.9 combo', (s) => s.maxCombo >= 10),
  a('first_crit', '🎯', 'Critical Hit!', 'Land your first critical hit', (s) => s.crits >= 1),
  a('crit_25', '🍀', 'Lucky Streak', 'Land 25 critical hits', (s) => s.crits >= 25),
  // Time of day
  a('early_bird', '🐦', 'Early Bird', 'Complete a task before 7am', (s) => s.earlyBird >= 1),
  a('night_owl', '🦉', 'Night Owl', 'Complete a task after 10pm', (s) => s.nightOwl >= 1),
  a('weekend_warrior', '🏕️', 'Weekend Warrior', 'Complete 10 tasks on weekends', (s) => s.weekendTasks >= 10),
  a('on_time_10', '⏰', 'Punctual', 'Finish 10 tasks by their due date', (s) => s.onTimeTasks >= 10),
  a('productive_day', '🚀', 'Productive Day', 'Complete 10 tasks in one day', (s) => s.maxTasksInDay >= 10),
  // Quests
  a('quest_first', '🗺️', 'Adventurer', 'Complete a daily quest', (s) => s.questsCompleted >= 1),
  a('quest_25', '🧭', 'Quest Seeker', 'Complete 25 daily quests', (s) => s.questsCompleted >= 25),
  a('perfect_day', '🏆', 'Perfect Day', 'Complete all 3 daily quests in one day', (s) => s.perfectQuestDays >= 1),
];

export function evaluateAchievements(stats: Stats, unlocked: Iterable<string>): string[] {
  const have = new Set(unlocked);
  return ACHIEVEMENTS.filter((d) => !have.has(d.key) && d.check(stats)).map((d) => d.key);
}

export const achievementByKey = (key: string) => ACHIEVEMENTS.find((d) => d.key === key);
