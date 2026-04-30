import dayjs from 'dayjs';
import { supabase } from './supabase';
import type { Task, FocusSession, UserStats } from '../types';

// ─────────────────────────────────────────────────────────────
// AUTH
// ─────────────────────────────────────────────────────────────

export async function signUp(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

// ─────────────────────────────────────────────────────────────
// TASKS
// ─────────────────────────────────────────────────────────────

export async function fetchTasks(userId: string): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as Task[];
}

export async function createTask(userId: string, title: string): Promise<Task> {
  const { data, error } = await supabase
    .from('tasks')
    .insert({ user_id: userId, title, completed: false })
    .select()
    .single();
  if (error) throw error;
  return data as Task;
}

export async function updateTask(id: string, patch: Partial<Task>): Promise<Task> {
  const { data, error } = await supabase
    .from('tasks')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data as Task;
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await supabase.from('tasks').delete().eq('id', id);
  if (error) throw error;
}

// ─────────────────────────────────────────────────────────────
// FOCUS SESSIONS
// ─────────────────────────────────────────────────────────────

export async function insertFocusSession(
  userId: string,
  taskId: string | null,
  durationMinutes: number,
  completed: boolean
): Promise<FocusSession> {
  const { data, error } = await supabase
    .from('focus_sessions')
    .insert({
      user_id: userId,
      task_id: taskId,
      duration: durationMinutes,
      completed,
    })
    .select()
    .single();
  if (error) throw error;
  return data as FocusSession;
}

export async function fetchSessionsToday(userId: string): Promise<FocusSession[]> {
  const todayStart = dayjs().startOf('day').toISOString();
  const { data, error } = await supabase
    .from('focus_sessions')
    .select('*')
    .eq('user_id', userId)
    .gte('created_at', todayStart);
  if (error) throw error;
  return data as FocusSession[];
}

export async function fetchSessionsThisWeek(userId: string): Promise<FocusSession[]> {
  const weekStart = dayjs().startOf('week').toISOString();
  const { data, error } = await supabase
    .from('focus_sessions')
    .select('*')
    .eq('user_id', userId)
    .gte('created_at', weekStart);
  if (error) throw error;
  return data as FocusSession[];
}

// ─────────────────────────────────────────────────────────────
// DISTRACTIONS
// ─────────────────────────────────────────────────────────────

export async function insertDistraction(sessionId: string, type: string): Promise<void> {
  const { error } = await supabase
    .from('distractions')
    .insert({ session_id: sessionId, type });
  if (error) throw error;
}

export async function fetchDistractionsBySession(sessionId: string) {
  const { data, error } = await supabase
    .from('distractions')
    .select('*')
    .eq('session_id', sessionId);
  if (error) throw error;
  return data;
}

export async function fetchDistractionsThisWeek(userId: string) {
  const weekStart = dayjs().startOf('week').toISOString();
  // Join through focus_sessions to filter by user
  const { data, error } = await supabase
    .from('distractions')
    .select('*, focus_sessions!inner(user_id, created_at)')
    .eq('focus_sessions.user_id', userId)
    .gte('focus_sessions.created_at', weekStart);
  if (error) throw error;
  return data ?? [];
}

// ─────────────────────────────────────────────────────────────
// USER STATS
// ─────────────────────────────────────────────────────────────

export async function fetchUserStats(userId: string): Promise<UserStats | null> {
  const { data, error } = await supabase
    .from('user_stats')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data as UserStats | null;
}

/**
 * Upsert user stats row — creates it on first login.
 */
export async function upsertUserStats(stats: Partial<UserStats> & { user_id: string }): Promise<UserStats> {
  const { data, error } = await supabase
    .from('user_stats')
    .upsert(stats, { onConflict: 'user_id' })
    .select()
    .single();
  if (error) throw error;
  return data as UserStats;
}

/**
 * Award XP after a completed session.
 * +10 XP base, +5 bonus if no distractions.
 * Updates level, streak, and last_active_date.
 */
export async function awardXP(
  userId: string,
  currentStats: UserStats,
  distractionCount: number
): Promise<UserStats> {
  const bonus = distractionCount === 0 ? 5 : 0;
  const earned = 10 + bonus;
  const newXP = currentStats.xp + earned;
  const newLevel = Math.floor(newXP / 100);

  // Streak logic
  const today = dayjs().format('YYYY-MM-DD');
  const last = currentStats.last_active_date;
  let newStreak = currentStats.streak;

  if (!last) {
    newStreak = 1;
  } else {
    const diff = dayjs(today).diff(dayjs(last), 'day');
    if (diff === 0) {
      // Same day — streak unchanged
    } else if (diff === 1) {
      newStreak += 1; // Consecutive day
    } else {
      newStreak = 1; // Missed at least one day
    }
  }

  return upsertUserStats({
    user_id: userId,
    xp: newXP,
    level: newLevel,
    streak: newStreak,
    last_active_date: today,
  });
}
