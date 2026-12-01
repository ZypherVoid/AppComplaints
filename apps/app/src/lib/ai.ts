import type { Difficulty } from '@questlog/core';
import { supabase } from './supabase';

/**
 * Suggests a difficulty for a task title. Uses the `estimate-difficulty` Supabase
 * Edge Function (which holds the LLM API key server-side); falls back to a tiny
 * keyword heuristic when offline or not configured.
 */
export async function estimateDifficulty(
  title: string,
): Promise<{ difficulty: Difficulty; source: 'ai' | 'offline'; reason?: string }> {
  let reason = 'Supabase is not configured (.env missing)';
  if (supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('estimate-difficulty', { body: { title } });
      if (!error && data?.difficulty) return { difficulty: data.difficulty, source: 'ai' };
      reason = error ? await describeError(error) : 'unexpected response from the AI function';
    } catch (e: any) {
      reason = e?.message ?? 'network error';
    }
  }
  return { difficulty: heuristic(title), source: 'offline', reason };
}

/** Turns a functions.invoke error into a short, readable reason. */
async function describeError(error: any): Promise<string> {
  const res: Response | undefined = error?.context;
  if (res && typeof res.status === 'number') {
    let body = '';
    try {
      const j = await res.clone().json();
      body = j?.error ?? j?.msg ?? j?.message ?? '';
    } catch {}
    if (res.status === 404) return 'AI function not found (deploy estimate-difficulty)';
    if (res.status === 401) return `not authorized (${body || 'sign in, or redeploy with --no-verify-jwt'})`;
    return `AI function error ${res.status}${body ? `: ${body}` : ''}`;
  }
  return error?.message ?? 'could not reach the AI function';
}

function heuristic(title: string): Difficulty {
  const t = title.toLowerCase();
  if (/(launch|migrate|thesis|move house|build|write a book|rewrite)/.test(t)) return 'epic';
  if (/(report|presentation|study|exam|deep clean|taxes|refactor|workout|run \d+)/.test(t)) return 'hard';
  if (/(meeting|groceries|laundry|cook|review|gym|clean)/.test(t)) return 'medium';
  if (/(email|call|pay|book|order|text|reply)/.test(t)) return 'easy';
  return t.split(/\s+/).length <= 2 ? 'trivial' : 'easy';
}
