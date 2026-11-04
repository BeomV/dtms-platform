'use client';

import { useMemo } from 'react';
import { usePlanStore } from '@/stores/usePlanStore';
import type { Plan } from '@/types';
import SectionCard from '@/components/ui/SectionCard';
import Chip from '@/components/ui/Chip';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { RotateCcw } from 'lucide-react';

interface BuildingEditPanelProps {
  plan: Plan;
  onPlanChange: (plan: Plan) => void;
  selectedBuildingId: string;
  onSelectBuilding: (id: string) => void;
  selectedFloor: number;
  onSelectFloor: (floor: number) => void;
  selectedZoneId: string | null;
  onSelectZone: (id: string | null) => void;
  selectedRouteId: string | null;
  onSelectRoute: (id: string | null) => void;
  activeTab: string;
  onActiveTabChange: (tab: string) => void;
  floorFocusMode: string;
  onFloorFocusModeChange: (mode: string) => void;
  viewMode: string;
  onViewModeChange: (mode: string) => void;
  showPlacementExterior: boolean;
  onShowPlacementExteriorChange: (show: boolean) => void;
  onResetViewDirection: () => void;
}

const TABS = [
  { id: 'site', label: '배치' },
  { id: 'building', label: '빌딩' },
  { id: 'space', label: '공간' },
  { id: 'zone', label: '구역' },
  { id: 'route', label: '경로' },
];

const VISUAL_PRESETS = [
  { id: 'industrial', label: '산업용' },
  { id: 'clean', label: '클린' },
  { id: 'night', label: '야간' },
  { id: 'sunset', label: '석양' },
  { id: 'dawn', label: '새벽' },
  { id: 'overcast', label: '흐림' },
  { id: 'highContrast', label: '고대비' },
];

const GROUND_PRESETS = [
  { id: 'none', label: '없음', color: '#0e1115', dashed: true },
  { id: 'ground1', label: '콘크리트', color: '#585f66', dashed: false },
  { id: 'ground2', label: '석재 블록', color: '#a09380', dashed: false },
  { id: 'asphalt', label: '아스팔트', color: '#2a2c2e', dashed: false },
  { id: 'epoxyGreen', label: '에폭시 (녹)', color: '#4a6a5a', dashed: false },
  { id: 'epoxyGray', label: '에폭시 (회)', color: '#5a5e66', dashed: false },
  { id: 'interlocking', label: '인터록킹', color: '#a08872', dashed: false },
  { id: 'steelPlate', label: '철판', color: '#6a6e72', dashed: false },
  { id: 'grass', label: '잔디', color: '#3a5a30', dashed: false },
];

const FACADE_PRESETS = [
  { id: 'set1', label: '프로시저럴', icon: '🏗️' },
  { id: 'set2', label: '빌딩 1', icon: '🏢' },
  { id: 'set3', label: '빌딩 2', icon: '🏭' },
];

const FLOOR_MATERIALS = [
  { id: 'slate', label: '슬레이트', desc: '일반 공장' },
  { id: 'concrete', label: '콘크리트', desc: '창고/물류' },
  { id: 'epoxy', label: '에폭시 (회)', desc: '제조 라인' },
  { id: 'epoxyGreen', label: '에폭시 (녹)', desc: '클린룸 인접' },
  { id: 'epoxyBlue', label: '에폭시 (청)', desc: '전자 제조' },
  { id: 'epoxyYellow', label: '에폭시 (황)', desc: '안전 구역' },
  { id: 'steelPlate', label: '철판', desc: '중공업' },
  { id: 'checkerPlate', label: '체커 플레이트', desc: '통로/계단' },
  { id: 'tile', label: '타일', desc: '사무실/로비' },
  { id: 'antiSlip', label: '미끄럼방지', desc: '습윤 구역' },
  { id: 'cleanRoom', label: '클린룸', desc: '반도체/바이오' },
  { id: 'rubberMat', label: '고무 매트', desc: 'ESD 방지' },
];

