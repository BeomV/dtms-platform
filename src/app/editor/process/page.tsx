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
import { Plus, Trash2 } from 'lucide-react';
import { useLayoutStore } from '@/stores/useLayoutStore';
import CollapsiblePanel from '@/components/layout/CollapsiblePanel';

const PROCESS_TYPES: Record<string, string> = {
  'line-flow': '라인 플로우',
  'robot-pick-place': '로봇 픽 앤 플레이스',
};

const DISPLAY_TYPES = [
  ['tool-table', '도구 + 테이블'],
  ['tool-only', '도구만'],
  ['table-only', '테이블만'],
  ['none', '팝업 없음'],
];

export default function ProcessEditPage() {
  const plan = usePlanStore((s) => s.plan);
  const updatePlacementProcess = usePlanStore((s) => s.updatePlacementProcess);
  const addPlacementProcessStation = usePlanStore((s) => s.addPlacementProcessStation);
  const updatePlacementProcessStation = usePlanStore((s) => s.updatePlacementProcessStation);
  const deletePlacementProcessStation = usePlanStore((s) => s.deletePlacementProcessStation);

  const {
    selectedBuildingId,
    selectedFloor,
    selectedPlacementId,
    setSelectedPlacementId,
    selectBuilding,
    selectFloor,
  } = useEditorStore();

  const leftOpen = useLayoutStore((s) => s.leftPanelOpen);
  const toggleLeft = useLayoutStore((s) => s.toggleLeftPanel);

  const selectedBuilding = plan.buildings.find((b) => b.id === selectedBuildingId) || plan.buildings[0];
  const [viewMode, setViewMode] = useState('orbit');

  const floorPlacements = useMemo(
    () => (selectedBuilding?.placements || []).filter((p) => p.floor === selectedFloor),
    [selectedBuilding?.placements, selectedFloor],
  );
  const selectedPlacement = useMemo(
    () => floorPlacements.find((p) => p.id === selectedPlacementId) || null,
    [floorPlacements, selectedPlacementId],
  );
  const process = selectedPlacement?.process;

  return (
    <>
      <CollapsiblePanel side="left" open={leftOpen} onToggle={toggleLeft} width="w-[460px]" label="패널 숨기기" collapsedLabel="패널 보기">
      <div className="flex h-full w-[460px] shrink-0 flex-col overflow-y-auto border-r border-border bg-panel p-4 pb-32">
        <h3 className="mb-1 text-sm font-bold">공정 편집</h3>
        <div className="mb-3 text-[11px] leading-relaxed text-muted">
          배치된 오브젝트에 공정 워크플로우를 정의합니다. 스테이션별로 작업 단계를 설정할 수 있습니다.
        </div>

        {/* Building & Floor */}
        <SectionCard title="빌딩 / 층">
          <div className="flex flex-wrap gap-1.5">
            {plan.buildings.map((b) => (
              <Chip key={b.id} active={selectedBuildingId === b.id} onClick={() => selectBuilding(b.id)}>
                {b.name}
              </Chip>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {Array.from({ length: selectedBuilding?.floors || 0 }).map((_, i) => (
              <Chip key={i + 1} active={selectedFloor === i + 1} onClick={() => selectFloor(i + 1)}>
                {i + 1}층
              </Chip>
            ))}
          </div>
        </SectionCard>

        {/* Placement list */}
        <SectionCard title={`배치 오브젝트 (${floorPlacements.length}개)`}>
          <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto">
            {floorPlacements.length === 0 && (
              <div className="text-xs text-muted">이 층에 배치된 오브젝트가 없습니다.</div>
            )}
            {floorPlacements.map((p) => (
              <Chip key={p.id} active={selectedPlacementId === p.id} onClick={() => setSelectedPlacementId(p.id)}>
                {p.label || p.assetName}
                {p.process?.enabled && (
                  <span className="ml-1 text-[10px] text-success">●</span>
                )}
              </Chip>
            ))}
          </div>
        </SectionCard>

        {/* Process config */}
        {selectedPlacement && process && (
          <>
            <SectionCard title="공정 설정">
              <div className="flex flex-col gap-2.5">
                <div className="text-sm font-bold">{selectedPlacement.label || selectedPlacement.assetName}</div>

                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={process.enabled}
                    onChange={(e) => updatePlacementProcess(selectedBuildingId, selectedPlacement.id, { enabled: e.target.checked })}
                    className="rounded"
                  />
                  공정 활성화
                </label>

                <div>
                  <div className="mb-1.5 text-xs text-muted">공정 유형</div>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(PROCESS_TYPES).map(([id, label]) => (
                      <Chip
                        key={id}
                        active={process.type === id}
                        onClick={() => updatePlacementProcess(selectedBuildingId, selectedPlacement.id, { type: id })}
                      >
                        {label}
                      </Chip>
                    ))}
                  </div>
                </div>

                <Input
                  label="사이클 타임"
                  type="number"
                  step={1}
                  min={1}
                  value={process.cycleTimeSec}
                  onChange={(e) => updatePlacementProcess(selectedBuildingId, selectedPlacement.id, { cycleTimeSec: Number(e.target.value) || 8 })}
                  suffix="초"
                />

                <Input
                  label="제품 라벨"
                  value={process.productLabel}
                  onChange={(e) => updatePlacementProcess(selectedBuildingId, selectedPlacement.id, { productLabel: e.target.value })}
                />

                <div>
                  <div className="mb-1.5 text-xs text-muted">표시 모드</div>
                  <div className="flex flex-wrap gap-1.5">
                    {DISPLAY_TYPES.map(([id, label]) => (
                      <Chip
                        key={id}
                        active={process.displayMode === id}
                        onClick={() => updatePlacementProcess(selectedBuildingId, selectedPlacement.id, { displayMode: id })}
                      >
                        {label}
                      </Chip>
                    ))}
                  </div>
                </div>
              </div>
            </SectionCard>

            {/* Stations */}
            <SectionCard title={`스테이션 (${process.stations.length}개)`}>
              <div className="flex flex-col gap-2">
                {process.stations.map((station, idx) => (
                  <div key={station.id} className="rounded-lg border border-border bg-card p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{idx + 1}. {station.name}</span>
                      <button
                        type="button"
                        onClick={() => deletePlacementProcessStation(selectedBuildingId, selectedPlacement.id, station.id)}
                        className="text-danger/70 hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-2 flex flex-col gap-1.5">
                      <Input
                        label="이름"
                        value={station.name}
                        onChange={(e) => updatePlacementProcessStation(selectedBuildingId, selectedPlacement.id, station.id, { name: e.target.value })}
                      />
                      <Input
                        label="소요 시간"
                        type="number"
                        step={1}
                        min={1}
                        value={station.durationSec}
                        onChange={(e) => updatePlacementProcessStation(selectedBuildingId, selectedPlacement.id, station.id, { durationSec: Number(e.target.value) || 4 })}
                        suffix="초"
                      />
                    </div>
                  </div>
                ))}
                <Button
                  size="sm"
                  onClick={() => addPlacementProcessStation(selectedBuildingId, selectedPlacement.id)}
                  className="gap-1"
                >
                  <Plus className="h-3 w-3" /> 스테이션 추가
                </Button>
              </div>
            </SectionCard>
          </>
        )}

        {!selectedPlacement && (
          <SectionCard title="공정 설정">
            <div className="text-xs text-muted">오브젝트를 선택하세요.</div>
          </SectionCard>
        )}
      </div>
      </CollapsiblePanel>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[54px] shrink-0 items-center justify-between border-b border-border bg-surface px-4">
          <strong className="text-sm font-bold">공정 편집</strong>
          <span className="text-xs text-muted">
            빌딩: {selectedBuilding?.name || '-'} | 층: {selectedFloor} | 오브젝트: {selectedPlacement?.label || '-'}
          </span>
        </header>
        <PlacementViewer
          plan={plan}
          selectedBuildingId={selectedBuildingId}
          selectedFloor={selectedFloor}
          selectedPlacementId={selectedPlacementId}
          onSelectPlacement={setSelectedPlacementId}
          floorFocusMode="selected-only"
          showPlacementExterior={false}
          viewMode={viewMode}
        />
      </div>

      <ProjectSidebar />
    </>
  );
}
