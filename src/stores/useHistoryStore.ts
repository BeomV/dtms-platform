import { create } from 'zustand';
import type { Plan } from '@/types';

interface HistoryEntry {
  plan: Plan;
  label: string;
  timestamp: number;
}

interface HistoryState {
  past: HistoryEntry[];
  future: HistoryEntry[];
  maxSize: number;

  pushState: (plan: Plan, label: string) => void;
  undo: () => Plan | null;
  redo: () => Plan | null;
  canUndo: () => boolean;
  canRedo: () => boolean;
  clear: () => void;
}

export const useHistoryStore = create<HistoryState>()((set, get) => ({
  past: [],
  future: [],
  maxSize: 50,

  pushState: (plan, label) => {
    set((s) => {
      const entry: HistoryEntry = {
        plan: JSON.parse(JSON.stringify(plan)),
        label,
        timestamp: Date.now(),
      };
      const past = [...s.past, entry].slice(-s.maxSize);
      return { past, future: [] };
    });
  },

  undo: () => {
    const { past, future } = get();
    if (past.length === 0) return null;
    const prev = past[past.length - 1];
    set({
      past: past.slice(0, -1),
      future: [prev, ...future],
    });
    return prev.plan;
  },

  redo: () => {
    const { past, future } = get();
    if (future.length === 0) return null;
    const next = future[0];
    set({
      past: [...past, next],
      future: future.slice(1),
    });
    return next.plan;
  },

  canUndo: () => get().past.length > 0,
  canRedo: () => get().future.length > 0,
  clear: () => set({ past: [], future: [] }),
}));
