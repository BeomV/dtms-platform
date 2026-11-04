'use client';

import { usePlanStore } from '@/stores/usePlanStore';
import { useEditorStore } from '@/stores/useEditorStore';
import { useProjectStore } from '@/stores/useProjectStore';
import Chip from '@/components/ui/Chip';
import Input from '@/components/ui/Input';
import InspectorSection from './InspectorSection';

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
  { id: 'none', label: '없음' },
  { id: 'ground1', label: '콘크리트' },
  { id: 'ground2', label: '석재 블록' },
  { id: 'asphalt', label: '아스팔트' },
  { id: 'epoxyGreen', label: '에폭시 (녹)' },
  { id: 'epoxyGray', label: '에폭시 (회)' },
  { id: 'interlocking', label: '인터록킹' },
  { id: 'steelPlate', label: '철판' },
  { id: 'grass', label: '잔디' },
];

export default function SceneInspector() {
  const plan = usePlanStore((s) => s.plan);
  const setPlan = usePlanStore((s) => s.setPlan);
  const handleBuildingCountChange = usePlanStore((s) => s.handleBuildingCountChange);
  const { selectedBuildingId, setSelectedBuildingId, selectedFloor, setSelectedFloor } = useEditorStore();
  const { projectName, setProjectName } = useProjectStore();

  return (
    <div className="flex flex-col gap-1">
      <InspectorSection title="프로젝트" defaultOpen>
        <Input label="이름" value={projectName} onChange={(e) => setProjectName(e.target.value)} />
      </InspectorSection>

      <InspectorSection title="빌딩 수" defaultOpen>
        <div className="flex items-center gap-2">
          <Chip onClick={() => handleBuildingCountChange(plan.buildingCount - 1, selectedBuildingId, { setSelectedBuildingId, setSelectedFloor })}>-</Chip>
          <span className="text-sm font-bold tabular-nums w-6 text-center">{plan.buildingCount}</span>
          <Chip onClick={() => handleBuildingCountChange(plan.buildingCount + 1, selectedBuildingId, { setSelectedBuildingId, setSelectedFloor })}>+</Chip>
        </div>
      </InspectorSection>

      <InspectorSection title="비주얼 프리셋" defaultOpen>
        <div className="flex flex-wrap gap-1">
          {VISUAL_PRESETS.map(({ id, label }) => (
            <Chip key={id} active={plan.visualPreset === id} onClick={() => setPlan({ ...plan, visualPreset: id })}>
              {label}
            </Chip>
          ))}
        </div>
      </InspectorSection>

      <InspectorSection title="바닥 재질">
        <div className="flex flex-wrap gap-1">
          {GROUND_PRESETS.map(({ id, label }) => (
            <Chip key={id} active={(plan.groundPreset || 'none') === id} onClick={() => setPlan({ ...plan, groundPreset: id })}>
              {label}
            </Chip>
          ))}
        </div>
      </InspectorSection>

      <InspectorSection title="통계">
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
          <span className="text-zinc-600">빌딩</span><span className="text-zinc-300 tabular-nums">{plan.buildings.length}</span>
          <span className="text-zinc-600">에셋</span><span className="text-zinc-300 tabular-nums">{plan.buildings.reduce((s, b) => s + b.placements.length, 0)}</span>
          <span className="text-zinc-600">시나리오</span><span className="text-zinc-300 tabular-nums">{plan.scenarios.length}</span>
        </div>
      </InspectorSection>
    </div>
  );
}
