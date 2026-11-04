'use client';

import { useMemo } from 'react';
import { usePlanStore } from '@/stores/usePlanStore';
import { useEditorStore } from '@/stores/useEditorStore';
import SceneInspector from './inspectors/SceneInspector';
import BuildingInspector from './inspectors/BuildingInspector';
import PlacementInspector from './inspectors/PlacementInspector';
import ScenarioInspector from './inspectors/ScenarioInspector';

export default function Inspector() {
  const plan = usePlanStore((s) => s.plan);
  const {
    selectedBuildingId, selectedFloor,
    selectedPlacementId, selectedScenarioId,
  } = useEditorStore();

  const selectedBuilding = useMemo(
    () => plan.buildings.find((b) => b.id === selectedBuildingId) || null,
    [plan.buildings, selectedBuildingId],
  );

  const selectedPlacement = useMemo(
    () => selectedBuilding?.placements.find((p) => p.id === selectedPlacementId) || null,
    [selectedBuilding?.placements, selectedPlacementId],
  );

  const selectedScenario = useMemo(
    () => plan.scenarios.find((s) => s.id === selectedScenarioId) || null,
    [plan.scenarios, selectedScenarioId],
  );

  // Context-sensitive inspector
  let content: React.ReactNode;
  let title: string;

  if (selectedScenario) {
    title = '시나리오';
    content = <ScenarioInspector scenario={selectedScenario} />;
  } else if (selectedPlacement && selectedBuilding) {
    title = '오브젝트';
    content = <PlacementInspector placement={selectedPlacement} building={selectedBuilding} />;
  } else if (selectedBuilding) {
    title = '빌딩';
    content = <BuildingInspector building={selectedBuilding} />;
  } else {
    title = '씬';
    content = <SceneInspector />;
  }

  return (
    <div className="flex h-full flex-col bg-[#1a1d2a] border-l border-white/[0.04]">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-white/[0.04]">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-600">
          {title}
        </span>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-3 py-2">
        {content}
      </div>
    </div>
  );
}
