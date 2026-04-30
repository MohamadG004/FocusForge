import { create } from 'zustand';
import type { AppStore, Task, ActiveSession } from '../types';

/**
 * Global Zustand store.
 * Keeps auth state, user stats, task list, and the active focus session.
 * Supabase calls live in lib/helpers.ts — this store is purely in-memory UI state.
 */
export const useStore = create<AppStore>((set) => ({
  // ── Auth ─────────────────────────────────────────────────────
  user: null,
  setUser: (user) => set({ user }),

  // ── Stats ────────────────────────────────────────────────────
  xp: 0,
  level: 0,
  streak: 0,
  lastActiveDate: null,
  setStats: (stats) => set((state) => ({ ...state, ...stats })),

  // ── Tasks ────────────────────────────────────────────────────
  tasks: [],
  setTasks: (tasks) => set({ tasks }),
  addTask: (task) => set((state) => ({ tasks: [task, ...state.tasks] })),
  updateTask: (task) =>
    set((state) => ({
      tasks: state.tasks.map((t) => (t.id === task.id ? task : t)),
    })),
  removeTask: (id) =>
    set((state) => ({ tasks: state.tasks.filter((t) => t.id !== id) })),

  // ── Active Session ───────────────────────────────────────────
  activeSession: null,
  setActiveSession: (activeSession) => set({ activeSession }),
  updateActiveSession: (patch) =>
    set((state) =>
      state.activeSession
        ? { activeSession: { ...state.activeSession, ...patch } }
        : state
    ),
}));
