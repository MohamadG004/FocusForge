// ─────────────────────────────────────────────
// Core domain types matching the Supabase schema
// ─────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
}

export interface Task {
  id: string;
  user_id: string;
  title: string;
  completed: boolean;
  created_at: string;
}

export interface FocusSession {
  id: string;
  user_id: string;
  task_id: string | null;
  duration: number; // minutes
  completed: boolean;
  created_at: string;
}

export interface Distraction {
  id: string;
  session_id: string;
  type: string;
  created_at: string;
}

export interface UserStats {
  user_id: string;
  xp: number;
  level: number;
  streak: number;
  last_active_date: string | null;
}

// ─────────────────────────────────────────────
// Active session state (in-memory only)
// ─────────────────────────────────────────────

export type TimerMode = '25' | '50' | 'custom';
export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface ActiveSession {
  taskId: string | null;
  taskTitle: string | null;
  duration: number;       // total seconds
  remaining: number;      // seconds left
  status: TimerStatus;
  distractionCount: number;
  startedAt: string | null;
}

// ─────────────────────────────────────────────
// Zustand global store shape
// ─────────────────────────────────────────────

export interface AppStore {
  // Auth
  user: User | null;
  setUser: (user: User | null) => void;

  // Stats
  xp: number;
  level: number;
  streak: number;
  lastActiveDate: string | null;
  setStats: (stats: Partial<Pick<AppStore, 'xp' | 'level' | 'streak' | 'lastActiveDate'>>) => void;

  // Tasks
  tasks: Task[];
  setTasks: (tasks: Task[]) => void;
  addTask: (task: Task) => void;
  updateTask: (task: Task) => void;
  removeTask: (id: string) => void;

  // Active session
  activeSession: ActiveSession | null;
  setActiveSession: (session: ActiveSession | null) => void;
  updateActiveSession: (patch: Partial<ActiveSession>) => void;
}
