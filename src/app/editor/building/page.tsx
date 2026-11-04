'use client';

import { useEffect, useState } from 'react';
import { usePlanStore } from '@/stores/usePlanStore';
import { useEditorStore } from '@/stores/useEditorStore';
import { useLayoutStore } from '@/stores/useLayoutStore';
import ProjectSidebar from '@/components/editor/ProjectSidebar';
import BuildingEditPanel from '@/components/editor/BuildingEditPanel';
import PlacementViewer from '@/components/three/PlacementViewer';
import CollapsiblePanel from '@/components/layout/CollapsiblePanel';

export default function BuildingEditPage() {
  const plan = usePlanStore((s) => s.plan);
  const setPlan = usePlanStore((s) => s.setPlan);
  const moveBuilding = usePlanStore((s) => s.moveBuilding);
  const setBuildingPosition = usePlanStore((s) => s.setBuildingPosition);

  const {
    selectedBuildingId, setSelectedBuildingId,
    selectedFloor, setSelectedFloor,
    selectedZoneId, setSelectedZoneId,
    selectedRouteId, setSelectedRouteId,
  } = useEditorStore();

  const leftOpen = useLayoutStore((s) => s.leftPanelOpen);
  const toggleLeft = useLayoutStore((s) => s.toggleLeftPanel);

  const selectedBuilding = plan.buildings.find((b) => b.id === selectedBuildingId) || plan.buildings[0];

  const [activeTab, setActiveTab] = useState('site');
  const [viewMode, setViewMode] = useState('orbit');
  const [floorFocusMode, setFloorFocusMode] = useState('all');
  const [showPlacementExterior, setShowPlacementExterior] = useState(true);
  const [viewResetKey, setViewResetKey] = useState(0);

  useEffect(() => {
    if (activeTab === 'space') {
      setFloorFocusMode('selected-only');
      setShowPlacementExterior(false);
    } else {
      setFloorFocusMode('all');
      setShowPlacementExterior(true);
    }
  }, [activeTab]);

  return (
    <>
      <CollapsiblePanel side="left" open={leftOpen} onToggle={toggleLeft} width="w-[500px]" label="패널 숨기기" collapsedLabel="패널 보기">
        <BuildingEditPanel
          plan={plan}
          onPlanChange={setPlan}
          selectedBuildingId={selectedBuilding?.id || 'B1'}
          onSelectBuilding={(id: string) => {
            setSelectedBuildingId(id);
            setSelectedZoneId(null);
            setSelectedRouteId(null);
            const next = plan.buildings.find((b) => b.id === id);
            if (next) setSelectedFloor(Math.max(1, Math.min(selectedFloor, next.floors)));
          }}
          selectedFloor={selectedFloor}
          onSelectFloor={(floor: number) => {
            setSelectedFloor(floor);
            setSelectedZoneId(null);
            setSelectedRouteId(null);
          }}
          selectedZoneId={selectedZoneId}
          onSelectZone={setSelectedZoneId}
          selectedRouteId={selectedRouteId}
          onSelectRoute={setSelectedRouteId}
          activeTab={activeTab}
          onActiveTabChange={setActiveTab}
          floorFocusMode={floorFocusMode}
          onFloorFocusModeChange={setFloorFocusMode}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          showPlacementExterior={showPlacementExterior}
          onShowPlacementExteriorChange={setShowPlacementExterior}
          onResetViewDirection={() => setViewResetKey((prev) => prev + 1)}
        />
      </CollapsiblePanel>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex h-[54px] shrink-0 items-center justify-between border-b border-border bg-surface px-4">
          <strong className="text-sm font-bold">빌딩 편집</strong>
          <span className="text-xs text-muted">
            빌딩: {plan.buildings.length}개 | 선택: {selectedBuilding?.name || '-'} | 층수: {selectedBuilding?.floors || 0}
          </span>
        </header>
        <PlacementViewer
          plan={plan}
          selectedBuildingId={selectedBuildingId}
          selectedFloor={selectedFloor}
          selectedZoneId={selectedZoneId}
          selectedRouteId={selectedRouteId}
          onSelectBuilding={(id: string) => {
            setSelectedBuildingId(id);
            setSelectedZoneId(null);
            setSelectedRouteId(null);
          }}
          onSelectFloor={(floor: number) => {
            setSelectedFloor(floor);
            setSelectedZoneId(null);
            setSelectedRouteId(null);
          }}
          onMoveSelectedBuilding={(dx: number, dz: number) => moveBuilding(selectedBuildingId, dx, dz)}
          onSetBuildingPosition={setBuildingPosition}
          floorFocusMode={floorFocusMode}
          showPlacementExterior={showPlacementExterior}
          showMovePad
          showPlacementList={false}
          viewMode={viewMode}
          viewResetKey={viewResetKey}
        />
      </div>

      <ProjectSidebar />
    </>
  );
}
