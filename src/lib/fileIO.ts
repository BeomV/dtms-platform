/**
 * fileIO.ts — 안정적인 파일 저장/불러오기/내보내기
 * label+input 방식을 사용하지 않음. 모든 I/O는 이 모듈을 통해 처리.
 */

import { normalizePlan } from './defaults';
import { usePlanStore } from '@/stores/usePlanStore';
import { useEditorStore } from '@/stores/useEditorStore';
import { useProjectStore } from '@/stores/useProjectStore';
import type { Plan } from '@/types';

const AUTOSAVE_KEY = 'dtms-autosave';
const AUTOSAVE_INTERVAL = 30000; // 30초

export interface LoadResult {
  plan: Plan;
  name: string;
  selectedBuildingId: string;
  selectedFloor: number;
}

/**
 * JSON 파일을 선택하고 불러옵니다.
 * 네이티브 File API 사용 (label+input 없음)
 */
export function openJsonFile(): Promise<LoadResult | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.style.display = 'none';
    document.body.appendChild(input);

    input.onchange = async () => {
      const file = input.files?.[0];
      document.body.removeChild(input);
      if (!file) { resolve(null); return; }

      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const raw = parsed?.plan
          ? parsed
          : { name: file.name.replace(/\.json$/i, ''), plan: parsed, view: {} };
        const plan = normalizePlan(raw.plan);
        const name = raw.name || file.name.replace(/\.json$/i, '') || '프로젝트';
        resolve({
          plan,
          name,
          selectedBuildingId: raw.view?.selectedBuildingId || plan.buildings[0]?.id || 'B1',
          selectedFloor: raw.view?.selectedFloor || 1,
        });
      } catch {
        resolve(null);
      }
    };

    // 사용자가 취소하면 null 반환
    input.addEventListener('cancel', () => {
      document.body.removeChild(input);
      resolve(null);
    });

    input.click();
  });
}

/**
 * 결과를 스토어에 적용합니다.
 */
export function applyLoadResult(result: LoadResult) {
  usePlanStore.getState().setPlan(result.plan);
  useProjectStore.getState().setProjectName(result.name);
  useEditorStore.getState().setSelectedBuildingId(result.selectedBuildingId);
  useEditorStore.getState().setSelectedFloor(result.selectedFloor);
  useEditorStore.getState().clearSelection();
  useEditorStore.getState().resetView();
}

/**
 * JSON 파일로 내보냅니다.
 */
export function exportJson() {
  const plan = usePlanStore.getState().plan;
  const name = useProjectStore.getState().projectName;
  const { selectedBuildingId, selectedFloor } = useEditorStore.getState();

  const payload = {
    name,
    updatedAt: new Date().toLocaleString(),
    plan,
    view: { selectedBuildingId, selectedFloor },
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name.replace(/[^\w가-힣-]+/g, '_')}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * localStorage에 저장합니다.
 */
export function saveToLocalStorage() {
  const plan = usePlanStore.getState().plan;
  const name = useProjectStore.getState().projectName;
  const { selectedBuildingId, selectedFloor } = useEditorStore.getState();

  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify({
      name, plan, view: { selectedBuildingId, selectedFloor },
      savedAt: new Date().toISOString(),
    }));
    return true;
  } catch {
    return false;
  }
}

/**
 * localStorage에서 복원합니다.
 */
export function loadFromLocalStorage(): LoadResult | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.plan) return null;
    return {
      plan: normalizePlan(parsed.plan),
      name: parsed.name || '자동 저장',
      selectedBuildingId: parsed.view?.selectedBuildingId || 'B1',
      selectedFloor: parsed.view?.selectedFloor || 1,
    };
  } catch {
    return null;
  }
}

/**
 * 자동 저장 타이머를 시작합니다.
 */
let autoSaveTimer: ReturnType<typeof setInterval> | null = null;

export function startAutoSave() {
  if (autoSaveTimer) return;
  autoSaveTimer = setInterval(() => {
    saveToLocalStorage();
  }, AUTOSAVE_INTERVAL);
}

export function stopAutoSave() {
  if (autoSaveTimer) {
    clearInterval(autoSaveTimer);
    autoSaveTimer = null;
  }
}
