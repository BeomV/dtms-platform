'use client';

import { useMemo, useState } from 'react';
import { usePlanStore } from '@/stores/usePlanStore';
import { useEditorStore } from '@/stores/useEditorStore';
import ProjectSidebar from '@/components/editor/ProjectSidebar';
import PlacementViewer from '@/components/three/PlacementViewer';
import SectionCard from '@/components/ui/SectionCard';
import Chip from '@/components/ui/Chip';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { OBJECT_GROUPS, OBJECT_LIBRARY, OBJECT_LIBRARY_FOLDER } from '@/lib/catalog';
import { Copy, Trash2, X } from 'lucide-react';
import { useLayoutStore } from '@/stores/useLayoutStore';
import CollapsiblePanel from '@/components/layout/CollapsiblePanel';

export default function PlacementEditPage() {
  const plan = usePlanStore((s) => s.plan);
  const addPlacementFromAsset = usePlanStore((s) => s.addPlacementFromAsset);
  const movePlacement = usePlanStore((s) => s.movePlacement);
  const setPlacementPosition = usePlanStore((s) => s.setPlacementPosition);
  const updatePlacementScale = usePlanStore((s) => s.updatePlacementScale);
  const updatePlacementRotation = usePlanStore((s) => s.updatePlacementRotation);
  const updatePlacementLabel = usePlanStore((s) => s.updatePlacementLabel);
  const updatePlacementLabelOffsetY = usePlanStore((s) => s.updatePlacementLabelOffsetY);
  const updatePlacementDataBinding = usePlanStore((s) => s.updatePlacementDataBinding);
  const duplicatePlacement = usePlanStore((s) => s.duplicatePlacement);
  const deletePlacement = usePlanStore((s) => s.deletePlacement);
  const deleteLastPlacementOnFloor = usePlanStore((s) => s.deleteLastPlacementOnFloor);

  const {
    selectedBuildingId, setSelectedBuildingId,
    selectedFloor, setSelectedFloor,
    selectedZoneId, setSelectedZoneId,
    selectedRouteId, setSelectedRouteId,
    selectedPlacementId, setSelectedPlacementId,
    selectBuilding, selectFloor,
  } = useEditorStore();

  const selectedBuilding = plan.buildings.find((b) => b.id === selectedBuildingId) || plan.buildings[0];

  const leftOpen = useLayoutStore((s) => s.leftPanelOpen);
  const toggleLeft = useLayoutStore((s) => s.toggleLeftPanel);

  const [floorFocusMode, setFloorFocusMode] = useState('all');
  const [viewMode, setViewMode] = useState('orbit');
  const [selectedGroupId, setSelectedGroupId] = useState('floor3');
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [moveStep, setMoveStep] = useState(0.2);

  const groupedAssets = useMemo(() => OBJECT_LIBRARY.filter((a) => a.group === selectedGroupId), [selectedGroupId]);
  const selectedAsset = useMemo(() => OBJECT_LIBRARY.find((a) => a.id === selectedAssetId) || null, [selectedAssetId]);
  const selectedPlacement = useMemo(
    () => (selectedBuilding?.placements || []).find((p) => p.id === selectedPlacementId) || null,
    [selectedBuilding?.placements, selectedPlacementId],
  );
  const selectedFloorPlacements = useMemo(
    () => (selectedBuilding?.placements || []).filter((p) => p.floor === selectedFloor),
    [selectedBuilding?.placements, selectedFloor],
  );
  const selectedPlacementRotationDeg = selectedPlacement
    ? Math.round(((selectedPlacement.rotationY || 0) * 180) / Math.PI)
    : 0;

  return (
    <>
      <CollapsiblePanel side="left" open={leftOpen} onToggle={toggleLeft} width="w-[460px]" label="패널 숨기기" collapsedLabel="패널 보기">
      <div className="flex h-full w-[460px] shrink-0 flex-col overflow-y-auto border-r border-border bg-panel p-4 pb-32">
        <h3 className="mb-1 text-sm font-bold">배치 편집</h3>
        <div className="mb-3 text-[11px] leading-relaxed text-muted">
          라이브러리 오브젝트를 설계된 공간에 배치합니다. 벽, 파티션, 구역, 안전 경로는 빌딩 편집에서 관리합니다.
        </div>

        {/* Building & Floor */}
        <SectionCard title="빌딩">
          <div className="flex flex-wrap gap-1.5">
            {plan.buildings.map((building) => (
              <Chip key={building.id} active={selectedBuildingId === building.id} onClick={() => selectBuilding(building.id)}>
                {building.name}
              </Chip>
            ))}
          </div>
          <div className="mt-3 text-xs text-muted">층</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {Array.from({ length: selectedBuilding?.floors || 0 }).map((_, i) => {
              const floor = i + 1;
              return (
                <Chip key={floor} active={selectedFloor === floor} onClick={() => selectFloor(floor)}>
                  {floor}층
                </Chip>
              );
            })}
          </div>
          <div className="mt-3 flex gap-1.5">
            <Chip active={floorFocusMode === 'all'} onClick={() => setFloorFocusMode('all')}>전체 보기</Chip>
            <Chip active={floorFocusMode === 'selected-only'} onClick={() => setFloorFocusMode('selected-only')}>선택 층만</Chip>
          </div>
          <div className="mt-3 text-xs text-muted">뷰</div>
          <div className="mt-1.5 flex gap-1.5">
            <Chip active={viewMode === 'orbit'} onClick={() => setViewMode('orbit')}>탐색 모드</Chip>
            <Chip active={viewMode === 'plan'} onClick={() => setViewMode('plan')}>이동 모드</Chip>
          </div>
        </SectionCard>

        {/* Library */}
        <SectionCard title="라이브러리" description="선택한 층에 배치할 에셋을 선택하세요. 이미 배치된 오브젝트 편집은 아래에서 합니다.">
          <div className="mb-2 text-xs text-muted">에셋 그룹</div>
          <div className="flex gap-1.5">
            {OBJECT_GROUPS.map((group) => (
              <Chip key={group.id} active={selectedGroupId === group.id} onClick={() => { setSelectedGroupId(group.id); setSelectedAssetId(null); }}>
                {group.name}
              </Chip>
            ))}
          </div>
          <div className="mt-3 text-xs text-muted">에셋</div>
          <div className="mt-1.5 grid max-h-80 grid-cols-2 gap-2 overflow-y-auto">
            {groupedAssets.length === 0 && (
              <div className="col-span-2 text-xs leading-relaxed text-muted">
                등록된 에셋이 없습니다.<br />
                <code className="text-[10px]">public{OBJECT_LIBRARY_FOLDER}</code>에 GLB 파일을 추가하세요.
              </div>
            )}
            {groupedAssets.map((asset) => (
              <button
                key={asset.id}
                type="button"
                onClick={() => setSelectedAssetId(asset.id)}
                className={`min-h-[72px] cursor-pointer rounded-lg border p-2.5 text-left transition-all ${
                  selectedAssetId === asset.id
                    ? 'border-accent/60 bg-accent-muted ring-1 ring-accent/30'
                    : 'border-border bg-surface hover:border-border-bright'
                }`}
              >
                <div className="text-xs font-bold">{asset.name}</div>
                <div className="mt-1 text-[11px] text-muted">{asset.path?.split('/').pop()}</div>
              </button>
            ))}
          </div>
          {selectedAsset && (
            <Button
              className="mt-3 w-full"
              onClick={() => {
                const id = addPlacementFromAsset(selectedBuildingId, selectedFloor, selectedAsset, 0, 0);
                setSelectedPlacementId(id);
              }}
            >
              &ldquo;{selectedAsset.name}&rdquo; 배치
            </Button>
          )}
        </SectionCard>

        {/* Placed Objects */}
        <SectionCard title="배치된 오브젝트" description="현재 층에 배치된 오브젝트입니다. 선택하여 편집합니다.">
          <div className="flex max-h-56 flex-col gap-1.5 overflow-y-auto">
            {selectedFloorPlacements.length === 0 && (
              <div className="text-xs text-muted">이 층에 배치된 오브젝트가 없습니다.</div>
            )}
            {selectedFloorPlacements.map((placement) => {
              const bindingKey = placement.dataBinding?.bindingKey || '';
              return (
                <button
                  key={placement.id}
                  type="button"
                  onClick={() => setSelectedPlacementId(placement.id)}
                  className={`cursor-pointer rounded-lg border p-2.5 text-left transition-all ${
                    selectedPlacementId === placement.id
                      ? 'border-accent/60 bg-accent-muted ring-1 ring-accent/30'
                      : 'border-border bg-surface hover:border-border-bright'
                  }`}
                >
                  <div className="text-xs font-bold">{placement.label || placement.assetName}</div>
                  <div className="mt-1 text-[11px] text-muted">
                    {placement.assetName} / x {placement.x.toFixed(1)} / z {placement.z.toFixed(1)}
                  </div>
                  <div className={`mt-1 text-[11px] ${bindingKey ? 'text-success' : 'text-muted'}`}>
                    데이터 키: {bindingKey || '-'}
                  </div>
                </button>
              );
            })}
          </div>
        </SectionCard>

        {/* Selected Object */}
        <SectionCard title="선택된 오브젝트">
          <div className="text-base font-bold">{selectedPlacement?.label || selectedPlacement?.assetName || '-'}</div>
          <div className="mt-1.5 text-xs leading-relaxed text-muted">
            {selectedPlacement
              ? `${selectedPlacement.floor}층 / x ${selectedPlacement.x.toFixed(2)} / y ${(selectedPlacement.y || 0).toFixed(2)} / z ${selectedPlacement.z.toFixed(2)}`
              : '씬이나 목록에서 오브젝트를 선택하여 라벨, 이동, 크기, 회전을 편집합니다.'}
          </div>

          <div className="mt-3 flex flex-col gap-2.5">
            <Input
              label="라벨"
              value={selectedPlacement?.label ?? ''}
              onChange={(e) => selectedPlacement && updatePlacementLabel(selectedBuildingId, selectedPlacement.id, e.target.value)}
              disabled={!selectedPlacement}
            />
            <Input
              label="데이터 키"
              value={selectedPlacement?.dataBinding?.bindingKey ?? ''}
              onChange={(e) => selectedPlacement && updatePlacementDataBinding(selectedBuildingId, selectedPlacement.id, { bindingKey: e.target.value })}
              disabled={!selectedPlacement}
              placeholder="pump_01"
            />
            <div className="text-[11px] leading-relaxed text-muted">
              수신 데이터와 매칭되는 키입니다. 동일한 키의 데이터가 수신되면 라벨과 팝업이 표시됩니다.
            </div>
            <Input
              label="라벨 오프셋 Y"
              type="number"
              step={0.1}
              value={selectedPlacement?.labelOffsetY ?? 0}
              onChange={(e) => selectedPlacement && updatePlacementLabelOffsetY(selectedBuildingId, selectedPlacement.id, Number(e.target.value))}
              disabled={!selectedPlacement}
              suffix="m"
            />
            <Input
              label="이동 단위"
              type="number"
              min={0.1}
              step={0.1}
              value={moveStep}
              onChange={(e) => setMoveStep(Math.max(0.1, Number(e.target.value) || 0.1))}
              suffix="m"
            />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted">크기</span>
              <input
                type="number"
                min={0.1}
                step={0.1}
                value={selectedPlacement?.scale ?? 1}
                onChange={(e) => selectedPlacement && updatePlacementScale(selectedBuildingId, selectedPlacement.id, Number(e.target.value))}
                disabled={!selectedPlacement}
                className="w-20 rounded-lg border border-border-bright bg-background px-2 py-1.5 text-sm text-foreground disabled:opacity-50"
              />
              {[-0.5, -0.1, 0.1, 0.5].map((delta) => (
                <Chip
                  key={delta}
                  disabled={!selectedPlacement}
                  onClick={() => selectedPlacement && updatePlacementScale(selectedBuildingId, selectedPlacement.id, Math.max(0.1, (selectedPlacement.scale || 1) + delta))}
                >
                  {delta > 0 ? `+${delta}` : delta}
                </Chip>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted">Y축 회전</span>
              <input
                type="number"
                step={15}
                value={selectedPlacementRotationDeg}
                onChange={(e) => selectedPlacement && updatePlacementRotation(selectedBuildingId, selectedPlacement.id, (Number(e.target.value) || 0) * (Math.PI / 180))}
                disabled={!selectedPlacement}
                className="w-20 rounded-lg border border-border-bright bg-background px-2 py-1.5 text-sm text-foreground disabled:opacity-50"
              />
              <span className="text-xs text-muted">deg</span>
              <Chip disabled={!selectedPlacement} onClick={() => selectedPlacement && updatePlacementRotation(selectedBuildingId, selectedPlacement.id, (selectedPlacement.rotationY || 0) - Math.PI / 12)}>-15</Chip>
              <Chip disabled={!selectedPlacement} onClick={() => selectedPlacement && updatePlacementRotation(selectedBuildingId, selectedPlacement.id, (selectedPlacement.rotationY || 0) + Math.PI / 12)}>+15</Chip>
              <Chip disabled={!selectedPlacement} onClick={() => selectedPlacement && updatePlacementRotation(selectedBuildingId, selectedPlacement.id, 0)}>초기화</Chip>
            </div>

            {selectedPlacement && (
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="secondary" onClick={() => {
                  const id = duplicatePlacement(selectedBuildingId, selectedPlacement.id);
                  if (id) setSelectedPlacementId(id);
                }} className="gap-1">
                  <Copy className="h-3 w-3" /> 복제
                </Button>
                <Button size="sm" variant="danger" onClick={() => { deletePlacement(selectedBuildingId, selectedPlacement.id); setSelectedPlacementId(null); }} className="gap-1">
                  <Trash2 className="h-3 w-3" /> 삭제
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSelectedPlacementId(null)} className="gap-1">
                  <X className="h-3 w-3" /> 선택 해제
                </Button>
              </div>
            )}
          </div>
        </SectionCard>

        {/* Floor Summary */}
        <SectionCard title="층 요약">
          <div className="text-lg font-bold">{selectedBuilding?.name || '-'}</div>
          <div className="mt-1.5 text-xs text-muted">
            이 층 에셋: {selectedFloorPlacements.length}개
          </div>
          <div className="text-xs text-muted">
            구역: {selectedBuilding?.zones?.filter((z) => z.floor === selectedFloor).length || 0}개
          </div>
          <div className="text-xs text-muted">
            안전 경로: {selectedBuilding?.safetyRoutes?.filter((r) => r.floor === selectedFloor).length || 0}개
          </div>
          <div className="mt-2.5 flex gap-1.5">
            <Chip onClick={() => {
              const deletedId = deleteLastPlacementOnFloor(selectedBuildingId, selectedFloor);
              if (deletedId === selectedPlacementId) setSelectedPlacementId(null);
            }}>마지막 삭제</Chip>
            <Chip disabled={!selectedPlacement} onClick={() => setSelectedPlacementId(null)}>선택 해제</Chip>
          </div>
        </SectionCard>
      </div>
      </CollapsiblePanel>

      {/* 3D Viewer */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[54px] shrink-0 items-center justify-between border-b border-border bg-surface px-4">
          <strong className="text-sm font-bold">배치 편집</strong>
          <span className="text-xs text-muted">
            빌딩: {selectedBuilding?.name || '-'} | 층: {selectedFloor} | 그룹: {selectedGroupId}
          </span>
        </header>
        <PlacementViewer
          plan={plan}
          selectedBuildingId={selectedBuildingId}
          selectedFloor={selectedFloor}
          selectedZoneId={selectedZoneId}
          selectedRouteId={selectedRouteId}
          selectedPlacementId={selectedPlacementId}
          onSelectBuilding={selectBuilding}
          onSelectFloor={selectFloor}
          onSelectPlacement={setSelectedPlacementId}
          floorFocusMode={floorFocusMode}
          renderSelectedBuildingOnly
          showPlacementExterior={false}
          showMovePad={false}
          previewAsset={selectedAsset}
          assetMoveStep={moveStep}
          placementList={selectedFloorPlacements}
          showPlacementList={false}
          viewMode={viewMode}
        />
      </div>

      <ProjectSidebar />
    </>
  );
}
