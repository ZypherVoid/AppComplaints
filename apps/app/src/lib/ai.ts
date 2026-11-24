import type { Difficulty } from '@questlog/core';
import { supabase } from './supabase';

/**
 * Suggests a difficulty for a task title. Uses the `estimate-difficulty` Supabase
 * Edge Function (which holds the LLM API key server-side); falls back to a tiny
 * keyword heuristic when offline or not configured.
 */
export async function estimateDifficulty(title: string): Promise<{ difficulty: Difficulty; source: 'ai' | 'offline' }> {
  if (supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('estimate-difficulty', { body: { title } });
      if (!error && data?.difficulty) return { difficulty: data.difficulty, source: 'ai' };
    } catch {}
  }
  return { difficulty: heuristic(title), source: 'offline' };
}

function heuristic(title: string): Difficulty {
  const t = title.toLowerCase();
  if (/(launch|migrate|thesis|move house|build|write a book|rewrite)/.test(t)) return 'epic';
  if (/(report|presentation|study|exam|deep clean|taxes|refactor|workout|run \d+)/.test(t)) return 'hard';
  if (/(meeting|groceries|laundry|cook|review|gym|clean)/.test(t)) return 'medium';
  if (/(email|call|pay|book|order|text|reply)/.test(t)) return 'easy';
  return t.split(/\s+/).length <= 2 ? 'trivial' : 'easy';
}
