'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePlanStore } from '@/stores/usePlanStore';
import { useEditorStore } from '@/stores/useEditorStore';
import { useLayoutStore } from '@/stores/useLayoutStore';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import Toolbar from '@/components/editor/Toolbar';
import SceneOutliner from '@/components/editor/SceneOutliner';
import Inspector from '@/components/editor/Inspector';
import AssetBrowser from '@/components/editor/AssetBrowser';
import PlacementViewer from '@/components/three/PlacementViewer';
import TemplateGallery from '@/components/editor/TemplateGallery';
import DragDropOverlay from '@/components/editor/DragDropOverlay';
import RouteEditorPanel from '@/components/three/RouteEditorPanel';
import OnboardingWizard from '@/components/editor/OnboardingWizard';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import {
  PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen,
  PanelBottomClose, PanelBottomOpen,
} from 'lucide-react';
import { startAutoSave, stopAutoSave } from '@/lib/fileIO';

export default function EditorWorkspace() {
  useKeyboardShortcuts();

  const [showTemplates, setShowTemplates] = useState(true);

  const plan = usePlanStore((s) => s.plan);
  const addRoutePoint = usePlanStore((s) => s.addRoutePoint);

  const {
    selectedBuildingId, selectedFloor,
    selectedZoneId, selectedRouteId, selectedPlacementId,
    setSelectedBuildingId, setSelectedFloor,
    setSelectedZoneId, setSelectedRouteId, setSelectedPlacementId,
    selectBuilding, selectFloor,
    viewMode, floorFocusMode, showExterior, viewResetKey,
    editMode, isSimulating,
    activeRouteId,
  } = useEditorStore();

  const moveBuilding = usePlanStore((s) => s.moveBuilding);
  const setBuildingPosition = usePlanStore((s) => s.setBuildingPosition);
  const movePlacement = usePlanStore((s) => s.movePlacement);
  const setPlacementPosition = usePlanStore((s) => s.setPlacementPosition);

  const {
    leftPanelOpen, rightPanelOpen, bottomPanelOpen,
    leftPanelWidth, rightPanelWidth, bottomPanelHeight,
    toggleLeftPanel, toggleRightPanel, toggleBottomPanel,
  } = useLayoutStore();

  // Phase C: 자동 저장 시작/중지
  useEffect(() => {
    startAutoSave();
    return () => stopAutoSave();
  }, []);

  // Phase D: 뷰포트 바닥 클릭 → 경로 포인트 추가
  const handlePickPoint = useCallback(
    (point: { buildingId: string; floor: number; x: number; z: number }) => {
      if (editMode === 'route-draw' && activeRouteId) {
        addRoutePoint(point.buildingId, activeRouteId, point.x, point.z);
      }
    },
    [editMode, activeRouteId, addRoutePoint],
  );

  // Show template gallery on start
  if (showTemplates) {
    return <TemplateGallery onClose={() => setShowTemplates(false)} />;
  }

  const isRouteDrawMode = editMode === 'route-draw';

  return (
    <>
      {/* Toolbar */}
      <Toolbar onShowTemplates={() => setShowTemplates(true)} />

      {/* Main area */}
      <div className="flex flex-1 min-h-0">
        {/* Left: Scene Outliner */}
        <div
          className="shrink-0 overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ width: leftPanelOpen ? leftPanelWidth : 0 }}
        >
          <div style={{ width: leftPanelWidth }} className="h-full">
            <SceneOutliner />
          </div>
        </div>

        {/* Center: Viewport + Bottom */}
        <div className="flex flex-1 min-w-0 flex-col">
          {/* Viewport */}
          <div className="relative flex-1 min-h-0 overflow-hidden">
            <PlacementViewer
              plan={plan}
              selectedBuildingId={selectedBuildingId}
              selectedFloor={selectedFloor}
              selectedZoneId={selectedZoneId}
              selectedRouteId={selectedRouteId}
              selectedPlacementId={selectedPlacementId}
              onSelectBuilding={(id: string) => selectBuilding(id)}
              onSelectFloor={(floor: number) => selectFloor(floor)}
              onSelectPlacement={setSelectedPlacementId}
              onMoveSelectedBuilding={(dx: number, dz: number) => moveBuilding(selectedBuildingId, dx, dz)}
              onSetBuildingPosition={setBuildingPosition}
              onMoveSelectedPlacement={(dx: number, dy: number, dz: number) => movePlacement(selectedBuildingId, selectedPlacementId || '', dx, dy, dz)}
              onSetPlacementPosition={(placementId: string, patch: any) => setPlacementPosition(selectedBuildingId, placementId, patch)}
              floorFocusMode={floorFocusMode}
              showPlacementExterior={showExterior}
              showMovePad={false}
              showPlacementList={false}
              viewMode={viewMode}
              viewResetKey={viewResetKey}
              animationPlaying={isSimulating}
              animationPreviewMode={isSimulating}
              routeLayer={isSimulating ? 'animation' : 'safety'}
              onPickPoint={isRouteDrawMode ? handlePickPoint : undefined}
            />

            {/* Phase B: 드래그앤드롭 오버레이 */}
            <DragDropOverlay />

            {/* Phase D: 경로 그리기 모드 패널 */}
            {isRouteDrawMode && <RouteEditorPanel />}

            {/* Panel toggles */}
            <div className="absolute top-2 left-2 flex gap-1 z-10">
              <button type="button" onClick={toggleLeftPanel} className="rounded-md bg-black/60 p-1 text-zinc-400 hover:text-zinc-200 backdrop-blur-sm cursor-pointer">
                {leftPanelOpen ? <PanelLeftClose className="h-3.5 w-3.5" /> : <PanelLeftOpen className="h-3.5 w-3.5" />}
              </button>
            </div>
            <div className="absolute top-2 right-2 flex gap-1 z-10">
              <button type="button" onClick={toggleRightPanel} className="rounded-md bg-black/60 p-1 text-zinc-400 hover:text-zinc-200 backdrop-blur-sm cursor-pointer">
                {rightPanelOpen ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
              </button>
            </div>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1 z-10">
              <button type="button" onClick={toggleBottomPanel} className="rounded-md bg-black/60 px-2 py-1 text-zinc-400 hover:text-zinc-200 backdrop-blur-sm cursor-pointer flex items-center gap-1 text-[10px]">
                {bottomPanelOpen ? <PanelBottomClose className="h-3 w-3" /> : <PanelBottomOpen className="h-3 w-3" />}
                에셋
              </button>
            </div>

            {/* Mode indicator */}
            {editMode !== 'select' && editMode !== 'route-draw' && (
              <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10 rounded-md bg-accent/20 px-3 py-1 text-[11px] font-medium text-accent backdrop-blur-sm ring-1 ring-accent/20">
                {editMode === 'move' ? '이동 모드 (W)' : editMode === 'rotate' ? '회전 모드 (E)' : editMode === 'scale' ? '크기 모드 (R)' : '배치 모드 (T)'}
                <span className="ml-2 text-accent/60">ESC로 해제</span>
              </div>
            )}

            {/* Selection info */}
            {selectedPlacementId && (
              <div className="absolute bottom-2 left-2 z-10 rounded-md bg-black/70 px-2.5 py-1 text-[10px] text-zinc-300 backdrop-blur-sm">
                {plan.buildings.find((b) => b.id === selectedBuildingId)?.placements.find((p) => p.id === selectedPlacementId)?.label || selectedPlacementId}
              </div>
            )}

            {/* Route draw cursor hint */}
            {isRouteDrawMode && (
              <div
                className="absolute inset-0 z-5 pointer-events-none"
                style={{ cursor: 'crosshair' }}
              />
            )}
          </div>

          {/* Bottom: Asset Browser */}
          <div
            className="shrink-0 overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{ height: bottomPanelOpen ? bottomPanelHeight : 0 }}
          >
            <div style={{ height: bottomPanelHeight }} className="w-full">
              <AssetBrowser />
            </div>
          </div>
        </div>

        {/* Right: Inspector */}
        <div
          className="shrink-0 overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ width: rightPanelOpen ? rightPanelWidth : 0 }}
        >
          <div style={{ width: rightPanelWidth }} className="h-full">
            <Inspector />
          </div>
        </div>
      </div>

      {/* Phase E: 온보딩 위저드 (첫 방문 시 표시) */}
      <OnboardingWizard />

      {/* Phase E: 삭제 확인 다이얼로그 */}
      <ConfirmDialog />
    </>
  );
}