export default function BuildingEditPanel({
  plan,
  onPlanChange,
  selectedBuildingId,
  onSelectBuilding,
  selectedFloor,
  onSelectFloor,
  selectedZoneId,
  onSelectZone,
  selectedRouteId,
  onSelectRoute,
  activeTab,
  onActiveTabChange,
  floorFocusMode,
  onFloorFocusModeChange,
  viewMode,
  onViewModeChange,
  showPlacementExterior,
  onShowPlacementExteriorChange,
  onResetViewDirection,
}: BuildingEditPanelProps) {
  const handleBuildingCountChange = usePlanStore((s) => s.handleBuildingCountChange);
  const updateBuilding = usePlanStore((s) => s.updateBuilding);

  const selectedBuilding = useMemo(
    () => plan.buildings.find((b) => b.id === selectedBuildingId) || plan.buildings[0],
    [plan.buildings, selectedBuildingId],
  );

  return (
    <div className="flex h-full w-[500px] flex-col overflow-y-auto overflow-x-hidden border-r border-white/[0.04] bg-panel p-4 pb-32">
      <h3 className="mb-3 text-sm font-bold">빌딩 편집</h3>

      {/* Tabs */}
      <div className="flex gap-1">
        {TABS.map(({ id, label }) => (
          <Chip key={id} active={activeTab === id} onClick={() => onActiveTabChange(id)}>
            {label}
          </Chip>
        ))}
      </div>

      {/* Building selector */}
      <SectionCard title="빌딩 선택">
        <div className="flex flex-wrap gap-1.5">
          {plan.buildings.map((building) => (
            <Chip
              key={building.id}
              active={selectedBuildingId === building.id}
              onClick={() => onSelectBuilding(building.id)}
            >
              {building.name}
            </Chip>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2">
          <span className="text-xs text-muted">빌딩 수</span>
          <div className="flex gap-1">
            <Chip onClick={() => handleBuildingCountChange(plan.buildingCount - 1, selectedBuildingId, {
              setSelectedBuildingId: onSelectBuilding,
              setSelectedFloor: onSelectFloor,
            })}>-</Chip>
            <span className="flex items-center px-2 text-sm font-bold">{plan.buildingCount}</span>
            <Chip onClick={() => handleBuildingCountChange(plan.buildingCount + 1, selectedBuildingId, {
              setSelectedBuildingId: onSelectBuilding,
              setSelectedFloor: onSelectFloor,
            })}>+</Chip>
          </div>
        </div>
      </SectionCard>

      {/* Floor selector */}
      <SectionCard title="층 선택">
        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: selectedBuilding?.floors || 0 }).map((_, i) => {
            const floor = i + 1;
            return (
              <Chip key={floor} active={selectedFloor === floor} onClick={() => onSelectFloor(floor)}>
                {floor}층
              </Chip>
            );
          })}
        </div>
      </SectionCard>

      {/* ── Site tab: Visual / Ground ── */}
      {activeTab === 'site' && (
        <>
          <SectionCard title="비주얼 프리셋">
            <div className="flex flex-wrap gap-1.5">
              {VISUAL_PRESETS.map(({ id, label }) => (
                <Chip
                  key={id}
                  active={plan.visualPreset === id}
                  onClick={() => onPlanChange({ ...plan, visualPreset: id })}
                >
                  {label}
                </Chip>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="바닥 재질">
            <div className="grid grid-cols-3 gap-2">
              {GROUND_PRESETS.map(({ id, label, color, dashed }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onPlanChange({ ...plan, groundPreset: id })}
                  className={`cursor-pointer rounded-xl p-1.5 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    (plan.groundPreset || 'none') === id
                      ? 'ring-2 ring-accent/50 bg-accent/5'
                      : 'ring-1 ring-white/[0.06] hover:ring-white/[0.12]'
                  }`}
                >
                  <div
                    className="h-10 rounded-lg"
                    style={{
                      background: color,
                      border: dashed ? '1px dashed #49515b' : undefined,
                      boxShadow: dashed ? undefined : 'inset 0 0 0 1px rgba(255,255,255,0.08)',
                    }}
                  />
                  <div className={`mt-1 text-center text-[10px] font-medium ${(plan.groundPreset || 'none') === id ? 'text-accent' : 'text-zinc-500'}`}>
                    {label}
                  </div>
                </button>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="정보">
            <div className="text-[11px] leading-relaxed text-zinc-600">
              전체 캠퍼스 레벨의 레이아웃 설정입니다. 주차장, 야드 플로우, 게이트 등을 향후 확장할 수 있습니다.
            </div>
          </SectionCard>
        </>
      )}

      {/* ── Building tab: properties + facade + material ── */}
      {activeTab === 'building' && selectedBuilding && (
        <>
          <SectionCard title="외벽 스타일">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {FACADE_PRESETS.map(({ id, label, icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateBuilding(selectedBuildingId, { facadePreset: id })}
                  className={`min-w-[100px] shrink-0 cursor-pointer rounded-xl p-1.5 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    (selectedBuilding.facadePreset || 'set1') === id
                      ? 'ring-2 ring-accent/50 bg-accent/5'
                      : 'ring-1 ring-white/[0.06] hover:ring-white/[0.12]'
                  }`}
                >
                  <div className="flex h-14 items-center justify-center rounded-lg bg-white/[0.03] shadow-[inset_0_1px_1px_rgba(255,255,255,0.04)]">
                    <span className="text-lg">{icon}</span>
                  </div>
                  <div className={`mt-1.5 text-center text-[11px] font-medium ${(selectedBuilding.facadePreset || 'set1') === id ? 'text-accent' : 'text-zinc-500'}`}>
                    {label}
                  </div>
                </button>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="빌딩 속성">
            <div className="flex flex-col gap-2.5">
              <Input
                label="이름"
                value={selectedBuilding.name}
                onChange={(e) => updateBuilding(selectedBuildingId, { name: e.target.value })}
              />
              <Input
                label="라벨"
                value={selectedBuilding.labelText || ''}
                onChange={(e) => updateBuilding(selectedBuildingId, { labelText: e.target.value })}
                placeholder="빌딩 상단에 표시될 텍스트"
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="가로"
                  type="number"
                  min={10}
                  max={200}
                  value={selectedBuilding.width}
                  onChange={(e) => updateBuilding(selectedBuildingId, { width: Math.max(10, Math.min(200, Number(e.target.value) || 40)) })}
                  suffix="m"
                />
                <Input
                  label="세로"
                  type="number"
                  min={10}
                  max={200}
                  value={selectedBuilding.depth}
                  onChange={(e) => updateBuilding(selectedBuildingId, { depth: Math.max(10, Math.min(200, Number(e.target.value) || 24)) })}
                  suffix="m"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="층수"
                  type="number"
                  min={1}
                  max={15}
                  value={selectedBuilding.floors}
                  onChange={(e) => updateBuilding(selectedBuildingId, { floors: Math.max(1, Math.min(15, Number(e.target.value) || 3)) })}
                />
                <Input
                  label="층고"
                  type="number"
                  step={0.5}
                  min={2.5}
                  max={8}
                  value={selectedBuilding.floorHeight}
                  onChange={(e) => updateBuilding(selectedBuildingId, { floorHeight: Math.max(2.5, Math.min(8, Number(e.target.value) || 4)) })}
                  suffix="m"
                />
              </div>
              <Input
                label="벽 두께"
                type="number"
                step={0.05}
                value={selectedBuilding.wallThickness}
                onChange={(e) => updateBuilding(selectedBuildingId, { wallThickness: Number(e.target.value) || 0.3 })}
                suffix="m"
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="위치 X"
                  type="number"
                  min={-500}
                  max={500}
                  value={selectedBuilding.position[0]}
                  onChange={(e) => {
                    const x = Number(e.target.value) || 0;
                    updateBuilding(selectedBuildingId, { position: [x, selectedBuilding.position[1], selectedBuilding.position[2]] });
                  }}
                  suffix="m"
                />
                <Input
                  label="위치 Z"
                  type="number"
                  min={-500}
                  max={500}
                  value={selectedBuilding.position[2]}
                  onChange={(e) => {
                    const z = Number(e.target.value) || 0;
                    updateBuilding(selectedBuildingId, { position: [selectedBuilding.position[0], selectedBuilding.position[1], z] });
                  }}
                  suffix="m"
                />
              </div>
            </div>
          </SectionCard>

          <SectionCard title="바닥 마감재">
            <div className="grid grid-cols-2 gap-1.5">
              {FLOOR_MATERIALS.map(({ id, label, desc }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateBuilding(selectedBuildingId, { floorMaterial: id })}
                  className={`cursor-pointer rounded-lg p-2 text-left transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    (selectedBuilding.floorMaterial || 'slate') === id
                      ? 'ring-1 ring-accent/40 bg-accent/8'
                      : 'ring-1 ring-white/[0.04] bg-white/[0.02] hover:ring-white/[0.08]'
                  }`}
                >
                  <div className={`text-[11px] font-medium ${(selectedBuilding.floorMaterial || 'slate') === id ? 'text-accent' : 'text-zinc-300'}`}>{label}</div>
                  <div className="text-[9px] text-zinc-600 mt-0.5">{desc}</div>
                </button>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="외벽 표시">
            <label className="flex items-center gap-2 text-xs text-zinc-400">
              <input
                type="checkbox"
                checked={selectedBuilding.showExteriorWalls !== false}
                onChange={(e) => updateBuilding(selectedBuildingId, { showExteriorWalls: e.target.checked })}
                className="rounded"
              />
              외벽 스킨 사용
            </label>
          </SectionCard>
        </>
      )}

      {/* View controls */}
      <SectionCard title="뷰 설정">
        <div className="flex flex-col gap-2">
          <div className="flex gap-1.5">
            {(['orbit', 'plan'] as const).map((mode) => (
              <Chip key={mode} active={viewMode === mode} onClick={() => onViewModeChange(mode)}>
                {mode === 'orbit' ? '탐색 모드' : '이동 모드'}
              </Chip>
            ))}
          </div>
          <div className="flex gap-1.5">
            {(['all', 'selected-only'] as const).map((mode) => (
              <Chip key={mode} active={floorFocusMode === mode} onClick={() => onFloorFocusModeChange(mode)}>
                {mode === 'all' ? '전체 보기' : '선택 층만'}
              </Chip>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-xs text-zinc-400">
              <input
                type="checkbox"
                checked={showPlacementExterior}
                onChange={(e) => onShowPlacementExteriorChange(e.target.checked)}
                className="rounded"
              />
              외벽 표시
            </label>
            <Button variant="ghost" size="sm" onClick={onResetViewDirection} className="ml-auto gap-1">
              <RotateCcw className="h-3 w-3" />
              뷰 초기화
            </Button>
          </div>
        </div>
      </SectionCard>

      {/* Zone list */}
      {activeTab === 'zone' && selectedBuilding && (
        <SectionCard title={`구역 (${selectedBuilding.zones.filter((z) => z.floor === selectedFloor).length}개)`}>
          <div className="flex flex-col gap-1.5">
            {selectedBuilding.zones
              .filter((z) => z.floor === selectedFloor)
              .map((zone) => (
                <Chip key={zone.id} active={selectedZoneId === zone.id} onClick={() => onSelectZone(zone.id)}>
                  {zone.name}
                </Chip>
              ))}
            {selectedBuilding.zones.filter((z) => z.floor === selectedFloor).length === 0 && (
              <div className="text-xs text-zinc-600">이 층에 구역이 없습니다.</div>
            )}
          </div>
        </SectionCard>
      )}

      {/* Route list */}
      {activeTab === 'route' && selectedBuilding && (
        <SectionCard title={`안전 경로 (${selectedBuilding.safetyRoutes.filter((r) => r.floor === selectedFloor).length}개)`}>
          <div className="flex flex-col gap-1.5">
            {selectedBuilding.safetyRoutes
              .filter((r) => r.floor === selectedFloor)
              .map((route) => (
                <Chip key={route.id} active={selectedRouteId === route.id} onClick={() => onSelectRoute(route.id)}>
                  {route.name}
                </Chip>
              ))}
            {selectedBuilding.safetyRoutes.filter((r) => r.floor === selectedFloor).length === 0 && (
              <div className="text-xs text-zinc-600">이 층에 안전 경로가 없습니다.</div>
            )}
          </div>
        </SectionCard>
      )}
    </div>
  );
}
