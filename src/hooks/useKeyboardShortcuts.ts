'use client';

import { useEffect } from 'react';
import { useEditorStore } from '@/stores/useEditorStore';
import { usePlanStore } from '@/stores/usePlanStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useProjectStore } from '@/stores/useProjectStore';
import { useConfirmStore } from '@/stores/useConfirmStore';

export function useKeyboardShortcuts() {
  const setEditMode = useEditorStore((s) => s.setEditMode);
  const resetView = useEditorStore((s) => s.resetView);
  const selectedPlacementId = useEditorStore((s) => s.selectedPlacementId);
  const selectedBuildingId = useEditorStore((s) => s.selectedBuildingId);
  const setSelectedPlacementId = useEditorStore((s) => s.setSelectedPlacementId);
  const setActiveRouteId = useEditorStore((s) => s.setActiveRouteId);

  const showConfirm = useConfirmStore((s) => s.show);

  const plan = usePlanStore((s) => s.plan);
  const setPlan = usePlanStore((s) => s.setPlan);
  const deletePlacement = usePlanStore((s) => s.deletePlacement);
  const duplicatePlacement = usePlanStore((s) => s.duplicatePlacement);

  const undo = useHistoryStore((s) => s.undo);
  const redo = useHistoryStore((s) => s.redo);
  const pushState = useHistoryStore((s) => s.pushState);

  const saveProject = useProjectStore((s) => s.saveProject);
  const selectedFloor = useEditorStore((s) => s.selectedFloor);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore when typing in inputs
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const ctrl = e.ctrlKey || e.metaKey;

      // Mode switching
      if (!ctrl && !e.shiftKey) {
        switch (e.key.toLowerCase()) {
          case 'q': e.preventDefault(); setEditMode('select'); return;
          case 'w': e.preventDefault(); setEditMode('move'); return;
          case 'e': e.preventDefault(); setEditMode('rotate'); return;
          case 'r': e.preventDefault(); setEditMode('scale'); return;
          case 't': e.preventDefault(); setEditMode('place'); return;
          case 'g': e.preventDefault(); setEditMode('route-draw'); return;
          case 'f': e.preventDefault(); resetView(); return;
          case 'escape':
            e.preventDefault();
            setSelectedPlacementId(null);
            setEditMode('select');
            setActiveRouteId(null);
            return;
        }
      }

      // Delete — Phase E: confirm before delete
      if (e.key === 'Delete' && selectedPlacementId) {
        e.preventDefault();
        const placement = plan.buildings
          .find((b) => b.id === selectedBuildingId)
          ?.placements.find((p) => p.id === selectedPlacementId);
        const label = placement?.label || placement?.assetName || '오브젝트';
        showConfirm(
          '삭제 확인',
          `"${label}"을(를) 삭제할까요? (Ctrl+Z로 되돌릴 수 있습니다)`,
          () => {
            pushState(plan, '오브젝트 삭제');
            deletePlacement(selectedBuildingId, selectedPlacementId);
            setSelectedPlacementId(null);
          },
        );
        return;
      }

      // Ctrl shortcuts
      if (ctrl) {
        switch (e.key.toLowerCase()) {
          case 'z':
            e.preventDefault();
            if (e.shiftKey) {
              const next = redo();
              if (next) setPlan(next);
            } else {
              const prev = undo();
              if (prev) setPlan(prev);
            }
            return;
          case 'y':
            e.preventDefault();
            const next = redo();
            if (next) setPlan(next);
            return;
          case 'd':
            e.preventDefault();
            if (selectedPlacementId) {
              pushState(plan, '오브젝트 복제');
              const newId = duplicatePlacement(selectedBuildingId, selectedPlacementId);
              if (newId) setSelectedPlacementId(newId);
            }
            return;
          case 's':
            e.preventDefault();
            saveProject(plan, selectedBuildingId, selectedFloor);
            return;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    setEditMode, resetView, selectedPlacementId, selectedBuildingId,
    setSelectedPlacementId, setActiveRouteId, plan, setPlan,
    deletePlacement, duplicatePlacement, undo, redo, pushState,
    saveProject, selectedFloor, showConfirm,
  ]);
}
