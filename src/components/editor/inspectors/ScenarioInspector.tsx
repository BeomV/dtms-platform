'use client';

import { usePlanStore } from '@/stores/usePlanStore';
import { useEditorStore } from '@/stores/useEditorStore';
import type { Scenario } from '@/types';
import Chip from '@/components/ui/Chip';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import InspectorSection from './InspectorSection';
import { Trash2, Flame, CloudFog } from 'lucide-react';

interface Props { scenario: Scenario; }

export default function ScenarioInspector({ scenario }: Props) {
  const updateScenario = usePlanStore((s) => s.updateScenario);
  const deleteScenario = usePlanStore((s) => s.deleteScenario);
  const { setSelectedScenarioId } = useEditorStore();

  return (
    <div className="flex flex-col gap-1">
      <InspectorSection title="기본 정보" defaultOpen>
        <div className="flex flex-col gap-2">
          <Input label="이름" value={scenario.name} onChange={(e) => updateScenario(scenario.id, { name: e.target.value })} />
          <div className="flex gap-1">
            <Chip active={scenario.type === 'fire'} onClick={() => updateScenario(scenario.id, { type: 'fire' })}>
              <span className="flex items-center gap-1"><Flame className="h-3 w-3" /> 화재</span>
            </Chip>
            <Chip active={scenario.type === 'smoke'} onClick={() => updateScenario(scenario.id, { type: 'smoke' })}>
              <span className="flex items-center gap-1"><CloudFog className="h-3 w-3" /> 연기</span>
            </Chip>
          </div>
          <Input label="설명" value={scenario.description} onChange={(e) => updateScenario(scenario.id, { description: e.target.value })} />
        </div>
      </InspectorSection>

      <InspectorSection title="효과" defaultOpen>
        <div className="flex flex-col gap-1.5">
          {[
            ['showFire3D', '3D 화재'], ['showSmoke3D', '3D 연기'],
            ['highlightRoutes', '경로 하이라이트'], ['showAlertBanner', '경고 배너'],
            ['flashWarningLight', '경고등 점멸'],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-[11px] text-zinc-400">
              <input type="checkbox" checked={!!(scenario.effects as any)[key]} onChange={(e) => updateScenario(scenario.id, { effects: { [key]: e.target.checked } })} className="rounded" />
              {label}
            </label>
          ))}
        </div>
      </InspectorSection>

      <InspectorSection title="런타임">
        <div className="flex flex-col gap-2">
          <div className="flex gap-1">
            {['low', 'medium', 'high'].map((sev) => (
              <Chip key={sev} active={scenario.runtime.severity === sev} onClick={() => updateScenario(scenario.id, { runtime: { severity: sev } })}>
                {sev === 'low' ? '낮음' : sev === 'medium' ? '중간' : '높음'}
              </Chip>
            ))}
          </div>
          <Input label="상태" value={scenario.runtime.statusLabel} onChange={(e) => updateScenario(scenario.id, { runtime: { statusLabel: e.target.value } })} />
        </div>
      </InspectorSection>

      <InspectorSection title="액션" defaultOpen>
        <Button variant="danger" size="sm" onClick={() => { deleteScenario(scenario.id); setSelectedScenarioId(null); }} className="w-full gap-1">
          <Trash2 className="h-3 w-3" /> 시나리오 삭제
        </Button>
      </InspectorSection>
    </div>
  );
}
