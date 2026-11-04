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
import { useLayoutStore } from '@/stores/useLayoutStore';
import CollapsiblePanel from '@/components/layout/CollapsiblePanel';

const ANIMATION_TYPES = [
  { id: 'none', label: '없음' },
  { id: 'route', label: '경로 이동' },
  { id: 'rotate', label: '회전' },
  { id: 'bounce', label: '바운스' },
];

const PLAYBACK_MODES = [
  { id: 'loop', label: '반복' },
  { id: 'once', label: '한번' },
  { id: 'ping-pong', label: '왕복' },
];

export default function AnimationPage() {
  const plan = usePlanStore((s) => s.plan);
  const updatePlacementAnimation = usePlanStore((s) => s.updatePlacementAnimation);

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
  const animationRoutes = selectedBuilding?.animationRoutes || [];

  return (
    <>
      <CollapsiblePanel side="left" open={leftOpen} onToggle={toggleLeft} width="w-[460px]" label="패널 숨기기" collapsedLabel="패널 보기">
      <div className="flex h-full w-[460px] shrink-0 flex-col overflow-y-auto border-r border-border bg-panel p-4 pb-32">
        <h3 className="mb-1 text-sm font-bold">애니메이션</h3>
        <div className="mb-3 text-[11px] leading-relaxed text-muted">
          배치된 오브젝트에 경로 이동, 회전, 바운스 등의 애니메이션을 설정합니다.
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
                {p.animation?.type !== 'none' && (
                  <span className="ml-1 text-[10px] text-accent">●</span>
                )}
              </Chip>
            ))}
          </div>
        </SectionCard>

        {/* Animation config */}
        <SectionCard title="애니메이션 설정">
          {!selectedPlacement ? (
            <div className="text-xs text-muted">오브젝트를 선택하세요.</div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="text-sm font-bold">{selectedPlacement.label || selectedPlacement.assetName}</div>

              <div>
                <div className="mb-1.5 text-xs text-muted">유형</div>
                <div className="flex flex-wrap gap-1.5">
                  {ANIMATION_TYPES.map((t) => (
                    <Chip
                      key={t.id}
                      active={selectedPlacement.animation?.type === t.id}
                      onClick={() => updatePlacementAnimation(selectedBuildingId, selectedPlacement.id, { type: t.id })}
                    >
                      {t.label}
                    </Chip>
                  ))}
                </div>
              </div>

              {selectedPlacement.animation?.type === 'route' && (
                <div>
                  <div className="mb-1.5 text-xs text-muted">경로</div>
                  <div className="flex flex-wrap gap-1.5">
                    {animationRoutes.filter((r) => r.floor === selectedFloor).map((route) => (
                      <Chip
                        key={route.id}
                        active={selectedPlacement.animation?.routeId === route.id}
                        onClick={() => updatePlacementAnimation(selectedBuildingId, selectedPlacement.id, { routeId: route.id })}
                      >
                        {route.name}
                      </Chip>
                    ))}
                    {animationRoutes.filter((r) => r.floor === selectedFloor).length === 0 && (
                      <div className="text-xs text-muted">이 층에 애니메이션 경로가 없습니다.</div>
                    )}
                  </div>
                </div>
              )}

              <Input
                label="속도"
                type="number"
                step={0.1}
                min={0.1}
                value={selectedPlacement.animation?.speed ?? 1}
                onChange={(e) => updatePlacementAnimation(selectedBuildingId, selectedPlacement.id, { speed: Number(e.target.value) || 1 })}
              />

              <div>
                <div className="mb-1.5 text-xs text-muted">재생 모드</div>
                <div className="flex flex-wrap gap-1.5">
                  {PLAYBACK_MODES.map((m) => (
                    <Chip
                      key={m.id}
                      active={selectedPlacement.animation?.playbackMode === m.id}
                      onClick={() => updatePlacementAnimation(selectedBuildingId, selectedPlacement.id, { playbackMode: m.id })}
                    >
                      {m.label}
                    </Chip>
                  ))}
                </div>
              </div>

              {selectedPlacement.animation?.type === 'rotate' && (
                <div>
                  <div className="mb-1.5 text-xs text-muted">회전축</div>
                  <div className="flex gap-1.5">
                    {['x', 'y', 'z'].map((axis) => (
                      <Chip
                        key={axis}
                        active={selectedPlacement.animation?.axis === axis}
                        onClick={() => updatePlacementAnimation(selectedBuildingId, selectedPlacement.id, { axis })}
                      >
                        {axis.toUpperCase()}축
                      </Chip>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </SectionCard>
      </div>
      </CollapsiblePanel>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[54px] shrink-0 items-center justify-between border-b border-border bg-surface px-4">
          <strong className="text-sm font-bold">애니메이션</strong>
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
