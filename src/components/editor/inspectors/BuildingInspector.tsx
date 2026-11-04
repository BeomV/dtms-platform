'use client';

import { usePlanStore } from '@/stores/usePlanStore';
import { useEditorStore } from '@/stores/useEditorStore';
import type { Building } from '@/types';
import Chip from '@/components/ui/Chip';
import Input from '@/components/ui/Input';
import InspectorSection from './InspectorSection';

const FACADE_PRESETS = [
  { id: 'set1', label: '프로시저럴' },
  { id: 'set2', label: '빌딩 1' },
  { id: 'set3', label: '빌딩 2' },
];

const FLOOR_MATERIALS = [
  { id: 'slate', label: '슬레이트' }, { id: 'concrete', label: '콘크리트' },
  { id: 'epoxy', label: '에폭시' }, { id: 'epoxyGreen', label: '에폭시(녹)' },
  { id: 'epoxyBlue', label: '에폭시(청)' }, { id: 'steelPlate', label: '철판' },
  { id: 'checkerPlate', label: '체커플레이트' }, { id: 'tile', label: '타일' },
  { id: 'cleanRoom', label: '클린룸' }, { id: 'rubberMat', label: '고무매트' },
];

interface Props { building: Building; }

export default function BuildingInspector({ building }: Props) {
  const updateBuilding = usePlanStore((s) => s.updateBuilding);
  const { selectedFloor, selectFloor } = useEditorStore();

  return (
    <div className="flex flex-col gap-1">
      <InspectorSection title="기본 정보" defaultOpen>
        <div className="flex flex-col gap-2">
          <Input label="이름" value={building.name} onChange={(e) => updateBuilding(building.id, { name: e.target.value })} />
          <Input label="라벨" value={building.labelText || ''} onChange={(e) => updateBuilding(building.id, { labelText: e.target.value })} placeholder="3D 뷰 상단 텍스트" />
        </div>
      </InspectorSection>

      <InspectorSection title="층 선택" defaultOpen>
        <div className="flex flex-wrap gap-1">
          {Array.from({ length: building.floors }).map((_, i) => (
            <Chip key={i + 1} active={selectedFloor === i + 1} onClick={() => selectFloor(i + 1)}>
              {i + 1}층
            </Chip>
          ))}
        </div>
      </InspectorSection>

      <InspectorSection title="치수" defaultOpen>
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            <Input label="가로" type="number" min={10} max={200} value={building.width} onChange={(e) => updateBuilding(building.id, { width: Math.max(10, Number(e.target.value) || 40) })} suffix="m" />
            <Input label="세로" type="number" min={10} max={200} value={building.depth} onChange={(e) => updateBuilding(building.id, { depth: Math.max(10, Number(e.target.value) || 24) })} suffix="m" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Input label="층수" type="number" min={1} max={15} value={building.floors} onChange={(e) => updateBuilding(building.id, { floors: Math.max(1, Math.min(15, Number(e.target.value) || 3)) })} />
            <Input label="층고" type="number" step={0.5} min={2.5} max={8} value={building.floorHeight} onChange={(e) => updateBuilding(building.id, { floorHeight: Number(e.target.value) || 4 })} suffix="m" />
          </div>
          <Input label="벽 두께" type="number" step={0.05} value={building.wallThickness} onChange={(e) => updateBuilding(building.id, { wallThickness: Number(e.target.value) || 0.3 })} suffix="m" />
        </div>
      </InspectorSection>

      <InspectorSection title="위치">
        <div className="grid grid-cols-2 gap-2">
          <Input label="X" type="number" value={building.position[0]} onChange={(e) => updateBuilding(building.id, { position: [Number(e.target.value) || 0, building.position[1], building.position[2]] })} suffix="m" />
          <Input label="Z" type="number" value={building.position[2]} onChange={(e) => updateBuilding(building.id, { position: [building.position[0], building.position[1], Number(e.target.value) || 0] })} suffix="m" />
        </div>
      </InspectorSection>

      <InspectorSection title="외벽 스타일">
        <div className="flex flex-wrap gap-1">
          {FACADE_PRESETS.map(({ id, label }) => (
            <Chip key={id} active={(building.facadePreset || 'set1') === id} onClick={() => updateBuilding(building.id, { facadePreset: id })}>
              {label}
            </Chip>
          ))}
        </div>
      </InspectorSection>

      <InspectorSection title="바닥 마감재">
        <div className="flex flex-wrap gap-1">
          {FLOOR_MATERIALS.map(({ id, label }) => (
            <Chip key={id} active={(building.floorMaterial || 'slate') === id} onClick={() => updateBuilding(building.id, { floorMaterial: id })}>
              {label}
            </Chip>
          ))}
        </div>
      </InspectorSection>
    </div>
  );
}
