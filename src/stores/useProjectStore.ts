'use client';

import { create } from 'zustand';
import type { Plan, SavedProject } from '@/types';
import { normalizePlan } from '@/lib/defaults';
import { STORAGE_KEY, LEGACY_STORAGE_KEYS } from '@/lib/constants';

interface ProjectState {
  projectName: string;
  savedProjects: SavedProject[];

  setProjectName: (name: string) => void;
  loadSavedProjects: () => void;
  saveProject: (plan: Plan, selectedBuildingId: string, selectedFloor: number) => void;
  exportProjectJson: (plan: Plan, selectedBuildingId: string, selectedFloor: number) => void;
  importProjectJson: (file: File) => Promise<{
    plan: Plan;
    name: string;
    selectedBuildingId: string;
    selectedFloor: number;
  }>;
  loadProject: (projectId: string) => {
    plan: Plan;
    name: string;
    selectedBuildingId: string;
    selectedFloor: number;
  } | null;
  deleteProject: (projectId: string) => void;
  setDeployedProject: (projectId: string) => void;
}

function persistProjects(projects: SavedProject[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore quota errors
  }
}

export const useProjectStore = create<ProjectState>()((set, get) => ({
  projectName: '공장 안전 프로젝트 A',
  savedProjects: [],

  setProjectName: (name) => set({ projectName: name }),

  loadSavedProjects: () => {
    try {
      const storageKeys = [STORAGE_KEY, ...LEGACY_STORAGE_KEYS];
      for (const key of storageKeys) {
        const raw = window.localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          set({ savedProjects: parsed });
          if (key !== STORAGE_KEY) {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
          }
          break;
        }
      }
    } catch {
      // Ignore malformed data
    }
  },

  saveProject: (plan, selectedBuildingId, selectedFloor) => {
    const { projectName, savedProjects } = get();
    const safeName = projectName.trim() || '제목 없음';
    const now = new Date();
    const payload: SavedProject = {
      id: `project-${Date.now()}`,
      name: safeName,
      updatedAt: now.toLocaleString(),
      plan,
      view: { selectedBuildingId, selectedFloor },
      isDeployed: false,
    };

    const existingIndex = savedProjects.findIndex((item) => item.name === safeName);
    let nextProjects = [...savedProjects];
    if (existingIndex >= 0) {
      nextProjects[existingIndex] = {
        ...nextProjects[existingIndex],
        ...payload,
        id: nextProjects[existingIndex].id,
        isDeployed: !!nextProjects[existingIndex].isDeployed,
      };
    } else {
      nextProjects = [payload, ...nextProjects];
    }
    set({ savedProjects: nextProjects });
    persistProjects(nextProjects);
  },

  exportProjectJson: (plan, selectedBuildingId, selectedFloor) => {
    const { projectName } = get();
    const safeName = projectName.trim() || '제목 없음';
    const payload = {
      name: safeName,
      updatedAt: new Date().toLocaleString(),
      plan,
      view: { selectedBuildingId, selectedFloor },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeName.replace(/[^\w-]+/g, '_')}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },

  importProjectJson: async (file) => {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const imported = parsed?.plan
      ? parsed
      : { name: file.name.replace(/\.json$/i, ''), plan: parsed, view: {} };
    const normalizedPlan = normalizePlan(imported.plan);
    const name = imported.name || file.name.replace(/\.json$/i, '') || '가져온 레이아웃';
    set({ projectName: name });
    return {
      plan: normalizedPlan,
      name,
      selectedBuildingId: imported.view?.selectedBuildingId || normalizedPlan.buildings[0]?.id || 'B1',
      selectedFloor: imported.view?.selectedFloor || 1,
    };
  },

  loadProject: (projectId) => {
    const { savedProjects } = get();
    const target = savedProjects.find((item) => item.id === projectId);
    if (!target) return null;
    const plan = normalizePlan(target.plan);
    set({ projectName: target.name });
    return {
      plan,
      name: target.name,
      selectedBuildingId: target.view?.selectedBuildingId || plan.buildings[0]?.id || 'B1',
      selectedFloor: target.view?.selectedFloor || 1,
    };
  },

  deleteProject: (projectId) => {
    const nextProjects = get().savedProjects.filter((item) => item.id !== projectId);
    set({ savedProjects: nextProjects });
    persistProjects(nextProjects);
  },

  setDeployedProject: (projectId) => {
    const nextProjects = get().savedProjects.map((item) => ({
      ...item,
      isDeployed: item.id === projectId ? !item.isDeployed : false,
    }));
    set({ savedProjects: nextProjects });
    persistProjects(nextProjects);
  },
}));
