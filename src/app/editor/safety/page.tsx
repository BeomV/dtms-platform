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
import { Plus, Trash2, Flame, CloudFog } from 'lucide-react';
import { useLayoutStore } from '@/stores/useLayoutStore';
import CollapsiblePanel from '@/components/layout/CollapsiblePanel';

const EVENT_TYPE_OPTIONS = [
  { id: 'fire', label: '화재', icon: Flame },
  { id: 'smoke', label: '연기', icon: CloudFog },
] as const;

export default function SafetyEventsPage() {
  const plan = usePlanStore((s) => s.plan);
  const addScenario = usePlanStore((s) => s.addScenario);
  const updateScenario = usePlanStore((s) => s.updateScenario);
  const deleteScenario = usePlanStore((s) => s.deleteScenario);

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
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState('orbit');

  const buildingScenarios = useMemo(
    () => plan.scenarios.filter((s) => s.buildingId === selectedBuildingId),
    [plan.scenarios, selectedBuildingId],
  );
  const selectedScenario = useMemo(
    () => buildingScenarios.find((s) => s.id === selectedScenarioId) || null,
    [buildingScenarios, selectedScenarioId],
  );

  const floorPlacements = useMemo(
    () => (selectedBuilding?.placements || []).filter((p) => p.floor === selectedFloor),
    [selectedBuilding?.placements, selectedFloor],
  );

  return (
    <>
      <CollapsiblePanel side="left" open={leftOpen} onToggle={toggleLeft} width="w-[560px]" label="패널 숨기기" collapsedLabel="패널 보기">
      <div className="flex h-full w-[560px] shrink-0 flex-col overflow-y-auto border-r border-border bg-panel p-4 pb-32">
        <h3 className="mb-1 text-sm font-bold">안전 이벤트</h3>
        <div className="mb-3 text-[11px] leading-relaxed text-muted">
          화재, 연기 등의 안전 시나리오를 정의합니다. 트리거, 대상, 범위, 효과를 설정할 수 있습니다.
        </div>

        {/* Building & Floor */}
        <SectionCard title="빌딩 / 층">
          <div className="flex flex-wrap gap-1.5">
            {plan.buildings.map((b) => (
              <Chip key={b.id} active={selectedBuildingId === b.id} onClick={() => { selectBuilding(b.id); setSelectedScenarioId(null); }}>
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

        {/* Scenarios list */}
        <SectionCard title={`시나리오 (${buildingScenarios.length}개)`}>
          <div className="flex flex-col gap-1.5">
            {buildingScenarios.length === 0 && (
              <div className="text-xs text-muted">아직 시나리오가 없습니다.</div>
            )}
            {buildingScenarios.map((scenario) => (
              <button
                key={scenario.id}
                type="button"
                onClick={() => setSelectedScenarioId(scenario.id)}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-left transition-all ${
                  selectedScenarioId === scenario.id
                    ? 'border-accent/60 bg-accent-muted ring-1 ring-accent/30'
                    : 'border-border bg-surface hover:border-border-bright'
                }`}
              >
                {scenario.type === 'fire' ? (
                  <Flame className="h-4 w-4 shrink-0 text-danger" />
                ) : (
                  <CloudFog className="h-4 w-4 shrink-0 text-warning" />
                )}
                <div>
                  <div className="text-xs font-bold">{scenario.name}</div>
                  <div className="mt-0.5 text-[11px] text-muted">
                    {scenario.type === 'fire' ? '화재' : '연기'} | {scenario.floor}층
                  </div>
                </div>
              </button>
            ))}
          </div>
          <div className="mt-3 flex gap-1.5">
            <Button size="sm" onClick={() => addScenario(selectedBuildingId, selectedFloor, 'fire')} className="gap-1">
              <Flame className="h-3 w-3" /> 화재 추가
            </Button>
            <Button size="sm" variant="secondary" onClick={() => addScenario(selectedBuildingId, selectedFloor, 'smoke')} className="gap-1">
              <CloudFog className="h-3 w-3" /> 연기 추가
            </Button>
          </div>
        </SectionCard>

        {/* Scenario detail */}
        {selectedScenario && (
          <>
            <SectionCard title="시나리오 설정">
              <div className="flex flex-col gap-2.5">
                <Input
                  label="이름"
                  value={selectedScenario.name}
                  onChange={(e) => updateScenario(selectedScenario.id, { name: e.target.value })}
                />

                <div>
                  <div className="mb-1.5 text-xs text-muted">이벤트 유형</div>
                  <div className="flex gap-1.5">
                    {EVENT_TYPE_OPTIONS.map(({ id, label, icon: Icon }) => (
                      <Chip
                        key={id}
                        active={selectedScenario.type === id}
                        onClick={() => updateScenario(selectedScenario.id, { type: id as 'fire' | 'smoke' })}
                      >
                        <span className="flex items-center gap-1">
                          <Icon className="h-3 w-3" /> {label}
                        </span>
                      </Chip>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1 text-xs text-muted">층</div>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: selectedBuilding?.floors || 0 }).map((_, i) => (
                      <Chip
                        key={i + 1}
                        active={selectedScenario.floor === i + 1}
                        onClick={() => updateScenario(selectedScenario.id, { floor: i + 1 })}
                      >
                        {i + 1}층
                      </Chip>
                    ))}
                  </div>
                </div>

                <Input
                  label="설명"
                  value={selectedScenario.description}
                  onChange={(e) => updateScenario(selectedScenario.id, { description: e.target.value })}
                  placeholder="시나리오 설명..."
                />
              </div>
            </SectionCard>

            {/* Trigger */}
            <SectionCard title="트리거">
              <div className="flex flex-col gap-2">
                <div className="text-xs text-muted">트리거 대상 배치 오브젝트</div>
                <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
                  {floorPlacements.map((p) => (
                    <Chip
                      key={p.id}
                      active={selectedScenario.trigger.sourcePlacementId === p.id}
                      onClick={() => updateScenario(selectedScenario.id, {
                        trigger: { sourcePlacementId: p.id, sourceLabel: p.label || p.assetName },
                      })}
                    >
                      {p.label || p.assetName}
                    </Chip>
                  ))}
                </div>
                <Input
                  label="바인딩 키"
                  value={selectedScenario.trigger.sourceBindingKey}
                  onChange={(e) => updateScenario(selectedScenario.id, {
                    trigger: { sourceBindingKey: e.target.value },
                  })}
                />
              </div>
            </SectionCard>

            {/* Effects */}
            <SectionCard title="효과">
              <div className="flex flex-col gap-2">
                {[
                  ['showFire3D', '3D 화재 표시'],
                  ['showSmoke3D', '3D 연기 표시'],
                  ['showCollapse3D', '3D 붕괴 표시'],
                  ['highlightRoutes', '경로 하이라이트'],
                  ['showAlertBanner', '경고 배너 표시'],
                  ['flashWarningLight', '경고등 점멸'],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={!!(selectedScenario.effects as any)[key]}
                      onChange={(e) => updateScenario(selectedScenario.id, {
                        effects: { [key]: e.target.checked },
                      })}
                      className="rounded"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </SectionCard>

            {/* Runtime */}
            <SectionCard title="런타임 설정">
              <div className="flex flex-col gap-2">
                <div>
                  <div className="mb-1 text-xs text-muted">심각도</div>
                  <div className="flex gap-1.5">
                    {['low', 'medium', 'high'].map((sev) => (
                      <Chip
                        key={sev}
                        active={selectedScenario.runtime.severity === sev}
                        onClick={() => updateScenario(selectedScenario.id, { runtime: { severity: sev } })}
                      >
                        {sev === 'low' ? '낮음' : sev === 'medium' ? '중간' : '높음'}
                      </Chip>
                    ))}
                  </div>
                </div>
                <Input
                  label="상태 라벨"
                  value={selectedScenario.runtime.statusLabel}
                  onChange={(e) => updateScenario(selectedScenario.id, { runtime: { statusLabel: e.target.value } })}
                />
                <Input
                  label="메시지"
                  value={selectedScenario.runtime.message}
                  onChange={(e) => updateScenario(selectedScenario.id, { runtime: { message: e.target.value } })}
                />
              </div>
            </SectionCard>

            <div className="mt-4">
              <Button variant="danger" onClick={() => { deleteScenario(selectedScenario.id); setSelectedScenarioId(null); }} className="w-full gap-1">
                <Trash2 className="h-3.5 w-3.5" /> 시나리오 삭제
              </Button>
            </div>
          </>
        )}
      </div>
      </CollapsiblePanel>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[54px] shrink-0 items-center justify-between border-b border-border bg-surface px-4">
          <strong className="text-sm font-bold">안전 이벤트</strong>
          <span className="text-xs text-muted">
            빌딩: {selectedBuilding?.name || '-'} | 시나리오: {selectedScenario?.name || '-'}
          </span>
        </header>
        <PlacementViewer
          plan={plan}
          selectedBuildingId={selectedBuildingId}
          selectedFloor={selectedScenario?.floor || selectedFloor}
          floorFocusMode="selected-only"
          showPlacementExterior={false}
          viewMode={viewMode}
        />
      </div>

      <ProjectSidebar />
    </>
  );
}
